<script setup lang="ts">
import { UiButton, UiCard } from "@app/ui"

const api = useApi()
const title = ref("")

const { data: todos, error, refresh } = await useAsyncData("todos", () => api((client) => client.todos.list()))

const addTodo = async () => {
  await api((client) => client.todos.create({ payload: { title: title.value.trim() } }))
  title.value = ""
  await refresh()
} 
</script>

<template>
  <main class="page">
    <UiCard title="Todos">
      <p v-if="error">
        API is unavailable: start apps/server.
      </p>
      <ul v-else>
        <li
          v-for="todo in todos"
          :key="todo.id"
        >
          {{ todo.title }}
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

.form {
  display: flex;
  gap: 0.5rem;
}

.form input {
  flex: 1;
  padding: 0.5rem;
}
</style>
