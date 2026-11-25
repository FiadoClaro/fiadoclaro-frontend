<script setup lang="ts">
/**
 * Hora en formato de 24 h ("HH:mm"), que es lo que acepta el backend.
 * No usa el <input type="time"> nativo porque el navegador muestra a.m./p.m. según su idioma.
 * Mientras se escribe, solo deja dígitos y pone los ":" solo (1800 → 18:00).
 */
import iconoHora from '@/assets/icons/campo-hora.svg'
import { clasesCampo, type VarianteCampo } from './estilos'

defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{ invalid?: boolean; variante?: VarianteCampo; disabled?: boolean }>(), {
  invalid: false,
  variante: 'relleno',
  disabled: false,
})

const modelo = defineModel<string | null>({ default: '' })

function alEscribir(e: Event) {
  const campo = e.target as HTMLInputElement
  const digitos = campo.value.replace(/\D/g, '').slice(0, 4)
  const texto = digitos.length > 2 ? `${digitos.slice(0, 2)}:${digitos.slice(2)}` : digitos
  campo.value = texto // refleja el formato aunque el modelo no cambie
  modelo.value = texto
}

// "9:5" o "9" al salir del campo → "09:05" / "09:00".
function alSalir() {
  const m = /^(\d{1,2})(?::(\d{0,2}))?$/.exec(modelo.value ?? '')
  if (!m) return
  modelo.value = `${m[1]!.padStart(2, '0')}:${(m[2] || '0').padStart(2, '0')}`
}
</script>

<template>
  <div class="relative w-full">
    <img :src="iconoHora" alt="" width="13.33" height="13.33" class="pointer-events-none absolute left-[11px] top-1/2 -translate-y-1/2" />
    <input
      v-bind="$attrs"
      :value="modelo"
      type="text"
      inputmode="numeric"
      maxlength="5"
      placeholder="HH:mm"
      autocomplete="off"
      :disabled="disabled"
      :aria-invalid="invalid || undefined"
      :class="clasesCampo(variante, invalid)"
      class="pl-8 pr-2 font-semibold tabular-nums"
      @input="alEscribir"
      @blur="alSalir"
    />
  </div>
</template>
