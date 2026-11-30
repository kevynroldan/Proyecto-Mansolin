const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");

const DURACION_MS = 8 * 60 * 60 * 1000;

const opcionesCookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

async function autenticar(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ mensaje: "Sesión no válida" });

    const datos = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    const [filas] = await pool.query(
      `SELECT idusuario, nombres, apellidos, correo, rol, ultimo_inicio
       FROM usuario WHERE idusuario = ? AND estado = 'activo' LIMIT 1`,
      [datos.sub],
    );
    if (filas.length !== 1)
      return res.status(401).json({ mensaje: "Sesión no válida" });

    req.usuario = filas[0];
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({ mensaje: "Sesión no válida" });
    }
    next(error);
  }
}

module.exports = { autenticar, opcionesCookie, DURACION_MS };
