/**
 * Capturas de pantalla de la aplicación (para el README y para comparar con el Figma).
 *
 *   node scripts/capturas.mjs [carpeta] [ancho]
 *
 * Necesita el frontend (npm run dev) y el backend con los datos demo. Solo navega: no crea ni cambia datos.
 * Además revisa que ninguna página tenga scroll horizontal a ese ancho (las tablas tienen su propio scroll).
 */
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const carpeta = process.argv[2] ?? 'docs/capturas'
const ancho = Number(process.argv[3] ?? 1280)
const BASE = 'http://localhost:5173'
mkdirSync(carpeta, { recursive: true })

const roles = [
  {
    usuario: 'admin', clave: 'Admin123*',
    paginas: [['tiendas', '/admin/tiendas'], ['registrar-tienda', '/admin/tiendas/nueva'], ['perfil-admin', '/admin/perfil']],
  },
  {
    usuario: 'dlucho', clave: 'Lucho2026*',
    paginas: [
      ['clientes', '/tienda/clientes'], ['registrar-cliente', '/tienda/clientes/nuevo'], ['detalle-cliente', '/tienda/clientes/1'],
      ['productos', '/tienda/productos'], ['registrar-producto', '/tienda/productos/nuevo'],
      ['registrar-compra', '/tienda/compras/nueva'], ['compras', '/tienda/compras'], ['cronograma', '/tienda/compras/2'],
      ['listados', '/tienda/listados'], ['listado', '/tienda/listados/2'], ['registrar-pago', '/tienda/pagos/nuevo?listado=2'],
      ['mi-tienda', '/tienda/mi-tienda'], ['perfil', '/tienda/perfil'], ['cambiar-contrasena', '/tienda/perfil/contrasena'],
    ],
  },
  {
    usuario: '08765432@bodegadonlucho.com', clave: 'Rosa2024*Lucho',
    paginas: [['portal', '/portal'], ['portal-compras', '/portal/compras'], ['portal-listados', '/portal/listados']],
  },
]

const navegador = await chromium.launch()
const desbordes = []
for (const rol of roles) {
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: 900 }, locale: 'es-PE', timezoneId: 'America/Lima' })
  const page = await contexto.newPage()
  await page.goto(`${BASE}/login`)
  await page.locator('#login-usuario').waitFor()
  await page.waitForLoadState('networkidle')
  if (rol === roles[0]) await page.screenshot({ path: `${carpeta}/login.png` })
  await page.locator('#login-usuario').fill(rol.usuario)
  await page.locator('#login-password').fill(rol.clave)
  await page.getByRole('button', { name: /ingresar/i }).click()
  await page.waitForURL((u) => !u.pathname.startsWith('/login'))
  for (const [nombre, ruta] of rol.paginas) {
    await page.goto(`${BASE}${ruta}`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(400) // simulaciones y cotizaciones con espera
    await page.screenshot({ path: `${carpeta}/${nombre}.png`, fullPage: true })
    const exceso = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    if (exceso > 0) desbordes.push(`${nombre} (${ruta}): ${exceso}px de más`)
  }
  await contexto.close()
}
await navegador.close()
console.log(desbordes.length ? `Páginas con scroll horizontal a ${ancho}px:\n- ${desbordes.join('\n- ')}` : `Sin scroll horizontal a ${ancho}px.`)
