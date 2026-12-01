jest.mock("../src/repositories/empleado.repository", () => ({
  listar: jest.fn(),
  obtenerPorId: jest.fn(),
  buscarDuplicado: jest.fn(),
  crear: jest.fn(),
  actualizar: jest.fn(),
  desactivar: jest.fn(),
  reactivar: jest.fn(),
  desbloquearRegistro: jest.fn(),
}));

const repo = require("../src/repositories/empleado.repository");
const empleados = require("../src/services/empleado.service");

const datosValidos = (extra = {}) => ({
  documento: "123456",
  nombres: "Diego",
  apellidos: "Turizo",
  correo: "diego@correo.com",
  celular: "+573001234567",
  rol: "tecnico",
  ...extra,
});

const empleado = (extra = {}) => ({
  idusuario: 1,
  documento: "123456",
  nombres: "Diego",
  apellidos: "Turizo",
  estado: "pendiente",
  ...extra,
});

beforeEach(() => {
  jest.resetAllMocks();
});

describe("listar", () => {
  test("devuelve los empleados del repositorio", async () => {
    repo.listar.mockResolvedValue([empleado(), empleado({ idusuario: 2 })]);

    const r = await empleados.listar();

    expect(r).toHaveLength(2);
  });
});

describe("crear", () => {
  test("limpia los datos y crea el empleado con un usuario temporal", async () => {
    repo.buscarDuplicado.mockResolvedValue(null);
    repo.crear.mockResolvedValue(7);
    repo.obtenerPorId.mockResolvedValue(empleado({ idusuario: 7 }));

    const r = await empleados.crear({
      documento: " 123456 ",
      nombres: " Diego ",
      apellidos: " Turizo ",
      correo: " Diego@Correo.COM ",
      rol: "tecnico",
    });

    expect(repo.crear).toHaveBeenCalledWith({
      documento: "123456",
      nombres: "Diego",
      apellidos: "Turizo",
      celular: null,
      correo: "diego@correo.com",
      rol: "tecnico",
      usuario: "pendiente-123456",
    });
    expect(repo.obtenerPorId).toHaveBeenCalledWith(7);
    expect(r.idusuario).toBe(7);
  });

  test.each([
    ["una cédula muy corta", { documento: "12" }],
    ["nombres demasiado cortos", { nombres: "A" }],
    ["apellidos vacíos", { apellidos: "" }],
    ["un correo sin arroba", { correo: "sin-arroba" }],
    ["un celular con letras", { celular: "abc" }],
    ["un rol con mayúscula inicial", { rol: "Tecnico" }],
    ["un rol vacío", { rol: "" }],
  ])("rechaza %s", async (_nombre, cambio) => {
    await expect(empleados.crear(datosValidos(cambio))).rejects.toMatchObject({
      estado: 400,
    });

    expect(repo.buscarDuplicado).not.toHaveBeenCalled();
    expect(repo.crear).not.toHaveBeenCalled();
  });

  test("rechaza una cédula o correo que ya existen", async () => {
    repo.buscarDuplicado.mockResolvedValue({
      documento: "123456",
      correo: "diego@correo.com",
    });

    await expect(empleados.crear(datosValidos())).rejects.toMatchObject({
      estado: 409,
    });

    expect(repo.crear).not.toHaveBeenCalled();
  });
});

describe("actualizar", () => {
  test("rechaza un empleado que no existe", async () => {
    repo.obtenerPorId.mockResolvedValue(null);

    await expect(
      empleados.actualizar(99, datosValidos()),
    ).rejects.toMatchObject({ estado: 404 });

    expect(repo.actualizar).not.toHaveBeenCalled();
  });

  test("rechaza datos inválidos sin modificar nada", async () => {
    repo.obtenerPorId.mockResolvedValue(empleado());

    await expect(
      empleados.actualizar(1, datosValidos({ correo: "sin-arroba" })),
    ).rejects.toMatchObject({ estado: 400 });

    expect(repo.actualizar).not.toHaveBeenCalled();
  });

  test("rechaza una cédula o correo que pertenecen a otro empleado", async () => {
    repo.obtenerPorId.mockResolvedValue(empleado());
    repo.buscarDuplicado.mockResolvedValue({
      documento: "123456",
      correo: "otro@correo.com",
    });

    await expect(empleados.actualizar(1, datosValidos())).rejects.toMatchObject(
      { estado: 409 },
    );

    expect(repo.actualizar).not.toHaveBeenCalled();
  });

  test("actualiza excluyendo al propio empleado de la búsqueda de duplicados", async () => {
    repo.obtenerPorId.mockResolvedValue(empleado());
    repo.buscarDuplicado.mockResolvedValue(null);

    await empleados.actualizar(1, datosValidos({ nombres: "Diego Andrés" }));

    expect(repo.buscarDuplicado).toHaveBeenCalledWith(
      expect.objectContaining({
        documento: "123456",
        correo: "diego@correo.com",
      }),
      1,
    );
    expect(repo.actualizar).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ nombres: "Diego Andrés" }),
    );
  });
});

describe("cambiarEstado", () => {
  test("rechaza un empleado que no existe", async () => {
    repo.obtenerPorId.mockResolvedValue(null);

    await expect(empleados.cambiarEstado(99, false, 1)).rejects.toMatchObject({
      estado: 404,
    });
  });

  test("desactiva a otro empleado", async () => {
    repo.obtenerPorId.mockResolvedValue(empleado({ idusuario: 2 }));

    await empleados.cambiarEstado(2, false, 1);

    expect(repo.desactivar).toHaveBeenCalledWith(2);
  });

  test("no permite desactivar la propia cuenta", async () => {
    repo.obtenerPorId.mockResolvedValue(empleado());

    await expect(empleados.cambiarEstado("1", false, 1)).rejects.toMatchObject({
      estado: 400,
    });

    expect(repo.desactivar).not.toHaveBeenCalled();
  });

  test("reactiva un empleado", async () => {
    repo.obtenerPorId.mockResolvedValue(
      empleado({ idusuario: 2, estado: "bloqueado" }),
    );

    await empleados.cambiarEstado(2, true, 1);

    expect(repo.reactivar).toHaveBeenCalledWith(2);
  });

  test("rechaza un valor que no es true ni false", async () => {
    repo.obtenerPorId.mockResolvedValue(empleado({ idusuario: 2 }));

    await expect(empleados.cambiarEstado(2, "si", 1)).rejects.toMatchObject({
      estado: 400,
    });

    expect(repo.desactivar).not.toHaveBeenCalled();
    expect(repo.reactivar).not.toHaveBeenCalled();
  });
});

describe("desbloquearRegistro", () => {
  test("rechaza un empleado que no existe", async () => {
    repo.obtenerPorId.mockResolvedValue(null);

    await expect(empleados.desbloquearRegistro(99)).rejects.toMatchObject({
      estado: 404,
    });

    expect(repo.desbloquearRegistro).not.toHaveBeenCalled();
  });

  test("desbloquea el registro de un empleado existente", async () => {
    repo.obtenerPorId.mockResolvedValue(empleado());

    await empleados.desbloquearRegistro(1);

    expect(repo.desbloquearRegistro).toHaveBeenCalledWith(1);
  });
});
