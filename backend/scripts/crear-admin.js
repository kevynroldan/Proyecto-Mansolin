require("dotenv").config();
const readline = require("readline");
const argon2 = require("argon2");
const { pool } = require("../src/config/db");

const reglas = {
  usuario: /^[\p{L}\p{M}\p{N}._-]+$/u,
  documento: /^[0-9]+$/,
  nombre: /^\p{L}+(?: +\p{L}+)*$/u,
  celular: /^\+?[0-9]+$/,
  correo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

function preguntar(rl, texto) {
  return new Promise((resolver) =>
    rl.question(texto, (r) => resolver(r.trim())),
  );
}

function pedirOculto(texto) {
  return new Promise((resolver) => {
    const entrada = process.stdin;
    process.stdout.write(texto);
    entrada.setRawMode(true);
    entrada.resume();
    entrada.setEncoding("utf8");
    let valor = "";

    const alRecibir = (bloque) => {
      for (const tecla of bloque) {
        if (tecla === "\u0003") {
          process.stdout.write("\n");
          process.exit(1);
        }
        if (tecla === "\r" || tecla === "\n") {
          entrada.setRawMode(false);
          entrada.pause();
          entrada.removeListener("data", alRecibir);
          process.stdout.write("\n");
          resolver(valor);
          return;
        }
        if (tecla === "\u007f" || tecla === "\b") {
          valor = valor.slice(0, -1);
        } else {
          valor += tecla;
        }
      }
    };

    entrada.on("data", alRecibir);
  });
}

function terminarConError(mensaje) {
  console.error(`\nError: ${mensaje}`);
  process.exit(1);
}

async function main() {
  if (!process.stdin.isTTY) {
    terminarConError("Ejecuta este script directamente en una terminal.");
  }

  const [existentes] = await pool.query(
    "SELECT COUNT(*) AS total FROM usuario WHERE rol = 'administrador'",
  );
  if (existentes[0].total > 0) {
    terminarConError(
      "Ya existe un administrador. Este script solo crea el primero.",
    );
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const usuario = await preguntar(rl, "Usuario (letras, números, . _ -): ");
  const documento = await preguntar(rl, "Cédula (solo números): ");
  const nombres = await preguntar(rl, "Nombres: ");
  const apellidos = await preguntar(rl, "Apellidos: ");
  const celular = await preguntar(
    rl,
    "Celular (opcional, puede iniciar con +): ",
  );
  const correo = await preguntar(rl, "Correo electrónico: ");
  rl.close();

  if (!reglas.usuario.test(usuario))
    terminarConError("Usuario con formato incorrecto.");
  if (!reglas.documento.test(documento))
    terminarConError("La cédula solo admite números.");
  if (!reglas.nombre.test(nombres))
    terminarConError("Nombres con formato incorrecto.");
  if (!reglas.nombre.test(apellidos))
    terminarConError("Apellidos con formato incorrecto.");
  if (celular !== "" && !reglas.celular.test(celular))
    terminarConError("Celular incorrecto.");
  if (!reglas.correo.test(correo))
    terminarConError("Correo con formato incorrecto.");

  const contrasena = await pedirOculto("Contraseña (15 a 128 caracteres): ");
  const repetida = await pedirOculto("Repite la contraseña: ");

  const longitud = Array.from(contrasena).length;
  if (longitud < 15 || longitud > 128) {
    terminarConError("La contraseña debe tener entre 15 y 128 caracteres.");
  }
  if (contrasena !== repetida)
    terminarConError("Las contraseñas no coinciden.");

  const hash = await argon2.hash(contrasena, { type: argon2.argon2id });

  try {
    await pool.query(
      `INSERT INTO usuario
        (usuario, documento, nombres, apellidos, celular, correo, contrasena_hash, rol, estado)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'administrador', 'activo')`,
      [
        usuario,
        documento,
        nombres,
        apellidos,
        celular || null,
        correo.toLowerCase(),
        hash,
      ],
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      terminarConError(
        "Ya existe un usuario con ese usuario, cédula o correo.",
      );
    }
    terminarConError(`No se pudo guardar (${error.code || error.name}).`);
  }

  console.log("\nAdministrador creado correctamente.");
  await pool.end();
}

main().catch((error) => terminarConError(error.code || error.name));
