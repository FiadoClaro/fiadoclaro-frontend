<script setup lang="ts">
/**
 * Pantalla 15 — Mi Tienda (Figma node 43-1297). Rol: ADMIN_TIENDA.
 * PATCH /iam/me/tienda: datos del negocio que ven los vecinos en el portal. El RUC no se cambia.
 */
import { computed, ref } from 'vue'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import * as iam from '@/api/iam'
import FormField from '@/components/forms/FormField.vue'
import TextInput from '@/components/forms/TextInput.vue'
import SelectInput from '@/components/forms/SelectInput.vue'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { aplicarErroresApi } from '@/utils/erroresFormulario'
import { GIRO_OTRO, GIROS } from '@/views/admin/giros'
import iconoRuc from '@/assets/icons/campo-ruc.svg'
import iconoTelefono from '@/assets/icons/campo-telefono.svg'
import iconoCorreo from '@/assets/icons/campo-correo.svg'
import iconoNota from '@/assets/icons/nota-obligatorios.svg'
import iconoGuardar from '@/assets/icons/guardar.svg'
import iconoInfo from '@/assets/icons/ayuda-info.svg'

const auth = useAuthStore()
const toast = useToastStore()
const tienda = computed(() => auth.tienda)

const esquema = z.object({
  nombre_comercial: z.string().trim().min(2, 'El nombre comercial debe tener al menos 2 caracteres').max(120),
  razon_social: z.string().trim().min(2, 'La razón social debe tener al menos 2 caracteres').max(150),
  giro: z.string().trim().min(2, 'Indica el giro comercial').max(40),
  telefono: z.string().trim().max(20),
  correo: z.string().trim().email('El correo no es válido').or(z.literal('')),
})
type Formulario = z.infer<typeof esquema>

const valoresDe = () => ({
  nombre_comercial: tienda.value?.nombre_comercial ?? '',
  razon_social: tienda.value?.razon_social ?? '',
  giro: tienda.value?.giro ?? '',
  telefono: tienda.value?.telefono ?? '',
  correo: tienda.value?.correo ?? '',
})
const { defineField, handleSubmit, errors, setFieldError, resetForm, meta, isSubmitting } = useForm<Formulario>({
  validationSchema: toTypedSchema(esquema),
  initialValues: valoresDe(),
})
const [nombreComercial] = defineField('nombre_comercial')
const [razonSocial] = defineField('razon_social')
const [giro] = defineField('giro')
const [telefono] = defineField('telefono')
const [correo] = defineField('correo')

const opcionesGiro = [...GIROS.map((g) => ({ value: g as string, label: g })), { value: GIRO_OTRO, label: 'Otro (escribir)…' }]
const giroElegido = ref<string | null>((GIROS as readonly string[]).includes(giro.value ?? '') ? (giro.value ?? null) : GIRO_OTRO)
function alElegirGiro(v: string | null) {
  giroElegido.value = v
  giro.value = v === GIRO_OTRO ? '' : (v ?? '')
}

const guardar = handleSubmit(
  async (v) => {
    try {
      auth.tienda = await iam.actualizarMiTienda({
        nombre_comercial: v.nombre_comercial,
        razon_social: v.razon_social,
        giro: v.giro,
        telefono: v.telefono.trim() || null,
        correo: v.correo.trim() || null,
      })
      resetForm({ values: valoresDe() })
      toast.exito('Se guardaron los datos de tu tienda')
    } catch (e) {
      const resto = aplicarErroresApi(e, (c, m) => setFieldError(c as keyof Formulario, m), ['nombre_comercial', 'razon_social', 'giro', 'telefono', 'correo'])
      if (resto) toast.error(resto)
    }
  },
  () => toast.error('Revisa los campos marcados en rojo.'),
)
const err = (c: keyof Formulario) => errors.value[c] ?? null
function cancelar() {
  resetForm({ values: valoresDe() })
  giroElegido.value = (GIROS as readonly string[]).includes(giro.value ?? '') ? (giro.value ?? null) : GIRO_OTRO
}
</script>

