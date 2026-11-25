<script setup lang="ts">
/**
 * Pantalla 13 — Mi Perfil (Figma node 43-755). Para los tres roles.
 * PATCH /iam/me: el usuario no se cambia; el vecino solo cambia teléfono y correo
 * (su nombre lo administra la tienda).
 * Foto: no se suben archivos; un modal pide el enlace (URL) de una foto ya publicada.
 */
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import { z } from 'zod'
import * as iam from '@/api/iam'
import FormField from '@/components/forms/FormField.vue'
import TextInput from '@/components/forms/TextInput.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import { ApiError } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { aplicarErroresApi } from '@/utils/erroresFormulario'
import { formatDateTime } from '@/utils/format'
import { rutaContrasena } from './cuenta'
import iconoPersona from '@/assets/icons/campo-persona.svg'
import iconoCelular from '@/assets/icons/campo-celular.svg'
import iconoArroba from '@/assets/icons/campo-arroba.svg'
import iconoNota from '@/assets/icons/nota-obligatorios.svg'
import iconoGuardar from '@/assets/icons/guardar.svg'
import iconoCandado from '@/assets/icons/campo-candado.svg'
import iconoInfo from '@/assets/icons/ayuda-info.svg'

const auth = useAuthStore()
const toast = useToastStore()
const esVecino = computed(() => auth.rol === 'CLIENTE')

const esquema = z.object({
  nombre: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(120),
  telefono: z.string().trim().min(6, 'Indica un teléfono de al menos 6 dígitos').max(20),
  correo: z.string().trim().email('El correo no es válido'),
})
type Formulario = z.infer<typeof esquema>

const { defineField, handleSubmit, errors, setFieldError, resetForm, meta, isSubmitting } = useForm<Formulario>({
  validationSchema: toTypedSchema(esquema),
  initialValues: {
    nombre: auth.usuario?.nombre ?? '',
    telefono: auth.usuario?.telefono ?? '',
    correo: auth.usuario?.correo ?? '',
  },
})
const [nombre] = defineField('nombre')
const [telefono] = defineField('telefono')
const [correo] = defineField('correo')

const guardar = handleSubmit(
  async (v) => {
    try {
      // El vecino no envía su nombre (el backend lo rechazaría).
      const u = await iam.actualizarPerfil(esVecino.value ? { telefono: v.telefono, correo: v.correo } : v)
      auth.usuario = u
      resetForm({ values: { nombre: u.nombre, telefono: u.telefono ?? '', correo: u.correo ?? '' } })
      toast.exito('Se guardaron los cambios de tu perfil')
    } catch (e) {
      const resto = aplicarErroresApi(e, (c, m) => setFieldError(c as keyof Formulario, m), ['nombre', 'telefono', 'correo'])
      if (resto) toast.error(resto)
    }
  },
  () => toast.error('Revisa los campos marcados en rojo.'),
)
const err = (c: keyof Formulario) => errors.value[c] ?? null
function cancelar() {
  resetForm()
}

// ---- Foto de perfil (solo el enlace) ----
const modalFoto = ref(false)
const urlFoto = ref('')
const errorFoto = ref<string | null>(null)
const guardandoFoto = ref(false)
const esEnlace = (v: string) => /^https?:\/\/\S+$/i.test(v.trim())

function abrirFoto() {
  urlFoto.value = auth.usuario?.foto_url ?? ''
  errorFoto.value = null
  modalFoto.value = true
}
async function enviarFoto(foto: string | null, mensaje: string) {
  guardandoFoto.value = true
  try {
    auth.usuario = await iam.actualizarPerfil({ foto_url: foto })
    modalFoto.value = false
    toast.exito(mensaje)
  } catch (e) {
    const texto = e instanceof ApiError ? e.message : 'No se pudo guardar la foto'
    if (modalFoto.value) errorFoto.value = texto
    else toast.error(texto)
  } finally {
    guardandoFoto.value = false
  }
}
function guardarFoto() {
  if (!esEnlace(urlFoto.value)) {
    errorFoto.value = 'Pega un enlace que empiece con http:// o https://'
    return
  }
  void enviarFoto(urlFoto.value.trim(), 'Se actualizó tu foto de perfil')
}
const quitarFoto = () => enviarFoto(null, 'Se quitó tu foto de perfil')
</script>

