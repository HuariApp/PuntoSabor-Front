<template>
  <section class="wrap owner-form" aria-labelledby="title">
    <header class="page-head">
      <h1 id="title" class="section-title">{{ $t('ownerNew.title') }}</h1>
      <p class="section-sub">{{ $t('ownerNew.subtitle') }}</p>
    </header>

    <!-- TBS-05: aviso de registro en progreso guardado localmente -->
    <div v-if="hasDraftBanner" class="draft-banner" role="status" data-testid="draft-banner">
      <p>Tienes un registro de huarique sin terminar. ¿Deseas continuarlo desde donde lo dejaste?</p>
      <div class="draft-banner__actions">
        <button type="button" class="btn-ghost" @click="resumeDraft">Continuar registro</button>
        <button type="button" class="btn-ghost" @click="discardDraft">Empezar de nuevo</button>
      </div>
    </div>

    <!-- TBS-04: indicador de pasos -->
    <nav class="steps" aria-label="Pasos del registro" data-testid="steps-indicator">
      <span
          v-for="n in 3"
          :key="n"
          class="steps__item"
          :class="{ 'steps__item--active': step === n, 'steps__item--done': step > n }"
      >
        {{ n }}. {{ stepTitle(n) }}
      </span>
    </nav>

    <p v-if="stepError" class="form-error" role="alert" data-testid="step-error">{{ stepError }}</p>

    <div class="sheet">
      <form class="form-grid" @submit.prevent="onSubmit">

        <div class="col" v-show="step === 1">
          <section class="card">
            <div class="card__head">
              <span class="badge-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" class="ico-svg">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M8.25 3.75v6m-3-6v6m6-6v6M5.25 9.75s0 3 3 3 3-3 3-3M15.75 4.5l4.5 4.5m0-4.5-4.5 4.5M18 14.25v6"/>
                </svg>
              </span>
              <h3 class="card__title">{{ $t('ownerNew.sections.data') }}</h3>
            </div>

            <div class="card__body">
              <div class="field-row">
                <div>
                  <label for="on-name">{{ $t('ownerNew.labels.name') }}</label>
                  <input id="on-name" v-model.trim="model.name" required :placeholder="$t('ownerNew.labels.name')" />
                </div>
                <div>
                  <label for="on-category">{{ $t('ownerNew.labels.category') }}</label>
                  <select id="on-category" v-model="model.categoryId" required>
                    <option :value="null" disabled>{{ $t('ownerNew.labels.select') }}</option>
                    <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
                  </select>
                  <p v-if="categoriesError" class="form-error" role="alert">
                    No se pudo cargar el catálogo de categorías.
                  </p>
                </div>
              </div>

              <div class="field-row">
                <div>
                  <label for="on-price">{{ $t('ownerNew.labels.avgPrice') }}</label>
                  <input id="on-price" type="number" min="0" step="0.1" v-model.number="model.avgPrice" :placeholder="$t('ownerNew.labels.avgPrice')" />
                </div>
                <div>
                  <label for="on-district">{{ $t('ownerNew.labels.district') }}</label>
                  <input id="on-district" v-model.trim="model.district" :placeholder="$t('ownerNew.labels.district')" />
                </div>
              </div>

              <label class="check">
                <input type="checkbox" v-model="model.nearMe" />
                <span class="pill pill--ghost">{{ $t('ownerNew.labels.nearMe') }}</span>
              </label>
            </div>
          </section>

          <section class="card">
            <div class="card__head">
              <span class="badge-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" class="ico-svg">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M12 11.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5Z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M19.5 10.5c0 5.25-7.5 10.125-7.5 10.125S4.5 15.75 4.5 10.5a7.5 7.5 0 1 1 15 0Z"/>
                </svg>
              </span>
              <h3 class="card__title">{{ $t('ownerNew.sections.address') }}</h3>
            </div>

            <div class="card__body">
              <div class="field-row">
                <div>
                  <label for="on-street">{{ $t('ownerNew.labels.street') }}</label>
                  <input id="on-street" v-model.trim="model.address" required :placeholder="$t('ownerNew.placeholders.street')" />
                </div>
                <div>
                  <label for="on-city">{{ $t('ownerNew.labels.city') }}</label>
                  <input id="on-city" v-model.trim="model.city" :placeholder="$t('ownerNew.placeholders.city')" />
                </div>
              </div>

              <div class="field-row">
                <div>
                  <label for="on-reference">{{ $t('ownerNew.labels.reference') }}</label>
                  <input id="on-reference" v-model.trim="model.reference" :placeholder="$t('ownerNew.placeholders.reference')" />
                </div>
                <div>
                  <label for="on-phone">{{ $t('ownerNew.labels.phone') }}</label>
                  <input id="on-phone" v-model.trim="model.phone" :placeholder="$t('ownerNew.placeholders.phone')" />
                </div>
              </div>
            </div>
          </section>
        </div>

        <div class="col">
          <section class="card" v-show="step === 2">
            <div class="card__head">
              <span class="badge-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" class="ico-svg">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M12 6v6l4 2"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>
                </svg>
              </span>
              <h3 class="card__title">{{ $t('ownerNew.sections.schedules') }}</h3>
            </div>

            <div class="card__body">
              <label class="check">
                <input type="checkbox" v-model="model.closed" />
                <span class="tag tag--warn">{{ $t('ownerNew.labels.closed') }}</span>
              </label>

              <div class="field-row align-end">
                <div>
                  <label for="on-openAt">{{ $t('ownerNew.labels.openAt') }}</label>
                  <div class="control-with-ico">
                    <span class="ico" aria-hidden="true">
                      <svg viewBox="0 0 24 24" class="ico-svg sm">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                              d="M12 6v6l4 2"/>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                              d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>
                      </svg>
                    </span>
                    <input id="on-openAt" type="time" v-model="model.openAt" />
                  </div>
                </div>

                <div>
                  <label for="on-closeAt">{{ $t('ownerNew.labels.closeAt') }}</label>
                  <div class="control-with-ico">
                    <span class="ico" aria-hidden="true">
                      <svg viewBox="0 0 24 24" class="ico-svg sm">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                              d="M12 6v6l4 2"/>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                              d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>
                      </svg>
                    </span>
                    <input id="on-closeAt" type="time" v-model="model.closeAt" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="card" v-show="step === 2">
            <div class="card__head">
              <span class="badge-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" class="ico-svg">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M6 3.75 8 5.25l2-1.5 2 1.5 2-1.5 2 1.5 2-1.5V20.25l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5V3.75Z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M8.25 8.25h7.5m-7.5 3h7.5m-7.5 3h4.5"/>
                </svg>
              </span>
              <h3 class="card__title">{{ $t('ownerNew.sections.services') }}</h3>
            </div>

            <div class="card__body">
              <div class="chips">
                <label class="chip">
                  <input type="checkbox" v-model="model.services.delivery" />
                  <span class="tag">{{ $t('ownerNew.labels.delivery') }}</span>
                </label>
                <label class="chip">
                  <input type="checkbox" v-model="model.services.takeaway" />
                  <span class="tag">{{ $t('ownerNew.labels.takeaway') }}</span>
                </label>
                <label class="chip">
                  <input type="checkbox" v-model="model.services.dinein" />
                  <span class="tag">{{ $t('ownerNew.labels.dinein') }}</span>
                </label>
              </div>
            </div>
          </section>

          <section class="card" v-show="step === 3">
            <div class="card__head">
              <span class="badge-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" class="ico-svg">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"
                        d="M8.25 6.75h10.5M8.25 12h10.5M8.25 17.25h10.5M4.5 6.75h.008v.008H4.5V6.75Zm0 5.25h.008v.008H4.5V12Zm0 5.25h.008v.008H4.5v-.008Z"/>
                </svg>
              </span>
              <h3 class="card__title">{{ $t('ownerNew.sections.menu') }}</h3>
            </div>

            <div class="card__body">
              <div class="menu-row">
                <input :aria-label="$t('ownerNew.labels.itemName')" :placeholder="$t('ownerNew.labels.itemName')" v-model.trim="menuItem.name" />
                <input type="number" min="0" step="0.1" :aria-label="$t('ownerNew.labels.price')" :placeholder="$t('ownerNew.labels.price')" v-model.number="menuItem.price" />
                <input :aria-label="$t('ownerNew.labels.section')" :placeholder="$t('ownerNew.labels.section')" v-model.trim="menuItem.section" />
                <button type="button" class="btn-ghost" :disabled="!menuItem.name" @click="addItem">
                  {{ $t('ownerNew.labels.addItem') }}
                </button>
              </div>

              <ul class="menu-list">
                <li v-for="(it, i) in model.menu" :key="i">
                  <span>{{ it.name }} — S/ {{ it.price }} ({{ it.section }})</span>
                  <button type="button" class="icon" @click="removeItem(i)" :aria-label="$t('ownerNew.labels.remove')">✕</button>
                </li>
              </ul>

              <p class="hint">
                Nota: el endpoint de creación aún no recibe el menú, así que estos platos
                quedan guardados solo en tu borrador local.
              </p>
            </div>
          </section>
        </div>

        <p v-if="saveError" class="error" role="alert">{{ saveError }}</p>

        <div class="actions">
          <button
              v-if="step > 1"
              type="button"
              class="btn-ghost"
              data-testid="step-prev"
              @click="prevStep"
          >Anterior</button>

          <button
              v-if="step < 3"
              type="button"
              class="btn"
              data-testid="step-next"
              @click="nextStep"
          >Siguiente</button>

          <button
              v-else
              class="btn"
              type="submit"
              :disabled="!canSave || saving"
              data-testid="step-submit"
          >{{ saving ? $t('common.saving') : $t('ownerNew.labels.save') }}</button>
        </div>
      </form>
    </div>
  </section>
