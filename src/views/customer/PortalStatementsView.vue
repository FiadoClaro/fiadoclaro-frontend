<script setup lang="ts">
/** Mis listados de pago (/portal/listados). Rol: CLIENTE, solo lectura. GET /portal/listados. */
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as portal from '@/api/portal'
import { ApiError } from '@/api/http'
import StatusStamp from '@/components/ui/StatusStamp.vue'
import MoneyText from '@/components/ui/MoneyText.vue'
import HelpTip from '@/components/ui/HelpTip.vue'
import type { EstadoCuentaResumen } from '@/types/api'
import { formatDate } from '@/utils/format'

const listados = ref<EstadoCuentaResumen[]>([])
const cargando = ref(true)
const error = ref<string | null>(null)
onMounted(async () => {
  try {
    listados.value = await portal.listados()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudieron cargar tus listados.'
  } finally {
    cargando.value = false
  }
})
</script>

<template>
  <section class="pb-8">
    <nav aria-label="Migas de pan" class="flex items-center gap-1 text-caption">
      <RouterLink :to="{ name: 'portal' }" class="text-on-surface-variant hover:underline">Mi estado de cuenta</RouterLink>
      <span class="text-outline-variant" aria-hidden="true">/</span>
      <span class="font-semibold text-primary" aria-current="page">Mis listados de pago</span>
    </nav>
    <h1 class="flex items-center gap-2 text-headline font-bold text-on-surface">
      Mis listados de pago
      <HelpTip campo="Mis listados de pago" titulo="¿Qué es un listado de pago?"
        texto="Es el resumen de lo que debes pagar cada mes. En tu fecha de corte la tienda junta tus compras a fin de mes y las cuotas que te tocan, con sus intereses; lo pagas hasta tu fecha de pago. Si pagas tarde, se suman intereses por mora. Te sirve para saber cuánto pagar, hasta cuándo y de dónde sale cada monto: entra a uno para ver el detalle." />
    </h1>
    <p class="text-body text-on-surface-variant">Cada mes, en tu fecha de corte, la tienda cierra tus compras en un listado que pagas en tu fecha de pago.</p>

    <p v-if="cargando" class="mt-6 rounded-card bg-white p-8 text-center text-body text-on-surface-variant shadow-xs">Cargando…</p>
    <p v-else-if="error" role="alert" class="mt-6 rounded-card bg-error-container p-6 text-body font-semibold text-error">{{ error }}</p>
    <p v-else-if="!listados.length" class="mt-6 rounded-card bg-white p-8 text-center text-body text-on-surface-variant shadow-xs">Aún no tienes listados de pago.</p>
    <ul v-else class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
      <li v-for="l in listados" :key="l.id">
        <RouterLink :to="{ name: 'portal-listado', params: { id: l.id } }"
          class="flex items-center justify-between gap-3 rounded-card bg-white p-5 shadow-xs transition-shadow hover:shadow-btn">
          <div>
            <p class="text-label font-bold uppercase text-on-surface-variant">Corte {{ formatDate(l.fecha_corte) }}</p>
            <p class="text-title font-bold"><MoneyText :valor="l.total_a_pagar" :moneda="l.moneda" /></p>
            <p :class="l.vencido && l.estado === 'PENDIENTE' ? 'font-semibold text-error' : 'text-on-surface-variant'" class="text-caption">Pagar hasta el {{ formatDate(l.fecha_pago) }}</p>
          </div>
          <div class="flex flex-col items-end gap-1">
            <StatusStamp :estado="l.estado" />
            <StatusStamp v-if="l.estado === 'PENDIENTE' && l.vencido" estado="VENCIDO" />
          </div>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
