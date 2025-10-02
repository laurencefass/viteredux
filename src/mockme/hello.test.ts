import { describe, it, expect, vi, beforeEach } from "vitest";

beforeEach(() => {
  // dont need these with doMocks
  vi.resetModules();
  vi.restoreAllMocks();
});

describe("sayHello real vs mock", () => {
  it("calls the real implementation", async () => {
    const { sayHello } = await import("./hello");

    expect(sayHello()).toBe("hello from mockme");

    // prove module function is not mocked
    expect(vi.isMockFunction(sayHello)).toBe(false);
  });

  it("mocked to return a different string", async () => {
    vi.doMock("./hello", () => ({
      __esModule: true,
      sayHello: vi.fn().mockReturnValue("hello from a mock"),
    }));

    const { sayHello } = await import("./hello"); // re-import after doMock
    expect(sayHello()).toBe("hello from a mock");
  });

    it("mocked to return another different string", async () => {
    vi.doMock("./hello", () => ({
      __esModule: true,
      sayHello: vi.fn().mockReturnValue("and another one"),
    }));

    const { sayHello } = await import("./hello"); // re-import after doMock
    expect(sayHello()).toBe("and another one");
  });

    it("can spy with real implementation", async () => {
    vi.doMock("./hello", { spy: true });

    const { sayHello } = await import("./hello");
    // spy preserves the real behavior
    expect(sayHello()).toBe("hello from mockme");
    // but is also a spy
    expect(vi.isMockFunction(sayHello)).toBe(true);
    expect(sayHello).toHaveBeenCalledTimes(1);
  });
});
