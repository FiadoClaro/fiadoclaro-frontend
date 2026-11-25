<script setup lang="ts">
/** Detalle de un listado mío (/portal/listados/:id, Figma 11). Reutiliza el de la fase 8, sin botón de pago. */
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import * as portal from '@/api/portal'
import { ApiError } from '@/api/http'
import ListadoDetalle from '@/components/statements/ListadoDetalle.vue'
import type { EstadoCuentaOut } from '@/types/api'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()
const id = computed(() => Number(route.params.id))
const listado = ref<EstadoCuentaOut | null>(null)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    listado.value = await portal.listado(id.value)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'No se pudo cargar el listado.'
  }
})
</script>

<template>
  <section class="pb-8">
    <nav aria-label="Migas de pan" class="flex items-center gap-1 text-caption">
      <RouterLink :to="{ name: 'portal-listados' }" class="text-on-surface-variant hover:underline">Mis listados</RouterLink>
      <span class="text-outline-variant" aria-hidden="true">/</span>
      <span class="font-semibold text-primary" aria-current="page">Listado de pago</span>
    </nav>
    <h1 class="pb-6 text-headline font-bold text-on-surface">Listado de Pago del Periodo</h1>
    <p v-if="error" role="alert" class="rounded-card bg-error-container p-6 text-body font-semibold text-error">{{ error }}</p>
    <p v-else-if="!listado" class="rounded-card bg-white p-8 text-center text-body text-on-surface-variant shadow-xs">Cargando…</p>
    <ListadoDetalle v-else :listado="listado" :tienda-nombre="auth.tienda?.nombre_comercial" :tienda-ruc="auth.tienda?.ruc">
      <template #acciones>
        <p v-if="listado.estado === 'PENDIENTE'" class="rounded-card bg-surface-low p-4 text-caption text-on-surface-variant">
          Para pagar, acércate a la tienda. El monto final se calcula el día en que pagas (si hay atraso, incluye la mora).
        </p>
      </template>
    </ListadoDetalle>
  </section>
</template>
