import { describe, expect, it } from "vitest";
import { roomCodeSchema } from "@/lib/schemas/common";
import { joinSchema, submitPromptSchema, voteSchema } from "@/lib/schemas/guest";
import { settingsSchema } from "@/lib/schemas/host";

const UUID = "3f1c1a0e-8a8f-4d7b-9a51-6f2d4c1b9e10";

describe("schemas", () => {
  it("normalizes room codes and rejects bad ones", () => {
    expect(roomCodeSchema.parse(" krao ")).toBe("KRAO");
    expect(roomCodeSchema.safeParse("KRA").success).toBe(false);
    expect(roomCodeSchema.safeParse("KRA1").success).toBe(false);
  });

  it("validates names: empty and 21 characters fail, 20 pass", () => {
    expect(joinSchema.safeParse({ name: "   " }).success).toBe(false);
    expect(joinSchema.safeParse({ name: "a".repeat(21) }).success).toBe(false);
    expect(joinSchema.safeParse({ name: "a".repeat(20) }).success).toBe(true);
    expect(joinSchema.safeParse({}).success).toBe(false);
  });

  it("validates ideas", () => {
    expect(submitPromptSchema.safeParse({ type: "reto", text: "bailar", authorId: UUID }).success).toBe(true);
    expect(submitPromptSchema.safeParse({ type: "reto", text: "", authorId: UUID }).success).toBe(false);
    expect(submitPromptSchema.safeParse({ type: "otro", text: "x", authorId: UUID }).success).toBe(false);
    expect(submitPromptSchema.safeParse({ type: "reto", text: "x", authorId: "nope" }).success).toBe(false);
  });

  it("accepts exactly one kind of vote", () => {
    expect(voteSchema.safeParse({ voterId: UUID, passed: true }).success).toBe(true);
    expect(voteSchema.safeParse({ voterId: UUID, votedPlayerId: UUID }).success).toBe(true);
    expect(voteSchema.safeParse({ voterId: UUID, passed: true, votedPlayerId: UUID }).success).toBe(false);
    expect(voteSchema.safeParse({ voterId: UUID }).success).toBe(false);
  });

  it("requires at least one setting within limits", () => {
    expect(settingsSchema.safeParse({ code: "KRAO" }).success).toBe(false);
    expect(settingsSchema.safeParse({ code: "KRAO", vote_seconds: 5 }).success).toBe(false);
    expect(settingsSchema.safeParse({ code: "KRAO", roulette_mode: "con_repetir" }).success).toBe(true);
  });
});

describe("own idea schemas", () => {
  it("validates edits and deletes", async () => {
    const { editPromptSchema, removeOwnPromptSchema } = await import("@/lib/schemas/guest");
    expect(editPromptSchema.safeParse({ authorId: UUID, text: "  nuevo " }).data?.text).toBe("nuevo");
    expect(editPromptSchema.safeParse({ authorId: UUID, text: "" }).success).toBe(false);
    expect(editPromptSchema.safeParse({ authorId: UUID, text: "a".repeat(201) }).success).toBe(false);
    expect(removeOwnPromptSchema.safeParse({}).success).toBe(false);
  });
});
