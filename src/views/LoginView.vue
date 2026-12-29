<script setup lang="ts">
import { t } from '@/locale'
import LanguageToggle from '@/components/LanguageToggle.vue'
import { api } from '@/api'
import { useAuthStore } from '@/stores/auth'
import logo from '@/assets/telcosense-logo-v3.svg'
import axios from 'axios'
import { watchEffect, ref } from 'vue'
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()
const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)
watchEffect(() => {
  document.title = t('Sign in to TelcoSense')
})

async function login() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    await api.post('/login', {
      username: username.value,
      password: password.value,
    })
    if (await auth.checkLogin()) await router.push({ name: 'rain' })
    else error.value = 'Session unavailable. Check your cookie settings and try again.'
  } catch (err) {
    error.value =
      (axios.isAxiosError(err) && err.response?.data.message) ||
      'Could not sign in. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
<template>
  <main class="sign-in">
    <form class="panel stack" aria-labelledby="login-title" method="post" @submit.prevent="login">
      <h1 id="login-title" class="brand">
        <span class="sr-only">{{ t('Sign in to TelcoSense') }}</span>
        <img :src="logo" alt="" />
      </h1>
      <LanguageToggle class="signin-language" />
      <label class="field">
        {{ t('Username') }}
        <input
          v-model="username"
          class="input"
          name="username"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          required
          maxlength="255"
        />
      </label>
      <label class="field">
        {{ t('Password') }}
        <input
          v-model="password"
          class="input"
          name="password"
          type="password"
          autocomplete="current-password"
          required
        />
      </label>
      <div v-if="error" class="notice" data-state="danger" role="alert">{{ t(error) }}</div>
      <button type="submit" class="button primary" :disabled="loading">
        {{ loading ? t('Signing in…') : t('Sign in') }}
      </button>
    </form>
  </main>
</template>
<style scoped>
.signin-language {
  position: absolute;
  top: var(--s3);
  right: var(--s3);
}
.sign-in {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  padding: var(--s4);
  --control: var(--row);
}
form {
  width: min(100%, 23rem);
  min-width: 0;
  padding: clamp(var(--s4), 5vw, var(--s6));
}
.brand {
  align-self: center;
  margin-block: 0 var(--s2);
}
.input,
.button {
  border-radius: var(--radius-sm);
}
.button {
  margin-top: var(--s2);
}
.notice {
  color: var(--danger);
  overflow-wrap: anywhere;
}
@media (pointer: coarse) {
  .sign-in {
    --control: 44px;
  }
  .input {
    font-size: var(--body-size);
  }
}
@media (max-height: 390px) {
  .sign-in {
    padding-block: var(--s2);
  }
  form {
    padding-block: var(--s3);
    gap: var(--s3);
  }
}
</style>
