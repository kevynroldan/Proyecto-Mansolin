import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Usuario } from './usuario';

export interface UsuarioSesion {
  nombres: string;
  apellidos: string;
  correo: string;
  rol: string;
  ultimoInicio: string | null;
}

export interface ResultadoRegistro {
  ok: boolean;
  mensaje: string;
  campo?: string;
}

export interface ResultadoLogin {
  ok: boolean;
  mensaje: string;
  usuario?: UsuarioSesion;
}

const API = 'http://localhost:3000/api/auth';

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

  // Temporal: el registro real (con código por correo) se conecta en el siguiente paso.
  registrar(_nuevo: Usuario): ResultadoRegistro {
    return {
      ok: false,
      mensaje: 'El registro de cuentas aún no está disponible.',
      campo: 'correo-registro',
    };
  }
}
