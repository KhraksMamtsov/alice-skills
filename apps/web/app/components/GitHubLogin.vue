<script setup lang="ts">
import { UiButton } from "@app/ui"

const route = useRoute()
const { data: user, refresh } = await useFetch("/api/auth/me", {
  key: "auth-me"
})

// A full page navigation: the OAuth flow is a chain of redirects.
const login = () => navigateTo("/api/auth/github", { external: true })

const logout = async () => {
  await $fetch("/api/auth/logout", { method: "POST" })
  await Promise.all([refresh(), refreshNuxtData("todos")])
}
</script>

<template>
  <div class="auth">
    <template v-if="user">
      <img
        class="auth__avatar"
        :src="user.avatarUrl"
        :alt="user.login"
      >
      <span class="auth__name">{{ user.name ?? user.login }}</span>
      <UiButton @click="logout">
        Log out
      </UiButton>
    </template>
    <template v-else>
      <UiButton @click="login">
        Continue with GitHub
      </UiButton>
      <p
        v-if="route.query.authError"
        class="auth__error"
      >
        GitHub login failed, please try again.
      </p>
    </template>
  </div>
</template>

<style scoped>
.auth {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.auth__avatar {
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
}

.auth__name {
  flex: 1;
}

.auth__error {
  width: 100%;
  margin: 0;
  color: #dc2626;
}
</style>
