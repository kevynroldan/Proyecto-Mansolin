const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const argon2 = require("argon2");
const repo = require("../repositories/registro.repository");
const { enviarCodigo } = require("../config/mail");

const MAX_FALLOS_CEDULA = 5;
const BLOQUEO_VENTANA_MS = 15 * 60 * 1000;
const MAX_INTENTOS_CODIGO = 3;
const ESPERA_REENVIO_SEG = 60;
const MSG_BLOQUEO =
  "Registro bloqueado por seguridad. Comunícate con el administrador.";
const fallosPorIp = new Map();

function error(estado, mensaje, campo) {
  const e = new Error(mensaje);
  e.estado = estado;
  e.campo = campo;
  return e;
}

function hashCodigo(codigo) {
  return crypto.createHash("sha256").update(codigo).digest("hex");
}

function enmascarar(correo) {
  const [nombre, dominio] = correo.split("@");
  return `${nombre.slice(0, 2)}***@${dominio}`;
}

function revisarVentana(ip) {
  const r = fallosPorIp.get(ip);
  if (!r || !r.hasta) return;
  if (r.hasta > Date.now())
    throw error(429, "Demasiados intentos. Intenta de nuevo en 15 minutos.");
  fallosPorIp.delete(ip);
}

function registrarFallo(ip) {
  const r = fallosPorIp.get(ip) || { fallos: 0, hasta: 0 };
  r.fallos += 1;
  if (r.fallos >= MAX_FALLOS_CEDULA) r.hasta = Date.now() + BLOQUEO_VENTANA_MS;
  fallosPorIp.set(ip, r);
  return MAX_FALLOS_CEDULA - r.fallos;
}

function limpiarDocumento(documento) {
  const d = typeof documento === "string" ? documento.trim() : "";
  if (!/^\d{5,20}$/.test(d))
    throw error(400, "La cédula debe tener entre 5 y 20 números.");
  return d;
}

async function solicitarCodigo(documento, ip) {
  revisarVentana(ip);
  const doc = limpiarDocumento(documento);
  const u = await repo.buscarPorDocumento(doc);

  if (!u || u.estado !== "pendiente") {
    const restantes = registrarFallo(ip);
    throw error(
      404,
      restantes > 0
        ? `La cédula no está autorizada para registrarse o ya tiene cuenta. Intentos restantes: ${restantes}.`
        : "Demasiados intentos. Intenta de nuevo en 15 minutos.",
    );
  }
  if (u.registro_bloqueado) throw error(423, MSG_BLOQUEO);

  const seg = await repo.segundosDesdeUltimoCodigo(u.idusuario);
  if (seg !== null && seg < ESPERA_REENVIO_SEG)
    throw error(429, "Espera un minuto antes de pedir otro código.");

  const codigo = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  await repo.invalidarCodigos(u.idusuario);
  const idCodigo = await repo.crearCodigo(u.idusuario, hashCodigo(codigo));

  try {
    await enviarCodigo(u.correo, codigo);
  } catch (e) {
    console.error("Fallo al enviar correo:", e.code || e.name);
    await repo.marcarUsado(idCodigo);
    throw error(502, "No se pudo enviar el correo. Intenta más tarde.");
  }

  fallosPorIp.delete(ip);
  return {
    mensaje: "Te enviamos un código al correo registrado. Vence en 5 minutos.",
    correo: enmascarar(u.correo),
  };
}

async function verificarCodigo(documento, codigo) {
  const doc = limpiarDocumento(documento);
  const u = await repo.buscarPorDocumento(doc);
  if (!u || u.estado !== "pendiente") throw error(400, "Solicitud no válida.");
  if (u.registro_bloqueado) throw error(423, MSG_BLOQUEO);
  if (typeof codigo !== "string" || !/^\d{6}$/.test(codigo.trim()))
    throw error(400, "El código debe tener 6 números.");

  const c = await repo.codigoVigente(u.idusuario);
  if (!c) throw error(400, "El código venció o no existe. Solicita uno nuevo.");

  const coincide = crypto.timingSafeEqual(
    Buffer.from(hashCodigo(codigo.trim())),
    Buffer.from(c.codigo_hash),
  );

  if (!coincide) {
    const intentos = c.intentos + 1;
    await repo.sumarIntento(c.idverificacion_registro);
    if (intentos >= MAX_INTENTOS_CODIGO) {
      await repo.bloquearRegistro(u.idusuario);
      await repo.marcarUsado(c.idverificacion_registro);
      throw error(423, MSG_BLOQUEO);
    }
    throw error(
      400,
      `Código incorrecto. Te quedan ${MAX_INTENTOS_CODIGO - intentos} intento(s).`,
    );
  }

  await repo.marcarUsado(c.idverificacion_registro);
  const token = jwt.sign(
    { proposito: "registro", id: u.idusuario },
    process.env.JWT_SECRET,
    { algorithm: "HS256", expiresIn: "10m" },
  );
  return {
    token,
    datos: {
      documento: u.documento,
      nombreCompleto: `${u.nombres} ${u.apellidos}`,
      correo: u.correo,
      celular: u.celular,
    },
  };
}

async function completarRegistro({ token, usuario, celular, contrasena }) {
  let p;
  try {
    p = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    throw error(401, "La verificación venció. Empieza de nuevo.");
  }
  if (p.proposito !== "registro")
    throw error(401, "La verificación venció. Empieza de nuevo.");

  const nombre = typeof usuario === "string" ? usuario.trim() : "";
  if (
    !/^[A-Za-z0-9._-]{3,50}$/.test(nombre) ||
    !/[A-Za-z]/.test(nombre) ||
    nombre.toLowerCase().startsWith("pendiente-")
  )
    throw error(
      400,
      "Usuario inválido: usa de 3 a 50 caracteres entre letras, números, punto, guion y guion bajo, con al menos una letra.",
      "usuario-registro",
    );

  const cel = typeof celular === "string" ? celular.trim() : "";
  if (!/^\+?\d{7,20}$/.test(cel))
    throw error(400, "Celular inválido.", "celular-registro");

  const clave = typeof contrasena === "string" ? contrasena : "";
  if (
    clave.length < 8 ||
    clave.length > 128 ||
    !/[a-z]/.test(clave) ||
    !/[A-Z]/.test(clave) ||
    !/\d/.test(clave)
  )
    throw error(
      400,
      "La contraseña debe tener 8 caracteres o más, con mayúscula, minúscula y número.",
      "contrasena-registro",
    );

  if (await repo.usuarioEnUso(nombre, p.id))
    throw error(409, "Ese usuario ya está en uso.", "usuario-registro");

  const hash = await argon2.hash(clave);
  let ok;
  try {
    ok = await repo.activarCuenta(p.id, nombre, hash, cel);
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY")
      throw error(409, "Ese usuario ya está en uso.", "usuario-registro");
    throw e;
  }
  if (!ok) throw error(409, "La cuenta ya fue creada o no está disponible.");
  return { mensaje: "Cuenta creada. Ya puedes iniciar sesión." };
}

module.exports = { solicitarCodigo, verificarCodigo, completarRegistro };
