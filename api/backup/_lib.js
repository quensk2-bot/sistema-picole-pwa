const crypto = require("crypto");

const BACKUP_FILE_RE = /^backups\/\d{4}\/\d{2}\/delicia-ziany-\d{4}-\d{2}-\d{2}-\d{6}\.json$/;
const SESSION_COOKIE = "backup_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;
const MAX_BACKUP_BYTES = 2 * 1024 * 1024;

const loginAttempts = new Map();

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") {
      resolve(req.body);
      return;
    }
    if (typeof req.body === "string") {
      try {
        resolve(JSON.parse(req.body));
      } catch {
        reject(new Error("json_invalido"));
      }
      return;
    }

    let raw = "";
    req.on("data", (chunk) => {
      raw += String(chunk || "");
      if (raw.length > MAX_BACKUP_BYTES * 2) {
        reject(new Error("payload_muito_grande"));
      }
    });
    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("json_invalido"));
      }
    });
    req.on("error", () => reject(new Error("erro_leitura_corpo")));
  });
}

function parseCookies(req) {
  const raw = req.headers.cookie || "";
  const out = {};
  raw.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx <= 0) return;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(value);
  });
  return out;
}

function b64urlEncode(input) {
  return Buffer.from(input).toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function b64urlDecode(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 ? "=".repeat(4 - (normalized.length % 4)) : "";
  return Buffer.from(normalized + pad, "base64").toString("utf8");
}

function signSession(payload, secret) {
  const header = { alg: "HS256", typ: "JWT" };
  const base = `${b64urlEncode(JSON.stringify(header))}.${b64urlEncode(JSON.stringify(payload))}`;
  const sig = crypto.createHmac("sha256", secret).update(base).digest("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${base}.${sig}`;
}

function verifySession(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [h, p, s] = parts;
  const base = `${h}.${p}`;
  const expected = crypto.createHmac("sha256", secret).update(base).digest("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  if (s !== expected) return null;

  try {
    const payload = JSON.parse(b64urlDecode(p));
    if (!payload.exp || Date.now() / 1000 > Number(payload.exp)) return null;
    return payload;
  } catch {
    return null;
  }
}

function setSessionCookie(res, token, ttlSeconds = SESSION_TTL_SECONDS) {
  const cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${ttlSeconds}; HttpOnly; Secure; SameSite=Strict`;
  res.setHeader("Set-Cookie", cookie);
}

function clearSessionCookie(res) {
  const cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
  res.setHeader("Set-Cookie", cookie);
}

function getSession(req, sessionSecret) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE] || "";
  return verifySession(token, sessionSecret);
}

function getIp(req) {
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.trim()) return xf.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

function registerLoginAttempt(req, maxAttempts = 6, windowMs = 15 * 60 * 1000) {
  const ip = getIp(req);
  const now = Date.now();
  const cur = loginAttempts.get(ip) || { count: 0, firstAt: now };

  if (now - cur.firstAt > windowMs) {
    loginAttempts.set(ip, { count: 1, firstAt: now });
    return { blocked: false, remaining: maxAttempts - 1 };
  }

  const next = { count: cur.count + 1, firstAt: cur.firstAt };
  loginAttempts.set(ip, next);

  if (next.count > maxAttempts) {
    return { blocked: true, remaining: 0 };
  }
  return { blocked: false, remaining: Math.max(0, maxAttempts - next.count) };
}

function clearLoginAttempts(req) {
  const ip = getIp(req);
  loginAttempts.delete(ip);
}

function safePasswordEqual(input, expected) {
  const a = crypto.createHash("sha256").update(String(input || "")).digest();
  const b = crypto.createHash("sha256").update(String(expected || "")).digest();
  return crypto.timingSafeEqual(a, b);
}

function requireEnv() {
  const env = {
    token: process.env.GITHUB_BACKUP_TOKEN || "",
    owner: process.env.GITHUB_BACKUP_OWNER || "",
    repo: process.env.GITHUB_BACKUP_REPO || "",
    appPassword: process.env.BACKUP_APP_PASSWORD || "",
    sessionSecret: process.env.BACKUP_SESSION_SECRET || ""
  };

  const missing = [];
  if (!env.token) missing.push("GITHUB_BACKUP_TOKEN");
  if (!env.owner) missing.push("GITHUB_BACKUP_OWNER");
  if (!env.repo) missing.push("GITHUB_BACKUP_REPO");
  if (!env.appPassword) missing.push("BACKUP_APP_PASSWORD");
  if (!env.sessionSecret) missing.push("BACKUP_SESSION_SECRET");

  return { env, missing };
}

async function githubRequest(env, path, options = {}) {
  const url = `https://api.github.com${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${env.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.headers || {})
    }
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const err = new Error(json?.message || `github_${res.status}`);
    err.statusCode = res.status;
    throw err;
  }

  return json;
}

function encodeRepoPath(path) {
  return String(path || "")
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

async function getRepoInfo(env) {
  return githubRequest(env, `/repos/${env.owner}/${env.repo}`);
}

async function getRepoTree(env) {
  const repo = await getRepoInfo(env);
  const branch = repo.default_branch || "main";
  const tree = await githubRequest(env, `/repos/${env.owner}/${env.repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  return {
    repo,
    items: Array.isArray(tree.tree) ? tree.tree : []
  };
}

async function getContent(env, path) {
  try {
    return await githubRequest(env, `/repos/${env.owner}/${env.repo}/contents/${encodeRepoPath(path)}`);
  } catch (err) {
    if (err.statusCode === 404) return null;
    throw err;
  }
}

async function putContent(env, path, utf8Content, message) {
  const current = await getContent(env, path);
  const payload = {
    message,
    content: Buffer.from(utf8Content, "utf8").toString("base64")
  };
  if (current?.sha) payload.sha = current.sha;

  return githubRequest(env, `/repos/${env.owner}/${env.repo}/contents/${encodeRepoPath(path)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

async function deleteContent(env, path, message) {
  const current = await getContent(env, path);
  if (!current?.sha) return null;
  return githubRequest(env, `/repos/${env.owner}/${env.repo}/contents/${encodeRepoPath(path)}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, sha: current.sha })
  });
}

function buildBackupFilename(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `backups/${y}/${m}/delicia-ziany-${y}-${m}-${d}-${hh}${mm}${ss}.json`;
}

function parseBackupTimestamp(path) {
  const m = path.match(/delicia-ziany-(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})(\d{2})\.json$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}.000Z`);
}

function validateBackupPayload(backup) {
  if (!backup || typeof backup !== "object") return false;
  if (backup.app !== "Delícia da Ziany") return false;
  if (Number(backup.schemaVersion) !== 1) return false;
  if (!backup.createdAt || !backup.deviceId || !backup.data || typeof backup.data !== "object") return false;
  const keys = [
    "ingredients",
    "recipes",
    "productions",
    "productsStock",
    "financialEntries",
    "sales",
    "receivables",
    "payables",
    "adjustments",
    "losses"
  ];
  return keys.every((k) => Array.isArray(backup.data[k]));
}

function sanitizeBackupId(idRaw) {
  const id = decodeURIComponent(String(idRaw || "")).trim();
  if (!BACKUP_FILE_RE.test(id)) return "";
  return id;
}

function parseLatestJson(contentObj) {
  if (!contentObj?.content) return null;
  const raw = Buffer.from(contentObj.content.replace(/\n/g, ""), "base64").toString("utf8");
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function applyRetentionPolicy(env) {
  const { items } = await getRepoTree(env);
  const now = Date.now();

  const backups = items
    .filter((item) => item.type === "blob" && BACKUP_FILE_RE.test(item.path || ""))
    .map((item) => {
      const dt = parseBackupTimestamp(item.path);
      return {
        path: item.path,
        size: Number(item.size || 0),
        date: dt,
        ts: dt ? dt.getTime() : 0
      };
    })
    .filter((x) => x.ts > 0)
    .sort((a, b) => b.ts - a.ts);

  const keep = new Set();
  const daily = new Set();

  for (const b of backups) {
    const ageMs = now - b.ts;
    const ageDays = ageMs / 86400000;
    const dateKey = new Date(b.ts).toISOString().slice(0, 10);

    if (ageMs <= 24 * 60 * 60 * 1000) {
      keep.add(b.path);
      continue;
    }

    if (ageDays <= 30 && !daily.has(dateKey)) {
      daily.add(dateKey);
      keep.add(b.path);
      continue;
    }
  }

  if (!keep.size && backups[0]) keep.add(backups[0].path);

  const toDelete = backups.filter((b) => !keep.has(b.path)).map((b) => b.path);
  for (const path of toDelete) {
    await deleteContent(env, path, `retention: remover backup antigo ${path}`);
  }

  return { kept: keep.size, deleted: toDelete.length };
}

module.exports = {
  MAX_BACKUP_BYTES,
  SESSION_TTL_SECONDS,
  sendJson,
  readBody,
  signSession,
  verifySession,
  setSessionCookie,
  clearSessionCookie,
  getSession,
  registerLoginAttempt,
  clearLoginAttempts,
  safePasswordEqual,
  requireEnv,
  githubRequest,
  getRepoInfo,
  getRepoTree,
  getContent,
  putContent,
  deleteContent,
  buildBackupFilename,
  validateBackupPayload,
  sanitizeBackupId,
  parseLatestJson,
  applyRetentionPolicy
};