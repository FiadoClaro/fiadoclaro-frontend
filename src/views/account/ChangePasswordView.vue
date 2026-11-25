<script setup lang="ts">
/**
 * Pantalla 14 — Cambiar Contraseña (Figma node 43-1026). Para los tres roles.
 * POST /iam/cambiar-password { password_actual, password_nueva, confirmacion }.
 */
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import * as iam from '@/api/iam'
import FormField from '@/components/forms/FormField.vue'
import TextInput from '@/components/forms/TextInput.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { aplicarErroresApi } from '@/utils/erroresFormulario'
import { rutaPerfil } from './cuenta'
import iconoCandado from '@/assets/icons/campo-candado.svg'
import iconoConfirmar from '@/assets/icons/campo-candado-confirmar.svg'
import iconoOjo from '@/assets/icons/campo-ojo.svg'
import iconoNota from '@/assets/icons/nota-obligatorios.svg'
import iconoGuardar from '@/assets/icons/guardar.svg'
import iconoInfo from '@/assets/icons/ayuda-info.svg'

const auth = useAuthStore()
const toast = useToastStore()
const router = useRouter()

const esquema = z
  .object({
    password_actual: z.string().min(1, 'Escribe tu contraseña actual'),
    password_nueva: z.string().min(8, 'La nueva contraseña debe tener al menos 8 caracteres').max(72),
    confirmacion: z.string(),
  })
  .refine((v) => v.password_nueva === v.confirmacion, { path: ['confirmacion'], message: 'La confirmación no coincide con la nueva contraseña' })
  .refine((v) => v.password_nueva !== v.password_actual, { path: ['password_nueva'], message: 'La nueva contraseña debe ser distinta a la actual' })
type Formulario = z.infer<typeof esquema>

const { defineField, handleSubmit, errors, setFieldError, isSubmitting } = useForm<Formulario>({
  validationSchema: toTypedSchema(esquema),
  initialValues: { password_actual: '', password_nueva: '', confirmacion: '' },
})
const [actual] = defineField('password_actual')
const [nueva] = defineField('password_nueva')
const [confirmacion] = defineField('confirmacion')
const ver = ref({ actual: false, nueva: false, confirmacion: false })

const guardar = handleSubmit(
  async (v) => {
    try {
      await iam.cambiarPassword(v)
      toast.exito('Contraseña actualizada. La próxima vez ingresa con la nueva.')
      await router.push(rutaPerfil(auth.rol))
    } catch (e) {
      const resto = aplicarErroresApi(e, (c, m) => setFieldError(c as keyof Formulario, m), ['password_actual', 'password_nueva', 'confirmacion'], [
        { patron: /actual/i, campo: 'password_actual' },
        { patron: /confirmaci[oó]n/i, campo: 'confirmacion' },
        { patron: /nueva|distinta/i, campo: 'password_nueva' },
      ])
      if (resto) toast.error(resto)
    }
  },
  () => toast.error('Revisa los campos marcados en rojo.'),
)
const err = (c: keyof Formulario) => errors.value[c] ?? null
</script>

