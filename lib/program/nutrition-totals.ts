import { foodById } from "./foods";
import type { Meal, Nutrients } from "./types";

const round = (value: number) => Math.round(value * 10) / 10;
export function mealTotals(ingredients: Meal["ingredients"]): Nutrients {
  const total = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const item of ingredients) {
    const food = foodById(item.foodId);
    if (!food) throw new Error("Unknown food in meal");
    for (const key of Object.keys(total) as (keyof Nutrients)[])
      total[key] += (food.per100g[key] * item.grams) / 100;
  }
  return {
    calories: Math.round(total.calories),
    protein: round(total.protein),
    carbs: round(total.carbs),
    fat: round(total.fat),
  };
}
export function dailyTotals(meals: Meal[]): Nutrients {
  return meals.reduce(
    (sum, meal) => ({
      calories: sum.calories + meal.totals.calories,
      protein: round(sum.protein + meal.totals.protein),
      carbs: round(sum.carbs + meal.totals.carbs),
      fat: round(sum.fat + meal.totals.fat),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}
