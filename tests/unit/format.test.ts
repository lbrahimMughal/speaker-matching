import { describe, expect, it } from "vitest";
import { formatBytes, formatDuration, formatNumber, formatPercent, formatScore } from "@/lib/format";

describe("format helpers", () => {
  it("formats durations as m:ss", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(125)).toBe("2:05");
  });

  it("formats byte sizes with sensible precision", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(1024 * 1024 * 3)).toBe("3.0 MB");
  });

  it("formats scores to three decimals", () => {
    expect(formatScore(0.912)).toBe("0.912");
    expect(formatScore(1)).toBe("1.000");
  });

  it("formats plain numbers to a requested precision", () => {
    expect(formatNumber(0.7456, 2)).toBe("0.75");
    expect(formatNumber(0.481, 3)).toBe("0.481");
    expect(formatNumber(Number.NaN)).toBe("-");
  });

  it("formats percentages", () => {
    expect(formatPercent(0.8125)).toBe("81%");
    expect(formatPercent(0.8125, 1)).toBe("81.3%");
  });
});
