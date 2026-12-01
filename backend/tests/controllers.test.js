jest.mock("../src/services/empleado.service", () => ({
  listar: jest.fn(),
  crear: jest.fn(),
  actualizar: jest.fn(),
  cambiarEstado: jest.fn(),
  desbloquearRegistro: jest.fn(),
}));

jest.mock("../src/services/registro.service", () => ({
  solicitarCodigo: jest.fn(),
  verificarCodigo: jest.fn(),
  completarRegistro: jest.fn(),
}));

jest.mock("../src/services/auth.service", () => ({
  PERFILES: ["administrador", "recepcionista", "tecnico"],
  MENSAJE_ERROR: "Credenciales incorrectas.",
  iniciarSesion: jest.fn(),
}));

jest.mock("../src/config/cookie", () => ({
  DURACION_MS: 1000,
  opcionesCookie: { httpOnly: true },
}));

const empleadoService = require("../src/services/empleado.service");
const registroService = require("../src/services/registro.service");
const authService = require("../src/services/auth.service");
const empleadoCtrl = require("../src/controllers/empleado.controller");
const registroCtrl = require("../src/controllers/registro.controller");
const authCtrl = require("../src/controllers/auth.controller");

const crearRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);
  res.end = jest.fn().mockReturnValue(res);
  return res;
};

const errorHttp = (estado, mensaje, extra = {}) =>
  Object.assign(new Error(mensaje), { estado, ...extra });

beforeEach(() => {
  jest.resetAllMocks();
});

describe("empleado.controller", () => {
  test("listar responde con los empleados", async () => {
    empleadoService.listar.mockResolvedValue([{ idusuario: 1 }]);
    const res = crearRes();

    await empleadoCtrl.listar({}, res, jest.fn());

    expect(res.json).toHaveBeenCalledWith([{ idusuario: 1 }]);
  });

  test("un error con estado se responde con ese código y mensaje", async () => {
    empleadoService.listar.mockRejectedValue(errorHttp(404, "No existe"));
    const res = crearRes();
    const next = jest.fn();

    await empleadoCtrl.listar({}, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ mensaje: "No existe" });
    expect(next).not.toHaveBeenCalled();
  });

  test("un error sin estado pasa al manejador de errores", async () => {
    const fallo = new Error("fallo inesperado");
    empleadoService.listar.mockRejectedValue(fallo);
    const res = crearRes();
    const next = jest.fn();

    await empleadoCtrl.listar({}, res, next);

    expect(next).toHaveBeenCalledWith(fallo);
    expect(res.status).not.toHaveBeenCalled();
  });

  test("crear responde 201 con el empleado creado", async () => {
    empleadoService.crear.mockResolvedValue({ idusuario: 5 });
    const req = { body: { documento: "123456" } };
    const res = crearRes();

    await empleadoCtrl.crear(req, res, jest.fn());

    expect(empleadoService.crear).toHaveBeenCalledWith({ documento: "123456" });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ idusuario: 5 });
  });

  test("actualizar convierte el id de la ruta a número", async () => {
    empleadoService.actualizar.mockResolvedValue({ idusuario: 3 });
    const req = { params: { id: "3" }, body: { nombres: "Ana" } };
    const res = crearRes();

    await empleadoCtrl.actualizar(req, res, jest.fn());

    expect(empleadoService.actualizar).toHaveBeenCalledWith(3, {
      nombres: "Ana",
    });
    expect(res.json).toHaveBeenCalledWith({ idusuario: 3 });
  });

  test("cambiarEstado toma el solicitante de la sesión, no del cuerpo", async () => {
    empleadoService.cambiarEstado.mockResolvedValue({ idusuario: 2 });
    const req = {
      params: { id: "2" },
      body: { activo: false },
      usuario: { id: 1 },
    };

    await empleadoCtrl.cambiarEstado(req, crearRes(), jest.fn());

    expect(empleadoService.cambiarEstado).toHaveBeenCalledWith(2, false, 1);
  });

  test("cambiarEstado usa idusuario cuando la sesión no trae id", async () => {
    empleadoService.cambiarEstado.mockResolvedValue({});
    const req = {
      params: { id: "2" },
      body: { activo: true },
      usuario: { idusuario: 9 },
    };

    await empleadoCtrl.cambiarEstado(req, crearRes(), jest.fn());

    expect(empleadoService.cambiarEstado).toHaveBeenCalledWith(2, true, 9);
  });

  test("cambiarEstado sin cuerpo envía activo indefinido", async () => {
    empleadoService.cambiarEstado.mockRejectedValue(
      errorHttp(400, "Indica activo"),
    );
    const req = { params: { id: "2" }, usuario: { id: 1 } };
    const res = crearRes();

    await empleadoCtrl.cambiarEstado(req, res, jest.fn());

    expect(empleadoService.cambiarEstado).toHaveBeenCalledWith(2, undefined, 1);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test("desbloquearRegistro convierte el id y responde el empleado", async () => {
    empleadoService.desbloquearRegistro.mockResolvedValue({ idusuario: 4 });
    const res = crearRes();

    await empleadoCtrl.desbloquearRegistro(
      { params: { id: "4" } },
      res,
      jest.fn(),
    );

    expect(empleadoService.desbloquearRegistro).toHaveBeenCalledWith(4);
    expect(res.json).toHaveBeenCalledWith({ idusuario: 4 });
  });
});

