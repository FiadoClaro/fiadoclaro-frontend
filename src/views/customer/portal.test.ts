/**
 * Pruebas del portal del vecino y de "Mi cuenta" con la API simulada (no tocan la base de datos).
 * El resumen simulado es el que dio el backend real para Rosa.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import type { PortalResumenOut, TiendaOut, UsuarioOut } from '@/types/api'
import PortalHomeView from './PortalHomeView.vue'
import ProfileView from '@/views/account/ProfileView.vue'
import ChangePasswordView from '@/views/account/ChangePasswordView.vue'
import MyStoreView from '@/views/store/MyStoreView.vue'

vi.mock('@/api/portal', () => ({ resumen: vi.fn(), me: vi.fn() }))
vi.mock('@/api/iam', () => ({ actualizarPerfil: vi.fn(), cambiarPassword: vi.fn(), actualizarMiTienda: vi.fn(), login: vi.fn(), me: vi.fn(), miTienda: vi.fn() }))
const portal = await import('@/api/portal')
const iam = await import('@/api/iam')

const resumenRosa: PortalResumenOut = {
  cliente: 'Rosa Flores Benites', dni: '08765432', tienda: 'Bodega Don Lucho', tienda_ruc: '20554892101',
  credito: { limite: '800.00', utilizado: '206.74', disponible: '593.26', porcentaje_utilizado: '25.84', estado_pago: 'EN_MORA', proximo_corte: '2026-11-25', proximo_pago: '2026-12-05', listados_pendientes: 1 },
  estado_pago: 'EN_MORA', dias_mora: 17, vencio_el: '2026-11-05', proxima_fecha_limite: '2026-12-05',
  total_a_pagar_hoy: '115.97', saldo_anterior: '0.00', deuda_por_vencer: '103.44', saldo_total: '219.41',
  listados_pendientes: [{ id: 2, fecha_corte: '2026-10-25', fecha_pago: '2026-11-05', vencido: true, total_a_pagar: '112.92', dias_mora: 17, interes_moratorio: '0.83', interes_compensatorio_mora: '2.22', total_exigible: '115.97' }],
  compras_fin_de_mes: [{ id: 4, fecha_hora: '2026-10-02T10:00:00-05:00', descripcion: '1x Pollo fresco eviscerado, 6x Leche Gloria Azul 400g', atendido_por: 'Luis Morales Vega', monto: '38.10', dias: 34, interes: '1.51', total: '39.61', fecha_pago: '2026-11-05', en_listado: true }],
  compras_en_cuotas: [{ id: 2, fecha_hora: '2026-09-10T10:00:00-05:00', descripcion: '3x Arroz Costeño Extra 5 kg', atendido_por: 'Luis Morales Vega', monto: '73.50', num_cuotas: 3, valor_cuota: '27.00', saldo_pendiente: '81.00', cuotas_pagadas: 0,
    cuotas: [{ numero: 1, fecha_vencimiento: '2026-11-05', monto: '27.00', estado: 'VENCIDA' }, { numero: 2, fecha_vencimiento: '2026-12-05', monto: '27.00', estado: 'PENDIENTE' }] }],
}

const vacio = { template: '<div />' }
function crearRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/portal', name: 'portal', component: PortalHomeView },
      { path: '/portal/compras', name: 'portal-compras', component: vacio },
      { path: '/portal/compras/:id', name: 'portal-compra', component: vacio },
      { path: '/portal/listados', name: 'portal-listados', component: vacio },
      { path: '/portal/listados/:id', name: 'portal-listado', component: vacio },
      { path: '/portal/perfil', name: 'portal-perfil', component: ProfileView },
      { path: '/portal/perfil/contrasena', name: 'portal-contrasena', component: ChangePasswordView },
      { path: '/tienda/perfil', name: 'tienda-perfil', component: ProfileView },
      { path: '/tienda/perfil/contrasena', name: 'tienda-contrasena', component: ChangePasswordView },
      { path: '/tienda/mi-tienda', name: 'tienda-mi-tienda', component: MyStoreView },
    ],
  })
}
async function montar(ruta: string, componente: object) {
  const router = crearRouter()
  await router.push(ruta)
  const w = mount(componente, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { w, router }
}
function campo(w: ReturnType<typeof mount>, etiqueta: string) {
  const label = w.findAll('label').find((l) => l.text().startsWith(etiqueta))
  if (!label) throw new Error(`No existe el campo "${etiqueta}"`)
  return w.get(`#${label.attributes('for')}`)
}

const usuario = (rol: string, nombre: string): UsuarioOut => ({ id: 3, username: 'x', nombre, rol, tienda_id: 1, telefono: '987654321', correo: 'rosa.flores@gmail.com', activo: true, ultimo_acceso: null })

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

describe('Mi estado de cuenta', () => {
  it('muestra el resumen del backend: mora, saldos, cuotas y liquidación', async () => {
    vi.mocked(portal.resumen).mockResolvedValue(resumenRosa)
    vi.mocked(portal.me).mockResolvedValue({ condicion: { moneda: 'PEN' } } as never)
    const { w } = await montar('/portal', PortalHomeView)

    expect(w.text()).toContain('Hola, Rosa.')
    expect(w.text()).toContain('En mora (17 días)')
    expect(w.text()).toContain('S/ 593.26') // crédito disponible
    expect(w.text()).toContain('S/ 219.41') // saldo adeudado total
    expect(w.text()).toContain('Cuota 1 de 3')
    expect(w.text()).toContain('Intereses por mora (17 días de atraso)')
    expect(w.text()).toContain('S/ 115.97') // total a cancelar hoy
    expect(w.text()).not.toContain('Registrar') // solo lectura
  })
})

describe('Mi perfil', () => {
  it('el vecino no puede editar su nombre y no lo envía', async () => {
    const auth = useAuthStore()
    auth.usuario = usuario('CLIENTE', 'Rosa Flores Benites')
    vi.mocked(iam.actualizarPerfil).mockResolvedValue({ ...auth.usuario, telefono: '999111222' })
    const { w } = await montar('/portal/perfil', ProfileView)

    expect(campo(w, 'Nombre completo').attributes('disabled')).toBeDefined()
    await campo(w, 'Teléfono celular').setValue('999111222')
    await w.get('form').trigger('submit')
    await vi.waitFor(() => expect(iam.actualizarPerfil).toHaveBeenCalled())
    expect(iam.actualizarPerfil).toHaveBeenCalledWith({ telefono: '999111222', correo: 'rosa.flores@gmail.com' })
    expect(auth.usuario?.telefono).toBe('999111222')
  })
})

describe('Foto de perfil', () => {
  it('pide un enlace en un modal, rechaza lo que no es http(s) y guarda solo foto_url', async () => {
    const auth = useAuthStore()
    auth.usuario = usuario('ADMIN_TIENDA', 'Luis Morales Vega')
    vi.mocked(iam.actualizarPerfil).mockResolvedValue({ ...auth.usuario, foto_url: 'https://i.imgur.com/lucho.jpg' })
    const { w } = await montar('/tienda/perfil', ProfileView)

    expect(w.text()).toContain('Sin foto')
    await w.findAll('button').find((b) => b.text() === 'Agregar foto')!.trigger('click')
    await flushPromises()
    const input = document.body.querySelector<HTMLInputElement>('input[type="url"]')!
    const guardarFoto = () => Array.from(document.body.querySelectorAll('button')).find((b) => b.textContent?.includes('Guardar foto'))!
    input.value = 'C:/fotos/lucho.jpg'
    input.dispatchEvent(new Event('input'))
    guardarFoto().click()
    await flushPromises()
    expect(document.body.textContent).toContain('Pega un enlace que empiece con http:// o https://')
    expect(iam.actualizarPerfil).not.toHaveBeenCalled()

    input.value = 'https://i.imgur.com/lucho.jpg'
    input.dispatchEvent(new Event('input'))
    guardarFoto().click()
    await flushPromises()
    expect(iam.actualizarPerfil).toHaveBeenCalledWith({ foto_url: 'https://i.imgur.com/lucho.jpg' })
    expect(auth.usuario?.foto_url).toBe('https://i.imgur.com/lucho.jpg')
    expect(w.text()).toContain('Cambiar foto')
  })
})

describe('Cambiar contraseña', () => {
  it('valida confirmación y muestra en su campo el error de contraseña actual del backend', async () => {
    const auth = useAuthStore()
    auth.usuario = usuario('ADMIN_TIENDA', 'Luis Morales Vega')
    vi.mocked(iam.cambiarPassword).mockRejectedValue(new ApiError('La contraseña actual no es correcta', 'password_incorrecto', 422))
    const { w } = await montar('/tienda/perfil/contrasena', ChangePasswordView)

    await campo(w, 'Contraseña actual').setValue('mala')
    await campo(w, 'Nueva contraseña').setValue('NuevaClave2026*')
    await campo(w, 'Confirmar nueva').setValue('Otra')
    await w.get('form').trigger('submit')
    await vi.waitFor(() => expect(w.text()).toContain('La confirmación no coincide'))
    expect(iam.cambiarPassword).not.toHaveBeenCalled()

    await campo(w, 'Confirmar nueva').setValue('NuevaClave2026*')
    await w.get('form').trigger('submit')
    await vi.waitFor(() => expect(campo(w, 'Contraseña actual').attributes('aria-invalid')).toBe('true'))
    expect(iam.cambiarPassword).toHaveBeenCalledWith({ password_actual: 'mala', password_nueva: 'NuevaClave2026*', confirmacion: 'NuevaClave2026*' })
    expect(w.text()).toContain('La contraseña actual no es correcta')
  })
})

describe('Mi tienda', () => {
  it('edita los datos del negocio (sin RUC ni dirección) y actualiza la barra lateral', async () => {
    const auth = useAuthStore()
    auth.usuario = usuario('ADMIN_TIENDA', 'Luis Morales Vega')
    const tienda = { id: 1, nombre_comercial: 'Bodega Don Lucho', razon_social: 'Comercializadora Morales e Hijos S.A.C.', giro: 'Bodega', ruc: '20554892101', telefono: '(01) 263-8890', correo: 'contacto@bodegadonlucho.pe', dominio_portal: 'bodegadonlucho.com' } as TiendaOut
    auth.tienda = tienda
    vi.mocked(iam.actualizarMiTienda).mockResolvedValue({ ...tienda, nombre_comercial: 'Bodega Don Lucho e Hijos' })
    const { w } = await montar('/tienda/mi-tienda', MyStoreView)

    expect(campo(w, 'RUC').attributes('disabled')).toBeDefined()
    expect(w.text()).not.toContain('Dirección')
    await campo(w, 'Nombre comercial').setValue('Bodega Don Lucho e Hijos')
    await w.get('form').trigger('submit')
    await vi.waitFor(() => expect(iam.actualizarMiTienda).toHaveBeenCalled())
    expect(iam.actualizarMiTienda).toHaveBeenCalledWith({
      nombre_comercial: 'Bodega Don Lucho e Hijos', razon_social: 'Comercializadora Morales e Hijos S.A.C.', giro: 'Bodega',
      telefono: '(01) 263-8890', correo: 'contacto@bodegadonlucho.pe',
    })
    await flushPromises()
    expect(auth.tienda?.nombre_comercial).toBe('Bodega Don Lucho e Hijos')
  })
})