<template>
  <section class="pb-8">
    <nav aria-label="Migas de pan" class="flex items-center gap-1 text-caption">
      <span class="text-on-surface-variant">Inicio</span>
      <span class="text-outline-variant" aria-hidden="true">/</span>
      <span class="font-semibold text-primary" aria-current="page">Mi perfil</span>
    </nav>
    <h1 class="mt-1 text-headline font-bold text-on-surface">Mi Perfil</h1>
    <p class="text-body text-on-surface-variant">Tus datos de acceso y de contacto. El usuario no se puede cambiar.</p>

    <form class="mt-8 flex max-w-4xl flex-col gap-6" novalidate @submit="guardar">
      <!-- Foto -->
      <div class="flex flex-col gap-4 rounded-card bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <UserAvatar :nombre="auth.usuario?.nombre" :foto="auth.usuario?.foto_url" tamano="lg" />
        <div class="min-w-0 flex-1">
          <p class="truncate text-title font-semibold">{{ auth.usuario?.nombre }}</p>
          <p class="text-caption text-on-surface-variant">{{ auth.usuario?.foto_url ? 'Foto tomada de un enlace.' : 'Sin foto: se muestran tus iniciales.' }}</p>
        </div>
        <div class="flex gap-2">
          <button v-if="auth.usuario?.foto_url" type="button" :disabled="guardandoFoto" class="rounded-control bg-surface-high px-4 py-2 text-body font-semibold text-primary hover:bg-surface-highest disabled:opacity-60" @click="quitarFoto">Quitar foto</button>
          <button type="button" class="rounded-control bg-primary-container px-4 py-2 text-body font-semibold text-white shadow-btn hover:bg-primary" @click="abrirFoto">
            {{ auth.usuario?.foto_url ? 'Cambiar foto' : 'Agregar foto' }}
          </button>
        </div>
      </div>

      <!-- 1. Acceso -->
      <div class="overflow-hidden rounded-card bg-white shadow-xs">
        <div class="flex items-center gap-2 bg-surface-low/40 px-6 py-4">
          <span class="flex size-7 items-center justify-center rounded-full bg-surface-highest text-caption font-semibold">1</span>
          <div>
            <h2 class="text-title font-semibold">Datos de Acceso</h2>
            <p class="text-label font-bold text-on-surface-variant">Último acceso: {{ auth.usuario?.ultimo_acceso ? formatDateTime(auth.usuario.ultimo_acceso) : '—' }}</p>
          </div>
        </div>
        <div class="px-6 pb-6 pt-4">
          <FormField v-slot="{ id, describedBy }" label="Usuario (no editable)" help="Con este usuario inicias sesión. No se puede cambiar; si necesitas otro, pídeselo al administrador.">
            <TextInput :id="id" :model-value="auth.usuario?.username ?? ''" disabled :icono="iconoPersona" :aria-describedby="describedBy" class="md:max-w-md" />
          </FormField>
        </div>
      </div>

      <!-- 2. Datos personales -->
      <div class="overflow-hidden rounded-card bg-white shadow-xs">
        <div class="flex items-center gap-2 bg-surface-low/40 px-6 py-4">
          <span class="flex size-7 items-center justify-center rounded-full bg-primary-fixed text-caption font-semibold text-primary-on-fixed-variant">2</span>
          <div>
            <h2 class="text-title font-semibold">Datos Personales</h2>
            <p class="text-label font-bold text-on-surface-variant">Nombre, teléfono y correo de contacto</p>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-4 px-6 pb-6 pt-4 md:grid-cols-2">
          <FormField v-slot="{ id, describedBy, invalid }" label="Nombre completo" :required="!esVecino" :error="err('nombre')" class="md:col-span-2"
            :help="esVecino ? 'Tu nombre lo administra la tienda. Si está mal escrito, pídeles que lo corrijan.' : 'Tu nombre tal como aparece en la plataforma.'">
            <TextInput :id="id" v-model="nombre" :disabled="esVecino" :icono="iconoPersona" :aria-describedby="describedBy" :invalid="invalid" class="md:max-w-md" autocomplete="name" />
          </FormField>
          <FormField v-slot="{ id, describedBy, invalid }" label="Teléfono celular personal" required :error="err('telefono')" help="Celular para que te contacten (mínimo 6 dígitos).">
            <TextInput :id="id" v-model="telefono" type="tel" :icono="iconoCelular" :icono-ancho="11.25" :icono-alto="16.5" :aria-describedby="describedBy" :invalid="invalid" maxlength="20" autocomplete="tel" />
          </FormField>
          <FormField v-slot="{ id, describedBy, invalid }" label="Correo electrónico personal" required :error="err('correo')" help="Correo de contacto, ej. nombre@gmail.com.">
            <TextInput :id="id" v-model="correo" type="email" :icono="iconoArroba" :aria-describedby="describedBy" :invalid="invalid" autocomplete="email" />
          </FormField>
        </div>
      </div>

      <p v-if="esVecino" class="flex gap-2 rounded-card bg-primary-fixed/40 p-4 text-caption" role="note">
        <img :src="iconoInfo" alt="" width="15" height="15" class="mt-0.5" />
        <span><strong>Como vecino:</strong> tu nombre lo administra la tienda. Desde tu perfil solo puedes cambiar tu teléfono, tu correo y tu contraseña.</span>
      </p>

      <!-- Contraseña -->
      <div class="flex flex-col gap-3 rounded-card bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <p class="flex items-center gap-1 text-caption text-on-surface-variant"><img :src="iconoNota" alt="" width="15" height="13.5" /> Contraseña: •••••••• · Cambia la contraseña provisional que te dieron.</p>
        <RouterLink :to="rutaContrasena(auth.rol)" class="flex items-center justify-center gap-1 rounded-control bg-primary-container px-6 py-2.5 text-body-lg font-semibold text-white shadow-btn hover:bg-primary">
          <img :src="iconoCandado" alt="" width="12" height="15.75" class="brightness-0 invert" /> Cambiar contraseña
        </RouterLink>
      </div>

      <!-- Acciones -->
      <div class="flex flex-col gap-3 rounded-card bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <p class="flex items-center gap-1 text-caption text-on-surface-variant"><img class="shrink-0" :src="iconoNota" alt="" width="15" height="13.5" /> <span>Todos los campos con (<span class="text-error">*</span>) son obligatorios.</span></p>
        <div class="flex shrink-0 gap-4">
          <button type="button" :disabled="!meta.dirty" class="rounded-control bg-surface-high px-6 py-2.5 text-body-lg font-semibold text-primary hover:bg-surface-highest disabled:opacity-50" @click="cancelar">Cancelar</button>
          <button type="submit" :disabled="isSubmitting || !meta.dirty"
            class="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-control bg-primary-container px-6 py-2.5 text-body-lg font-semibold text-white shadow-btn hover:bg-primary disabled:opacity-60">
            <img :src="iconoGuardar" alt="" width="13.5" height="13.5" /> {{ isSubmitting ? 'Guardando…' : 'Guardar cambios' }}
          </button>
        </div>
      </div>
    </form>

    <ConfirmDialog
      v-model:open="modalFoto"
      variante="centrado"
      tono="positivo"
      titulo="Foto de perfil"
      :icono="iconoPersona"
      confirm-text="Guardar foto"
      :loading="guardandoFoto"
      :error="errorFoto"
      @confirm="guardarFoto"
    >
      <p>Pega el enlace de una foto que ya esté publicada en internet (no se suben archivos).</p>
      <div class="mt-4 flex items-center gap-3">
        <UserAvatar :nombre="auth.usuario?.nombre" :foto="esEnlace(urlFoto) ? urlFoto.trim() : null" tamano="lg" />
        <div class="flex-1">
          <FormField v-slot="{ id, describedBy }" label="Enlace de la foto (URL)" required help="Copia la dirección de la imagen (clic derecho → “Copiar dirección de imagen”). Debe empezar con https://. Si el enlace no carga, se mostrarán tus iniciales.">
            <TextInput :id="id" v-model="urlFoto" type="url" placeholder="https://…" :aria-describedby="describedBy" :invalid="!!errorFoto" maxlength="500" @keydown.enter.prevent="guardarFoto" />
          </FormField>
        </div>
      </div>
    </ConfirmDialog>
  </section>
</template>