<template>
  <section class="pb-8">
    <nav aria-label="Migas de pan" class="flex items-center gap-1 text-caption">
      <span class="text-on-surface-variant">Inicio</span>
      <span class="text-outline-variant" aria-hidden="true">/</span>
      <RouterLink :to="rutaPerfil(auth.rol)" class="text-on-surface-variant hover:underline">Mi perfil</RouterLink>
      <span class="text-outline-variant" aria-hidden="true">/</span>
      <span class="font-semibold text-primary" aria-current="page">Cambiar contraseña</span>
    </nav>
    <h1 class="mt-1 text-headline font-bold text-on-surface">Cambiar Contraseña</h1>
    <p class="text-body text-on-surface-variant">Cambia tu contraseña provisional por una que solo tú conozcas.</p>

    <form class="mt-8 flex max-w-4xl flex-col gap-6" novalidate @submit="guardar">
      <div class="overflow-hidden rounded-card bg-white shadow-xs">
        <div class="flex items-center gap-2 bg-surface-low/40 px-6 py-4">
          <span class="flex size-7 items-center justify-center rounded-full bg-surface-highest text-caption font-semibold">1</span>
          <div>
            <h2 class="text-title font-semibold">Nueva Contraseña</h2>
            <p class="text-label font-bold text-on-surface-variant">Mínimo 8 caracteres y distinta a la actual</p>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-4 px-6 pb-6 pt-4 md:grid-cols-2">
          <FormField v-slot="{ id, describedBy, invalid }" label="Contraseña actual" required :error="err('password_actual')" class="md:col-span-2" help="La contraseña con la que ingresaste hoy (la provisional, si no la cambiaste antes).">
            <TextInput :id="id" v-model="actual" :type="ver.actual ? 'text' : 'password'" :icono="iconoCandado" :icono-ancho="12" :icono-alto="15.75" :aria-describedby="describedBy" :invalid="invalid" autocomplete="current-password" class="md:max-w-md">
              <template #derecha>
                <button type="button" class="rounded-stamp p-1 hover:bg-surface-high" :aria-label="ver.actual ? 'Ocultar contraseña actual' : 'Mostrar contraseña actual'" :aria-pressed="ver.actual" @click="ver.actual = !ver.actual">
                  <img :src="iconoOjo" alt="" width="16.5" height="11.25" />
                </button>
              </template>
            </TextInput>
          </FormField>
          <FormField v-slot="{ id, describedBy, invalid }" label="Nueva contraseña" required :error="err('password_nueva')" help="Mínimo 8 caracteres. Usa letras, números y algún símbolo; no la compartas con nadie.">
            <TextInput :id="id" v-model="nueva" :type="ver.nueva ? 'text' : 'password'" :icono="iconoCandado" :icono-ancho="12" :icono-alto="15.75" :aria-describedby="describedBy" :invalid="invalid" autocomplete="new-password" maxlength="72">
              <template #derecha>
                <button type="button" class="rounded-stamp p-1 hover:bg-surface-high" :aria-label="ver.nueva ? 'Ocultar nueva contraseña' : 'Mostrar nueva contraseña'" :aria-pressed="ver.nueva" @click="ver.nueva = !ver.nueva">
                  <img :src="iconoOjo" alt="" width="16.5" height="11.25" />
                </button>
              </template>
            </TextInput>
          </FormField>
          <FormField v-slot="{ id, describedBy, invalid }" label="Confirmar nueva contraseña" required :error="err('confirmacion')" help="Escribe otra vez la nueva contraseña para evitar errores de tipeo.">
            <TextInput :id="id" v-model="confirmacion" :type="ver.confirmacion ? 'text' : 'password'" :icono="iconoConfirmar" :aria-describedby="describedBy" :invalid="invalid" autocomplete="new-password" maxlength="72">
              <template #derecha>
                <button type="button" class="rounded-stamp p-1 hover:bg-surface-high" :aria-label="ver.confirmacion ? 'Ocultar confirmación' : 'Mostrar confirmación'" :aria-pressed="ver.confirmacion" @click="ver.confirmacion = !ver.confirmacion">
                  <img :src="iconoOjo" alt="" width="16.5" height="11.25" />
                </button>
              </template>
            </TextInput>
          </FormField>
        </div>
      </div>

      <p class="flex gap-2 rounded-card bg-primary-fixed/40 p-4 text-caption" role="note">
        <img :src="iconoInfo" alt="" width="15" height="15" class="mt-0.5" />
        <span><strong>Importante:</strong> tu sesión sigue abierta después del cambio. La próxima vez ingresa con tu nueva contraseña.</span>
      </p>

      <div class="flex flex-col gap-3 rounded-card bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <p class="flex items-center gap-1 text-caption text-on-surface-variant"><img class="shrink-0" :src="iconoNota" alt="" width="15" height="13.5" /> <span>Todos los campos con (<span class="text-error">*</span>) son obligatorios.</span></p>
        <div class="flex shrink-0 gap-4">
          <RouterLink :to="rutaPerfil(auth.rol)" class="rounded-control bg-surface-high px-6 py-2.5 text-body-lg font-semibold text-primary hover:bg-surface-highest">Cancelar</RouterLink>
          <button type="submit" :disabled="isSubmitting" class="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-control bg-primary-container px-6 py-2.5 text-body-lg font-semibold text-white shadow-btn hover:bg-primary disabled:opacity-60">
            <img :src="iconoGuardar" alt="" width="13.5" height="13.5" /> {{ isSubmitting ? 'Actualizando…' : 'Actualizar contraseña' }}
          </button>
        </div>
      </div>
    </form>
  </section>
</template>
