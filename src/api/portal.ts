/** Endpoints del portal del vecino (/portal). Rol: CLIENTE. Todo es de solo lectura. */
import { http } from './http'
import type { ClienteOut, CompraOut, CompraResumenOut, EstadoCuentaOut, EstadoCuentaResumen, PortalResumenOut } from '@/types/api'

/** "Mi estado de cuenta" ya calculado: crédito, mora, próxima fecha, compras y cuotas. */
export async function resumen(): Promise<PortalResumenOut> {
  const { data } = await http.get<PortalResumenOut>('/portal/resumen')
  return data
}

/** Mis datos, condiciones (tasa pactada) y crédito. */
export async function me(): Promise<ClienteOut> {
  const { data } = await http.get<ClienteOut>('/portal/me')
  return data
}

export async function compras(): Promise<CompraResumenOut[]> {
  const { data } = await http.get<CompraResumenOut[]>('/portal/compras')
  return data
}

/** Una compra con su cronograma. */
export async function compra(id: number): Promise<CompraOut> {
  const { data } = await http.get<CompraOut>(`/portal/compras/${id}`)
  return data
}

export async function listados(): Promise<EstadoCuentaResumen[]> {
  const { data } = await http.get<EstadoCuentaResumen[]>('/portal/listados')
  return data
}

/** Un listado con sus compras y la mora calculada a hoy. */
export async function listado(id: number): Promise<EstadoCuentaOut> {
  const { data } = await http.get<EstadoCuentaOut>(`/portal/listados/${id}`)
  return data
}
