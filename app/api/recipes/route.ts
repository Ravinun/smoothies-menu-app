import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql, initDb } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await initDb();

  const recipes = await sql`
    SELECT r.*,
      json_agg(
        json_build_object(
          'id', ri.id, 'ingredient_id', ri.ingredient_id,
          'ingredient_name', ri.ingredient_name, 'category', ri.category,
          'qty', ri.qty, 'unit', ri.unit, 'grams', ri.grams,
          'cal', ri.cal, 'protein', ri.protein, 'carbs', ri.carbs, 'fat', ri.fat,
          'sugar', ri.sugar, 'fiber', ri.fiber, 'sodium', ri.sodium,
          'potassium', ri.potassium, 'magnesium', ri.magnesium, 'calcium', ri.calcium
        ) ORDER BY ri.sort_order
      ) FILTER (WHERE ri.id IS NOT NULL) AS ingredients
    FROM recipes r
    LEFT JOIN recipe_ingredients ri ON ri.recipe_id = r.id
    WHERE r.user_id = ${session.user.id}
    GROUP BY r.id
    ORDER BY r.created_at DESC
  `;

  return NextResponse.json(recipes);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await initDb();
    const body = await req.json();
    const { name, servings, version, entries, total, totalGrams } = body;

    if (!name || !entries?.length)
      return NextResponse.json({ error: "Name and ingredients are required." }, { status: 400 });

    const [recipe] = await sql`
      INSERT INTO recipes (user_id, name, servings, version, total_grams, cal, protein, carbs, fat, sugar, fiber, sodium, potassium, magnesium, calcium)
      VALUES (
        ${session.user.id}, ${name}, ${servings}, ${version}, ${totalGrams},
        ${total.calories}, ${total.protein}, ${total.carbs}, ${total.fat},
        ${total.sugar}, ${total.fiber}, ${total.sodium}, ${total.potassium},
        ${total.magnesium}, ${total.calcium}
      )
      RETURNING id
    `;

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      await sql`
        INSERT INTO recipe_ingredients
          (recipe_id, ingredient_id, ingredient_name, category, qty, unit, grams,
           cal, protein, carbs, fat, sugar, fiber, sodium, potassium, magnesium, calcium, sort_order)
        VALUES
          (${recipe.id}, ${e.ingredient.id}, ${e.ingredient.name}, ${e.ingredient.category},
           ${e.qty}, ${e.unit}, ${e.grams},
           ${e.nutrition.calories}, ${e.nutrition.protein}, ${e.nutrition.carbs}, ${e.nutrition.fat},
           ${e.nutrition.sugar}, ${e.nutrition.fiber}, ${e.nutrition.sodium},
           ${e.nutrition.potassium}, ${e.nutrition.magnesium}, ${e.nutrition.calcium}, ${i})
      `;
    }

    return NextResponse.json({ id: recipe.id }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Server error" }, { status: 500 });
  }
}
