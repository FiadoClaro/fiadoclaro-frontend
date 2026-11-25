/** Rutas de "Mi cuenta" según el rol (cada rol tiene su propio layout y prefijo). */
import type { Rol } from '@/types/api'

const PREFIJO: Record<Rol, 'admin' | 'tienda' | 'portal'> = {
  ADMIN_SISTEMA: 'admin',
  ADMIN_TIENDA: 'tienda',
  CLIENTE: 'portal',
}

export const rutaPerfil = (rol: Rol | null) => ({ name: `${PREFIJO[rol ?? 'CLIENTE']}-perfil` })
export const rutaContrasena = (rol: Rol | null) => ({ name: `${PREFIJO[rol ?? 'CLIENTE']}-contrasena` })
