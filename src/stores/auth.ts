import { api } from '@/api';
import getSecureConfig from '@/cookies';
import { defineStore } from 'pinia';

interface AuthState {
  isLoggedIn: boolean | null;
  userId: number | null;
  username: string | null;
  org: string | null;
  linkAccessType: 'basic' | 'full' | null;
  isAdmin: boolean;
  tokenExpiry: number | null;
  sessionExpiry: number | null;
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    isLoggedIn: null,
    userId: null,
    username: null,
    org: null,
    linkAccessType: null,
    isAdmin: false,
    tokenExpiry: null,
    sessionExpiry: null,
  }),

  getters: {
    hasBasicLinkAccess: (state) => state.isLoggedIn === true && state.linkAccessType === 'basic',
    hasFullLinkAccess: (state) => state.isLoggedIn === true && state.linkAccessType === 'full',
    canManageUsers: (state) => state.isLoggedIn === true && state.isAdmin === true,
    canViewLinkPoints: (state) =>
      state.isLoggedIn === true &&
      (state.linkAccessType === 'basic' || state.linkAccessType === 'full'),
  },

  actions: {
    async checkLogin(): Promise<boolean> {
      if (!getSecureConfig().headers['X-CSRF-TOKEN']) {
        this.reset()
        this.isLoggedIn = false
        return false
      }
      try {
        const res = await api.get('/login-check', getSecureConfig())
        this.isLoggedIn = res.data.valid
        this.userId = res.data.user_id ?? null
        this.username = res.data.username ?? null
        this.org = res.data.org ?? null
        this.linkAccessType = res.data.link_access_type ?? null
        this.isAdmin = res.data.is_admin === true
        this.tokenExpiry = res.data.exp ?? null
        this.sessionExpiry = res.data.session_exp ?? null
        return this.isLoggedIn === true;
      } catch {
        this.isLoggedIn = false;
        this.userId = null;
        this.username = null;
        this.org = null;
        this.linkAccessType = null;
        this.isAdmin = false;
        this.tokenExpiry = null;
        this.sessionExpiry = null;
        return false;
      }
    },
    updateSessionMetadata(exp: unknown, sessionExp: unknown) {
      const accessValue = Number(exp)
      const sessionValue = Number(sessionExp)

      if (!Number.isNaN(accessValue) && accessValue > 0) {
        this.tokenExpiry = accessValue
      }
      if (!Number.isNaN(sessionValue) && sessionValue > 0) {
        this.sessionExpiry = sessionValue
      }
    },
    reset() {
      this.isLoggedIn = null;
      this.userId = null;
      this.username = null;
      this.org = null;
      this.linkAccessType = null;
      this.isAdmin = false;
      this.tokenExpiry = null;
      this.sessionExpiry = null;
    },
  },
});
