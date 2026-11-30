require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { probarConexion } = require("./src/config/db");
const cookieParser = require("cookie-parser");
const rutasAuth = require("./src/routes/auth.routes");
const rutasEmpleado = require("./src/routes/empleado.routes");
const rutasRegistro = require("./src/routes/registro.routes");

const variablesRequeridas = [
  "PORT",
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_NAME",
  "JWT_SECRET",
  "FRONTEND_URL",
];
const faltantes = variablesRequeridas.filter((nombre) => !process.env[nombre]);
if (faltantes.length > 0) {
  console.error(`Faltan variables en .env: ${faltantes.join(", ")}`);
  process.exit(1);
}

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use("/api/auth", rutasAuth);
app.use("/api/empleados", rutasEmpleado);
app.use(
  "/api/registro",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
  }),
  rutasRegistro,
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.get("/api/salud", (req, res) => {
  res.json({ estado: "ok" });
});

app.use((req, res) => {
  res.status(404).json({ mensaje: "Recurso no encontrado" });
});

app.use((error, req, res, next) => {
  console.error("Error no controlado:", error.code || error.name);
  res.status(500).json({ mensaje: "Error interno del servidor" });
});

async function iniciar() {
  try {
    await probarConexion();
    app.listen(process.env.PORT, () => {
      console.log(`Servidor escuchando en el puerto ${process.env.PORT}`);
    });
  } catch (error) {
    console.error("No se pudo conectar a MySQL:", error.code || error.name);
    process.exit(1);
  }
}

iniciar();
