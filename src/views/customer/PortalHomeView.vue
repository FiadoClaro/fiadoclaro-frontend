<script setup lang="ts">
/**
 * Pantalla 12 — Mi Estado de Cuenta (/portal, Figma node 4-8786). Rol: CLIENTE (solo lectura).
 * Todo viene ya calculado de GET /portal/resumen: crédito, estado al día / en mora, próxima fecha,
 * compras a fin de mes, cuotas y listados pendientes con su mora a hoy.
 */
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as portal from '@/api/portal'
import { ApiError } from '@/api/http'
import StatusStamp from '@/components/ui/StatusStamp.vue'
import HelpTip from '@/components/ui/HelpTip.vue'
import type { PortalResumenOut } from '@/types/api'
import { formatDate, formatMoney, hoyLima } from '@/utils/format'
import BarraCredito from '@/views/store/customers/BarraCredito.vue'
import iconoAlerta from '@/assets/icons/regla-alerta.svg'
import iconoDisponible from '@/assets/icons/compra-disponible.svg'
import iconoSaldo from '@/assets/icons/nav-estado-cuenta.svg'
import iconoFecha from '@/assets/icons/compra-pago.svg'
import iconoCompras from '@/assets/icons/compra-boleta.svg'
import iconoCuotas from '@/assets/icons/compra-detalle.svg'
import iconoRecibo from '@/assets/icons/resumen-apertura.svg'

const datos = ref<PortalResumenOut | null>(null)
const monedaCliente = ref('PEN')
const cargando = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    // El resumen no trae la moneda: se toma de la condición del cliente (/portal/me).
    const [r, yo] = await Promise.all([portal.resumen(), portal.me()])
    datos.value = r
    monedaCliente.value = yo.condicion.moneda
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudo cargar tu estado de cuenta.'
  } finally {
    cargando.value = false
  }
})

const moneda = computed(() => monedaCliente.value)
const m = (v: string | null | undefined) => formatMoney(v, moneda.value)
const primerNombre = computed(() => datos.value?.cliente.split(' ')[0] ?? '')
const enMora = computed(() => datos.value?.estado_pago === 'EN_MORA')

// Textos de las ayudas "?": explican cada cifra al vecino en palabras simples.
const AYUDA = {
  disponible: 'Cuánto más puedes fiar hoy: tu límite aprobado menos lo que ya debes en compras.',
  saldo: 'Todo lo que debes a la tienda: lo que ya toca pagar (con su mora, si hay) más lo que vence más adelante.',
  fecha: 'Último día para pagar tu próximo listado sin intereses por atraso. El corte es el día en que la tienda cierra el mes y arma tu listado.',
  seccionA: 'Compras que pagas de una sola vez en la fecha de pago de su ciclo. El interés se calcula por los días desde la compra hasta esa fecha.',
  seccionB: 'Compras que acordaste pagar en cuotas mensuales iguales. Cada cuota entra en el listado del mes en que vence.',
  liquidacion: 'Resumen de lo que te toca pagar hoy: tus listados pendientes y, si pagas tarde, los intereses por atraso calculados al día de hoy.',
  mora: 'Por cada día de atraso se cobra el interés moratorio (tasa moratoria pactada, sobre el total que debías pagar) y sigue corriendo el interés compensatorio.',
  total: 'Monto exacto para cancelar hoy tus listados pendientes. El pago se hace completo en la tienda; no se aceptan pagos parciales.',
}
</script>

