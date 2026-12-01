const { pool } = require("../config/db");

async function buscarPorIdentificador(identificador) {
  const [filas] = await pool.query(
    `SELECT idusuario, nombres, apellidos, correo, rol, estado, contrasena_hash,
            intentos_fallidos, ultimo_inicio,
            (bloqueado_hasta IS NOT NULL AND bloqueado_hasta > NOW()) AS bloqueada
     FROM usuario WHERE usuario = ? OR documento = ? LIMIT 2`,
    [identificador, identificador],
  );
  return filas;
}

async function buscarActivoPorId(idusuario) {
  const [filas] = await pool.query(
    `SELECT idusuario, nombres, apellidos, correo, rol, ultimo_inicio
     FROM usuario WHERE idusuario = ? AND estado = 'activo' LIMIT 1`,
    [idusuario],
  );
  return filas[0] ?? null;
}

async function guardarIntentosFallidos(idusuario, intentos) {
  await pool.query(
    "UPDATE usuario SET intentos_fallidos = ? WHERE idusuario = ?",
    [intentos, idusuario],
  );
}

async function bloquearCuenta(idusuario, minutos) {
  await pool.query(
    `UPDATE usuario SET intentos_fallidos = 0,
     bloqueado_hasta = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE idusuario = ?`,
    [minutos, idusuario],
  );
}

async function registrarInicioExitoso(idusuario) {
  await pool.query(
    `UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL,
     ultimo_inicio = NOW() WHERE idusuario = ?`,
    [idusuario],
  );
}

module.exports = {
  buscarPorIdentificador,
  buscarActivoPorId,
  guardarIntentosFallidos,
  bloquearCuenta,
  registrarInicioExitoso,
};
