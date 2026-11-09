<script setup lang="ts">
import { UiButton, UiCard } from "@app/ui"

const title = ref("")

const { data: todos, error, refresh } = await useFetch("/api/todos", {
  key: "todos"
})

const resetForm = () => {
  title.value = ""
}
// Through the BFF, which attaches the session token from its HttpOnly cookie.
const addTodo = async () => {
  await $fetch("/api/todos", {
    method: "POST",
    body: { title: title.value.trim() }
  })
  resetForm()
  await refresh()
}

const deleteTodo = async (id: number) => {
  await $fetch(`/api/todos/${id}`, { method: "DELETE" })
  await refresh()
}
</script>

<template>
  <main class="page">
    <GitHubLogin />
    <UiCard title="Todos">
      <p v-if="error">
        API is unavailable: start apps/server.
      </p>
      <ul v-else>
        <li
          v-for="todo in todos"
          :key="todo.id"
          class="todo"
        >
          <span class="todo__title">{{ todo.title }}</span>
          <UiButton
            :aria-label="`Delete ${todo.title}`"
            @click="deleteTodo(todo.id)"
          >
            Delete
          </UiButton>
        </li>
      </ul>
      <form
        class="form"
        @submit.prevent="addTodo"
      >
        <input
          v-model="title"
          placeholder="What needs doing?"
        >
        <UiButton
          type="submit"
          :disabled="!title.trim()"
        >
          Add
        </UiButton>
      </form>
    </UiCard>
  </main>
</template>

<style scoped>
.page {
  max-width: 32rem;
  margin: 4rem auto;
  padding: 0 1rem;
  font-family: system-ui, sans-serif;
}

.todo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.todo__title {
  flex: 1;
}

.form {
  display: flex;
  gap: 0.5rem;
}

.form input {
  flex: 1;
  padding: 0.5rem;
}
</style>
