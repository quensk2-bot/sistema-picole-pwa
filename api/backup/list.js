const {
  sendJson,
  getSession,
  requireEnv,
  getRepoTree,
  sanitizeBackupId
} = require("./_lib");

function parsePathDate(path) {
  const m = path.match(/delicia-ziany-(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})(\d{2})\.json$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}.000Z`);
}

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

  try {
    const { repo, items } = await getRepoTree(env);
    if (!repo.private) {
      sendJson(res, 409, { error: "repositorio_backup_nao_privado" });
      return;
    }

    const entries = items
      .filter((item) => item.type === "blob" && sanitizeBackupId(item.path || ""))
      .map((item) => {
        const dt = parsePathDate(item.path);
        return {
          id: item.path,
          name: item.path.split("/").pop(),
          createdAt: dt ? dt.toISOString() : null,
          size: Number(item.size || 0)
        };
      })
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      })
      .slice(0, 200);

    sendJson(res, 200, { items: entries });
  } catch {
    sendJson(res, 500, { error: "falha_listar_backups" });
  }
};