const { pool } = require("../config/db");

const CAMPOS = `idusuario, usuario, documento, nombres, apellidos, celular,
  correo, rol, estado, registro_bloqueado, ultimo_inicio, fecha_creacion`;

async function listar() {
  const [filas] = await pool.query(
    `SELECT ${CAMPOS} FROM usuario ORDER BY fecha_creacion DESC`,
  );
  return filas;
}

async function obtenerPorId(id) {
  const [filas] = await pool.query(
    `SELECT ${CAMPOS} FROM usuario WHERE idusuario = ?`,
    [id],
  );
  return filas[0] || null;
}

async function buscarDuplicado({ usuario, documento, correo }, excluirId = 0) {
  const [filas] = await pool.query(
    `SELECT usuario, documento, correo FROM usuario
     WHERE (usuario = ? OR documento = ? OR correo = ?) AND idusuario <> ?
     LIMIT 1`,
    [usuario, documento, correo, excluirId],
  );
  return filas[0] || null;
}

async function crear(d) {
  const [r] = await pool.query(
    `INSERT INTO usuario
     (usuario, documento, nombres, apellidos, celular, correo, rol, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pendiente')`,
    [
      d.usuario,
      d.documento,
      d.nombres,
      d.apellidos,
      d.celular,
      d.correo,
      d.rol,
    ],
  );
  return r.insertId;
}

async function actualizar(id, d) {
  await pool.query(
    `UPDATE usuario SET usuario = ?, documento = ?, nombres = ?, apellidos = ?,
     celular = ?, correo = ?, rol = ? WHERE idusuario = ?`,
    [
      d.usuario,
      d.documento,
      d.nombres,
      d.apellidos,
      d.celular,
      d.correo,
      d.rol,
      id,
    ],
  );
}

async function desactivar(id) {
  await pool.query(
    "UPDATE usuario SET estado = 'bloqueado' WHERE idusuario = ?",
    [id],
  );
}

async function reactivar(id) {
  await pool.query(
    `UPDATE usuario
     SET estado = IF(contrasena_hash IS NULL, 'pendiente', 'activo'),
         intentos_fallidos = 0, bloqueado_hasta = NULL
     WHERE idusuario = ?`,
    [id],
  );
}

async function desbloquearRegistro(id) {
  await pool.query(
    "UPDATE usuario SET registro_bloqueado = 0 WHERE idusuario = ?",
    [id],
  );
}

module.exports = {
  listar,
  obtenerPorId,
  buscarDuplicado,
  crear,
  actualizar,
  desactivar,
  reactivar,
  desbloquearRegistro,
};
