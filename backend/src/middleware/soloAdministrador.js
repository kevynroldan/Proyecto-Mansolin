function soloAdministrador(req, res, next) {
  if (req.usuario?.rol !== "administrador") {
    return res
      .status(403)
      .json({ mensaje: "No tienes permiso para esta acción." });
  }
  next();
}

module.exports = { soloAdministrador };
