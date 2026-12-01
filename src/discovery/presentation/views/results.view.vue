<template>
  <section class="wrap">
    <h2 class="section-title">
      {{ tr('results.title', 'Resultados') }}
      <small style="font-size:14px">{{ tr('results.count', `${filteredResults.length} hallazgos`, { count: filteredResults.length }) }}</small>
    </h2>

    <div v-if="results.length" class="filters" role="group" :aria-label="tr('results.filters.title', 'Filtros de búsqueda')">
      <div class="filters__group">
        <span class="filters__label">{{ tr('results.filters.category', 'Categoría') }}</span>
        <button
            v-for="c in categories"
            :key="c"
            type="button"
            class="filter-chip"
            :class="{ 'filter-chip--active': selectedCategory === c }"
            :aria-pressed="selectedCategory === c"
            data-testid="filter-category"
            @click="toggleCategory(c)"
        >{{ c }}</button>
      </div>

      <div class="filters__group">
        <span class="filters__label">{{ tr('results.filters.price', 'Precio') }}</span>
        <button
            v-for="p in priceRanges"
            :key="p.id"
            type="button"
            class="filter-chip"
            :class="{ 'filter-chip--active': selectedPrice === p.id }"
            :aria-pressed="selectedPrice === p.id"
            data-testid="filter-price"
            @click="togglePrice(p.id)"
        >{{ p.label }}</button>
      </div>

      <button
          v-if="hasActiveFilters"
          type="button"
          class="filters__clear"
          data-testid="filter-clear"
          @click="clearFilters"
      >{{ tr('results.filters.clear', 'Limpiar filtros') }}</button>
    </div>

    <label v-if="filteredResults.length" class="field">
      <span>{{ tr('results.sort.label', 'Ordenar resultados') }}</span>
      <select id="results-sort" v-model="sortOrder">
        <option value="rating-desc">{{ tr('results.sort.rating', 'Más valorados') }}</option>
        <option value="price-asc">{{ tr('results.sort.priceAsc', 'Menor precio') }}</option>
        <option value="price-desc">{{ tr('results.sort.priceDesc', 'Mayor precio') }}</option>
      </select>
    </label>

    <div v-if="sortedResults.length" class="grid cards-4">
      <HuariqueCard
          v-for="h in sortedResults"
          :key="h.id"
          :item="h"
          :img="itemImg(h)"
          :promo="promosMap[h.id] || null"
      />
    </div>

    <div v-if="loadError" class="empty-state" role="alert" data-testid="results-error">
      <h3>{{ tr('results.errorTitle', 'No se pudieron cargar los huariques') }}</h3>
      <p>{{ loadError }}</p>
    </div>

    <div
        v-else-if="!loading && hasLoaded && !sortedResults.length && hasActiveFilters"
        class="empty-state"
        role="status"
        aria-live="polite"
        data-testid="filters-empty"
    >
      <h3>{{ tr('results.filters.emptyTitle', 'No hay resultados para esa combinación') }}</h3>
      <p>{{ tr('results.filters.emptyMessage', 'Prueba ampliando los filtros: quita la categoría o elige otro rango de precio.') }}</p>
      <div class="empty-state__actions">
        <button type="button" class="ps-btn ps-btn--primary" @click="clearFilters">
          {{ tr('results.filters.clear', 'Limpiar filtros') }}
        </button>
      </div>
    </div>

    <div
        v-else-if="!loading && hasLoaded && !sortedResults.length"
        class="empty-state"
        role="status"
        aria-live="polite"
        aria-labelledby="search-empty-title"
    >
      <h3 id="search-empty-title">{{ tr('results.emptyTitle', 'No encontramos resultados') }}</h3>
      <p>{{ tr('results.emptyMessage', 'Prueba con otro término o explora por categorías.') }}</p>
      <div class="empty-state__actions">
        <RouterLink class="ps-btn ps-btn--primary" to="/categories">
          {{ tr('results.categoriesLink', 'Ver categorías') }}
        </RouterLink>
        <RouterLink class="ps-btn ps-btn--ghost" to="/map">
          {{ tr('results.mapLink', 'Ver mapa') }}
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<script>
import { searchHuariquesQuery } from '../../application/search-huariques.query.js';
import { listFeaturedPromotionsQuery } from '@/promotions/application/list-featured-promotions.query.js';
import HuariqueCard from '../components/huarique-card.vue';

const modules = import.meta.glob('/src/assets/*.{png,jpg,jpeg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});

const IMG_MAP = Object.fromEntries(
    Object.entries(modules).map(([p, url]) => {
      const raw = p.split('/').pop().replace(/\.[^.]+$/, ''); // nombre sin extensión
      const key = raw
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, ''); // <-- quita tildes/ñ
      return [key, url];
    })
);

