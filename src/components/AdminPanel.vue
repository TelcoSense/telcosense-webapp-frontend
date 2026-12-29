<script setup lang="ts">
import { t } from '@/locale'
import axios from 'axios'

import { api } from '@/api'
import getSecureConfig from '@/cookies'
import { useAuthStore } from '@/stores/auth'

import { X, ArrowUp, ArrowDown } from 'lucide-vue-next'
import { computed, nextTick, onMounted, shallowRef, reactive, ref } from 'vue'

type LinkAccessType = 'basic' | 'full'
type SortKey = 'username' | 'access' | 'admin'

interface AdminUser {
  id: number
  username: string
  org: string
  link_access: boolean
  link_access_type: LinkAccessType
  is_admin: boolean
}

interface UserForm {
  username: string
  org: string
  link_access: boolean
  link_access_type: LinkAccessType
  is_admin: boolean
}

const emit = defineEmits<{
  close: []
}>()

const auth = useAuthStore()

const panel = ref<HTMLDialogElement>()
const confirmation = ref<HTMLDialogElement>()
const password = ref('')
const task = shallowRef<{
  title: string
  action: string
  run: (password: string) => Promise<void>
} | null>(null)

function confirmTask(title: string, action: string, run: (password: string) => Promise<void>) {
  if (saving.value) return
  task.value = { title, action, run }
  password.value = ''
  confirmation.value?.showModal()
}
async function runTask() {
  const operation = task.value
  const secret = password.value
  confirmation.value?.close()
  await operation?.run(secret)
}
const users = ref<AdminUser[]>([])
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const success = ref('')
const generatedPassword = ref('')
const editorOpen = ref(false)
const usernameInput = ref<HTMLInputElement>()
const newUserButton = ref<HTMLButtonElement>()
const editingUserId = ref<number | null>(null)
const sortKey = ref<SortKey>('username')
const sortDirection = ref<'asc' | 'desc'>('asc')

const form = reactive<UserForm>({
  username: '',
  org: 'BUT',
  link_access: false,
  link_access_type: 'full',
  is_admin: false,
})

const isEditing = computed(() => editingUserId.value !== null)
const access = computed<LinkAccessType | 'none'>({
  get: () => (form.link_access ? form.link_access_type : 'none'),
  set: (value) => {
    form.link_access = value !== 'none'
    if (value !== 'none') form.link_access_type = value
  },
})
const submitLabel = computed(() => (isEditing.value ? 'Save changes' : 'Create user'))
const sortedUsers = computed(() => {
  const accessRank = (user: AdminUser) => {
    if (!user.link_access) return 0
    return user.link_access_type === 'full' ? 2 : 1
  }

  const usersCopy = [...users.value]
  usersCopy.sort((a, b) => {
    let comparison = 0

    if (sortKey.value === 'username') {
      comparison = a.username.localeCompare(b.username)
    } else if (sortKey.value === 'access') {
      comparison = accessRank(a) - accessRank(b)
    } else if (sortKey.value === 'admin') {
      comparison = Number(a.is_admin) - Number(b.is_admin)
    }

    if (comparison === 0) {
      comparison = a.username.localeCompare(b.username)
    }

    return sortDirection.value === 'asc' ? comparison : -comparison
  })

  return usersCopy
})

function toggleSort(key: SortKey) {
  if (sortKey.value === key) {
    sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
    return
  }

  sortKey.value = key
  sortDirection.value = 'asc'
}

function resetForm() {
  editingUserId.value = null
  form.username = ''
  form.org = 'BUT'
  form.link_access = false
  form.link_access_type = 'full'
  form.is_admin = false
}

function openEditor(user?: AdminUser) {
  resetForm()
  if (user) {
    editingUserId.value = user.id
    form.username = user.username
    form.org = user.org
    form.link_access = user.link_access
    form.link_access_type = user.link_access_type
    form.is_admin = user.is_admin
  }
  success.value = ''
  error.value = ''
  generatedPassword.value = ''
  editorOpen.value = true
  nextTick(() => usernameInput.value?.focus())
}

function closeEditor() {
  const id = editingUserId.value
  editorOpen.value = false
  if (!saving.value) error.value = ''
  resetForm()
  nextTick(() => {
    const opener = panel.value?.querySelector<HTMLButtonElement>(`[data-edit="${id}"]`)
    const target = opener ?? newUserButton.value
    target?.focus()
  })
}

