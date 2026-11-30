<script setup>
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import HuariqueForm from '../components/huarique-form.vue';
import { updateHuarique } from '@/discovery/application/update-huarique.usecase';
import { DiscoveryRepository } from '@/discovery/infrastructure/discovery.repository';

const route = useRoute();
const id = route.params.id;
const model = ref({});
const loading = ref(false);

const loadError = ref('');

onMounted(async () => {
  try {
    model.value = await DiscoveryRepository.getHuariqueById(id);
  } catch (err) {
    loadError.value = err?.message || 'No se pudo cargar el huarique.';
  }
});

const submitError = ref('');

async function onSubmit(payload){
  loading.value = true;
  submitError.value = '';
  try{
    await updateHuarique(id, payload);
    alert('Huarique actualizado');
  } catch (err) {
    submitError.value = err?.message || 'No se pudo guardar el huarique.';
  } finally{
    loading.value = false;
  }
}
</script>

<template>
  <section class="wrap" aria-labelledby="title">
    <h1 id="title" class="section-title">Editar huarique</h1>

    <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>
    <p v-if="submitError" class="error" role="alert">{{ submitError }}</p>

    <HuariqueForm v-if="model && model.id" v-model="model" :submitting="loading" submitText="Guardar cambios" @submit="onSubmit"/>
  </section>
</template>
