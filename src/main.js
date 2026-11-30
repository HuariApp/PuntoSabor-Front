import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { i18n } from './i18n';
import { useNotifications } from './shared/utils/useComposables.js';
import './style.css';

const app = createApp(App);

app.config.errorHandler = (err, instance, info) => {
    console.error('Error global:', err, info);
    useNotifications().error(err?.message || 'Ocurrió un error inesperado');
};

app.use(router).use(i18n).mount('#app');
