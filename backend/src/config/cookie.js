const DURACION_MS = 8 * 60 * 60 * 1000;

const opcionesCookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

module.exports = { DURACION_MS, opcionesCookie };
