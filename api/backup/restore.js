const {
  sendJson,
  getSession,
  requireEnv,
  getRepoInfo,
  getContent,
  sanitizeBackupId,
  parseLatestJson,
  validateBackupPayload
} = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    sendJson(res, 405, { error: "metodo_nao_permitido" });
    return;
  }

  const { env, missing } = requireEnv();
  if (missing.length) {
    sendJson(res, 503, { error: "integracao_nao_configurada", missing });
    return;
  }

  const session = getSession(req, env.sessionSecret);
  if (!session) {
    sendJson(res, 401, { error: "sessao_invalida" });
    return;
  }

  const url = new URL(req.url, "http://localhost");
  const id = sanitizeBackupId(url.searchParams.get("id") || "");
  if (!id) {
    sendJson(res, 400, { error: "id_backup_invalido" });
    return;
  }

  try {
    const repo = await getRepoInfo(env);
    if (!repo.private) {
      sendJson(res, 409, { error: "repositorio_backup_nao_privado" });
      return;
    }

    const file = await getContent(env, id);
    if (!file?.content) {
      sendJson(res, 404, { error: "backup_nao_encontrado" });
      return;
    }

    const backup = parseLatestJson(file);
    if (!validateBackupPayload(backup)) {
      sendJson(res, 422, { error: "backup_corrompido" });
      return;
    }

    sendJson(res, 200, {
      id,
      backup
    });
  } catch {
    sendJson(res, 500, { error: "falha_restaurar_backup" });
  }
};