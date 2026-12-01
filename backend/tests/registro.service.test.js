process.env.JWT_SECRET = "secreto-de-prueba";

const crypto = require("crypto");
const jwt = require("jsonwebtoken");

jest.mock("../src/repositories/registro.repository", () => ({
  buscarPorDocumento: jest.fn(),
  segundosDesdeUltimoCodigo: jest.fn(),
  invalidarCodigos: jest.fn(),
  crearCodigo: jest.fn(),
  codigoVigente: jest.fn(),
  sumarIntento: jest.fn(),
  marcarUsado: jest.fn(),
  bloquearRegistro: jest.fn(),
  usuarioEnUso: jest.fn(),
  activarCuenta: jest.fn(),
}));

jest.mock("../src/config/mail", () => ({ enviarCodigo: jest.fn() }));

const repo = require("../src/repositories/registro.repository");
const { enviarCodigo } = require("../src/config/mail");
const registro = require("../src/services/registro.service");

let contadorIp = 0;
const nuevaIp = () => `10.0.0.${++contadorIp}`;
const sha = (codigo) =>
  crypto.createHash("sha256").update(codigo).digest("hex");

async function capturar(promesa) {
  try {
    await promesa;
  } catch (e) {
    return e;
  }
  throw new Error("Se esperaba un error y no ocurrió.");
}

const pendiente = (extra = {}) => ({
  idusuario: 1,
  usuario: "pendiente-123456",
  documento: "123456",
  nombres: "Diego",
  apellidos: "Turizo",
  celular: null,
  correo: "bromwmattews+DT@gmail.com",
  estado: "pendiente",
  registro_bloqueado: 0,
  ...extra,
});

const vigente = (extra = {}) => ({
  idverificacion_registro: 10,
  codigo_hash: sha("123456"),
  intentos: 0,
  ...extra,
});

beforeEach(() => {
  jest.resetAllMocks();
});

describe("solicitarCodigo", () => {
  test("rechaza una cédula con formato inválido", async () => {
    const e = await capturar(registro.solicitarCodigo("abc", nuevaIp()));

    expect(e.estado).toBe(400);
    expect(repo.buscarPorDocumento).not.toHaveBeenCalled();
  });

  test("rechaza una cédula no autorizada e indica los intentos restantes", async () => {
    repo.buscarPorDocumento.mockResolvedValue(null);

    const e = await capturar(registro.solicitarCodigo("123456", nuevaIp()));

    expect(e.estado).toBe(404);
    expect(e.message).toContain("Intentos restantes: 4");
  });

  test("rechaza una cédula que ya tiene cuenta activa", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente({ estado: "activo" }));

    const e = await capturar(registro.solicitarCodigo("123456", nuevaIp()));

    expect(e.estado).toBe(404);
    expect(enviarCodigo).not.toHaveBeenCalled();
  });

  test("rechaza un registro bloqueado por el administrador", async () => {
    repo.buscarPorDocumento.mockResolvedValue(
      pendiente({ registro_bloqueado: 1 }),
    );

    const e = await capturar(registro.solicitarCodigo("123456", nuevaIp()));

    expect(e.estado).toBe(423);
    expect(enviarCodigo).not.toHaveBeenCalled();
  });

  test("exige esperar 60 segundos antes de pedir otro código", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente());
    repo.segundosDesdeUltimoCodigo.mockResolvedValue(30);

    const e = await capturar(registro.solicitarCodigo("123456", nuevaIp()));

    expect(e.estado).toBe(429);
    expect(repo.crearCodigo).not.toHaveBeenCalled();
  });

  test("guarda solo el hash del código, lo envía al correo y enmascara el correo", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente());
    repo.segundosDesdeUltimoCodigo.mockResolvedValue(null);
    repo.crearCodigo.mockResolvedValue(10);
    enviarCodigo.mockResolvedValue();

    const r = await registro.solicitarCodigo(" 123456 ", nuevaIp());

    const [correo, codigo] = enviarCodigo.mock.calls[0];
    expect(correo).toBe("bromwmattews+DT@gmail.com");
    expect(codigo).toMatch(/^\d{6}$/);
    expect(repo.invalidarCodigos).toHaveBeenCalledWith(1);
    expect(repo.crearCodigo).toHaveBeenCalledWith(1, sha(codigo));
    expect(r.correo).toBe("br***@gmail.com");
  });

  test("anula el código si el correo no se pudo enviar", async () => {
    const espia = jest.spyOn(console, "error").mockImplementation(() => {});
    repo.buscarPorDocumento.mockResolvedValue(pendiente());
    repo.segundosDesdeUltimoCodigo.mockResolvedValue(null);
    repo.crearCodigo.mockResolvedValue(10);
    enviarCodigo.mockRejectedValue(new Error("fallo de correo"));

    const e = await capturar(registro.solicitarCodigo("123456", nuevaIp()));
    espia.mockRestore();

    expect(e.estado).toBe(502);
    expect(repo.marcarUsado).toHaveBeenCalledWith(10);
  });

  test("bloquea la IP 15 minutos tras 5 cédulas no autorizadas", async () => {
    const ip = nuevaIp();
    repo.buscarPorDocumento.mockResolvedValue(null);

    for (let i = 0; i < 5; i++) {
      const e = await capturar(registro.solicitarCodigo("123456", ip));
      expect(e.estado).toBe(404);
    }
    const bloqueada = await capturar(registro.solicitarCodigo("123456", ip));

    expect(bloqueada.estado).toBe(429);
    expect(repo.buscarPorDocumento).toHaveBeenCalledTimes(5);
  });
});

