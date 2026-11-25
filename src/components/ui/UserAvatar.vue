<script setup lang="ts">
/**
 * Avatar redondo de una persona: su foto (si tiene enlace y carga) o sus iniciales.
 * La foto es solo un enlace (foto_url); no se suben archivos.
 */
import { ref, watch } from 'vue'
import { iniciales } from '@/layouts/nav'

const props = withDefaults(defineProps<{ nombre: string | null | undefined; foto?: string | null; tamano?: 'sm' | 'lg' }>(), {
  foto: null,
  tamano: 'sm',
})

// Si el enlace no carga (roto o no es imagen), se vuelve a las iniciales.
const fallo = ref(false)
watch(
  () => props.foto,
  () => (fallo.value = false),
)
</script>

<template>
  <span
    :class="tamano === 'lg' ? 'size-16 text-title' : 'size-8 text-caption'"
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-fixed font-semibold text-primary"
    aria-hidden="true"
  >
    <img v-if="foto && !fallo" :src="foto" alt="" class="size-full object-cover" referrerpolicy="no-referrer" @error="fallo = true" />
    <template v-else>{{ iniciales(nombre) }}</template>
  </span>
</template>
