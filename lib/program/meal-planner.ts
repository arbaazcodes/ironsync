import { FOODS, foodById } from "./foods";
import { dailyTotals, mealTotals } from "./nutrition-totals";
import { monthRange, shiftDate, weekdayOf, type Meal, type MealEdit, type Preferences, type Program } from "./types";

export const FOOD_GROUPS = {
  grain: ["rice", "brown-rice", "wholewheat", "potato", "oat-bran"],
  protein: ["lentils", "chickpeas", "eggs", "tofu", "yogurt", "chicken"],
  fruit: ["banana", "apple", "orange"],
  vegetable: ["carrots", "spinach", "broccoli"],
  oil: ["olive-oil"],
};
export function foodAllowed(id: string, p: Preferences) {
  const food = foodById(id);
  return Boolean(food && !p.needsProfessionalGuidance && !p.allergies.includes("other") && food.diets.includes(p.diet) && !food.allergens.some(a => p.allergies.includes(a as Preferences["allergies"][number])));
}
export function foodGroup(id: string) { return Object.entries(FOOD_GROUPS).find(([, ids]) => ids.includes(id))?.[0]; }
export function alternatives(id: string, p: Preferences) {
  const group = foodGroup(id);
  return FOODS.filter(food => food.id !== id && foodGroup(food.id) === group && foodAllowed(food.id, p));
}
// Comparable energy, not a claim that foods have identical protein or micronutrients.
export function equivalentGrams(from: string, grams: number, to: string) {
  const a = foodById(from)!, b = foodById(to)!;
  return Math.max(5, Math.min(1000, Math.round((grams * a.per100g.calories / b.per100g.calories) / 5) * 5));
}
function makeMeal(name: string, ingredients: Meal["ingredients"]): Meal {
  return { name, ingredients, totals: mealTotals(ingredients), preparation: "Prepare each ingredient in the state listed. Use only the measured oil; extra sauces and toppings change the totals." };
}
export function mealDay(program: Program, date: string, applyEdits = true) {
  const weekday = weekdayOf(date);
  if (program.nutrition.unavailable || !program.nutrition.days.length) return { date, weekday, meals: [], totals: dailyTotals([]) };
  // Rotate the source menu each calendar week so a month is more than seven repeated cards.
  const week = Math.floor((Number(date.slice(8)) - 1) / 7);
  const source = program.nutrition.days[(weekday + week * 2) % 7];
  const meals = source.meals.map(m => makeMeal(m.name, m.ingredients.map(i => ({ ...i }))));
  if (program.schedule[weekday]?.kind === "training") {
    const breakfast = meals[0];
    const fruitIndex = breakfast.ingredients.findIndex(i => foodGroup(i.foodId) === "fruit");
    if (fruitIndex >= 0) {
      const [fruit] = breakfast.ingredients.splice(fruitIndex, 1);
      meals.push(makeMeal("Pre-workout", [fruit]));
    }
    const proteinIndex = breakfast.ingredients.findIndex(i => foodGroup(i.foodId) === "protein");
    if (proteinIndex >= 0) {
      const protein = breakfast.ingredients[proteinIndex];
      const portion = Math.round(protein.grams / 2);
      protein.grams -= portion;
      meals.push(makeMeal("Post-workout", [{ foodId: protein.foodId, grams: portion }]));
    }
  }
  if (applyEdits) for (const edit of program.nutrition.edits || []) {
    if (edit.date !== date) continue;
    const original = meals[edit.mealIndex]?.ingredients[edit.ingredientIndex];
    if (original && foodAllowed(edit.foodId, program.preferences) && foodGroup(original.foodId) === foodGroup(edit.foodId))
      meals[edit.mealIndex].ingredients[edit.ingredientIndex] = { foodId: edit.foodId, grams: edit.grams };
  }
  for (const meal of meals) meal.totals = mealTotals(meal.ingredients);
  return { date, weekday, meals, totals: dailyTotals(meals) };
}
export function monthMealDates(month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("Invalid month");
  const { first, last } = monthRange(month);
  return Array.from({ length: Number(last.slice(8)) }, (_, i) => {
    const date = shiftDate(first, i);
    return { date, weekday: weekdayOf(date) };
  });
}
export function monthMeals(program: Program, month: string) {
  return monthMealDates(month).map(({ date }) => mealDay(program, date));
}
export function applyMealEdit(program: Program, edit: MealEdit): Program {
  const original = mealDay(program, edit.date, false).meals[edit.mealIndex]?.ingredients[edit.ingredientIndex];
  if (!original || !foodAllowed(edit.foodId, program.preferences) || foodGroup(original.foodId) !== foodGroup(edit.foodId))
    throw new Error("Choose an available alternative that matches your dietary preferences.");
  const same = (x: MealEdit) => x.date === edit.date && x.mealIndex === edit.mealIndex && x.ingredientIndex === edit.ingredientIndex;
  const edits = (program.nutrition.edits || []).filter(x => !same(x));
  if (edit.foodId !== original.foodId || edit.grams !== original.grams) edits.push(edit);
  if (edits.length > 2000) throw new Error("This plan has reached its edit limit. Create a new plan in preferences.");
  return { ...program, nutrition: { ...program.nutrition, edits } };
}

