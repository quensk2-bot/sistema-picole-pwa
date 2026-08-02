const {
  SESSION_TTL_SECONDS,
  sendJson,
  readBody,
  signSession,
  setSessionCookie,
  registerLoginAttempt,
  clearLoginAttempts,
  safePasswordEqual,
  requireEnv,
  getRepoInfo
} = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "metodo_nao_permitido" });
    return;
  }

  const { env, missing } = requireEnv();
  if (missing.length) {
    sendJson(res, 503, { error: "integracao_nao_configurada", missing });
    return;
  }

  const attempt = registerLoginAttempt(req);
  if (attempt.blocked) {
    sendJson(res, 429, { error: "muitas_tentativas", retryHint: "Tente novamente em alguns minutos." });
    return;
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    sendJson(res, 400, { error: "corpo_invalido" });
    return;
  }

  const password = String(body?.password || "");
  if (!password) {
    sendJson(res, 400, { error: "senha_obrigatoria" });
    return;
  }

  if (!safePasswordEqual(password, env.appPassword)) {
    sendJson(res, 401, { error: "credenciais_invalidas" });
    return;
  }

  let repo;
  try {
    repo = await getRepoInfo(env);
  } catch {
    sendJson(res, 503, { error: "repositorio_indisponivel" });
    return;
  }

  if (!repo.private) {
    sendJson(res, 409, { error: "repositorio_backup_nao_privado" });
    return;
  }

  clearLoginAttempts(req);
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + SESSION_TTL_SECONDS;
  const token = signSession({ sub: "backup-app", iat, exp }, env.sessionSecret);
  setSessionCookie(res, token, SESSION_TTL_SECONDS);

  sendJson(res, 200, {
    authenticated: true,
    expiresAt: new Date(exp * 1000).toISOString(),
    repoStatus: "ok",
    repoVisibility: "private"
  });
};