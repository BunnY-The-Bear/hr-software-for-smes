import { describe, expect, it } from "vitest";
import { dailyResetAt, yangonDay } from "./ai";

describe("AI daily quota day boundaries", () => {
  it("uses the Asia/Yangon calendar day rather than UTC", () => {
    expect(yangonDay(new Date("2026-12-07T17:29:59.999Z"))).toBe("2026-12-07");
    expect(yangonDay(new Date("2026-12-07T17:30:00.000Z"))).toBe("2026-12-08");
  });

  it("reports the exact UTC instant corresponding to Yangon midnight", () => {
    expect(dailyResetAt("2026-12-07")).toBe("2026-12-07T17:30:00.000Z");
  });
});
