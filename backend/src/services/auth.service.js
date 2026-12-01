const crypto = require("crypto");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const usuarioRepository = require("../repositories/usuario.repository");

const PERFILES = ["administrador", "recepcionista", "tecnico"];
const MAX_INTENTOS = 5;
const MINUTOS_BLOQUEO = 15;
const MENSAJE_ERROR = "Usuario, contraseña o perfil incorrectos.";

const hashFalso = argon2.hash(crypto.randomBytes(16).toString("hex"), {
  type: argon2.argon2id,
});

function presentarUsuario(fila) {
  return {
    id: fila.idusuario,
    nombres: fila.nombres,
    apellidos: fila.apellidos,
    correo: fila.correo,
    rol: fila.rol,
    ultimoInicio: fila.ultimo_inicio,
  };
}

async function registrarFallo(cuenta) {
  const intentos = cuenta.intentos_fallidos + 1;
  if (intentos >= MAX_INTENTOS) {
    await usuarioRepository.bloquearCuenta(cuenta.idusuario, MINUTOS_BLOQUEO);
  } else {
    await usuarioRepository.guardarIntentosFallidos(cuenta.idusuario, intentos);
  }
}

async function iniciarSesion({ usuario, contrasena, perfil }) {
  const filas = await usuarioRepository.buscarPorIdentificador(usuario.trim());
  const cuenta = filas.length === 1 ? filas[0] : null;

  const hash = cuenta?.contrasena_hash ?? (await hashFalso);
  const claveCorrecta = await argon2
    .verify(hash, contrasena)
    .catch(() => false);

  const disponible =
    Boolean(cuenta) && cuenta.estado === "activo" && !cuenta.bloqueada;
  const valida = disponible && claveCorrecta && cuenta.rol === perfil;

  if (!valida) {
    if (disponible) await registrarFallo(cuenta);
    return { ok: false };
  }

  await usuarioRepository.registrarInicioExitoso(cuenta.idusuario);

  const token = jwt.sign({ rol: cuenta.rol }, process.env.JWT_SECRET, {
    subject: String(cuenta.idusuario),
    algorithm: "HS256",
    expiresIn: "8h",
  });

  return { ok: true, token, usuario: presentarUsuario(cuenta) };
}

async function validarToken(token) {
  if (!token) return null;
  let datos;
  try {
    datos = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    return null;
  }
  const fila = await usuarioRepository.buscarActivoPorId(datos.sub);
  return fila ? presentarUsuario(fila) : null;
}

module.exports = { PERFILES, MENSAJE_ERROR, iniciarSesion, validarToken };
