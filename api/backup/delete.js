const {
  sendJson,
  getSession,
  requireEnv,
  getRepoInfo,
  deleteContent,
  sanitizeBackupId
} = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "DELETE") {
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

    const deleted = await deleteContent(env, id, `backup: excluir ${id}`);
    if (!deleted) {
      sendJson(res, 404, { error: "backup_nao_encontrado" });
      return;
    }

    sendJson(res, 200, { ok: true, id });
  } catch {
    sendJson(res, 500, { error: "falha_excluir_backup" });
  }
};