describe("verificarCodigo", () => {
  test("rechaza una cédula sin registro pendiente", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente({ estado: "activo" }));

    const e = await capturar(registro.verificarCodigo("123456", "123456"));

    expect(e.estado).toBe(400);
    expect(e.message).toBe("Solicitud no válida.");
  });

  test("rechaza un registro bloqueado", async () => {
    repo.buscarPorDocumento.mockResolvedValue(
      pendiente({ registro_bloqueado: 1 }),
    );

    const e = await capturar(registro.verificarCodigo("123456", "123456"));

    expect(e.estado).toBe(423);
  });

  test("rechaza un código que no tiene 6 números", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente());

    const e = await capturar(registro.verificarCodigo("123456", "12ab"));

    expect(e.estado).toBe(400);
    expect(repo.codigoVigente).not.toHaveBeenCalled();
  });

  test("rechaza cuando no hay un código vigente", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente());
    repo.codigoVigente.mockResolvedValue(null);

    const e = await capturar(registro.verificarCodigo("123456", "123456"));

    expect(e.estado).toBe(400);
    expect(e.message).toContain("venció");
  });

  test("un código incorrecto suma un intento e indica cuántos quedan", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente());
    repo.codigoVigente.mockResolvedValue(vigente());

    const e = await capturar(registro.verificarCodigo("123456", "654321"));

    expect(e.estado).toBe(400);
    expect(e.message).toContain("Te quedan 2 intento(s)");
    expect(repo.sumarIntento).toHaveBeenCalledWith(10);
    expect(repo.bloquearRegistro).not.toHaveBeenCalled();
  });

  test("el tercer código incorrecto bloquea el registro", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente());
    repo.codigoVigente.mockResolvedValue(vigente({ intentos: 2 }));

    const e = await capturar(registro.verificarCodigo("123456", "654321"));

    expect(e.estado).toBe(423);
    expect(repo.bloquearRegistro).toHaveBeenCalledWith(1);
    expect(repo.marcarUsado).toHaveBeenCalledWith(10);
  });

  test("un código correcto devuelve el token de registro y los datos del empleado", async () => {
    repo.buscarPorDocumento.mockResolvedValue(pendiente());
    repo.codigoVigente.mockResolvedValue(vigente());

    const r = await registro.verificarCodigo("123456", " 123456 ");

    const payload = jwt.verify(r.token, process.env.JWT_SECRET);
    expect(payload.proposito).toBe("registro");
    expect(payload.id).toBe(1);
    expect(r.datos).toEqual({
      documento: "123456",
      nombreCompleto: "Diego Turizo",
      correo: "bromwmattews+DT@gmail.com",
      celular: null,
    });
    expect(repo.marcarUsado).toHaveBeenCalledWith(10);
  });
});

