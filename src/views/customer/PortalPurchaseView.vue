<script setup lang="ts">
/** Cronograma de una compra mía (/portal/compras/:id, Figma 9). Reutiliza el componente de la fase 7. */
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import * as portal from '@/api/portal'
import { ApiError } from '@/api/http'
import CronogramaPagos from '@/components/purchases/CronogramaPagos.vue'
import type { ClienteOut, CompraOut } from '@/types/api'

const route = useRoute()
const id = computed(() => Number(route.params.id))
const compra = ref<CompraOut | null>(null)
const yo = ref<ClienteOut | null>(null)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    ;[compra.value, yo.value] = await Promise.all([portal.compra(id.value), portal.me()])
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudo cargar la compra.'
  }
})
</script>

<template>
  <section class="pb-8">
    <nav aria-label="Migas de pan" class="flex items-center gap-1 text-caption">
      <RouterLink :to="{ name: 'portal-compras' }" class="text-on-surface-variant hover:underline">Mis compras</RouterLink>
      <span class="text-outline-variant" aria-hidden="true">/</span>
      <span class="font-semibold text-primary" aria-current="page">Cronograma de pagos</span>
    </nav>
    <h1 class="pb-6 text-headline font-bold text-on-surface">Cronograma de Pagos del Fiado</h1>
    <p v-if="error" role="alert" class="rounded-card bg-error-container p-6 text-body font-semibold text-error">{{ error }}</p>
    <p v-else-if="!compra" class="rounded-card bg-white p-8 text-center text-body text-on-surface-variant shadow-xs">Cargando…</p>
    <CronogramaPagos v-else :compra="compra" :cliente-nombre="yo ? `${yo.nombres} ${yo.apellidos}` : ''" :cliente-dni="yo?.dni" :estado-pago="yo?.resumen.estado_pago" />
  </section>
</template>
