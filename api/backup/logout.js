const { sendJson, clearSessionCookie } = require("./_lib");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "metodo_nao_permitido" });
    return;
  }

  clearSessionCookie(res);
  sendJson(res, 200, { ok: true });
};