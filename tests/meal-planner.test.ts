import { describe, expect, it } from "vitest";
import { generateProgram, mealTotals, dailyTotals } from "@/lib/program/generate";
import { applyMealEdit, alternatives, FOOD_RECIPES, mealDay, monthMeals } from "@/lib/program/meal-planner";
import { FOODS } from "@/lib/program/foods";
import { parseProgram } from "@/lib/program/validate";
import type { Preferences } from "@/lib/program/types";
import { reviewedExerciseDemo } from "@/lib/trainer/exercise-demos";
const preferences: Preferences = { goal: "muscle_gain", age: 28, heightCm: 175, weightKg: 70, sex: "male", experience: "beginner", equipment: ["dumbbells"], trainingDays: [1, 3, 5], duration: 45, activity: "mixed", diet: "vegetarian", meals: 4, allergies: [], needsProfessionalGuidance: false, timeZone: "Asia/Kolkata" };
const program = generateProgram(preferences, new Date("2026-10-01T10:00:00Z"));
describe("monthly meal planning", () => {
  it("has every real calendar day including leap February", () => { expect(monthMeals(program, "2026-10")).toHaveLength(31); expect(monthMeals(program, "2028-02")).toHaveLength(29); expect(monthMeals(program, "2026-02")).toHaveLength(28); expect(() => monthMeals(program, "2026-99")).toThrow(); });
  it("redistributes pre/post food without silently adding calories or ingredients", () => {
    const day = mealDay(program, "2026-10-02");
    const source = program.nutrition.days[5];
    const quantities = (meals: typeof day.meals) => { const result: Record<string, number> = {}; for (const m of meals) for (const i of m.ingredients) result[i.foodId] = (result[i.foodId] || 0) + i.grams; return result; };
    expect(day.meals.map(m => m.name)).toContain("Pre-workout"); expect(day.meals.map(m => m.name)).toContain("Post-workout");
    expect(quantities(day.meals)).toEqual(quantities(source.meals)); expect(day.totals).toEqual(dailyTotals(day.meals));
    expect(mealDay(program, "2026-10-03").meals.map(m => m.name)).not.toContain("Pre-workout");
  });
  it("persists a swap through JSON validation and recalculates that date only", () => {
    const before = mealDay(program, "2026-10-02");
    const updated = applyMealEdit(program, { date: "2026-10-02", mealIndex: 1, ingredientIndex: 0, foodId: "potato", grams: 245 });
    const reloaded = parseProgram(JSON.parse(JSON.stringify(updated)));
    const after = mealDay(reloaded, "2026-10-02");
    expect(after.meals[1].ingredients[0]).toEqual({ foodId: "potato", grams: 245 });
    expect(after.meals[1].totals).toEqual(mealTotals(after.meals[1].ingredients)); expect(after.totals).not.toEqual(before.totals);
    expect(mealDay(reloaded, "2026-10-03")).toEqual(mealDay(program, "2026-10-03"));
    expect(reloaded.schedule).toEqual(program.schedule);
  });
  it("never offers excluded or wrong-group replacements", () => {
    expect(alternatives("tofu", { ...preferences, diet: "vegan", allergies: ["legumes"] })).toEqual([]);
    expect(() => applyMealEdit(program, { date: "2026-10-02", mealIndex: 1, ingredientIndex: 0, foodId: "chicken", grams: 100 })).toThrow();
    const restricted = generateProgram({ ...preferences, allergies: ["gluten"] });
    expect(() => applyMealEdit(restricted, { date: "2026-10-02", mealIndex: 1, ingredientIndex: 0, foodId: "wholewheat", grams: 100 })).toThrow();
  });
  it("replaces an existing edit without accumulating duplicates", () => {
    const edit = { date: "2026-10-02", mealIndex: 1, ingredientIndex: 0, foodId: "potato", grams: 245 };
    const second = applyMealEdit(applyMealEdit(program, edit), { ...edit, grams: 200 });
    expect(second.nutrition.edits).toHaveLength(1); expect(second.nutrition.edits![0].grams).toBe(200);
  });
  it("keeps restricted menus empty and has preparation for every catalog item", () => {
    expect(mealDay(generateProgram({ ...preferences, needsProfessionalGuidance: true }), "2026-10-02").meals).toEqual([]);
    for (const food of FOODS) expect(FOOD_RECIPES[food.id]?.steps.length).toBeGreaterThan(0);
  });
  it("does not enable an unapproved AI form sample or reuse it for another lift", () => { expect(reviewedExerciseDemo("bodyweight-squat")).toBeUndefined(); expect(reviewedExerciseDemo("barbell-bench-press")).toBeUndefined(); });
});