describe("registro.controller", () => {
  test("solicitarCodigo envía la cédula y la IP", async () => {
    registroService.solicitarCodigo.mockResolvedValue({ ok: true });
    const res = crearRes();

    await registroCtrl.solicitarCodigo(
      { body: { documento: "123456" }, ip: "10.0.0.1" },
      res,
      jest.fn(),
    );

    expect(registroService.solicitarCodigo).toHaveBeenCalledWith(
      "123456",
      "10.0.0.1",
    );
    expect(res.json).toHaveBeenCalledWith({ ok: true });
  });

  test("solicitarCodigo sin cuerpo envía la cédula indefinida", async () => {
    registroService.solicitarCodigo.mockResolvedValue({});

    await registroCtrl.solicitarCodigo(
      { ip: "10.0.0.1" },
      crearRes(),
      jest.fn(),
    );

    expect(registroService.solicitarCodigo).toHaveBeenCalledWith(
      undefined,
      "10.0.0.1",
    );
  });

  test("un error con estado incluye el mensaje y el campo", async () => {
    registroService.solicitarCodigo.mockRejectedValue(
      errorHttp(400, "Cédula inválida", { campo: "documento" }),
    );
    const res = crearRes();

    await registroCtrl.solicitarCodigo({ body: {}, ip: "1" }, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      mensaje: "Cédula inválida",
      campo: "documento",
    });
  });

  test("verificarCodigo envía cédula y código", async () => {
    registroService.verificarCodigo.mockResolvedValue({ token: "t" });
    const res = crearRes();

    await registroCtrl.verificarCodigo(
      { body: { documento: "123456", codigo: "654321" } },
      res,
      jest.fn(),
    );

    expect(registroService.verificarCodigo).toHaveBeenCalledWith(
      "123456",
      "654321",
    );
    expect(res.json).toHaveBeenCalledWith({ token: "t" });
  });

  test("completar responde 201", async () => {
    registroService.completarRegistro.mockResolvedValue({ ok: true });
    const res = crearRes();

    await registroCtrl.completar(
      { body: { usuario: "diego" } },
      res,
      jest.fn(),
    );

    expect(registroService.completarRegistro).toHaveBeenCalledWith({
      usuario: "diego",
    });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test("completar sin cuerpo envía un objeto vacío", async () => {
    registroService.completarRegistro.mockResolvedValue({});

    await registroCtrl.completar({}, crearRes(), jest.fn());

    expect(registroService.completarRegistro).toHaveBeenCalledWith({});
  });

  test("un error sin estado pasa al manejador de errores", async () => {
    const fallo = new Error("fallo inesperado");
    registroService.verificarCodigo.mockRejectedValue(fallo);
    const next = jest.fn();

    await registroCtrl.verificarCodigo({ body: {} }, crearRes(), next);

    expect(next).toHaveBeenCalledWith(fallo);
  });
});

describe("auth.controller", () => {
  const cuerpoValido = {
    usuario: "diego",
    contrasena: "Clave123",
    perfil: "tecnico",
  };

  test.each([
    ["sin cuerpo", undefined],
    ["usuario vacío", { ...cuerpoValido, usuario: "   " }],
    [
      "usuario de más de 50 caracteres",
      { ...cuerpoValido, usuario: "a".repeat(51) },
    ],
    ["contraseña que no es texto", { ...cuerpoValido, contrasena: 12345678 }],
    ["perfil desconocido", { ...cuerpoValido, perfil: "otro" }],
  ])("login responde 400 con %s", async (_n, body) => {
    const res = crearRes();

    await authCtrl.login({ body }, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(authService.iniciarSesion).not.toHaveBeenCalled();
  });

  test("login responde 401 con el mensaje genérico si las credenciales fallan", async () => {
    authService.iniciarSesion.mockResolvedValue({ ok: false });
    const res = crearRes();

    await authCtrl.login({ body: cuerpoValido }, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      mensaje: "Credenciales incorrectas.",
    });
    expect(res.cookie).not.toHaveBeenCalled();
  });

  test("login guarda el token en la cookie y no devuelve el id", async () => {
    authService.iniciarSesion.mockResolvedValue({
      ok: true,
      token: "tok",
      usuario: { id: 1, nombres: "Diego", rol: "tecnico" },
    });
    const res = crearRes();

    await authCtrl.login({ body: cuerpoValido }, res, jest.fn());

    expect(res.cookie).toHaveBeenCalledWith("token", "tok", {
      httpOnly: true,
      maxAge: 1000,
    });
    expect(res.json).toHaveBeenCalledWith({
      usuario: { nombres: "Diego", rol: "tecnico" },
    });
  });

  test("login pasa un error inesperado al manejador de errores", async () => {
    const fallo = new Error("fallo de base de datos");
    authService.iniciarSesion.mockRejectedValue(fallo);
    const next = jest.fn();

    await authCtrl.login({ body: cuerpoValido }, crearRes(), next);

    expect(next).toHaveBeenCalledWith(fallo);
  });

  test("sesion devuelve el usuario sin su id", () => {
    const res = crearRes();

    authCtrl.sesion({ usuario: { id: 1, nombres: "Diego" } }, res);

    expect(res.json).toHaveBeenCalledWith({ usuario: { nombres: "Diego" } });
  });

  test("logout borra la cookie y responde 204", () => {
    const res = crearRes();

    authCtrl.logout({}, res);

    expect(res.clearCookie).toHaveBeenCalledWith("token", { httpOnly: true });
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.end).toHaveBeenCalled();
  });
});

describe("errores en las demás acciones", () => {
  test.each([
    ["empleado crear", empleadoService.crear, empleadoCtrl.crear, { body: {} }],
    [
      "empleado actualizar",
      empleadoService.actualizar,
      empleadoCtrl.actualizar,
      { params: { id: "1" }, body: {} },
    ],
    [
      "empleado desbloquearRegistro",
      empleadoService.desbloquearRegistro,
      empleadoCtrl.desbloquearRegistro,
      { params: { id: "1" } },
    ],
    [
      "registro completar",
      registroService.completarRegistro,
      registroCtrl.completar,
      { body: {} },
    ],
  ])(
    "%s responde el error con su código",
    async (_n, metodoService, accion, req) => {
      metodoService.mockRejectedValue(errorHttp(409, "Conflicto"));
      const res = crearRes();

      await accion(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(409);
    },
  );
});
