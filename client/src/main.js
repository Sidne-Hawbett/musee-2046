import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router.js';
import { incline, apparait } from './directives.js';
import './styles/main.css';

createApp(App)
  .use(createPinia())
  .use(router)
  .directive('incline', incline)
  .directive('apparait', apparait)
  .mount('#app');
