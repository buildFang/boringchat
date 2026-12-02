import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    title: text("title").notNull(),
    prompt: text("prompt").notNull(),
    style: text("style"),
    seed: integer("seed").notNull().default(0),
    seedId: text("seed_id"),
    version: integer("version").notNull().default(0),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("projects_seed_owner").on(table.seedId, table.owner),
    index("projects_owner_updated").on(table.owner, table.updatedAt),
  ],
);