<template>
  <section class="pb-8">
    <p v-if="cargando" class="mt-6 rounded-card bg-white p-8 text-center text-body text-on-surface-variant shadow-xs">Cargando tu estado de cuenta…</p>
    <p v-else-if="error" role="alert" class="mt-6 rounded-card bg-error-container p-6 text-body font-semibold text-error">{{ error }}</p>

    <template v-else-if="datos">
      <!-- Saludo y sello -->
      <div class="flex flex-col gap-4 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="text-display font-bold text-on-surface">
            Hola, {{ primerNombre }}. <span class="text-primary">{{ enMora || datos.saldo_total !== '0.00' ? 'Esto es lo que tienes pendiente.' : 'Estás al día.' }}</span>
          </h1>
          <p class="text-body text-on-surface-variant">Revisa el detalle de tus compras fiadas, cuotas acordadas e intereses al día de hoy según el cuaderno de {{ datos.tienda }}.</p>
        </div>
        <div v-if="enMora" class="shrink-0 -rotate-3 rounded-stamp bg-error-container/60 px-4 py-1.5 text-center shadow-xs">
          <p class="flex items-center justify-center gap-1.5 text-body font-bold uppercase tracking-[1.4px] text-error"><img :src="iconoAlerta" alt="" width="16" height="14" /> En mora ({{ datos.dias_mora }} días)</p>
          <p v-if="datos.vencio_el" class="text-label font-bold uppercase text-error/80">Venció el {{ formatDate(datos.vencio_el) }}</p>
        </div>
        <StatusStamp v-else estado="AL_DIA" class="self-start sm:self-auto" />
      </div>

      <!-- Tarjetas -->
      <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div class="relative overflow-hidden rounded-card bg-white p-6 shadow-xs">
          <span class="absolute inset-y-0 left-0 w-1.5 bg-primary" aria-hidden="true" />
          <p class="flex items-center justify-between text-caption font-semibold uppercase tracking-[0.6px] text-on-surface-variant"><span class="flex items-center gap-1">Crédito disponible <HelpTip campo="Crédito disponible" :texto="AYUDA.disponible" /></span> <img :src="iconoDisponible" alt="" width="16" height="16" /></p>
          <p class="mt-1 text-display font-bold text-primary">{{ m(datos.credito.disponible) }}</p>
          <div class="mt-2">
            <BarraCredito :utilizado="datos.credito.utilizado" :porcentaje="datos.credito.porcentaje_utilizado" :moneda="moneda" />
          </div>
          <p class="mt-1 text-label font-bold text-on-surface-variant">Límite aprobado: {{ m(datos.credito.limite) }}</p>
        </div>
        <div :class="enMora ? 'bg-error-container/50' : 'bg-white'" class="relative overflow-hidden rounded-card p-6 shadow-xs">
          <span :class="enMora ? 'bg-error' : 'bg-outline-variant'" class="absolute inset-y-0 left-0 w-1.5" aria-hidden="true" />
          <p class="flex items-center justify-between text-caption font-semibold uppercase tracking-[0.6px] text-on-surface-variant"><span class="flex items-center gap-1">Saldo adeudado total <HelpTip campo="Saldo adeudado total" :texto="AYUDA.saldo" /></span> <img :src="iconoSaldo" alt="" width="16" height="15" class="opacity-60 brightness-0" /></p>
          <p class="mt-1 text-display font-bold text-on-surface underline decoration-error/40 decoration-double underline-offset-8">{{ m(datos.saldo_total) }}</p>
          <p class="mt-3 text-caption text-on-surface-variant">Para pagar hoy: <strong>{{ m(datos.total_a_pagar_hoy) }}</strong> · Por vencer: <strong>{{ m(datos.deuda_por_vencer) }}</strong></p>
        </div>
        <div class="relative overflow-hidden rounded-card bg-white p-6 shadow-xs">
          <span class="absolute inset-y-0 left-0 w-1.5 bg-[#ffb95f]" aria-hidden="true" />
          <p class="flex items-center justify-between text-caption font-semibold uppercase tracking-[0.6px] text-on-surface-variant"><span class="flex items-center gap-1">Próxima fecha límite <HelpTip campo="Próxima fecha límite" :texto="AYUDA.fecha" /></span> <img :src="iconoFecha" alt="" width="16" height="17" /></p>
          <p class="mt-2 inline-block rounded-control bg-tertiary-fixed/30 px-3 py-1 text-headline font-bold text-tertiary">{{ formatDate(datos.proxima_fecha_limite) }}</p>
          <p class="mt-2 text-caption text-on-surface-variant">Próximo corte: {{ formatDate(datos.credito.proximo_corte) }}</p>
        </div>
      </div>

      <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div class="flex flex-col gap-8 lg:col-span-7">
          <!-- Sección A -->
          <section class="overflow-hidden rounded-card bg-white shadow-xs" aria-labelledby="titulo-compras-mes">
            <div class="flex items-center justify-between bg-surface-low p-4">
              <h2 id="titulo-compras-mes" class="flex items-center gap-1 text-title font-semibold"><img :src="iconoCompras" alt="" width="16" height="18" /> Sección A: Tus compras a fin de mes <HelpTip campo="Sección A" :texto="AYUDA.seccionA" /></h2>
              <RouterLink :to="{ name: 'portal-compras' }" class="text-caption font-semibold text-primary hover:underline">Ver todas</RouterLink>
            </div>
            <div class="relative overflow-x-auto p-4">
              <table class="w-full min-w-[480px] text-caption">
                <caption class="sr-only">Compras a fin de mes pendientes</caption>
                <thead class="bg-surface-container font-bold uppercase tracking-[0.6px] text-on-surface-variant">
                  <tr>
                    <th scope="col" class="rounded-l-control px-3 py-2.5 text-left">Fecha</th>
                    <th scope="col" class="px-3 py-2.5 text-left">Qué compraste</th>
                    <th scope="col" class="px-3 py-2.5 text-right">Monto</th>
                    <th scope="col" class="px-3 py-2.5 text-right">Días</th>
                    <th scope="col" class="rounded-r-control px-3 py-2.5 text-right">Interés</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!datos.compras_fin_de_mes.length"><td colspan="5" class="px-3 py-6 text-center text-on-surface-variant">No tienes compras a fin de mes pendientes.</td></tr>
                  <tr v-for="c in datos.compras_fin_de_mes" :key="c.id" class="border-t border-surface-highest/40">
                    <td class="px-3 py-3 font-semibold text-primary">{{ formatDate(c.fecha_hora) }}</td>
                    <td class="px-3 py-3">
                      <RouterLink :to="{ name: 'portal-compra', params: { id: c.id } }" class="font-medium text-on-surface hover:underline">{{ c.descripcion }}</RouterLink>
                      <p class="text-label font-bold text-on-surface-variant">Compra #{{ c.id }} · Atendido por {{ c.atendido_por }}<template v-if="c.en_listado"> · en listado</template></p>
                    </td>
                    <td class="px-3 py-3 text-right text-body font-semibold">{{ m(c.monto) }}</td>
                    <td class="px-3 py-3 text-right text-on-surface-variant">{{ c.dias }} d.</td>
                    <td class="px-3 py-3 text-right text-body font-semibold text-tertiary">+{{ m(c.interes) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <!-- Sección B -->
          <section class="overflow-hidden rounded-card bg-white shadow-xs" aria-labelledby="titulo-cuotas">
            <div class="flex items-center gap-1 bg-surface-low p-4">
              <h2 id="titulo-cuotas" class="flex items-center gap-1 text-title font-semibold"><img :src="iconoCuotas" alt="" width="16" height="16" /> Sección B: Cronograma de compras en cuotas <HelpTip campo="Sección B" :texto="AYUDA.seccionB" /></h2>
            </div>
            <div class="flex flex-col gap-4 p-4">
              <p v-if="!datos.compras_en_cuotas.length" class="py-4 text-center text-caption text-on-surface-variant">No tienes compras en cuotas pendientes.</p>
              <div v-for="c in datos.compras_en_cuotas" :key="c.id" class="flex flex-col gap-1">
                <div class="flex items-center justify-between gap-2 rounded-control bg-surface-low p-2">
                  <RouterLink :to="{ name: 'portal-compra', params: { id: c.id } }" class="text-caption font-semibold hover:underline">
                    {{ c.descripcion }} ({{ formatDate(c.fecha_hora) }})
                  </RouterLink>
                  <div class="text-right">
                    <p class="text-label font-bold uppercase text-on-surface-variant">Saldo en cuotas</p>
                    <p class="text-body-lg font-bold text-primary">{{ m(c.saldo_pendiente) }}</p>
                  </div>
                </div>
                <div v-for="q in c.cuotas" :key="q.numero"
                  :class="q.estado === 'VENCIDA' ? 'bg-tertiary-fixed/20' : 'bg-surface-low/60'" class="flex items-center justify-between gap-2 rounded-control p-2">
                  <div class="flex items-center gap-2">
                    <span :class="q.estado === 'VENCIDA' ? 'bg-[#ffb95f]/40 text-[#2a1700]' : 'bg-surface-high text-on-surface-variant'"
                      class="flex size-8 items-center justify-center rounded-full text-caption font-bold">{{ q.numero }}/{{ c.num_cuotas }}</span>
                    <div>
                      <p class="flex items-center gap-2 text-body-lg font-semibold">Cuota {{ q.numero }} de {{ c.num_cuotas }}
                        <StatusStamp :estado="q.estado" />
                      </p>
                      <p class="text-caption text-on-surface-variant">{{ q.estado === 'VENCIDA' ? 'Venció el' : 'Vencimiento:' }} {{ formatDate(q.fecha_vencimiento) }}</p>
                    </div>
                  </div>
                  <p class="text-body font-bold">{{ m(q.monto) }}</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- Liquidación -->
        <aside class="flex flex-col gap-6 lg:col-span-5">
          <section class="overflow-hidden rounded-t-card bg-white shadow-btn" aria-labelledby="titulo-liquidacion">
            <div class="flex items-center justify-between gap-2 bg-primary p-4">
              <h2 id="titulo-liquidacion" class="flex items-center gap-1 text-title font-bold text-white"><img :src="iconoRecibo" alt="" width="18" height="20" class="brightness-0 invert" /> Liquidación y Recibo <HelpTip campo="Liquidación y Recibo" :texto="AYUDA.liquidacion" /></h2>
            </div>
            <div class="flex flex-col gap-4 p-6">
              <div class="flex items-start justify-between gap-2 rounded-control bg-surface-low p-2">
                <div>
                  <p class="text-label font-bold uppercase text-on-surface-variant">Titular de cuenta</p>
                  <p class="text-body font-bold">{{ datos.cliente }}</p>
                  <p class="text-caption text-on-surface-variant">DNI: {{ datos.dni }}</p>
                </div>
                <div class="text-right">
                  <p class="text-label font-bold uppercase text-on-surface-variant">Tienda asociada</p>
                  <p class="text-caption font-semibold text-primary">{{ datos.tienda }}</p>
                  <p class="text-caption text-on-surface-variant">RUC: {{ datos.tienda_ruc }}</p>
                </div>
              </div>

              <p v-if="!datos.listados_pendientes.length" class="text-body text-on-surface-variant">No tienes listados de pago pendientes.</p>
              <div v-for="l in datos.listados_pendientes" :key="l.id" class="flex flex-col gap-1 border-b border-dashed border-outline-variant pb-3 text-body">
                <p class="self-start rounded-stamp bg-primary-container px-2.5 py-0.5 text-micro font-semibold uppercase text-primary-inverse">Corte {{ formatDate(l.fecha_corte) }}</p>
                <div class="flex justify-between gap-2"><span class="text-on-surface-variant">Compras e intereses del listado</span><span class="font-semibold">{{ m(l.total_a_pagar) }}</span></div>
                <div v-if="l.dias_mora" class="flex items-center justify-between gap-2 rounded-control bg-error-container/50 p-2 font-bold text-error">
                  <span class="flex items-center gap-1 text-caption">Intereses por mora ({{ l.dias_mora }} días de atraso) <HelpTip campo="Intereses por mora" :texto="AYUDA.mora" /></span><span>{{ m(l.interes_moratorio) }}</span>
                </div>
                <div v-if="l.dias_mora" class="flex justify-between gap-2"><span class="text-on-surface-variant">Compensatorio por atraso</span><span class="font-semibold">{{ m(l.interes_compensatorio_mora) }}</span></div>
                <div class="flex justify-between gap-2"><span class="font-semibold">Total de este listado hoy</span><span class="font-bold text-primary">{{ m(l.total_exigible) }}</span></div>
                <RouterLink :to="{ name: 'portal-listado', params: { id: l.id } }" class="self-end text-caption font-semibold text-primary hover:underline">Ver detalle del listado</RouterLink>
              </div>
              <div v-if="datos.saldo_anterior !== '0.00'" class="flex justify-between gap-2 text-body"><span class="text-on-surface-variant">Saldo anterior arrastrado</span><span class="font-semibold">{{ m(datos.saldo_anterior) }}</span></div>

              <div class="flex items-end justify-between gap-3 rounded-card bg-surface-container p-4">
                <div>
                  <p class="flex items-center gap-1 text-label font-bold uppercase text-on-surface-variant">Total a cancelar hoy <HelpTip campo="Total a cancelar hoy" :texto="AYUDA.total" /></p>
                  <p class="text-caption text-on-surface-variant">Cierre contable al {{ formatDate(hoyLima()) }}</p>
                </div>
                <p class="text-display font-bold text-primary">{{ m(datos.total_a_pagar_hoy) }}</p>
              </div>
              <RouterLink :to="{ name: 'portal-listados' }" class="flex items-center justify-center gap-2 rounded-control bg-primary-container p-2 text-body-lg font-semibold text-white shadow-xs hover:bg-primary">
                Ver mis listados de pago
              </RouterLink>
            </div>
          </section>
          <section class="rounded-card bg-surface-low p-4">
            <p class="text-caption font-semibold text-primary">Seguridad y privacidad de tu cuaderno</p>
            <p class="mt-1 text-caption text-on-surface-variant">
              Esta pantalla es solo informativa. Nadie excepto tú y la administración de {{ datos.tienda }} tiene acceso a tus balances. Para pagar, acércate a la tienda.
            </p>
          </section>
        </aside>
      </div>
    </template>
  </section>
</template>
