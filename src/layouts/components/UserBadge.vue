<script setup lang="ts">
/**
 * Usuario de la sesión en la cabecera: avatar (foto por enlace o iniciales), nombre y
 * (opcional) una etiqueta de rol. La foto se cambia en Mi perfil.
 */
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import UserAvatar from '@/components/ui/UserAvatar.vue'

defineProps<{ etiqueta?: string }>()

const auth = useAuthStore()
const nombre = computed(() => auth.usuario?.nombre ?? '')
</script>

<template>
  <div class="flex items-center gap-2">
    <UserAvatar :nombre="nombre" :foto="auth.usuario?.foto_url" />
    <div class="hidden min-w-0 sm:block">
      <p class="truncate text-caption font-semibold text-on-surface">{{ nombre }}</p>
      <p v-if="etiqueta" class="text-label font-bold text-on-surface-variant">{{ etiqueta }}</p>
    </div>
  </div>
</template>
