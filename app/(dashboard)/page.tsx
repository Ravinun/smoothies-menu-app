"use client";
import { useState, useMemo, useCallback } from "react";
import { INGREDIENT_DB, CATEGORIES, ALL_UNITS } from "@/data/ingredients";
import {
  resolveToGrams, calcNutrition, sumNutrition,
  NUTRITION_KEYS, NUTRITION_LABELS, NUTRITION_UNITS, NUTRITION_COLORS,
  type RecipeEntry, type Ingredient,
} from "@/lib/nutrition";

/* ─── helpers ─── */
function genId() { return Math.random().toString(36).slice(2, 10); }
function fmt(n: number | null | undefined, d = 1) {
  if (n == null || isNaN(n)) return "—";
  return n < 0.05 ? "0" : n.toFixed(d);
}

/* ─── Toast ─── */
function useToast() {
  const [toasts, setToasts] = useState<{ id: string; msg: string; type: string }[]>([]);
  const show = useCallback((msg: string, type = "success") => {
    const id = genId();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 3000);
  }, []);
  return { toasts, show };
}

function ToastBar({ toasts }: { toasts: { id: string; msg: string; type: string }[] }) {
  const bg: Record<string, string> = { success: "bg-green-600", error: "bg-red-500", info: "bg-blue-500" };
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map(t => (
        <div key={t.id} className={`${bg[t.type] || bg.success} text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-lg animate-fade-in`}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

/* ─── Ingredient Search ─── */
function IngredientSearch({ onSelect }: { onSelect: (i: Ingredient) => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState(false);

  const results = useMemo(() =>
    INGREDIENT_DB.filter(i =>
      (cat === "All" || i.category === cat) &&
      i.name.toLowerCase().includes(q.toLowerCase())
    ).slice(0, 30), [q, cat]);

  return (
    <div className="relative">
      <div className="flex gap-2">
        <select value={cat} onChange={e => setCat(e.target.value)}
          className="w-36 flex-shrink-0 border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 bg-white">
          <option value="All">All Categories</option>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <input type="text" placeholder="Search ingredient…" value={q}
          onChange={e => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
      </div>
      {open && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-64 overflow-y-auto z-50">
          {results.map(ing => (
            <button key={ing.id} onMouseDown={() => { onSelect(ing); setQ(""); setOpen(false); }}
              className="w-full text-left px-4 py-2.5 hover:bg-green-50 flex items-center justify-between border-b border-gray-50 last:border-0">
              <div>
                <div className="font-semibold text-sm text-gray-800">{ing.name}</div>
                <div className="text-xs text-gray-400">{ing.category}</div>
              </div>
              <div className="text-xs text-gray-400 flex gap-3">
                <span>{ing.nutrition.calories} kcal</span>
                <span>{ing.nutrition.protein}g prot</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Add Ingredient Form ─── */
function AddIngredientForm({ onAdd }: { onAdd: (e: RecipeEntry) => void }) {
  const [selected, setSelected] = useState<Ingredient | null>(null);
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("g");
  const [error, setError] = useState("");

  const availableUnits = useMemo(() => {
    if (!selected) return [...ALL_UNITS];
    const extras = Object.keys(selected.unitConversions || {});
    return [...new Set(["g", "ml", ...extras, ...ALL_UNITS])];
  }, [selected]);

  function handleSelect(ing: Ingredient) {
    setSelected(ing);
    setQty("");
    const first = Object.keys(ing.unitConversions || {})[0];
    setUnit(first || "g");
    setError("");
  }

  function handleAdd() {
    setError("");
    if (!selected) { setError("Select an ingredient first."); return; }
    const q = parseFloat(qty);
    if (!qty || isNaN(q) || q <= 0) { setError("Enter a valid quantity > 0."); return; }
    try {
      const grams = resolveToGrams(selected, q, unit);
      const nutrition = calcNutrition(selected, grams);
      onAdd({ id: genId(), ingredient: selected, qty: q, unit, grams, nutrition });
      setSelected(null); setQty(""); setUnit("g");
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <div className="bg-green-50 border border-green-200 rounded-xl p-4">
      <div className="text-sm font-bold text-green-700 mb-3">➕ Add Ingredient</div>
      <IngredientSearch onSelect={handleSelect} />
      {selected && (
        <div className="mt-3">
          <div className="bg-white border border-green-200 rounded-lg px-3 py-2 flex items-center justify-between mb-3">
            <div>
              <span className="font-bold text-sm">{selected.name}</span>
              <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">{selected.category}</span>
            </div>
            <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-sm">✕</button>
          </div>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Quantity</label>
              <input type="number" min="0.1" step="0.1" value={qty}
                onChange={e => setQty(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAdd()}
                placeholder="e.g. 1"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Unit</label>
              <select value={unit} onChange={e => setUnit(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 bg-white">
                {availableUnits.map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
            <button onClick={handleAdd}
              className="bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
              Add
            </button>
          </div>
          {Object.keys(selected.unitConversions || {}).length > 0 && (
            <p className="mt-1.5 text-xs text-gray-400">
              Conversions: {Object.entries(selected.unitConversions).map(([u, g]) => `1 ${u} = ${g}g`).join(" · ")}
            </p>
          )}
        </div>
      )}
      {error && (
        <div className="mt-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-xs text-red-600">⚠️ {error}</div>
      )}
    </div>
  );
}

/* ─── Nutrition Summary Card ─── */
function NutritionSummary({ total, perServing, servings, totalGrams }: {
  total: ReturnType<typeof sumNutrition>;
  perServing: ReturnType<typeof sumNutrition>;
  servings: number;
  totalGrams: number;
}) {
  const macroTotal = (total.protein || 0) + (total.carbs || 0) + (total.fat || 0) + (total.fiber || 0);

  return (
    <div className="space-y-4">
      {/* Main KPIs */}
      <div className="grid grid-cols-2 gap-3">
        {([["calories","🔥"],["protein","💪"],["carbs","🌾"],["fat","🥑"]] as const).map(([k, icon]) => (
          <div key={k} className="rounded-xl p-3 border" style={{ background: NUTRITION_COLORS[k]+"12", borderColor: NUTRITION_COLORS[k]+"40" }}>
            <div className="text-xs text-gray-500 font-semibold mb-1">{icon} {NUTRITION_LABELS[k].toUpperCase()}</div>
            <div className="text-xl font-extrabold" style={{ color: NUTRITION_COLORS[k] }}>
              {fmt(total[k], k === "calories" ? 0 : 1)}
              <span className="text-xs ml-1 font-normal">{NUTRITION_UNITS[k]}</span>
            </div>
            <div className="text-xs text-gray-400 mt-0.5">
              /serving: {fmt(perServing[k], k === "calories" ? 0 : 1)} {NUTRITION_UNITS[k]}
            </div>
          </div>
        ))}
      </div>

      {/* Macro bars */}
      {macroTotal > 0 && (
        <div>
          <div className="text-xs font-bold text-gray-400 mb-2 uppercase tracking-wide">Macro Distribution</div>
          {(["protein","carbs","fat","fiber"] as const).map(k => {
            const pct = macroTotal > 0 ? Math.min((total[k] / macroTotal) * 100, 100) : 0;
            return (
              <div key={k} className="flex items-center gap-2 mb-1.5">
                <span className="w-14 text-xs text-gray-500 flex-shrink-0">{NUTRITION_LABELS[k]}</span>
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full">
                  <div className="h-1.5 rounded-full transition-all" style={{ width: pct+"%", background: NUTRITION_COLORS[k] }} />
                </div>
                <span className="w-10 text-right text-xs font-semibold text-gray-700">{fmt(total[k])}g</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Per serving detail */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-bold text-gray-400 uppercase tracking-wide">Per Serving ({servings}×)</div>
          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
            {fmt(totalGrams / servings, 0)}g/serving
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {NUTRITION_KEYS.map(k => (
            <div key={k} className="flex justify-between text-xs px-2.5 py-1.5 bg-gray-50 rounded-lg">
              <span className="text-gray-500">{NUTRITION_LABELS[k]}</span>
              <span className="font-bold" style={{ color: NUTRITION_COLORS[k] }}>
                {fmt(perServing[k])} {NUTRITION_UNITS[k]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── MAIN PAGE ─── */
export default function BuilderPage() {
  const [entries, setEntries] = useState<RecipeEntry[]>([]);
  const [recipeName, setRecipeName] = useState("");
  const [servings, setServings] = useState(1);
  const [saving, setSaving] = useState(false);
  const { toasts, show: toast } = useToast();

  const total = useMemo(() => sumNutrition(entries), [entries]);
  const totalGrams = useMemo(() => entries.reduce((s, e) => s + e.grams, 0), [entries]);
  const perServing = useMemo(() => {
    const s = Math.max(servings, 0.1);
    return Object.fromEntries(NUTRITION_KEYS.map(k => [k, total[k] / s])) as unknown as ReturnType<typeof sumNutrition>;
  }, [total, servings]);

  function addEntry(entry: RecipeEntry) {
    setEntries(p => [...p, entry]);
    toast(`Added ${entry.ingredient.name}`);
  }

  function removeEntry(id: string) { setEntries(p => p.filter(e => e.id !== id)); }

  function updateEntry(id: string, qty: number, unit: string) {
    setEntries(p => p.map(e => {
      if (e.id !== id) return e;
      try {
        const grams = resolveToGrams(e.ingredient, qty, unit);
        return { ...e, qty, unit, grams, nutrition: calcNutrition(e.ingredient, grams) };
      } catch (err: any) {
        toast("⚠️ " + err.message, "error");
        return e;
      }
    }));
  }

  async function saveRecipe() {
    if (!recipeName.trim()) { toast("Enter a recipe name.", "error"); return; }
    if (!entries.length) { toast("Add at least one ingredient.", "error"); return; }
    setSaving(true);
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: recipeName.trim(), servings, version: 1, entries, total, totalGrams }),
    });
    setSaving(false);
    if (res.ok) {
      toast(`"${recipeName}" saved to your recipes! 🎉`);
    } else {
      const d = await res.json();
      toast(d.error || "Save failed.", "error");
    }
  }

  return (
    <>
      <ToastBar toasts={toasts} />
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-5 items-start">

        {/* LEFT */}
        <div className="space-y-5">

          {/* Recipe info */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="text-base font-bold text-gray-800 mb-4">📋 Recipe Details</div>
            <div className="flex flex-wrap gap-3 items-end">
              <div className="flex-[2] min-w-48">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Recipe Name</label>
                <input type="text" value={recipeName} onChange={e => setRecipeName(e.target.value)}
                  placeholder="e.g. Green Power Boost v1"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
              </div>
              <div className="min-w-24">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Servings</label>
                <input type="number" min="0.5" step="0.5" value={servings}
                  onChange={e => setServings(Math.max(0.1, parseFloat(e.target.value) || 1))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
              </div>
              <div className="flex gap-2">
                <button onClick={saveRecipe} disabled={saving}
                  className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5">
                  {saving ? "Saving…" : "💾 Save Recipe"}
                </button>
                <button onClick={() => { setEntries([]); setRecipeName(""); setServings(1); }}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm font-semibold px-3 py-2 rounded-lg transition-colors">
                  🗑 Clear
                </button>
              </div>
            </div>
          </div>

          {/* Add ingredient */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="text-base font-bold text-gray-800 mb-4">🔍 Add Ingredient</div>
            <AddIngredientForm onAdd={addEntry} />
          </div>

          {/* Ingredient table */}
          {entries.length > 0 ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="text-base font-bold text-gray-800">🥗 Recipe ({entries.length} ingredients)</div>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-lg">{fmt(totalGrams, 0)}g total</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b-2 border-gray-100">
                      {["Ingredient","Qty","Unit","g","Cal","Prot","Carbs","Fat","Sugar","Fiber","Na","K","Mg","Ca",""].map((h, i) => (
                        <th key={i} className="px-2 py-2 text-left text-gray-500 font-semibold whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map(e => (
                      <tr key={e.id} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="px-2 py-2 font-semibold text-gray-800 whitespace-nowrap">{e.ingredient.name}</td>
                        <td className="px-2 py-2">
                          <input type="number" min="0.1" step="0.1" value={e.qty}
                            onChange={ev => { const q = parseFloat(ev.target.value); if (!isNaN(q) && q > 0) updateEntry(e.id, q, e.unit); }}
                            className="w-14 border border-gray-200 rounded px-1.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-green-400" />
                        </td>
                        <td className="px-2 py-2">
                          <select value={e.unit} onChange={ev => updateEntry(e.id, e.qty, ev.target.value)}
                            className="border border-gray-200 rounded px-1.5 py-1 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-green-400">
                            {[...new Set(["g","ml",...Object.keys(e.ingredient.unitConversions||{}),...ALL_UNITS])].map(u => <option key={u}>{u}</option>)}
                          </select>
                        </td>
                        <td className="px-2 py-2 text-gray-400">{fmt(e.grams, 0)}</td>
                        {NUTRITION_KEYS.map(k => (
                          <td key={k} className="px-2 py-2 font-semibold" style={{ color: NUTRITION_COLORS[k] }}>
                            {fmt(e.nutrition[k])}
                          </td>
                        ))}
                        <td className="px-2 py-2">
                          <button onClick={() => removeEntry(e.id)}
                            className="text-red-400 hover:text-red-600 hover:bg-red-50 rounded px-1.5 py-0.5 transition-colors">✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="mt-4 flex flex-wrap gap-2 bg-green-50 border border-green-200 rounded-xl p-3">
                <span className="text-xs font-bold text-green-700 mr-1">TOTAL:</span>
                {NUTRITION_KEYS.map(k => (
                  <span key={k} className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: NUTRITION_COLORS[k]+"18", color: NUTRITION_COLORS[k] }}>
                    {fmt(total[k])} {NUTRITION_UNITS[k]} {NUTRITION_LABELS[k]}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center">
              <div className="text-4xl mb-3">🌿</div>
              <div className="text-gray-500 font-medium">No ingredients added yet</div>
              <div className="text-gray-400 text-sm mt-1">Search and add ingredients above to build your smoothie</div>
            </div>
          )}
        </div>

        {/* RIGHT */}
        <div className="lg:sticky lg:top-20 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <div className="text-base font-bold text-gray-800 mb-4">⚡ Nutrition Summary</div>
          {entries.length > 0 ? (
            <NutritionSummary total={total} perServing={perServing} servings={servings} totalGrams={totalGrams} />
          ) : (
            <div className="text-center text-gray-400 text-sm py-8">Add ingredients to see nutrition data</div>
          )}
        </div>
      </div>
    </>
  );
}
