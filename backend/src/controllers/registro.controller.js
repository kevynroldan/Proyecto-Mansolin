const service = require("../services/registro.service");

function manejar(res, next, e) {
  if (e.estado)
    return res.status(e.estado).json({ mensaje: e.message, campo: e.campo });
  next(e);
}

async function solicitarCodigo(req, res, next) {
  try {
    res.json(await service.solicitarCodigo(req.body?.documento, req.ip));
  } catch (e) {
    manejar(res, next, e);
  }
}

async function verificarCodigo(req, res, next) {
  try {
    res.json(
      await service.verificarCodigo(req.body?.documento, req.body?.codigo),
    );
  } catch (e) {
    manejar(res, next, e);
  }
}

async function completar(req, res, next) {
  try {
    res.status(201).json(await service.completarRegistro(req.body || {}));
  } catch (e) {
    manejar(res, next, e);
  }
}

module.exports = { solicitarCodigo, verificarCodigo, completar };