function cancelPanel(event: Event) {
  if (saving.value || editorOpen.value) event.preventDefault()
  if (editorOpen.value && !saving.value) closeEditor()
}

function buildPayload() {
  const payload: Record<string, string | boolean> = {
    username: form.username.trim(),
    org: form.org.trim(),
    link_access: form.link_access,
    link_access_type: form.link_access_type,
    is_admin: form.is_admin,
  }
  return payload
}

function getErrorMessage(err: unknown, fallback: string) {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.message ?? fallback
  }
  return fallback
}

async function loadUsers() {
  loading.value = true
  error.value = ''

  try {
    const res = await api.get('/admin/users', getSecureConfig())
    users.value = res.data.users ?? []
  } catch (err) {
    error.value = getErrorMessage(err, 'Failed to load users')
  } finally {
    loading.value = false
  }
}

async function submitForm(admin_password: string) {
  if (saving.value) return

  saving.value = true
  error.value = ''
  success.value = ''
  generatedPassword.value = ''

  const payload = { ...buildPayload(), admin_password }

  try {
    if (editingUserId.value === null) {
      const res = await api.post(
        '/admin/users',
        { ...payload, generate_password: true },
        getSecureConfig(),
      )
      generatedPassword.value = res.data.generated_password ?? ''
      success.value = `${t('Created')} ${form.username}`
    } else {
      await api.patch(`/admin/users/${editingUserId.value}`, payload, getSecureConfig())
      success.value = `${t('Updated')} ${form.username}`
    }

    await loadUsers()
    closeEditor()
  } catch (err) {
    error.value = getErrorMessage(err, 'Failed to save user')
  } finally {
    saving.value = false
  }
}

async function deleteUser(user: AdminUser, admin_password: string) {
  if (user.id === auth.userId) return

  saving.value = true
  error.value = ''
  success.value = ''
  generatedPassword.value = ''

  try {
    await api.delete(`/admin/users/${user.id}`, { ...getSecureConfig(), data: { admin_password } })
    success.value = `${t('Deleted')} ${user.username}`
    await loadUsers()
  } catch (err) {
    error.value = getErrorMessage(err, 'Failed to delete user')
  } finally {
    saving.value = false
  }
}

async function resetPassword(user: AdminUser, admin_password: string) {
  if (saving.value) return

  saving.value = true
  error.value = ''
  success.value = ''
  generatedPassword.value = ''

  try {
    const res = await api.post(
      `/admin/users/${user.id}/reset-password`,
      { admin_password },
      getSecureConfig(),
    )
    generatedPassword.value = res.data.generated_password ?? ''
    success.value = `${t('Password reset for')} ${user.username}`
    if (user.id !== auth.userId) await loadUsers()
    else success.value = 'Copy your new password and sign in again.'
  } catch (err) {
    error.value = getErrorMessage(err, 'Failed to reset password')
  } finally {
    saving.value = false
  }
}

async function copyGeneratedPassword() {
  if (!generatedPassword.value) return
  try {
    await navigator.clipboard.writeText(generatedPassword.value)
    success.value = 'Generated password copied to clipboard'
  } catch {
    error.value = 'Failed to copy generated password'
  }
}

const columns = { username: 'User', access: 'Link access', admin: 'Role' } as const
onMounted(async () => {
  panel.value?.showModal()
  await loadUsers()
})

function clearConfirmation() {
  password.value = ''
  task.value = null
}
</script>

