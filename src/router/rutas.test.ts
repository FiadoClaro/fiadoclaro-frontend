/**
 * Que cada URL con número lleve a su pantalla (y no a la ruta comodín que redirige al inicio).
 * Evita repetir el error de escribir ':id(\d+)' en lugar de ':id(\\d+)' dentro de un string.
 */
import { describe, expect, it } from 'vitest'
import router from './index'

describe('rutas con id numérico', () => {
  it.each([
    ['/admin/tiendas/3/editar', 'admin-tienda-editar'],
    ['/tienda/clientes/12', 'tienda-cliente'],
    ['/tienda/productos/4/editar', 'tienda-producto-editar'],
    ['/tienda/compras/2', 'tienda-compra'],
    ['/tienda/listados/2', 'tienda-listado'],
    ['/portal/compras/2', 'portal-compra'],
    ['/portal/listados/2', 'portal-listado'],
  ])('%s → %s', (url, nombre) => {
    expect(router.resolve(url).name).toBe(nombre)
  })

  it('un id que no es número no abre la pantalla de detalle', () => {
    expect(router.resolve('/portal/compras/abc').name).not.toBe('portal-compra')
  })
})
