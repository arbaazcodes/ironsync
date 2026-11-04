import { describe, expect, it } from "vitest";
import { coachContext, coachRequestSchema, restoreCoachChat, type CoachMessage } from "@/lib/trainer/coach";

describe("coach conversation recovery", () => {
  it("keeps an interrupted question ready to retry without a duplicate user turn", () => {
    const restored = restoreCoachChat([
      { role: "user", text: "First question" },
      { role: "assistant", text: "First answer" },
      { role: "user", text: "Interrupted question" },
    ]);
    expect(restored.draft).toBe("Interrupted question");
    const payload = coachContext([...restored.messages, { role: "user", text: restored.draft }], false);
    expect(coachRequestSchema.safeParse(payload).success).toBe(true);
    expect(payload.messages.filter(m => m.text === "Interrupted question")).toHaveLength(1);
  });
  it("restores a draft and repairs legacy histories trimmed mid-turn", () => {
    const restored = restoreCoachChat({ messages: [{ role: "user", text: "Q" }, { role: "assistant", text: "A" }], draft: "Unsent question" });
    expect(restored.draft).toBe("Unsent question"); expect(restored.messages).toHaveLength(2);
    expect(restoreCoachChat([{ role: "assistant", text: "Older answer" }, { role: "user", text: "Retry this" }])).toEqual({ messages: [], draft: "Retry this" });
    expect(restoreCoachChat([{ role: "user", text: "Q" }, { role: "user", text: "Q2" }])).toEqual({ messages: [], draft: "" });
  });
  it("bounds a long Hindi conversation by wire bytes while retaining the latest question", () => {
    const history: CoachMessage[] = Array.from({ length: 10 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "ह".repeat(5000) }));
    history.push({ role: "user", text: "Latest question" });
    const payload = coachContext(history, true);
    expect(new TextEncoder().encode(JSON.stringify(payload)).length).toBeLessThanOrEqual(39000);
    expect(coachRequestSchema.safeParse(payload).success).toBe(true);
    expect(payload.messages.at(-1)?.text).toBe("Latest question");
    expect(payload.messages[0].role).toBe("user");
  });
});
