jest.mock("../src/services/auth.service", () => ({
  validarToken: jest.fn(),
}));

const authService = require("../src/services/auth.service");
const { autenticar } = require("../src/middleware/autenticar");
const { soloAdministrador } = require("../src/middleware/soloAdministrador");

const crearRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe("autenticar", () => {
  test("lee el token de la cookie y guarda el usuario en la petición", async () => {
    const usuario = { idusuario: 1, rol: "administrador" };
    authService.validarToken.mockResolvedValue(usuario);
    const req = { cookies: { token: "abc" } };
    const res = crearRes();
    const next = jest.fn();

    await autenticar(req, res, next);

    expect(authService.validarToken).toHaveBeenCalledWith("abc");
    expect(req.usuario).toBe(usuario);
    expect(next).toHaveBeenCalledWith();
    expect(res.status).not.toHaveBeenCalled();
  });

  test("responde 401 cuando la sesión no es válida", async () => {
    authService.validarToken.mockResolvedValue(null);
    const req = { cookies: { token: "falso" } };
    const res = crearRes();
    const next = jest.fn();

    await autenticar(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ mensaje: "Sesión no válida" });
    expect(next).not.toHaveBeenCalled();
    expect(req.usuario).toBeUndefined();
  });

  test("responde 401 cuando la petición no trae cookies", async () => {
    authService.validarToken.mockResolvedValue(null);
    const req = {};
    const res = crearRes();
    const next = jest.fn();

    await autenticar(req, res, next);

    expect(authService.validarToken).toHaveBeenCalledWith(undefined);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("pasa el error inesperado al manejador de errores", async () => {
    const fallo = new Error("fallo de base de datos");
    authService.validarToken.mockRejectedValue(fallo);
    const res = crearRes();
    const next = jest.fn();

    await autenticar({ cookies: { token: "abc" } }, res, next);

    expect(next).toHaveBeenCalledWith(fallo);
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe("soloAdministrador", () => {
  test("deja pasar al administrador", () => {
    const res = crearRes();
    const next = jest.fn();

    soloAdministrador({ usuario: { rol: "administrador" } }, res, next);

    expect(next).toHaveBeenCalledWith();
    expect(res.status).not.toHaveBeenCalled();
  });

  test.each(["tecnico", "recepcionista"])("responde 403 al rol %s", (rol) => {
    const res = crearRes();
    const next = jest.fn();

    soloAdministrador({ usuario: { rol } }, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      mensaje: "No tienes permiso para esta acción.",
    });
    expect(next).not.toHaveBeenCalled();
  });

  test("responde 403 cuando no hay usuario en la petición", () => {
    const res = crearRes();
    const next = jest.fn();

    soloAdministrador({}, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
