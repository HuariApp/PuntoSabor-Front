<script setup>
import { reactive, ref, watch, onMounted } from 'vue';
import { listCategoriesQuery } from '@/discovery/application/list-categories.query';

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
  submitting: { type: Boolean, default: false },
  submitText: { type: String, default: 'Guardar' }
});
const emit = defineEmits(['update:modelValue','submit']);

const form = reactive({
  name: '',
  categoryId: null,
  address: '',
  phone: '',
  imageUrl: '',
  description: ''
});

const formError = ref('');
const categories = ref([]);
const categoriesError = ref(false);

onMounted(async () => {
  try {
    categories.value = (await listCategoriesQuery()) || [];
  } catch (_) {
    categoriesError.value = true;
  }
});

watch(
    () => props.modelValue,
    (v) => Object.assign(form, v || {}),
    { immediate: true }
);

watch(
    form,
    () => emit('update:modelValue', { ...form }),
    { deep: true }
);

function onSubmit(e) {
  e.preventDefault();

  if (!form.name || !form.categoryId || !form.address) {
    formError.value = 'Por favor completa todos los campos obligatorios.';
    return;
  }

  formError.value = '';
  // El backend valida el nombre `category`, no solo el id.
  const picked = categories.value.find(c => Number(c.id) === Number(form.categoryId));
  emit('submit', {
    ...form,
    category: picked?.name || '',
    categoryId: Number(form.categoryId)
  });
}
</script>

<template>
  <form class="card" @submit="onSubmit" style="max-width:720px;margin:0 auto">
    <h2 class="section-title">{{ submitText }}</h2>

    <p v-if="formError" class="form-error" role="alert">
      {{ formError }}
    </p>

    <label for="hf-name">Nombre *</label>
    <input id="hf-name" v-model.trim="form.name" required />

    <label for="hf-category">Categoría *</label>
    <select id="hf-category" v-model="form.categoryId" required>
      <option :value="null" disabled>Selecciona una categoría</option>
      <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <p v-if="categoriesError" class="form-error" role="alert">
      No se pudo cargar el catálogo de categorías.
    </p>

    <label for="hf-address">Dirección *</label>
    <input id="hf-address" v-model.trim="form.address" required />

    <label for="hf-phone">Teléfono</label>
    <input id="hf-phone" v-model.trim="form.phone" />

    <label for="hf-img">Imagen (URL)</label>
    <input id="hf-img" v-model.trim="form.imageUrl" />

    <label for="hf-description">Descripción</label>
    <textarea id="hf-description" v-model.trim="form.description" rows="4"></textarea>

    <div style="display:flex;gap:12px;justify-content:flex-end;margin-top:14px">
      <button type="submit" class="ps-btn" :disabled="submitting">
        {{ submitText }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.card{
  background:#fff;
  border-radius:18px;
  padding:18px;
  box-shadow: var(--shadow-1,0 6px 18px rgba(0,0,0,.06));
}
.section-title{ margin:0 0 12px 0 }
label{
  display:block;
  font-weight:600;
  margin:12px 0 6px;
}
input, textarea, select{
  width:100%;
  padding:10px 12px;
  border-radius:12px;
  border:1px solid #ddd;
  outline:none;
  transition: border-color .15s ease, box-shadow .15s ease;
}
input:focus-visible, textarea:focus-visible, select:focus-visible{
  border-color: var(--orange,#e3891b);
  box-shadow: 0 0 0 3px rgba(227,137,27,.25);
}
.ps-btn{
  padding:10px 16px;
  border:none;
  border-radius:18px;
  background:var(--orange,#e3891b);
  color:#fff;
  cursor:pointer;
}
.ps-btn[disabled]{
  opacity:.6;
  cursor:default;
}
.form-error{
  color:#b3261e;
  margin:0 0 8px;
  font-size:.9rem;
}
</style>
