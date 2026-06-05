import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql, initDb } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await initDb();
  const rows = await sql`
    SELECT ingredient_id, unit, grams FROM custom_unit_conversions WHERE user_id = ${session.user.id}
  `;
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { ingredient_id, unit, grams } = await req.json();
  if (!ingredient_id || !unit || !grams)
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  await initDb();
  await sql`
    INSERT INTO custom_unit_conversions (user_id, ingredient_id, unit, grams)
    VALUES (${session.user.id}, ${ingredient_id}, ${unit}, ${grams})
    ON CONFLICT (user_id, ingredient_id, unit)
    DO UPDATE SET grams = ${grams}
  `;
  return NextResponse.json({ ok: true });
}
