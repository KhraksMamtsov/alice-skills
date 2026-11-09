import { Todo } from "@app/api-spec"
import { createSelectSchema } from "drizzle-orm/effect-schema"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"
import { Schema } from "effect"
import { users } from "./UserRow.ts"

export const todos = sqliteTable("todos", {
  id: integer().primaryKey({ autoIncrement: true }),
  title: text().notNull(),
  userId: integer("user_id").notNull().references(() => users.id)
})

export const TodoRow = createSelectSchema(todos)
export type TodoRow = typeof TodoRow.Type

// Decodes a database row into the domain `Todo` and encodes it back.
export const TodoFromRow = TodoRow.pipe(Schema.decodeTo(Todo))
