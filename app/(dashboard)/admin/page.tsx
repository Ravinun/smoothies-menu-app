"use client";
import { useEffect, useState } from "react";
import { INGREDIENT_DB, CATEGORIES } from "@/data/ingredients";

export default function AdminPage() {
  const [ingId, setIngId] = useState("");
  const [unit, setUnit] = useState("scoop");
  const [grams, setGrams] = useState("");
  const [msg, setMsg] = useState("");
  const [saved, setSaved] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/custom-units").then(r => r.json()).then(d => Array.isArray(d) && setSaved(d));
  }, []);

  async function save() {
    setMsg("");
    if (!ingId || !unit || !grams) { setMsg("Fill all fields."); return; }
    const g = parseFloat(grams);
    if (isNaN(g) || g <= 0) { setMsg("Grams must be > 0."); return; }
    setLoading(true);
    const res = await fetch("/api/custom-units", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ingredient_id: ingId, unit, grams: g }),
    });
    setLoading(false);
    if (res.ok) {
      const ing = INGREDIENT_DB.find(i => i.id === ingId)!;
      // Apply locally too
      if (!ing.unitConversions) ing.unitConversions = {};
      ing.unitConversions[unit] = g;
      const key = `${ingId}:${unit}`;
      setSaved(p => [...p.filter(x => `${x.ingredient_id}:${x.unit}` !== key), { ingredient_id: ingId, unit, grams: g }]);
      setMsg(`✅ Saved: 1 ${unit} of ${ing.name} = ${g}g`);
      setGrams("");
    } else {
      const d = await res.json();
      setMsg(d.error || "Save failed.");
    }
  }

  const selectedIng = INGREDIENT_DB.find(i => i.id === ingId);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-bold text-gray-800">⚙️ Admin: Custom Unit Configuration</h1>
      <p className="text-sm text-gray-500">Define gram equivalents for non-standard units per ingredient. Saved per your account.</p>

      {/* Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Ingredient</label>
          <select value={ingId} onChange={e => setIngId(e.target.value)}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 bg-white">
            <option value="">— Select ingredient —</option>
            {CATEGORIES.map(cat => (
              <optgroup key={cat} label={cat}>
                {INGREDIENT_DB.filter(i => i.category === cat).map(i => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          {selectedIng && Object.keys(selectedIng.unitConversions || {}).length > 0 && (
            <p className="text-xs text-gray-400 mt-1">
              Current: {Object.entries(selectedIng.unitConversions).map(([u,g]) => `1 ${u} = ${g}g`).join(" · ")}
            </p>
          )}
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Unit Name</label>
            <select value={unit} onChange={e => setUnit(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400 bg-white">
              {["scoop","piece","serving","tbsp","tsp","cup"].map(u => <option key={u}>{u}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Gram Equivalent</label>
            <input type="number" min="0.1" step="0.1" value={grams}
              onChange={e => setGrams(e.target.value)}
              placeholder="e.g. 30"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400" />
          </div>
          <div className="flex items-end">
            <button onClick={save} disabled={loading}
              className="bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors">
              {loading ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
        {msg && (
          <div className={`text-sm px-3 py-2 rounded-lg ${msg.startsWith("✅") ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-600 border border-red-200"}`}>
            {msg}
          </div>
        )}
      </div>

      {/* Saved custom units */}
      {saved.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <div className="text-sm font-bold text-gray-700 mb-3">Your Custom Unit Conversions ({saved.length})</div>
          <div className="space-y-1">
            {saved.map(row => {
              const ing = INGREDIENT_DB.find(i => i.id === row.ingredient_id);
              return (
                <div key={`${row.ingredient_id}:${row.unit}`} className="flex items-center justify-between text-sm py-2 border-b border-gray-50 last:border-0">
                  <span className="font-medium text-gray-800">{ing?.name || row.ingredient_id}</span>
                  <span className="text-gray-500">1 <strong>{row.unit}</strong> = <strong className="text-teal-600">{row.grams}g</strong></span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Ingredient DB table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <div className="text-sm font-bold text-gray-700 mb-3">Ingredient Database ({INGREDIENT_DB.length} items)</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {["Name","Category","Cal/100g","Prot","Carbs","Fat","Built-in Conversions"].map(h => (
                  <th key={h} className="px-2.5 py-2 text-left text-gray-500 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INGREDIENT_DB.map(ing => (
                <tr key={ing.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="px-2.5 py-1.5 font-semibold text-gray-800">{ing.name}</td>
                  <td className="px-2.5 py-1.5">
                    <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded text-xs font-medium">{ing.category}</span>
                  </td>
                  <td className="px-2.5 py-1.5 font-bold text-orange-500">{ing.nutrition.calories}</td>
                  <td className="px-2.5 py-1.5 text-blue-500">{ing.nutrition.protein}g</td>
                  <td className="px-2.5 py-1.5 text-amber-500">{ing.nutrition.carbs}g</td>
                  <td className="px-2.5 py-1.5 text-purple-500">{ing.nutrition.fat}g</td>
                  <td className="px-2.5 py-1.5 text-gray-400">
                    {Object.entries(ing.unitConversions || {}).map(([u, g]) => `1 ${u}=${g}g`).join(" · ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
