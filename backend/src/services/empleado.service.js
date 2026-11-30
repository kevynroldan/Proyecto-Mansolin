const repo = require("../repositories/empleado.repository");

const ROLES = ["administrador", "recepcionista", "tecnico"];

function error(estado, mensaje) {
  const e = new Error(mensaje);
  e.estado = estado;
  return e;
}

function limpiar(d = {}) {
  const t = (v) => (typeof v === "string" ? v.trim() : "");
  return {
    usuario: t(d.usuario),
    documento: t(d.documento),
    nombres: t(d.nombres),
    apellidos: t(d.apellidos),
    celular: t(d.celular) || null,
    correo: t(d.correo).toLowerCase(),
    rol: t(d.rol),
  };
}

function validar(d) {
  if (!/^[A-Za-z0-9._-]{3,50}$/.test(d.usuario))
    throw error(400, "Usuario inválido (3 a 50 caracteres, sin espacios).");
  if (!/^\d{5,20}$/.test(d.documento))
    throw error(400, "La cédula debe tener entre 5 y 20 números.");
  if (d.nombres.length < 2 || d.nombres.length > 100)
    throw error(400, "Nombres inválidos.");
  if (d.apellidos.length < 2 || d.apellidos.length > 100)
    throw error(400, "Apellidos inválidos.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo) || d.correo.length > 150)
    throw error(400, "Correo inválido.");
  if (d.celular && !/^\d{7,20}$/.test(d.celular))
    throw error(400, "Celular inválido.");
  if (!ROLES.includes(d.rol)) throw error(400, "Perfil inválido.");
}

async function comprobarDuplicado(d, excluirId = 0) {
  const dup = await repo.buscarDuplicado(d, excluirId);
  if (dup)
    throw error(409, "Ya existe un empleado con ese usuario, cédula o correo.");
}

async function obtenerExistente(id) {
  const emp = await repo.obtenerPorId(id);
  if (!emp) throw error(404, "Empleado no encontrado.");
  return emp;
}

async function listar() {
  return repo.listar();
}

async function crear(datos) {
  const d = limpiar(datos);
  validar(d);
  await comprobarDuplicado(d);
  const id = await repo.crear(d);
  return repo.obtenerPorId(id);
}

async function actualizar(id, datos) {
  await obtenerExistente(id);
  const d = limpiar(datos);
  validar(d);
  await comprobarDuplicado(d, id);
  await repo.actualizar(id, d);
  return repo.obtenerPorId(id);
}

async function cambiarEstado(id, activo, idSolicitante) {
  await obtenerExistente(id);
  if (activo === false) {
    if (Number(id) === Number(idSolicitante))
      throw error(400, "No puedes desactivar tu propia cuenta.");
    await repo.desactivar(id);
  } else if (activo === true) {
    await repo.reactivar(id);
  } else {
    throw error(400, "Indica activo: true o false.");
  }
  return repo.obtenerPorId(id);
}

async function desbloquearRegistro(id) {
  await obtenerExistente(id);
  await repo.desbloquearRegistro(id);
  return repo.obtenerPorId(id);
}

module.exports = {
  listar,
  crear,
  actualizar,
  cambiarEstado,
  desbloquearRegistro,
};
