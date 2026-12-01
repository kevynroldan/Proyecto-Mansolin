const service = require("../services/empleado.service");

function manejar(res, next, e) {
  if (e.estado) return res.status(e.estado).json({ mensaje: e.message });
  next(e);
}

async function listar(req, res, next) {
  try {
    res.json(await service.listar());
  } catch (e) {
    manejar(res, next, e);
  }
}

async function crear(req, res, next) {
  try {
    res.status(201).json(await service.crear(req.body));
  } catch (e) {
    manejar(res, next, e);
  }
}

async function actualizar(req, res, next) {
  try {
    res.json(await service.actualizar(Number(req.params.id), req.body));
  } catch (e) {
    manejar(res, next, e);
  }
}

async function cambiarEstado(req, res, next) {
  try {
    const miId = req.usuario.id ?? req.usuario.idusuario;
    res.json(
      await service.cambiarEstado(
        Number(req.params.id),
        req.body?.activo,
        miId,
      ),
    );
  } catch (e) {
    manejar(res, next, e);
  }
}

async function desbloquearRegistro(req, res, next) {
  try {
    res.json(await service.desbloquearRegistro(Number(req.params.id)));
  } catch (e) {
    manejar(res, next, e);
  }
}

module.exports = {
  listar,
  crear,
  actualizar,
  cambiarEstado,
  desbloquearRegistro,
};
