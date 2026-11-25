/** Endpoints de acceso y perfil (/iam). */
import { http } from './http'
import type { CambioPassword, MiTiendaUpdate, PerfilUpdate, TiendaOut, TokenOut, UsuarioOut } from '@/types/api'

/**
 * Inicia sesión. El backend usa el formato OAuth2 estándar, por eso se envía como
 * formulario (application/x-www-form-urlencoded) y no como JSON.
 */
export async function login(username: string, password: string): Promise<TokenOut> {
  const form = new URLSearchParams({ username, password })
  const { data } = await http.post<TokenOut>('/iam/login', form, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return data
}

/** Usuario de la sesión actual. */
export async function me(): Promise<UsuarioOut> {
  const { data } = await http.get<UsuarioOut>('/iam/me')
  return data
}

/** Tienda del usuario: la que administra (admin de tienda) o donde tiene su cuenta (cliente). */
export async function miTienda(): Promise<TiendaOut> {
  const { data } = await http.get<TiendaOut>('/iam/me/tienda')
  return data
}

/**
 * Editar mi perfil (solo se envía lo que cambia). El vecino solo puede cambiar teléfono y correo;
 * su nombre lo administra la tienda.
 */
export async function actualizarPerfil(body: PerfilUpdate): Promise<UsuarioOut> {
  const { data } = await http.patch<UsuarioOut>('/iam/me', body)
  return data
}

/** Cambiar mi contraseña (responde 204 sin contenido). */
export async function cambiarPassword(body: CambioPassword): Promise<void> {
  await http.post('/iam/cambiar-password', body)
}

/** Editar los datos de mi tienda (solo el administrador de tienda; el RUC no cambia). */
export async function actualizarMiTienda(body: MiTiendaUpdate): Promise<TiendaOut> {
  const { data } = await http.patch<TiendaOut>('/iam/me/tienda', body)
  return data
}
