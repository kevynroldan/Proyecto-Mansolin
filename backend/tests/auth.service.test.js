process.env.JWT_SECRET = "secreto-de-prueba";

const argon2 = require("argon2");
const jwt = require("jsonwebtoken");

jest.mock("../src/repositories/usuario.repository", () => ({
  buscarPorIdentificador: jest.fn(),
  buscarActivoPorId: jest.fn(),
  guardarIntentosFallidos: jest.fn(),
  bloquearCuenta: jest.fn(),
  registrarInicioExitoso: jest.fn(),
}));

const repo = require("../src/repositories/usuario.repository");
const auth = require("../src/services/auth.service");

const CLAVE = "Clave1234";
let hash;

beforeAll(async () => {
  hash = await argon2.hash(CLAVE, { type: argon2.argon2id });
});

beforeEach(() => {
  jest.clearAllMocks();
});

const cuenta = (extra = {}) => ({
  idusuario: 1,
  nombres: "Ana",
  apellidos: "Prueba",
  correo: "ana@correo.com",
  rol: "tecnico",
  estado: "activo",
  contrasena_hash: hash,
  intentos_fallidos: 0,
  ultimo_inicio: null,
  bloqueada: 0,
  ...extra,
});

describe("iniciarSesion", () => {
  test("acepta cédula o usuario y devuelve un token", async () => {
    repo.buscarPorIdentificador.mockResolvedValue([cuenta()]);

    const r = await auth.iniciarSesion({
      usuario: " 1120739464 ",
      contrasena: CLAVE,
      perfil: "tecnico",
    });

    expect(r.ok).toBe(true);
    expect(repo.buscarPorIdentificador).toHaveBeenCalledWith("1120739464");
    expect(repo.registrarInicioExitoso).toHaveBeenCalledWith(1);
    expect(jwt.verify(r.token, process.env.JWT_SECRET).sub).toBe("1");
    expect(r.usuario).not.toHaveProperty("contrasena_hash");
  });

  test("rechaza una contraseña incorrecta y suma un intento fallido", async () => {
    repo.buscarPorIdentificador.mockResolvedValue([cuenta()]);

    const r = await auth.iniciarSesion({
      usuario: "ana",
      contrasena: "Otra1234",
      perfil: "tecnico",
    });

    expect(r.ok).toBe(false);
    expect(repo.guardarIntentosFallidos).toHaveBeenCalledWith(1, 1);
    expect(repo.registrarInicioExitoso).not.toHaveBeenCalled();
  });

  test("bloquea la cuenta 15 minutos en el quinto intento fallido", async () => {
    repo.buscarPorIdentificador.mockResolvedValue([
      cuenta({ intentos_fallidos: 4 }),
    ]);

    const r = await auth.iniciarSesion({
      usuario: "ana",
      contrasena: "Otra1234",
      perfil: "tecnico",
    });

    expect(r.ok).toBe(false);
    expect(repo.bloquearCuenta).toHaveBeenCalledWith(1, 15);
  });

  test("rechaza un perfil que no corresponde a la cuenta", async () => {
    repo.buscarPorIdentificador.mockResolvedValue([cuenta()]);

    const r = await auth.iniciarSesion({
      usuario: "ana",
      contrasena: CLAVE,
      perfil: "administrador",
    });

    expect(r.ok).toBe(false);
  });

  test("rechaza una cuenta bloqueada sin sumar intentos", async () => {
    repo.buscarPorIdentificador.mockResolvedValue([cuenta({ bloqueada: 1 })]);

    const r = await auth.iniciarSesion({
      usuario: "ana",
      contrasena: CLAVE,
      perfil: "tecnico",
    });

    expect(r.ok).toBe(false);
    expect(repo.guardarIntentosFallidos).not.toHaveBeenCalled();
    expect(repo.bloquearCuenta).not.toHaveBeenCalled();
  });

  test("rechaza una cuenta que no está activa", async () => {
    repo.buscarPorIdentificador.mockResolvedValue([
      cuenta({ estado: "pendiente" }),
    ]);

    const r = await auth.iniciarSesion({
      usuario: "ana",
      contrasena: CLAVE,
      perfil: "tecnico",
    });

    expect(r.ok).toBe(false);
    expect(repo.registrarInicioExitoso).not.toHaveBeenCalled();
  });

  test("rechaza un usuario que no existe", async () => {
    repo.buscarPorIdentificador.mockResolvedValue([]);

    const r = await auth.iniciarSesion({
      usuario: "nadie",
      contrasena: CLAVE,
      perfil: "tecnico",
    });

    expect(r.ok).toBe(false);
    expect(repo.guardarIntentosFallidos).not.toHaveBeenCalled();
  });

  test("rechaza un identificador que coincide con dos cuentas", async () => {
    repo.buscarPorIdentificador.mockResolvedValue([
      cuenta(),
      cuenta({ idusuario: 2 }),
    ]);

    const r = await auth.iniciarSesion({
      usuario: "1120739464",
      contrasena: CLAVE,
      perfil: "tecnico",
    });

    expect(r.ok).toBe(false);
    expect(repo.registrarInicioExitoso).not.toHaveBeenCalled();
  });
});

describe("validarToken", () => {
  const firmar = (opciones = {}) =>
    jwt.sign({ rol: "tecnico" }, process.env.JWT_SECRET, {
      subject: "1",
      algorithm: "HS256",
      expiresIn: "1h",
      ...opciones,
    });

  test("devuelve el usuario cuando el token es válido y la cuenta sigue activa", async () => {
    repo.buscarActivoPorId.mockResolvedValue(cuenta());

    const usuario = await auth.validarToken(firmar());

    expect(usuario.id).toBe(1);
    expect(repo.buscarActivoPorId).toHaveBeenCalledWith("1");
  });

  test("devuelve null sin token o con un token inválido", async () => {
    expect(await auth.validarToken(undefined)).toBeNull();
    expect(await auth.validarToken("token-falso")).toBeNull();
    expect(repo.buscarActivoPorId).not.toHaveBeenCalled();
  });

  test("devuelve null cuando la cuenta ya no está activa", async () => {
    repo.buscarActivoPorId.mockResolvedValue(null);

    expect(await auth.validarToken(firmar())).toBeNull();
  });
});
