const express = require("express");
const rateLimit = require("express-rate-limit");
const { autenticar } = require("../middleware/autenticar");
const authController = require("../controllers/auth.controller");

const router = express.Router();

const limitadorLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: "Demasiados intentos. Intenta más tarde." },
});

router.post("/login", limitadorLogin, authController.login);
router.get("/sesion", autenticar, authController.sesion);
router.post("/logout", authController.logout);

module.exports = router;