</template>

<script setup>
import { reactive, computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { createHuarique } from '@/discovery/application/create-huarique.usecase';
import { listCategoriesQuery } from '@/discovery/application/list-categories.query';
import { getSession } from '@/auth/application/get-session.query';

const router = useRouter();
const saving = ref(false);
const saveError = ref('');

// Catálogo real del backend: el POST de /huariques exige categoryId numérico
const categories = ref([]);
const categoriesError = ref(false);

// ── TBS-04: registro en 3 pasos ──────────────────────────────────
const DRAFT_KEY = 'ps-huarique-draft'
const step = ref(1)
const stepError = ref('')

// ── TBS-05: borrador en localStorage ─────────────────────────────
const hasDraftBanner = ref(false)

function stepTitle(n) {
  return ['Datos básicos', 'Horarios y servicios', 'Menú'][n - 1] || ''
}

function validateStep() {
  if (step.value === 1) {
    if (!model.name?.trim()) { stepError.value = 'El nombre del huarique es obligatorio.'; return false }
    if (!model.categoryId)   { stepError.value = 'Selecciona una categoría.'; return false }
    if (!model.address?.trim()) { stepError.value = 'La dirección es obligatoria.'; return false }
  }
  stepError.value = ''
  return true
}

function saveDraft() {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ step: step.value, model: { ...model, services: { ...model.services }, menu: model.menu.map(i => ({ ...i })) } }))
  } catch (_) { /* ignora si storage no disponible */ }
}

