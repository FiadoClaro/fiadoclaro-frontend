<script setup lang="ts">
/** Mis compras (/portal/compras). Rol: CLIENTE, solo lectura. GET /portal/compras. */
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import * as portal from '@/api/portal'
import { ApiError } from '@/api/http'
import StatusStamp from '@/components/ui/StatusStamp.vue'
import MoneyText from '@/components/ui/MoneyText.vue'
import type { CompraResumenOut } from '@/types/api'
import { formatDate, formatDateTime } from '@/utils/format'

const compras = ref<CompraResumenOut[]>([])
const cargando = ref(true)
const error = ref<string | null>(null)
onMounted(async () => {
  try {
    compras.value = await portal.compras()
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudieron cargar tus compras.'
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
      <span class="font-semibold text-primary" aria-current="page">Mis compras</span>
    </nav>
    <h1 class="text-headline font-bold text-on-surface">Mis compras fiadas</h1>
    <p class="text-body text-on-surface-variant">Toca una compra para ver su cronograma de pagos.</p>

    <div class="mt-6 overflow-hidden rounded-card bg-white shadow-xs">
      <p v-if="cargando" class="p-8 text-center text-body text-on-surface-variant">Cargando…</p>
      <p v-else-if="error" role="alert" class="p-6 text-body font-semibold text-error">{{ error }}</p>
      <p v-else-if="!compras.length" class="p-8 text-center text-body text-on-surface-variant">Aún no tienes compras registradas.</p>
      <div v-else class="relative overflow-x-auto">
        <table class="w-full min-w-[640px] text-body">
          <caption class="sr-only">Mis compras</caption>
          <thead class="bg-surface-container text-label font-semibold uppercase text-on-surface-variant">
            <tr>
              <th scope="col" class="py-3 pl-6 pr-3 text-left">Fecha</th>
              <th scope="col" class="px-3 py-3 text-left">Modalidad</th>
              <th scope="col" class="px-3 py-3 text-right">Monto</th>
              <th scope="col" class="px-3 py-3 text-right">Interés</th>
              <th scope="col" class="px-3 py-3 text-left">Fecha de pago</th>
              <th scope="col" class="px-3 py-3 text-center">Estado</th>
              <th scope="col" class="px-3 py-3 pr-6 text-right"><span class="sr-only">Ver</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in compras" :key="c.id" class="border-t border-surface-container">
              <td class="py-3 pl-6 pr-3 tabular-nums">{{ formatDateTime(c.fecha_hora) }}</td>
              <td class="px-3 py-3">{{ c.modalidad === 'CUOTAS' ? `${c.num_cuotas} cuotas` : 'Fin de mes' }}</td>
              <td class="px-3 py-3 text-right font-semibold"><MoneyText :valor="c.monto_total" :moneda="c.moneda" /></td>
              <td class="px-3 py-3 text-right text-tertiary"><MoneyText :valor="c.interes_total" :moneda="c.moneda" /></td>
              <td class="px-3 py-3 tabular-nums">{{ formatDate(c.fecha_pago) }}</td>
              <td class="px-3 py-3 text-center"><StatusStamp :estado="c.estado" /></td>
              <td class="px-3 py-3 pr-6 text-right">
                <RouterLink :to="{ name: 'portal-compra', params: { id: c.id } }" class="text-caption font-semibold text-primary hover:underline">Ver cronograma</RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
