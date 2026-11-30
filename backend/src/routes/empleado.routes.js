const express = require("express");
const { autenticar } = require("../middleware/autenticar");
const { soloAdministrador } = require("../middleware/soloAdministrador");
const c = require("../controllers/empleado.controller");

const router = express.Router();

router.use(autenticar, soloAdministrador);

router.get("/", c.listar);
router.post("/", c.crear);
router.put("/:id", c.actualizar);
router.patch("/:id/estado", c.cambiarEstado);
router.patch("/:id/desbloquear-registro", c.desbloquearRegistro);

module.exports = router;