export const FOOD_RECIPES: Record<string, { title: string; minutes: number; steps: string[]; search: string }> = {
  "oat-bran": { title: "Warm oat-bran porridge", minutes: 8, steps: ["Weigh the oat bran dry. Add water according to the pack instructions.", "Simmer gently, stirring until soft. Add more water for your preferred texture.", "Serve the fruit and protein listed on your meal card alongside."], search: "oat bran porridge water recipe" },
  rice: { title: "Simple steamed rice", minutes: 20, steps: ["Rinse rice and cook in water according to the pack instructions until tender.", "Rest covered, then fluff. Weigh the cooked rice portion shown on your meal card."], search: "how to cook plain white rice" },
  "brown-rice": { title: "Fluffy brown rice", minutes: 35, steps: ["Rinse brown rice. Simmer in water following the pack ratio and cooking time.", "Rest covered, then fluff and weigh your cooked portion."], search: "how to cook plain brown rice" },
  wholewheat: { title: "Everyday roti", minutes: 20, steps: ["Weigh the dry atta shown on your card. Add water gradually and knead into a soft dough.", "Rest for 10 minutes. Divide, roll into thin rounds and cook on a hot tawa on both sides.", "Cook through. Use no extra ghee or oil unless you include it in your meal totals."], search: "whole wheat roti without oil recipe" },
  potato: { title: "Tender boiled potatoes", minutes: 20, steps: ["Peel, rinse and cut the potatoes into evenly sized pieces.", "Simmer in water until a fork goes through easily. Drain and weigh the cooked portion."], search: "boiled potatoes simple recipe" },
  lentils: { title: "Simple dal", minutes: 30, steps: ["Rinse dry lentils; simmer in enough water until completely soft, following the pack instructions.", "Weigh the cooked lentils for your portion. Thin with water if needed.", "Season to taste. Any cooking oil must come from the measured oil on your card."], search: "simple dal recipe without tadka" },
  chickpeas: { title: "Easy chana bowl", minutes: 15, steps: ["Use fully cooked chickpeas. For dry chickpeas, soak and cook following the pack instructions until tender.", "Drain, weigh the cooked portion and warm with a little water.", "Serve with your listed grain and vegetables; use only your measured oil."], search: "boiled chickpea bowl simple recipe" },
  eggs: { title: "Hard-boiled eggs", minutes: 15, steps: ["Place eggs in water and cook until both yolks and whites are firm.", "Cool in cold water, peel and weigh the edible portion without shells."], search: "how to make hard boiled eggs" },
  tofu: { title: "Pan-seared tofu", minutes: 12, steps: ["Drain and weigh the tofu before cooking. Pat dry and cut into cubes.", "Cook in a non-stick pan using only the oil listed on your card, or a splash of water.", "Turn until heated through and serve with your meal."], search: "simple pan seared tofu recipe" },
  yogurt: { title: "Yogurt & fruit bowl", minutes: 3, steps: ["Weigh the plain low-fat Greek yogurt directly into a bowl.", "Serve with the fruit on your card. Avoid extra honey, nuts or toppings unless you count them separately."], search: "plain greek yogurt fruit bowl" },
  chicken: { title: "Simple roasted chicken", minutes: 30, steps: ["Use skinless chicken breast and keep raw poultry separate from ready-to-eat food.", "Season and roast until the thickest part reaches 74°C / 165°F on a food thermometer.", "Rest, then weigh the cooked meat portion. Only the listed oil is included in your meal totals."], search: "simple oven baked chicken breast thermometer 165" },
  broccoli: { title: "Tender broccoli", minutes: 8, steps: ["Rinse and cut into florets. Boil until tender, then drain.", "Weigh the cooked portion. Use only the oil already listed on your card."], search: "how to boil broccoli" },
  carrots: { title: "Simple cooked carrots", minutes: 12, steps: ["Wash, peel and slice the carrots evenly.", "Boil until tender, drain and weigh the cooked portion."], search: "how to boil carrots" },
  spinach: { title: "Quick wilted spinach", minutes: 5, steps: ["Wash the spinach well. Cook briefly in boiling water until wilted.", "Drain and weigh the cooked portion; season to taste."], search: "how to cook boiled spinach" },
  banana: { title: "Fresh banana", minutes: 1, steps: ["Peel and weigh the edible fruit. Slice or eat whole."], search: "banana snack ideas" },
  apple: { title: "Fresh apple slices", minutes: 2, steps: ["Wash, remove the core and weigh the edible apple with its skin. Slice to serve."], search: "how to cut apple slices" },
  orange: { title: "Fresh orange", minutes: 2, steps: ["Peel and remove seeds, then weigh the edible segments."], search: "how to cut orange segments" },
  "olive-oil": { title: "Measured dressing", minutes: 1, steps: ["Weigh the oil listed on your meal card. Use it for cooking or drizzle it over the meal; do not add it twice."], search: "measuring olive oil cooking" },
};
export function recipeVideoSearch(foodId: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(FOOD_RECIPES[foodId]?.search || foodById(foodId)?.name || "simple cooking")}`;
}

// Creator/source links checked on 2026-10-29. These teach preparation; the
// quantities and optional ingredients in a video may differ from this menu.
export const RECIPE_VIDEOS: Record<string, { url: string; creator: string }> = {
  rice: { url: "https://www.youtube.com/watch?v=Xx7sxWI9FNI", creator: "Tasty" },
  "brown-rice": { url: "https://www.youtube.com/watch?v=Xx7sxWI9FNI", creator: "Tasty" },
  wholewheat: { url: "https://www.youtube.com/watch?v=fJSihFdyQ2U", creator: "Hebbars Kitchen" },
  chickpeas: { url: "https://www.youtube.com/watch?v=zoUz8d_e-Ww", creator: "Inspired Taste" },
  eggs: { url: "https://www.youtube.com/watch?v=3CnAQzEiuvQ", creator: "Downshiftology" },
  chicken: { url: "https://www.youtube.com/watch?v=1TlVgW-pM5g", creator: "Downshiftology" },
};
