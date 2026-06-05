"use client";
import { useEffect, useState } from "react";
import { NUTRITION_COLORS, NUTRITION_LABELS, NUTRITION_UNITS, NUTRITION_KEYS } from "@/lib/nutrition";

function fmt(n: any, d = 1) { return n == null ? "—" : Number(n).toFixed(d); }

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/recipes");
    const data = await res.json();
    setRecipes(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function del(id: string) {
    if (!confirm("Delete this recipe?")) return;
    setDeleting(id);
    await fetch(`/api/recipes/${id}`, { method: "DELETE" });
    setRecipes(p => p.filter(r => r.id !== id));
    setDeleting(null);
  }

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="text-green-600 animate-pulse font-semibold">Loading recipes…</div>
    </div>
  );

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-xl font-bold text-gray-800">📁 My Saved Recipes</h1>
        <button onClick={load} className="text-sm text-gray-500 hover:text-green-600 transition-colors">↻ Refresh</button>
      </div>

      {recipes.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-14 text-center">
          <div className="text-4xl mb-3">📭</div>
          <div className="text-gray-500 font-medium">No saved recipes yet</div>
          <div className="text-gray-400 text-sm mt-1">Go to Recipe Builder to create and save your first smoothie</div>
        </div>
      ) : (
        recipes.map(r => (
          <div key={r.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Header */}
            <div className="p-5 flex items-start justify-between">
              <div>
                <div className="font-bold text-gray-900 text-base">{r.name}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  v{r.version} · {r.servings} serving{r.servings > 1 ? "s" : ""} · {new Date(r.created_at).toLocaleString()}
                </div>
                <div className="flex gap-2 mt-2 flex-wrap">
                  <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-semibold">
                    {fmt(r.cal, 0)} kcal
                  </span>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold">
                    {fmt(r.protein)}g protein
                  </span>
                  <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold">
                    {fmt(r.carbs)}g carbs
                  </span>
                  <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">
                    {fmt(r.fat)}g fat
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-semibold">
                    {fmt(r.total_grams, 0)}g total
                  </span>
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                  className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium px-3 py-1.5 rounded-lg transition-colors">
                  {expanded === r.id ? "▲ Hide" : "▼ Details"}
                </button>
                <button onClick={() => del(r.id)} disabled={deleting === r.id}
                  className="text-sm bg-red-50 hover:bg-red-100 text-red-500 font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50">
                  {deleting === r.id ? "…" : "✕"}
                </button>
              </div>
            </div>

            {/* Full nutrition */}
            {expanded === r.id && (
              <div className="border-t border-gray-100 p-5 bg-gray-50">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Full Nutrition</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 mb-4">
                  {NUTRITION_KEYS.map(k => (
                    <div key={k} className="rounded-lg p-2.5 text-center border"
                      style={{ background: NUTRITION_COLORS[k]+"10", borderColor: NUTRITION_COLORS[k]+"30" }}>
                      <div className="text-xs text-gray-500 mb-0.5">{NUTRITION_LABELS[k]}</div>
                      <div className="font-bold text-sm" style={{ color: NUTRITION_COLORS[k] }}>
                        {fmt(r[k === "calories" ? "cal" : k])} {NUTRITION_UNITS[k]}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Ingredients */}
                {r.ingredients && r.ingredients.length > 0 && (
                  <>
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-2">Ingredients</div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-white border-b border-gray-200">
                            {["Ingredient","Qty","Unit","g","Cal","Prot","Carbs","Fat"].map(h => (
                              <th key={h} className="px-2 py-1.5 text-left text-gray-500 font-semibold">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {r.ingredients.map((ing: any) => (
                            <tr key={ing.id} className="border-b border-gray-100 hover:bg-white">
                              <td className="px-2 py-1.5 font-medium text-gray-800">{ing.ingredient_name}</td>
                              <td className="px-2 py-1.5 text-gray-600">{ing.qty}</td>
                              <td className="px-2 py-1.5 text-gray-600">{ing.unit}</td>
                              <td className="px-2 py-1.5 text-gray-400">{fmt(ing.grams, 0)}</td>
                              <td className="px-2 py-1.5 font-semibold text-orange-500">{fmt(ing.cal)}</td>
                              <td className="px-2 py-1.5 font-semibold text-blue-500">{fmt(ing.protein)}</td>
                              <td className="px-2 py-1.5 font-semibold text-amber-500">{fmt(ing.carbs)}</td>
                              <td className="px-2 py-1.5 font-semibold text-purple-500">{fmt(ing.fat)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
