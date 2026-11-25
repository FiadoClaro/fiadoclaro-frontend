/**
 * Flujo completo del administrador de tienda (FASE 10 del plan):
 *   login tienda → crear producto → crear cliente → compra en cuotas → generar listado → pagar.
 *
 * Usa el backend real contra una base LOCAL (nunca la de producción): deja un producto, un cliente
 * ("Vecino Prueba ####"), una compra y un pago nuevos en cada corrida.
 *
 * Para no depender del día en que se corre:
 *  - El cliente tiene corte el día 1 (18:00) y pago el día 15.
 *  - La compra se anota con fecha del ciclo anterior al último corte; así su cuota 1 vence en la
 *    fecha de pago del último corte y entra en ese listado.
 */
import { expect, test, type Page } from '@playwright/test'

// ---- Fechas (hora de Lima, UTC-5 sin horario de verano) ----
const ahoraLima = () => new Date(Date.now() - 5 * 3600_000) // los getUTC* dan la hora de Lima
const iso = (a: number, m: number, d: number) => new Date(Date.UTC(a, m, d)).toISOString().slice(0, 10)

/** Último corte (día 1, 18:00) que ya cerró, y la fecha de la compra (5 días antes del corte anterior). */
function fechasDelFlujo() {
  const hoy = ahoraLima()
  let a = hoy.getUTCFullYear()
  let m = hoy.getUTCMonth()
  const cerroEsteMes = hoy.getUTCDate() > 1 || hoy.getUTCHours() * 60 + hoy.getUTCMinutes() >= 18 * 60 + 1
  if (!cerroEsteMes) m -= 1
  const corte = iso(a, m, 1) // último corte cerrado
  const compra = `${iso(a, m - 1, 1 - 5)}T10:00` // ciclo anterior → cuota 1 vence el 15 del mes del corte
  return { corte, compra }
}

const sufijo = String(Date.now()).slice(-4)
const dni = `7${String(Date.now()).slice(-7)}`
const producto = `Arroz E2E ${sufijo}`
const nombres = 'Vecino'
const apellidos = `Prueba ${sufijo}`

/**
 * Campo de un formulario por el texto de su etiqueta (FormField asocia label ↔ control).
 * Los obligatorios se anuncian como "Etiqueta (obligatorio)", por eso se compara solo el inicio.
 */
const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const campo = (page: Page, etiqueta: string) =>
  page.getByLabel(new RegExp(`^\\s*${escapar(etiqueta)}\\s*(\\*\\s*)?(\\(obligatorio\\))?\\s*$`))

async function elegirEnBuscador(page: Page, etiqueta: string, texto: string, opcion: RegExp) {
  const combo = page.getByRole('combobox', { name: new RegExp(`^${escapar(etiqueta)}`) })
  await combo.fill(texto)
  await page.getByRole('option', { name: opcion }).first().click()
}

test('flujo de la tienda: producto → cliente → compra en cuotas → listado → pago', async ({ page }) => {
  const { corte, compra } = fechasDelFlujo()

  await test.step('login como administrador de tienda', async () => {
    await page.goto('/login')
    await page.locator('#login-usuario').fill('dlucho')
    await page.locator('#login-password').fill('Lucho2026*')
    await page.getByRole('button', { name: /ingresar/i }).click()
    await expect(page).toHaveURL(/\/tienda\//)
  })

  await test.step('crear un producto que se puede fiar en cuotas', async () => {
    await page.goto('/tienda/productos/nuevo')
    await campo(page, 'Nombre del producto o servicio').fill(producto)
    await campo(page, 'Precio al contado').fill('20')
    await campo(page, 'Precio de lista a crédito').fill('22.50')
    await page.getByRole('checkbox', { name: /Pago en meses/ }).check()
    await page.getByRole('button', { name: 'Guardar Producto' }).click()
    await expect(page).toHaveURL(/\/tienda\/productos$/)
    await expect(page.getByText(producto, { exact: true })).toBeVisible()
  })

  await test.step('crear un cliente con corte el día 1 y pago el 15', async () => {
    await page.goto('/tienda/clientes/nuevo')
    await campo(page, 'Nombres').fill(nombres)
    await campo(page, 'Apellidos').fill(apellidos)
    await campo(page, 'DNI (8 dígitos)').fill(dni)
    await campo(page, 'Teléfono celular').fill('987654321')
    await campo(page, 'Contraseña provisoria').fill('Vecino2026*')
    await campo(page, 'Límite máximo de fiado / crédito').fill('1000')
    await campo(page, 'Tasa de interés compensatoria pactada (%)').fill('3.5')
    await campo(page, 'Tasa moratoria (%)').fill('1')
    await page.getByRole('textbox', { name: 'Día de corte', exact: true }).fill('1')
    await page.getByRole('textbox', { name: 'Hora de corte', exact: true }).fill('1800')
    await campo(page, 'Día de vencimiento / pago mensual').fill('15')
    await page.getByRole('button', { name: 'Guardar Cliente' }).click()
    await expect(page).toHaveURL(/\/tienda\/clientes\/\d+$/)
    await expect(page.getByText(`${nombres} ${apellidos}`).first()).toBeVisible()
  })

  await test.step('registrar una compra en 2 cuotas (con fecha del ciclo anterior)', async () => {
    await page.goto('/tienda/compras/nueva')
    await elegirEnBuscador(page, '1. Selección de vecino / cliente', dni, new RegExp(apellidos))
    await elegirEnBuscador(page, 'Buscar producto del catálogo', producto, new RegExp(producto))
    await campo(page, 'Cantidad').fill('2')
    await page.getByRole('button', { name: '+ Agregar ítem' }).click()
    await page.getByRole('radiogroup', { name: 'Modalidad de fiado' }).getByText('En cuotas').click()
    await expect(page.getByRole('radio', { name: 'En cuotas' })).toBeChecked()
    await page.locator('#num-cuotas').selectOption({ label: '2 meses' })
    await page.getByRole('checkbox', { name: /otra fecha/i }).check()
    await campo(page, 'Fecha y hora de la compra').fill(compra)
    const registrar = page.getByRole('button', { name: 'Registrar Compra' })
    await expect(registrar).toBeEnabled()
    await registrar.click()
    await expect(page).toHaveURL(/\/tienda\/compras\/\d+$/)
    await expect(page.getByText('Tabla Contable de Amortización')).toBeVisible()
    await expect(page.getByText('2 cuotas', { exact: true })).toBeVisible()
  })

  await test.step('generar el listado del último corte', async () => {
    await page.goto('/tienda/listados')
    await campo(page, 'Fecha de corte').fill(corte)
    await page.getByRole('button', { name: 'Generar listados del corte' }).click()
    // Puede salir en "Generados" o, si el backend ya lo generó solo al consultar, en "Omitidos".
    await expect(page.getByText(/Generados \(\d+\)/)).toBeVisible()
    await page.reload()
    await expect(page.getByRole('link', { name: `Registrar pago de ${nombres} ${apellidos}` })).toBeVisible()
  })

  await test.step('pagar el listado completo', async () => {
    await page.getByRole('link', { name: `Registrar pago de ${nombres} ${apellidos}` }).click()
    await expect(page).toHaveURL(/\/tienda\/pagos\/nuevo\?listado=\d+/)
    const pagar = page.getByRole('button', { name: /Registrar Pago \(S\// })
    await expect(pagar).toBeEnabled()
    await pagar.click()
    await expect(page.getByText('Pago registrado', { exact: true })).toBeVisible()
    await expect(page.getByText(/Comprobante de pago #\d+/)).toBeVisible()
  })
})
