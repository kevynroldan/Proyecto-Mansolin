import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface UsuarioSesion {
  nombres: string;
  apellidos: string;
  correo: string;
  rol: string;
  ultimoInicio: string | null;
}

export interface ResultadoLogin {
  ok: boolean;
  mensaje: string;
  usuario?: UsuarioSesion;
}

export interface DatosRegistro {
  documento: string;
  nombreCompleto: string;
  correo: string;
  celular: string | null;
}

export interface ResultadoRegistro {
  ok: boolean;
  mensaje: string;
  estado?: number;
  campo?: string;
  correo?: string;
  token?: string;
  datos?: DatosRegistro;
}

const API = 'http://localhost:3000/api/auth';
const API_REGISTRO = 'http://localhost:3000/api/registro';

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(private http: HttpClient) {}

  async iniciarSesion(
    usuario: string,
    contrasena: string,
    perfil: string,
  ): Promise<ResultadoLogin> {
    try {
      const respuesta = await firstValueFrom(
        this.http.post<{ usuario: UsuarioSesion }>(
          `${API}/login`,
          { usuario, contrasena, perfil },
          { withCredentials: true },
        ),
      );
      return { ok: true, mensaje: '', usuario: respuesta.usuario };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status !== 0) {
        return { ok: false, mensaje: error.error?.mensaje ?? 'No fue posible iniciar sesión.' };
      }
      return { ok: false, mensaje: 'No se pudo conectar con el servidor.' };
    }
  }

  async cerrarSesion(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${API}/logout`, {}, { withCredentials: true }));
    } catch {
      // Si el servidor no responde, la sesión local se cierra igualmente.
    }
  }

  private async peticionRegistro(ruta: string, cuerpo: object): Promise<ResultadoRegistro> {
    try {
      const r: any = await firstValueFrom(this.http.post(`${API_REGISTRO}/${ruta}`, cuerpo));
      return {
        ok: true,
        mensaje: r.mensaje ?? '',
        correo: r.correo,
        token: r.token,
        datos: r.datos,
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status !== 0) {
        return {
          ok: false,
          mensaje: error.error?.mensaje ?? 'No fue posible completar la solicitud.',
          estado: error.status,
          campo: error.error?.campo,
        };
      }
      return { ok: false, mensaje: 'No se pudo conectar con el servidor.' };
    }
  }

  solicitarCodigoRegistro(documento: string): Promise<ResultadoRegistro> {
    return this.peticionRegistro('solicitar-codigo', { documento });
  }

  verificarCodigoRegistro(documento: string, codigo: string): Promise<ResultadoRegistro> {
    return this.peticionRegistro('verificar-codigo', { documento, codigo });
  }

  completarRegistro(datos: {
    token: string;
    usuario: string;
    celular: string;
    contrasena: string;
  }): Promise<ResultadoRegistro> {
    return this.peticionRegistro('completar', datos);
  }
}
