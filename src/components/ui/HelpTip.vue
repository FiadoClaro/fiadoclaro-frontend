<script setup lang="ts">
/**
 * Botón "?" de ayuda (observación del profesor: ayuda en TODOS los campos).
 * Figma 3 y 5: círculo de 16 px gris; abierto se pone verde.
 *
 * Dos formas de uso:
 *  1) Suelto: <HelpTip texto="..." /> muestra su propia tarjeta flotante debajo del "?".
 *  2) Dentro de FormField: recibe `panel-id` y NO dibuja la tarjeta; FormField la muestra
 *     debajo del campo, sin tapar otros campos (así está en el Figma).
 *
 * Accesible: se abre con el mouse (hover), con el teclado (foco con Tab; Escape cierra)
 * y con un toque en el celular (toque abre y deja fijo; otro toque o tocar fuera lo cierra).
 * El botón apunta al texto con aria-describedby.
 *
 * La tarjeta suelta se dibuja en <body> con posición fija junto al "?": así no la recortan las
 * tarjetas con overflow-hidden y nunca se sale de la pantalla (se corre a la izquierda o derecha).
 */
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'

const props = defineProps<{
  /** Texto de ayuda (para el modo suelto) */
  texto?: string
  /** Título opcional de la ayuda */
  titulo?: string
  /** Nombre del campo, para el lector de pantalla: "Ayuda: Usuario" */
  campo?: string
  /** id del panel que dibuja otro componente (modo FormField) */
  panelId?: string
}>()

/** Estado abierto/cerrado (FormField lo escucha con v-model:abierto). */
const abierto = defineModel<boolean>('abierto', { default: false })

const idPropio = `ayuda-${useId()}`
const idPanel = computed(() => props.panelId ?? idPropio)
const etiqueta = computed(() => (props.campo ? `Ayuda: ${props.campo}` : 'Ayuda'))

const fijado = ref(false) // abierto con clic/toque: no se cierra al quitar el mouse ni al perder el foco
const raiz = ref<HTMLElement | null>(null)
const boton = ref<HTMLButtonElement | null>(null)

// Posición de la tarjeta suelta (fija en la ventana), calculada desde el botón.
const ANCHO = 256
const posicion = ref({ top: 0, left: 0 })
function ubicar() {
  const r = boton.value?.getBoundingClientRect()
  if (!r) return
  // Se abre hacia la derecha del "?"; si no cabe, hacia la izquierda. Nunca fuera de la ventana.
  const maxLeft = window.innerWidth - ANCHO - 8
  const left = r.left - 8 <= maxLeft ? r.left - 8 : r.right - ANCHO
  posicion.value = { top: r.bottom + 6, left: Math.max(8, Math.min(left, maxLeft)) }
}

function abrir() {
  ubicar()
  abierto.value = true
}
function cerrar() {
  if (!fijado.value) abierto.value = false
}
function alternar() {
  ubicar()
  fijado.value = !fijado.value
  abierto.value = fijado.value
}
function cerrarDelTodo() {
  fijado.value = false
  abierto.value = false
}

// Tocar o hacer clic fuera cierra la ayuda (incluso la fijada).
function alTocarFuera(e: PointerEvent) {
  if (abierto.value && raiz.value && !raiz.value.contains(e.target as Node)) cerrarDelTodo()
}
// Si la página se desplaza o cambia de tamaño con la ayuda abierta, la tarjeta sigue al "?".
function alMover() {
  if (abierto.value && !props.panelId) ubicar()
}
onMounted(() => {
  document.addEventListener('pointerdown', alTocarFuera)
  window.addEventListener('scroll', alMover, true)
  window.addEventListener('resize', alMover)
})
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', alTocarFuera)
  window.removeEventListener('scroll', alMover, true)
  window.removeEventListener('resize', alMover)
})
</script>

<template>
  <span ref="raiz" class="relative inline-flex" @mouseenter="abrir" @mouseleave="cerrar" @keydown.esc="cerrarDelTodo">
    <button
      ref="boton"
      type="button"
      :aria-label="etiqueta"
      :aria-describedby="idPanel"
      :aria-expanded="abierto"
      :aria-controls="idPanel"
      :class="abierto ? 'bg-primary-container text-white shadow-xs' : 'bg-surface-highest text-on-surface-variant hover:bg-outline-variant'"
      class="flex size-4 items-center justify-center rounded-full text-micro font-bold leading-none transition-colors"
      @focus="abrir"
      @blur="cerrar"
      @click="alternar"
    >
      ?
    </button>

    <!-- Tarjeta flotante (solo en modo suelto), fuera del flujo para que nada la recorte -->
    <Teleport v-if="!panelId" to="body">
      <span
        v-show="abierto"
        :id="idPropio"
        role="tooltip"
        :style="{ top: `${posicion.top}px`, left: `${posicion.left}px` }"
        class="fixed z-[60] flex w-64 max-w-[calc(100vw-1rem)] gap-1 rounded-control bg-surface-inverse p-2.5 text-left normal-case shadow-btn"
      >
        <span>
          <span v-if="titulo" class="block text-label font-bold text-primary-fixed">{{ titulo }}</span>
          <span class="block text-caption font-normal tracking-normal text-on-surface-inverse">{{ texto }}</span>
        </span>
      </span>
    </Teleport>
  </span>
</template>