<template>
  <section class="pb-8">
    <nav aria-label="Migas de pan" class="flex items-center gap-1 text-caption">
      <span class="text-on-surface-variant">Inicio</span>
      <span class="text-outline-variant" aria-hidden="true">/</span>
      <span class="font-semibold text-primary" aria-current="page">Mi tienda</span>
    </nav>
    <h1 class="mt-1 text-headline font-bold text-on-surface">Mi Tienda</h1>
    <p class="text-body text-on-surface-variant">Datos de tu negocio que ven tus vecinos en el portal. El RUC no se puede cambiar.</p>

    <p v-if="!tienda" class="mt-8 rounded-card bg-white p-8 text-center text-body text-on-surface-variant shadow-xs">Cargando datos de la tienda…</p>
    <form v-else class="mt-8 flex max-w-4xl flex-col gap-6" novalidate @submit="guardar">
      <div class="overflow-hidden rounded-card bg-white shadow-xs">
        <div class="flex items-center gap-2 bg-surface-low/40 px-6 py-4">
          <span class="flex size-7 items-center justify-center rounded-full bg-primary-container text-caption font-semibold text-white">1</span>
          <div>
            <h2 class="text-title font-semibold">Datos de la Tienda</h2>
            <p class="text-label font-bold text-on-surface-variant">Información fiscal y de contacto del negocio</p>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-4 px-6 pb-6 pt-4 md:grid-cols-2">
          <FormField v-slot="{ id, describedBy, invalid }" label="Nombre comercial" required :error="err('nombre_comercial')" help="Nombre con el que los vecinos conocen tu negocio. Aparece en su portal.">
            <TextInput :id="id" v-model="nombreComercial" :aria-describedby="describedBy" :invalid="invalid" maxlength="120" />
          </FormField>
          <FormField v-slot="{ id, describedBy, invalid }" label="Razón social" required :error="err('razon_social')" help="Nombre legal registrado en SUNAT.">
            <TextInput :id="id" v-model="razonSocial" :aria-describedby="describedBy" :invalid="invalid" maxlength="150" />
          </FormField>
          <FormField v-slot="{ id, describedBy }" label="RUC (no editable)" help="Registro Único de Contribuyentes. No se puede cambiar; si hay un error, contacta al administrador del sistema.">
            <TextInput :id="id" :model-value="tienda.ruc" disabled :icono="iconoRuc" :aria-describedby="describedBy" />
          </FormField>
          <FormField v-slot="{ id, describedBy, invalid }" label="Giro comercial" required :error="err('giro')" help="Tipo de negocio. Si no está en la lista, elige “Otro” y escríbelo.">
            <div class="flex flex-col gap-2">
              <SelectInput :id="id" :model-value="giroElegido" :options="opcionesGiro" :aria-describedby="describedBy" :invalid="invalid && giroElegido !== GIRO_OTRO" @update:model-value="alElegirGiro" />
              <TextInput v-if="giroElegido === GIRO_OTRO" v-model="giro" :aria-describedby="describedBy" :invalid="invalid" aria-label="Giro comercial (otro)" maxlength="40" />
            </div>
          </FormField>
          <FormField v-slot="{ id, describedBy, invalid }" label="Teléfono fijo / celular de la tienda" :error="err('telefono')" help="Número de contacto del negocio (opcional).">
            <TextInput :id="id" v-model="telefono" type="tel" :icono="iconoTelefono" :icono-ancho="13.5" :icono-alto="13.5" :aria-describedby="describedBy" :invalid="invalid" maxlength="20" />
          </FormField>
          <FormField v-slot="{ id, describedBy, invalid }" label="Correo de la tienda" :error="err('correo')" help="Correo del negocio (opcional).">
            <TextInput :id="id" v-model="correo" type="email" :icono="iconoCorreo" :icono-alto="12" :aria-describedby="describedBy" :invalid="invalid" />
          </FormField>
        </div>
      </div>

      <p class="flex gap-2 rounded-card bg-primary-fixed/40 p-4 text-caption" role="note">
        <img :src="iconoInfo" alt="" width="15" height="15" class="mt-0.5" />
        <span>
          <strong>Usuarios de tus vecinos:</strong> en el portal entran con su DNI y el dominio de tu tienda, por ejemplo
          08765432@{{ tienda.dominio_portal }}. El dominio se arma con el nombre comercial; si lo cambias, solo los vecinos nuevos usarán el dominio nuevo.
        </span>
      </p>

      <div class="flex flex-col gap-3 rounded-card bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <p class="flex items-center gap-1 text-caption text-on-surface-variant"><img class="shrink-0" :src="iconoNota" alt="" width="15" height="13.5" /> <span>Todos los campos con (<span class="text-error">*</span>) son obligatorios. Tus datos personales se editan en Mi perfil.</span></p>
        <div class="flex shrink-0 gap-4">
          <button type="button" :disabled="!meta.dirty" class="rounded-control bg-surface-high px-6 py-2.5 text-body-lg font-semibold text-primary hover:bg-surface-highest disabled:opacity-50" @click="cancelar">Cancelar</button>
          <button type="submit" :disabled="isSubmitting || !meta.dirty" class="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-control bg-primary-container px-6 py-2.5 text-body-lg font-semibold text-white shadow-btn hover:bg-primary disabled:opacity-60">
            <img :src="iconoGuardar" alt="" width="13.5" height="13.5" /> {{ isSubmitting ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </div>
      </div>
    </form>
  </section>
</template>
