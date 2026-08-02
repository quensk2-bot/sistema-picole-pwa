const {
  MAX_BACKUP_BYTES,
  sendJson,
  readBody,
  getSession,
  requireEnv,
  getRepoInfo,
  putContent,
  buildBackupFilename,
  validateBackupPayload,
  applyRetentionPolicy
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

  const session = getSession(req, env.sessionSecret);
  if (!session) {
    sendJson(res, 401, { error: "sessao_invalida" });
    return;
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    sendJson(res, 400, { error: "corpo_invalido" });
    return;
  }

  const backup = body?.backup;
  if (!validateBackupPayload(backup)) {
    sendJson(res, 400, { error: "estrutura_backup_invalida" });
    return;
  }

  const serialized = JSON.stringify(backup, null, 2);
  const size = Buffer.byteLength(serialized, "utf8");
  if (size > MAX_BACKUP_BYTES) {
    sendJson(res, 413, { error: "backup_muito_grande" });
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

  const filePath = buildBackupFilename(new Date());

  try {
    await putContent(env, filePath, serialized, `backup: salvar ${filePath}`);
    await putContent(env, "latest.json", serialized, "backup: atualizar latest.json");
    const retention = await applyRetentionPolicy(env);

    sendJson(res, 200, {
      ok: true,
      id: filePath,
      createdAt: backup.createdAt,
      size,
      retention
    });
  } catch {
    sendJson(res, 500, { error: "falha_salvar_backup" });
  }
};