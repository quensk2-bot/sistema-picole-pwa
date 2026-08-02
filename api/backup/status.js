const {
  sendJson,
  getSession,
  requireEnv,
  getRepoInfo,
  getContent,
  parseLatestJson
} = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    sendJson(res, 405, { error: "metodo_nao_permitido" });
    return;
  }

  const { env, missing } = requireEnv();
  if (missing.length) {
    sendJson(res, 200, {
      authenticated: false,
      configured: false,
      missing,
      repoStatus: "nao_configurado",
      repoVisibility: "desconhecido"
    });
    return;
  }

  const session = getSession(req, env.sessionSecret);
  let repoStatus = "ok";
  let repoVisibility = "desconhecido";
  let lastBackup = null;

  try {
    const repo = await getRepoInfo(env);
    repoVisibility = repo.private ? "private" : "public";
    if (!repo.private) {
      repoStatus = "inseguro";
    }
  } catch {
    repoStatus = "erro";
  }

  if (session && repoStatus === "ok") {
    try {
      const latest = await getContent(env, "latest.json");
      const parsed = parseLatestJson(latest);
      if (parsed?.createdAt) {
        lastBackup = {
          createdAt: parsed.createdAt,
          deviceId: parsed.deviceId || "",
          source: parsed.source || "automatic"
        };
      }
    } catch {
      lastBackup = null;
    }
  }

  sendJson(res, 200, {
    configured: true,
    authenticated: Boolean(session),
    expiresAt: session?.exp ? new Date(session.exp * 1000).toISOString() : null,
    repoStatus,
    repoVisibility,
    lastBackup
  });
};