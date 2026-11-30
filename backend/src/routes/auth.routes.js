const express = require("express");
const crypto = require("crypto");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { pool } = require("../config/db");
const {
  autenticar,
  opcionesCookie,
  DURACION_MS,
} = require("../middleware/autenticar");

const router = express.Router();

const PERFILES = ["administrador", "recepcionista", "tecnico"];
const MAX_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;
const MENSAJE_ERROR = "Usuario, contraseña o perfil incorrectos.";

const hashFalso = argon2.hash(crypto.randomBytes(16).toString("hex"), {
  type: argon2.argon2id,
});

const limitadorLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: "Demasiados intentos. Intenta más tarde." },
});

router.post("/login", limitadorLogin, async (req, res, next) => {
  try {
    const { usuario, contrasena, perfil } = req.body ?? {};
    if (
      typeof usuario !== "string" ||
      typeof contrasena !== "string" ||
      typeof perfil !== "string" ||
      usuario.trim().length < 1 ||
      usuario.length > 50 ||
      contrasena.length < 1 ||
      contrasena.length > 256 ||
      !PERFILES.includes(perfil)
    ) {
      return res.status(400).json({ mensaje: MENSAJE_ERROR });
    }

    const identificador = usuario.trim();
    const [filas] = await pool.query(
      `SELECT idusuario, nombres, apellidos, correo, rol, estado, contrasena_hash,
              intentos_fallidos, ultimo_inicio,
              (bloqueado_hasta IS NOT NULL AND bloqueado_hasta > NOW()) AS bloqueada
       FROM usuario WHERE usuario = ? OR documento = ? LIMIT 2`,
      [identificador, identificador],
    );

    const cuenta = filas.length === 1 ? filas[0] : null;
    const hash = cuenta?.contrasena_hash ?? (await hashFalso);
    const claveCorrecta = await argon2
      .verify(hash, contrasena)
      .catch(() => false);

    const disponible =
      cuenta && cuenta.estado === "activo" && !cuenta.bloqueada;
    const valida = disponible && claveCorrecta && cuenta.rol === perfil;

    if (!valida) {
      if (disponible) {
        const nuevos = cuenta.intentos_fallidos + 1;
        if (nuevos >= MAX_INTENTOS) {
          await pool.query(
            `UPDATE usuario SET intentos_fallidos = 0,
             bloqueado_hasta = DATE_ADD(NOW(), INTERVAL ? MINUTE) WHERE idusuario = ?`,
            [MINUTOS_BLOQUEO, cuenta.idusuario],
          );
        } else {
          await pool.query(
            "UPDATE usuario SET intentos_fallidos = ? WHERE idusuario = ?",
            [nuevos, cuenta.idusuario],
          );
        }
      }
      return res.status(401).json({ mensaje: MENSAJE_ERROR });
    }

    await pool.query(
      `UPDATE usuario SET intentos_fallidos = 0, bloqueado_hasta = NULL,
       ultimo_inicio = NOW() WHERE idusuario = ?`,
      [cuenta.idusuario],
    );

    const token = jwt.sign({ rol: cuenta.rol }, process.env.JWT_SECRET, {
      subject: String(cuenta.idusuario),
      algorithm: "HS256",
      expiresIn: "8h",
    });
    res.cookie("token", token, { ...opcionesCookie, maxAge: DURACION_MS });

    res.json({
      usuario: {
        nombres: cuenta.nombres,
        apellidos: cuenta.apellidos,
        correo: cuenta.correo,
        rol: cuenta.rol,
        ultimoInicio: cuenta.ultimo_inicio,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/sesion", autenticar, (req, res) => {
  const u = req.usuario;
  res.json({
    usuario: {
      nombres: u.nombres,
      apellidos: u.apellidos,
      correo: u.correo,
      rol: u.rol,
      ultimoInicio: u.ultimo_inicio,
    },
  });
});

router.post("/logout", (req, res) => {
  res.clearCookie("token", opcionesCookie);
  res.status(204).end();
});

module.exports = router;
