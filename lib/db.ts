import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

export const sql = neon(process.env.DATABASE_URL);

export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name        TEXT NOT NULL,
      email       TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS recipes (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name         TEXT NOT NULL,
      servings     NUMERIC NOT NULL DEFAULT 1,
      version      INTEGER NOT NULL DEFAULT 1,
      total_grams  NUMERIC DEFAULT 0,
      cal          NUMERIC DEFAULT 0,
      protein      NUMERIC DEFAULT 0,
      carbs        NUMERIC DEFAULT 0,
      fat          NUMERIC DEFAULT 0,
      sugar        NUMERIC DEFAULT 0,
      fiber        NUMERIC DEFAULT 0,
      sodium       NUMERIC DEFAULT 0,
      potassium    NUMERIC DEFAULT 0,
      magnesium    NUMERIC DEFAULT 0,
      calcium      NUMERIC DEFAULT 0,
      created_at   TIMESTAMPTZ DEFAULT NOW(),
      updated_at   TIMESTAMPTZ DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS recipe_ingredients (
      id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      recipe_id       UUID NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
      ingredient_id   TEXT NOT NULL,
      ingredient_name TEXT NOT NULL,
      category        TEXT NOT NULL DEFAULT '',
      qty             NUMERIC NOT NULL,
      unit            TEXT NOT NULL,
      grams           NUMERIC NOT NULL,
      cal             NUMERIC DEFAULT 0,
      protein         NUMERIC DEFAULT 0,
      carbs           NUMERIC DEFAULT 0,
      fat             NUMERIC DEFAULT 0,
      sugar           NUMERIC DEFAULT 0,
      fiber           NUMERIC DEFAULT 0,
      sodium          NUMERIC DEFAULT 0,
      potassium       NUMERIC DEFAULT 0,
      magnesium       NUMERIC DEFAULT 0,
      calcium         NUMERIC DEFAULT 0,
      sort_order      INTEGER DEFAULT 0
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS custom_unit_conversions (
      id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ingredient_id   TEXT NOT NULL,
      unit            TEXT NOT NULL,
      grams           NUMERIC NOT NULL,
      UNIQUE(user_id, ingredient_id, unit)
    )
  `;
}
