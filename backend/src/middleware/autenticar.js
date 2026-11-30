const authService = require("../services/auth.service");

async function autenticar(req, res, next) {
  try {
    const usuario = await authService.validarToken(req.cookies?.token);
    if (!usuario) return res.status(401).json({ mensaje: "Sesión no válida" });
    req.usuario = usuario;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { autenticar };