function nextStep() {
  if (!validateStep()) return
  saveDraft()
  step.value++
}

function prevStep() {
  stepError.value = ''
  step.value--
}

function resumeDraft() {
  hasDraftBanner.value = false
}

function discardDraft() {
  try { localStorage.removeItem(DRAFT_KEY) } catch (_) {}
  hasDraftBanner.value = false
  step.value = 1
}

onMounted(async () => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (raw) {
      const draft = JSON.parse(raw)
      if (draft && draft.model) {
        Object.assign(model, draft.model)
        step.value = draft.step || 1
        hasDraftBanner.value = true
      }
    }
  } catch (_) {}

  try {
    const cats = await listCategoriesQuery()
    categories.value = Array.isArray(cats) ? cats : []
    // Si el borrador guardó un id que ya no existe en el catálogo, limpiamos
    if (model.categoryId != null && !categories.value.some(c => c.id === model.categoryId)) {
      model.categoryId = null
    }
  } catch (_) {
    categoriesError.value = true
  }
})

const model = reactive({
  name:'', categoryId:null, avgPrice:0, district:'',
  nearMe:false, address:'', city:'', reference:'', phone:'',
  openAt:'09:00', closeAt:'22:00', closed:false,
  services:{ delivery:true, takeaway:true, dinein:true },
  menu:[]
});

