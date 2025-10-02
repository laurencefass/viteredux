import { describe, it, expect, vi, beforeEach } from "vitest";

beforeEach(() => {
  // dont need these with doMocks
  vi.resetModules();
  vi.restoreAllMocks();
});

describe("calc spy vs mock", () => {
  it("spies on the real implementation", async () => {
    vi.doMock("./calc", { spy: true });

    const { calc } = await import("./calc");
    const result = calc(2, 3);
    expect(result).toBe(5); // real behavior
    expect(calc).toHaveBeenCalledTimes(1); // tracked call
  });

  it("mocks with a stubbed implementation", async () => {
    vi.doMock("./calc", () => ({
      __esModule: true,
      calc: vi.fn().mockReturnValue(42),
    }));

    const { calc } = await import("./calc");
    const result = calc(2, 3);
    expect(result).toBe(42); // stubbed behavior
    expect(calc).toHaveBeenCalledTimes(1); // tracked call
  });

   it("demonstrates vi.mocked for type safety", async () => {
    vi.doMock("./calc");

    // Runtime: calc is a mock, but TS still thinks it's (a: number, b: number) => number
    const mod = await import("./calc");

    // ❌ This line will give a TS compile error if uncommented:
    // mod.calc.mockReturnValue(99);

    // ✅ Using vi.mocked makes TS understand it's a vi.Mock
    const mocked = vi.mocked(mod);
    mocked.calc.mockReturnValue(99);

    expect(mocked.calc(1, 2)).toBe(99);
  });
});