describe("completarRegistro", () => {
  const firmar = (
    payload = { proposito: "registro", id: 1 },
    opciones = { expiresIn: "10m" },
  ) =>
    jwt.sign(payload, process.env.JWT_SECRET, {
      algorithm: "HS256",
      ...opciones,
    });

  const datos = (extra = {}) => ({
    token: firmar(),
    usuario: "diego.t",
    celular: "+573001234567",
    contrasena: "Clave1234",
    ...extra,
  });

  test.each([
    ["un token falso", "token-falso"],
    ["un token con otro propósito", firmar({ proposito: "otro", id: 1 })],
    [
      "un token vencido",
      firmar({ proposito: "registro", id: 1 }, { expiresIn: -10 }),
    ],
  ])("rechaza %s", async (_nombre, token) => {
    const e = await capturar(registro.completarRegistro(datos({ token })));

    expect(e.estado).toBe(401);
    expect(repo.activarCuenta).not.toHaveBeenCalled();
  });

  test.each([["pendiente-1"], ["12345"], ["ab"], ["a b"]])(
    "rechaza el usuario inválido «%s»",
    async (usuario) => {
      const e = await capturar(registro.completarRegistro(datos({ usuario })));

      expect(e.estado).toBe(400);
      expect(e.campo).toBe("usuario-registro");
      expect(repo.usuarioEnUso).not.toHaveBeenCalled();
    },
  );

  test("rechaza un celular inválido", async () => {
    const e = await capturar(
      registro.completarRegistro(datos({ celular: "123" })),
    );

    expect(e.estado).toBe(400);
    expect(e.campo).toBe("celular-registro");
  });

  test("rechaza una contraseña sin mayúscula, minúscula y número", async () => {
    const e = await capturar(
      registro.completarRegistro(datos({ contrasena: "clavesola" })),
    );

    expect(e.estado).toBe(400);
    expect(e.campo).toBe("contrasena-registro");
  });

  test("rechaza un usuario que ya está en uso", async () => {
    repo.usuarioEnUso.mockResolvedValue(true);

    const e = await capturar(registro.completarRegistro(datos()));

    expect(e.estado).toBe(409);
    expect(e.campo).toBe("usuario-registro");
    expect(repo.activarCuenta).not.toHaveBeenCalled();
  });

  test("traduce un duplicado de la base de datos en un error 409", async () => {
    repo.usuarioEnUso.mockResolvedValue(false);
    repo.activarCuenta.mockRejectedValue(
      Object.assign(new Error("dup"), { code: "ER_DUP_ENTRY" }),
    );

    const e = await capturar(registro.completarRegistro(datos()));

    expect(e.estado).toBe(409);
    expect(e.campo).toBe("usuario-registro");
  });

  test("rechaza cuando la cuenta ya fue creada o no está disponible", async () => {
    repo.usuarioEnUso.mockResolvedValue(false);
    repo.activarCuenta.mockResolvedValue(false);

    const e = await capturar(registro.completarRegistro(datos()));

    expect(e.estado).toBe(409);
  });

  test("activa la cuenta guardando la contraseña con hash Argon2", async () => {
    repo.usuarioEnUso.mockResolvedValue(false);
    repo.activarCuenta.mockResolvedValue(true);

    const r = await registro.completarRegistro(datos());

    expect(r.mensaje).toContain("Cuenta creada");
    expect(repo.usuarioEnUso).toHaveBeenCalledWith("diego.t", 1);
    const [id, usuario, hash, celular] = repo.activarCuenta.mock.calls[0];
    expect(id).toBe(1);
    expect(usuario).toBe("diego.t");
    expect(celular).toBe("+573001234567");
    expect(hash).toMatch(/^\$argon2/);
    expect(hash).not.toContain("Clave1234");
  });
});