const menuItem = reactive({ name:'', price:0, section:'' });

const canSave = computed(() =>
    model.name?.trim() && model.categoryId && model.address?.trim()
);

function addItem(){
  if(!menuItem.name) return;
  model.menu.push({ name:menuItem.name, price:menuItem.price, section:menuItem.section });
  Object.assign(menuItem, { name:'', price:0, section:'' });
}
function removeItem(i){ model.menu.splice(i,1); }

/**
 * Mapea el modelo del formulario al DTO `CreateHuariqueResource` del backend.
 * El backend espera enteros/booleanos con nombres concretos: enviar los campos
 * crudos del formulario (categoryId string, avgPrice, services.*) produce un 400.
 */
function buildPayload() {
  const session = getSession();
  const ownerId = Number(session?.id);

  // El backend valida el NOMBRE `category` (no el id): sin él responde
  // 400 "The Category field is required.", aunque el categoryId sea válido.
  const category = categories.value.find(c => Number(c.id) === Number(model.categoryId));

  return {
    name: model.name,
    category: category?.name || '',
    categoryId: Number(model.categoryId),
    price: Number(model.avgPrice) || 0,
    district: model.district,
    address: model.address,
    phone: model.phone,
    openAt: model.openAt,
    closeAt: model.closeAt,
    deliveryAvailable: !!model.services.delivery,
    takeawayAvailable: !!model.services.takeaway,
    dineInAvailable: !!model.services.dinein,
    ...(Number.isFinite(ownerId) && ownerId > 0 ? { ownerId } : {})
  };
}

async function onSubmit(){
  saving.value = true;
  saveError.value = '';

  if (!model.categoryId) {
    saveError.value = 'Selecciona una categoría.';
    saving.value = false;
    return;
  }
  const pickedCategory = categories.value.find(c => Number(c.id) === Number(model.categoryId));
  if (!pickedCategory) {
    saveError.value = 'La categoría seleccionada ya no existe en el catálogo. Elige otra.';
    saving.value = false;
    return;
  }

  try{
    const created = await createHuarique(buildPayload());
    try { localStorage.removeItem(DRAFT_KEY) } catch (_) {}
    router.push({ name:'owner-huarique-edit', params:{ id: created.id }});
  }catch(e){
    saveError.value = e?.message || 'No se pudo guardar. Inténtalo otra vez.';
  }finally{
    saving.value = false;
  }
}
</script>

<style scoped>
/* TBS-04: indicador de pasos */
.steps {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.25rem;
  padding: .5rem 0;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}
.steps__item {
  font-size: .85rem;
  color: #9ca3af;
  font-weight: 500;
}
.steps__item--active {
  color: var(--color-primary, #f97316);
  font-weight: 700;
}
.steps__item--done {
  color: #6b7280;
  text-decoration: line-through;
}

/* TBS-05: banner de borrador */
.draft-banner {
  background: #fef3c7;
  border: 1px solid #f59e0b;
  border-radius: .5rem;
  padding: .75rem 1rem;
  margin-bottom: 1rem;
}
.draft-banner p { margin: 0 0 .5rem; font-size: .9rem; }
.draft-banner__actions { display: flex; gap: .75rem; }

/* Botones navegación */
.btn-ghost {
  background: transparent;
  border: 1px solid var(--color-primary, #f97316);
  color: var(--color-primary, #f97316);
  border-radius: .375rem;
  padding: .5rem 1.1rem;
  cursor: pointer;
  font-size: .9rem;
  font-weight: 600;
}
.btn-ghost:hover { background: rgba(249,115,22,.08); }

/* Mensaje de error de paso */
.form-error {
  color: #dc2626;
  font-size: .85rem;
  margin: -.5rem 0 .75rem;
}

.hint {
  color: #6b7280;
  font-size: .8rem;
  margin: .75rem 0 0;
}
</style>