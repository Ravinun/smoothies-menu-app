export const NUTRITION_KEYS = [
  "calories","protein","carbs","fat","sugar","fiber",
  "sodium","potassium","magnesium","calcium",
] as const;

export type NutritionKey = typeof NUTRITION_KEYS[number];

export interface NutritionData {
  calories: number; protein: number; carbs: number; fat: number;
  sugar: number; fiber: number; sodium: number; potassium: number;
  magnesium: number; calcium: number;
}

export interface Ingredient {
  id: string; name: string; category: string;
  densityMl?: number | null;
  nutrition: NutritionData;
  unitConversions: Record<string, number>;
}

export interface RecipeEntry {
  id: string;
  ingredient: Ingredient;
  qty: number; unit: string; grams: number;
  nutrition: NutritionData;
}

export function resolveToGrams(ingredient: Ingredient, qty: number, unit: string): number {
  if (unit === "g") return qty;
  if (unit === "ml") {
    if (!ingredient.densityMl) throw new Error(`No density for "${ingredient.name}" to convert ml → g`);
    return qty * ingredient.densityMl;
  }
  const conv = ingredient.unitConversions?.[unit];
  if (conv == null) throw new Error(`Unit "${unit}" not defined for "${ingredient.name}"`);
  return qty * conv;
}

export function calcNutrition(ingredient: Ingredient, grams: number): NutritionData {
  const out = {} as Record<NutritionKey, number>;
  NUTRITION_KEYS.forEach((k) => { out[k] = (ingredient.nutrition[k] * grams) / 100; });
  return out as NutritionData;
}

export function sumNutrition(entries: RecipeEntry[]): NutritionData {
  const total = Object.fromEntries(NUTRITION_KEYS.map((k) => [k, 0])) as unknown as NutritionData;
  entries.forEach((e) => {
    if (e.nutrition) NUTRITION_KEYS.forEach((k) => { total[k] += e.nutrition[k] || 0; });
  });
  return total;
}

export const NUTRITION_LABELS: Record<NutritionKey, string> = {
  calories:"Calories", protein:"Protein", carbs:"Carbohydrate", fat:"Fat",
  sugar:"Sugar", fiber:"Fiber", sodium:"Sodium", potassium:"Potassium",
  magnesium:"Magnesium", calcium:"Calcium",
};

export const NUTRITION_UNITS: Record<NutritionKey, string> = {
  calories:"kcal", protein:"g", carbs:"g", fat:"g", sugar:"g",
  fiber:"g", sodium:"mg", potassium:"mg", magnesium:"mg", calcium:"mg",
};

export const NUTRITION_COLORS: Record<NutritionKey, string> = {
  calories:"#f97316", protein:"#3b82f6", carbs:"#f59e0b", fat:"#a855f7",
  sugar:"#ec4899", fiber:"#22c55e", sodium:"#6b7280", potassium:"#14b8a6",
  magnesium:"#8b5cf6", calcium:"#0ea5e9",
};