const FALLBACK =
    IMG_MAP['slogopuntosabor'] ||
    IMG_MAP['logopuntosabor'] ||
    Object.values(IMG_MAP)[0];

const norm = s =>
    String(s)
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, ''); // sin tildes

const slugify = s =>
    norm(s)
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9\-]/g, '');

const variants = k => {
  const a = norm(k);
  return [a, a.replace(/-/g, '_'), a.replace(/[_-]/g, '')];
};

const hashIndex = (key, n) => {
  let h = 0;
  const s = norm(key);
  for (let i = 0; i < s.length; i++) h = ((h * 31 + s.charCodeAt(i)) >>> 0);
  return n ? h % n : 0;
};

export default {
  name: 'ResultsView',
  components: { HuariqueCard },
  data: () => ({
    results: [],
    promosMap: {},
    loading: true,
    hasLoaded: false,
    loadError: '',
    sortOrder: 'rating-desc',
    selectedCategory: '',
    selectedPrice: ''
  }),
  computed: {
    priceRanges() {
      return [
        { id: 'low', label: this.tr('results.filters.priceLow', 'Hasta S/ 20'), test: p => p <= 20 },
        { id: 'mid', label: this.tr('results.filters.priceMid', 'S/ 21 – S/ 30'), test: p => p > 20 && p <= 30 },
        { id: 'high', label: this.tr('results.filters.priceHigh', 'Más de S/ 30'), test: p => p > 30 }
      ];
    },
    categories() {
      return [...new Set(this.results.map(r => r.category).filter(Boolean))].sort();
    },
    hasActiveFilters() {
      return Boolean(this.selectedCategory || this.selectedPrice);
    },
    filteredResults() {
      const range = this.priceRanges.find(p => p.id === this.selectedPrice);
      return this.results.filter(item => {
        if (this.selectedCategory && item.category !== this.selectedCategory) return false;
        if (range) {
          const price = Number(item.price);
          if (!Number.isFinite(price) || !range.test(price)) return false;
        }
        return true;
      });
    },
    sortedResults() {
      const getNumericValue = value => {
        const numericValue = Number(value);
        return Number.isFinite(numericValue) ? numericValue : 0;
      };

      return this.filteredResults
          .map((item, index) => ({ item, index }))
          .sort((a, b) => {
            const aValue = this.sortOrder === 'rating-desc'
                ? getNumericValue(a.item.rating)
                : getNumericValue(a.item.price);
            const bValue = this.sortOrder === 'rating-desc'
                ? getNumericValue(b.item.rating)
                : getNumericValue(b.item.price);
            const direction = this.sortOrder === 'price-asc' ? 1 : -1;

            return (aValue - bValue) * direction || a.index - b.index;
          })
          .map(({ item }) => item);
    }
  },
  async created() {
    this.fetch();
  },
  watch: {
    '$route.query.q': 'fetch'
  },
  methods: {
    async fetch() {
      this.loading = true;
      this.hasLoaded = false;
      this.results = [];
      this.selectedCategory = '';
      this.selectedPrice = '';
      this.promosMap = {};
      try {
        this.results = await searchHuariquesQuery(this.$route.query.q || '');
        this.hasLoaded = true;

        // Cargar promociones destacadas activas y mapear por huariqueId
        try {
          const pf = await listFeaturedPromotionsQuery();
          const map = {};
          (pf.promotions || []).forEach(p => {
            if (p && p.huariqueId) {
              const existing = map[p.huariqueId];
              // Nos quedamos con la promo que vence antes
              if (!existing || p.daysRemaining < existing.daysRemaining) {
                map[p.huariqueId] = p;
              }
            }
          });
          this.promosMap = map;
        } catch (err) {
          console.warn(
              'No se pudieron cargar promociones destacadas:',
              err.message || err
          );
          this.promosMap = {};
        }
      } catch (err) {
        console.error('No se pudieron cargar los huariques:', err);
        this.loadError = (err && err.message) || String(err);
      } finally {
        this.loading = false;
      }
    },
    // Traducción con texto por defecto si la clave aún no existe en es.json / en.json
    tr(key, fallback, params) {
      return this.$te(key) ? this.$t(key, params || {}) : fallback;
    },
    toggleCategory(c) {
      this.selectedCategory = this.selectedCategory === c ? '' : c;
    },
    togglePrice(id) {
      this.selectedPrice = this.selectedPrice === id ? '' : id;
    },
    clearFilters() {
      this.selectedCategory = '';
      this.selectedPrice = '';
    },
    slugify(s) {
      return String(s)
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, '-')
          .replace(/[^a-z0-9\-]/g, '');
    },
    itemImg(r) {
      const norm = s =>
          String(s)
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
      const slugify = s =>
          norm(s)
              .replace(/\s+/g, '-')
              .replace(/[^a-z0-9\-]/g, '');
      const variants = k => {
        const a = norm(k);
        return [a, a.replace(/-/g, '_'), a.replace(/[_-]/g, '')];
      };
      const hashIndex = (key, n) => {
        let h = 0;
        const s = norm(key);
        for (let i = 0; i < s.length; i++)
          h = ((h * 31 + s.charCodeAt(i)) >>> 0);
        return n ? h % n : 0;
      };

      const cat = slugify(r.category || this.$route.query.q || '');
      const nameSlug = r.name ? slugify(r.name) : '';

      const NAME_ALIAS = {
        'parrilladas-don-mario': ['mario'],
        'brasa-y-carbon': ['brasaycarbon'],
        'fuego-criollo': ['fuegocriollo'],
        'la-parrilla-del-norte': ['parrillanorte'],
        'punto-grill': ['puntogrill']
      };

      // Alias por nombre de huarique
      if (nameSlug && NAME_ALIAS[nameSlug]) {
        const direct = NAME_ALIAS[nameSlug].flatMap(variants);
        for (const key of direct) if (IMG_MAP[key]) return IMG_MAP[key];
      }

      // Intento directo por nombre
      if (nameSlug) {
        for (const key of variants(nameSlug)) if (IMG_MAP[key]) return IMG_MAP[key];
      }

      // Alias por categoría (UNIÓN de tus dos versiones, sin perder nada)
      const ALIAS = {
        pollo: [
          'pollo',
          'pollo-brasa',
          'pollo_brasa',
          'parrillasref',
          'elbrasero',
          'dontito',
          'donlucho'
        ],
        marina: [
          // nuevos alias
          'marina',
          'la-marina',
          'la_marina',
          'marisco',
          'mariscos',
          // antiguos
          'olamarina',
          'rinconmarino',
          'marytierra'
        ],
        criolla: [
          // nuevos
          'criolla',
          'antojos-criollos',
          'antojos_criollos',
          'marytierra',
          'lapicanteria',
          // antiguos
          'dona',
          'la_picanteria',
          'sabornorteno'
        ],
        chifa: [
          'chifaref',
          'chifaping',
          'don-pepe',
          'don_pepe',
          'el-forastero',
          'el_forastero',
          'sanjoylao'
        ],
        postres: [
          'postresref',
          'dulces',
          'dulcesazon',
          'mazamorra',
          'mazamorra-morada',
          'mazamorra_morada',
          'lacaspdelpostre',
          'lapasteleria'
        ],
        menu: [
          // nuevos
          'menuref',
          'menu',
          'menu-del-dia',
          'menu_del_dia',
          'aesqui',
          // antiguo que NO queríamos perder
          'donlucho'
        ],
        cafe: ['caferef', 'cafe', 'cafecentral', 'aromaysabor']
      };

      const list = (ALIAS[cat] || [cat])
          .flatMap(variants)
          .filter(k => IMG_MAP[k]);

      if (list.length) {
        const sorted = [...new Set(list)].sort();
        const idx = hashIndex(r.name || String(r.id), sorted.length);
        return IMG_MAP[sorted[idx]];
      }

      return FALLBACK;
    }
  }
};
</script>

