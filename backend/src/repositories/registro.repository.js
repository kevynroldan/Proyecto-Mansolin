const { pool } = require("../config/db");

async function buscarPorDocumento(documento) {
  const [f] = await pool.query(
    `SELECT idusuario, usuario, documento, nombres, apellidos, celular,
            correo, estado, registro_bloqueado
     FROM usuario WHERE documento = ?`,
    [documento],
  );
  return f[0] || null;
}

async function segundosDesdeUltimoCodigo(idUsuario) {
  const [f] = await pool.query(
    `SELECT TIMESTAMPDIFF(SECOND, fecha_creacion, NOW()) AS segundos
     FROM verificacion_registro WHERE usuario_idusuario = ?
     ORDER BY idverificacion_registro DESC LIMIT 1`,
    [idUsuario],
  );
  return f[0] ? f[0].segundos : null;
}

async function invalidarCodigos(idUsuario) {
  await pool.query(
    "UPDATE verificacion_registro SET usado = 1 WHERE usuario_idusuario = ? AND usado = 0",
    [idUsuario],
  );
}

async function crearCodigo(idUsuario, codigoHash) {
  const [r] = await pool.query(
    `INSERT INTO verificacion_registro
     (codigo_hash, fecha_expiracion, usuario_idusuario)
     VALUES (?, DATE_ADD(NOW(), INTERVAL 5 MINUTE), ?)`,
    [codigoHash, idUsuario],
  );
  return r.insertId;
}

async function codigoVigente(idUsuario) {
  const [f] = await pool.query(
    `SELECT idverificacion_registro, codigo_hash, intentos
     FROM verificacion_registro
     WHERE usuario_idusuario = ? AND usado = 0 AND fecha_expiracion > NOW()
     ORDER BY idverificacion_registro DESC LIMIT 1`,
    [idUsuario],
  );
  return f[0] || null;
}

async function sumarIntento(idCodigo) {
  await pool.query(
    "UPDATE verificacion_registro SET intentos = intentos + 1 WHERE idverificacion_registro = ?",
    [idCodigo],
  );
}

async function marcarUsado(idCodigo) {
  await pool.query(
    "UPDATE verificacion_registro SET usado = 1 WHERE idverificacion_registro = ?",
    [idCodigo],
  );
}

async function bloquearRegistro(idUsuario) {
  await pool.query(
    "UPDATE usuario SET registro_bloqueado = 1 WHERE idusuario = ?",
    [idUsuario],
  );
}

async function usuarioEnUso(usuario, idExcluir) {
  const [f] = await pool.query(
    "SELECT 1 FROM usuario WHERE usuario = ? AND idusuario <> ? LIMIT 1",
    [usuario, idExcluir],
  );
  return f.length > 0;
}

async function activarCuenta(idUsuario, usuario, hash, celular) {
  const [r] = await pool.query(
    `UPDATE usuario
     SET usuario = ?, contrasena_hash = ?, celular = ?, estado = 'activo'
     WHERE idusuario = ? AND estado = 'pendiente' AND registro_bloqueado = 0`,
    [usuario, hash, celular, idUsuario],
  );
  return r.affectedRows === 1;
}

module.exports = {
  buscarPorDocumento,
  segundosDesdeUltimoCodigo,
  invalidarCodigos,
  crearCodigo,
  codigoVigente,
  sumarIntento,
  marcarUsado,
  bloquearRegistro,
  usuarioEnUso,
  activarCuenta,
};
