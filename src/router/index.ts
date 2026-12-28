
import { useAuthStore } from '@/stores/auth';
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to) {
    if (!to.hash) return { top: 0 }
    const el = document.getElementById(to.hash.slice(1))
    if (!el) return false
    // Router scrolling uses coordinates and skips the section's sticky header offset.
    return { el, top: parseFloat(getComputedStyle(el).scrollMarginTop) || 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/rain',
      name: 'rain',
      component: () => import('../views/RainView.vue'),
      meta: { bootstrapAuth: true },
    },
    {
      path: '/temp',
      name: 'temp',
      component: () => import('../views/TempView.vue'),
      meta: { bootstrapAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { requiresGuest: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  const needsAuth = to.meta.requiresAuth;
  const needsGuest = to.meta.requiresGuest;
  const shouldBootstrapAuth = to.meta.bootstrapAuth;

  if ((needsAuth || needsGuest || shouldBootstrapAuth) && auth.isLoggedIn === null) {
    await auth.checkLogin();
  }
  if (needsAuth && auth.isLoggedIn !== true) {
    return { name: 'login' };
  }
  if (needsGuest && auth.isLoggedIn === true) {
    return { name: 'rain' };
  }
});

export default router