<style scoped>
.empty-state {
  padding: 2rem 1rem;
  text-align: center;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.5rem;
  margin: 0 0 1rem;
}

.filters__group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.filters__label {
  font-weight: 600;
}

.filter-chip {
  border: 1px solid #c8641e;
  background: transparent;
  color: inherit;
  border-radius: 999px;
  padding: 0.3rem 0.9rem;
  cursor: pointer;
  font: inherit;
}

.filter-chip--active {
  background: #c8641e;
  color: #fff;
}

.filters__clear {
  border: none;
  background: transparent;
  color: #c8641e;
  text-decoration: underline;
  cursor: pointer;
  font: inherit;
}

.empty-state__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.field {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 1.25rem;
  font-weight: 600;
}

.field select {
  border: 1px solid #c8641e;
  background: #fff;
  color: #5B3010;
  border-radius: 999px;
  padding: 0.4rem 2rem 0.4rem 1rem;
  font: inherit;
  font-weight: 500;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23c8641e' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'></polyline></svg>");
  background-repeat: no-repeat;
  background-position: right 0.75rem center;
  background-size: 14px;
}

.field select:hover {
  background-color: #fff6ee;
}

.field select:focus {
  outline: none;
  box-shadow: 0 0 0 2px rgba(200, 100, 30, 0.25);
}
</style>
