const express = require("express");
const c = require("../controllers/registro.controller");

const router = express.Router();

router.post("/solicitar-codigo", c.solicitarCodigo);
router.post("/verificar-codigo", c.verificarCodigo);
router.post("/completar", c.completar);

module.exports = router;
