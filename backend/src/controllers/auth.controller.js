const authService = require("../services/auth.service");
const { DURACION_MS, opcionesCookie } = require("../config/cookie");

function credencialesValidas({ usuario, contrasena, perfil } = {}) {
  return (
    typeof usuario === "string" &&
    typeof contrasena === "string" &&
    typeof perfil === "string" &&
    usuario.trim().length >= 1 &&
    usuario.length <= 50 &&
    contrasena.length >= 1 &&
    contrasena.length <= 256 &&
    authService.PERFILES.includes(perfil)
  );
}

async function login(req, res, next) {
  try {
    if (!credencialesValidas(req.body)) {
      return res.status(400).json({ mensaje: authService.MENSAJE_ERROR });
    }
    const resultado = await authService.iniciarSesion(req.body);
    if (!resultado.ok) {
      return res.status(401).json({ mensaje: authService.MENSAJE_ERROR });
    }
    res.cookie("token", resultado.token, {
      ...opcionesCookie,
      maxAge: DURACION_MS,
    });
    const { id, ...usuario } = resultado.usuario;
    res.json({ usuario });
  } catch (error) {
    next(error);
  }
}

function sesion(req, res) {
  const { id, ...usuario } = req.usuario;
  res.json({ usuario });
}

function logout(req, res) {
  res.clearCookie("token", opcionesCookie);
  res.status(204).end();
}

module.exports = { login, sesion, logout };