<template>
  <dialog
    class="admin panel"
    :class="{ editing: editorOpen }"
    ref="panel"
    aria-labelledby="admin-title"
    @close="emit('close')"
    @cancel="cancelPanel"
    @click.self="!saving && panel?.close()"
    @keydown.esc.stop
  >
    <div class="stack content">
      <div class="row heading">
        <h2 id="admin-title">
          {{ editorOpen ? (isEditing ? t('Edit user') : t('New user')) : t('Manage users') }}
        </h2>
        <button
          v-if="!editorOpen"
          class="button primary"
          ref="newUserButton"
          :disabled="saving"
          @click="openEditor()"
        >
          {{ t('New user') }}
        </button>
        <button
          class="button ghost close"
          :disabled="saving"
          @click="panel?.close()"
          :aria-label="t('Close admin panel')"
        >
          <X :size="18" />
        </button>
      </div>
      <div v-if="generatedPassword" class="password row">
        <span>{{ t('Generated password') }}</span>
        <code>{{ generatedPassword }}</code>
        <button class="button" @click="copyGeneratedPassword">{{ t('Copy') }}</button>
        <button class="button ghost" @click="generatedPassword = ''">{{ t('Dismiss') }}</button>
      </div>
      <p v-if="error" role="alert" class="notice" data-state="danger">{{ t(error) }}</p>
      <p v-if="success" role="status" class="notice" data-state="success">{{ t(success) }}</p>
      <div v-if="!editorOpen" class="table-wrap">
        <table class="data-table compact" :aria-label="t('Users')">
          <thead>
            <tr>
              <th
                v-for="(label, key) in columns"
                :key="key"
                scope="col"
                :aria-sort="
                  sortKey !== key ? 'none' : sortDirection === 'asc' ? 'ascending' : 'descending'
                "
              >
                <button @click="toggleSort(key)" class="sort">
                  {{ t(label) }}
                  <component
                    v-if="sortKey === key"
                    :is="sortDirection === 'asc' ? ArrowUp : ArrowDown"
                    :size="13"
                  />
                </button>
              </th>
              <th scope="col" class="action-heading">{{ t('Actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading && !users.length">
              <td class="table-message" colspan="4">{{ t('Loading users…') }}</td>
            </tr>
            <tr v-else-if="!users.length">
              <td class="table-message" colspan="4">
                <button v-if="error" class="button" @click="loadUsers">{{ t('Retry') }}</button>
                <span v-else>{{ t('No users yet') }}</span>
              </td>
            </tr>
            <tr v-for="user in sortedUsers" :key="user.id">
              <td class="identity">
                <span>{{ user.username }}</span>
                <span v-if="user.id === auth.userId" class="you">{{ t('You') }}</span>
                <div class="caption">{{ user.org }}</div>
              </td>
              <td>
                {{
                  !user.link_access ? t('None') : user.link_access_type === 'basic' ? t('Basic') : t('Full')
                }}
              </td>
              <td>{{ user.is_admin ? t('Admin') : t('User') }}</td>
              <td class="actions">
                <div class="row" role="group" :aria-label="t('Actions for ') + user.username">
                  <button
                    class="button ghost"
                    :data-edit="user.id"
                    :disabled="saving"
                    @click="openEditor(user)"
                  >
                    {{ t('Edit') }}
                  </button>
                  <button
                    class="button ghost"
                    :disabled="saving"
                    @click="
                      confirmTask(
                        t('Reset password for ') + user.username + '?',
                        t('Reset password'),
                        (pw) => resetPassword(user, pw),
                      )
                    "
                  >
                    {{ t('Reset password') }}
                  </button>
                  <button
                    class="button ghost danger"
                    :disabled="user.id === auth.userId || saving"
                    @click="
                      confirmTask(t('Delete ') + user.username + '?', 'Delete user', (pw) =>
                        deleteUser(user, pw),
                      )
                    "
                  >
                    {{ t('Delete') }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <form
        v-else
        class="stack"
        @submit.prevent="
          confirmTask(
            (isEditing ? t('Save changes to ') : t('Create user ')) + form.username.trim() + '?',
            submitLabel,
            submitForm,
          )
        "
      >
        <label class="field"
          >{{ t('Username') }}
          <input
            ref="usernameInput"
            class="input"
            v-model.trim="form.username"
            required
            maxlength="255"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
          />
        </label>
        <label class="field"
          >{{ t('Organization') }}
          <input class="input" v-model.trim="form.org" required maxlength="10" autocomplete="off" />
        </label>
        <label class="field"
          >{{ t('Link access') }}
          <select class="input" v-model="access">
            <option value="none">{{ t('None') }}</option>
            <option value="basic">{{ t('Basic') }}</option>
            <option value="full">{{ t('Full') }}</option>
          </select>
        </label>
        <label class="field"
          >{{ t('Role') }}
          <select class="input" v-model="form.is_admin" :disabled="editingUserId === auth.userId">
            <option :value="false">{{ t('User') }}</option>
            <option :value="true">{{ t('Administrator') }}</option>
          </select>
        </label>
        <div class="row buttons">
          <button type="button" class="button" :disabled="saving" @click="closeEditor">
            {{ t('Cancel') }}
          </button>
          <button type="submit" class="button primary" :disabled="saving">
            {{ saving ? t('Saving…') : t(submitLabel) }}
          </button>
        </div>
      </form>
    </div>
    <dialog
      class="panel"
      ref="confirmation"
      aria-labelledby="confirm-title"
      @close="clearConfirmation"
    >
      <form class="stack" @submit.prevent="runTask">
        <h3 id="confirm-title">{{ task?.title }}</h3>
        <label class="field"
          >{{ t('Your administrator password') }}
          <input
            class="input"
            type="password"
            autofocus
            autocomplete="current-password"
            v-model="password"
            required
          />
        </label>
        <div class="row buttons">
          <button type="button" class="button" @click="confirmation?.close()">{{ t('Cancel') }}</button>
          <button
            type="submit"
            class="button primary"
            :class="{ destructive: task?.action === 'Delete user' }"
          >
            {{ t(task?.action ?? '') }}
          </button>
        </div>
      </form>
    </dialog>
  </dialog>
</template>
<style scoped>
dialog {
  margin: auto;
  padding: var(--s4);
  color: var(--text);
  font-size: var(--ui-size);
  width: min(94vw, 24rem);
  max-height: 92dvh;
  overscroll-behavior: contain;
  overflow-wrap: anywhere;
}
dialog::backdrop {
  background: color-mix(in srgb, var(--surface-inset) 70%, transparent);
}
.admin {
  padding: 0;
  --control: var(--s6);
}
.admin:not(.editing) {
  width: min(96vw, 46rem);
}
.content {
  padding: var(--s4);
  gap: var(--s3);
}
.heading,
.buttons,
.password {
  gap: var(--s2);
}
.heading {
  flex-wrap: nowrap;
}
h2,
h3 {
  font-size: var(--h4-size);
  font-weight: 550;
  letter-spacing: -0.02em;
  line-height: 1.25;
}
h2 {
  margin-right: auto;
}
.close {
  padding: 0;
  width: var(--control);
  color: var(--muted);
}
.button,
.input {
  min-height: var(--control);
  padding-block: var(--s1);
  font-size: var(--ui-size);
}
.buttons {
  justify-content: flex-end;
}
.table-wrap {
  max-height: 65dvh;
  overflow: auto;
  overscroll-behavior: contain;
}
.data-table {
  font-size: var(--ui-size);
}
.data-table th {
  position: sticky;
  top: 0;
  background: var(--surface-inset);
  color: var(--muted);
  font-size: var(--caption-size);
  z-index: 1;
}
.sort {
  display: flex;
  align-items: center;
  gap: var(--s1);
  min-height: var(--s5);
}
.identity {
  white-space: normal;
  width: 35%;
  font-weight: 500;
}
.caption,
.you {
  color: var(--muted);
  font-size: var(--caption-size);
  font-weight: 400;
}
.you {
  margin-left: var(--s2);
  color: var(--accent);
}
.actions {
  width: 1%;
}
.action-heading {
  text-align: left;
  text-indent: var(--s2);
}
.actions .row {
  flex-wrap: nowrap;
  gap: var(--s1);
}
.actions .button {
  padding-inline: var(--s2);
  font-size: var(--caption-size);
  color: var(--link);
}
.actions .danger {
  color: var(--danger);
}
.actions .button:disabled {
  color: var(--disabled-text);
  background: transparent;
  border-color: transparent;
}
.destructive {
  --action: var(--danger);
  --action-hover: color-mix(in srgb, var(--danger) 80%, white);
  --action-pressed: var(--danger);
}
.password code {
  padding: var(--s2);
  background: var(--surface-inset);
  border-radius: var(--radius-sm);
}
@media (pointer: coarse) {
  .admin {
    --control: var(--row);
  }
  .input {
    font-size: var(--body-size);
  }
}
@media (max-width: 650px) {
  .content {
    padding: var(--s3);
  }
  .data-table,
  thead,
  tbody {
    display: block;
  }
  thead {
    position: sticky;
    top: 0;
    z-index: 1;
  }
  tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 6rem 3.5rem;
    align-items: center;
    border-bottom: 1px solid var(--border);
  }
  tbody tr:last-child {
    border-bottom: 0;
  }
  .data-table :is(th, td) {
    display: grid;
    align-items: center;
    width: auto;
    height: auto;
    border: 0;
    padding-inline: var(--s2);
  }
  .data-table .action-heading {
    display: none;
  }
  .actions,
  .table-message {
    grid-column: 1 / -1;
  }
  .data-table .actions {
    padding: 0;
  }
  .actions .row {
    justify-content: space-between;
  }
  .password code {
    width: 100%;
  }
}
</style>
