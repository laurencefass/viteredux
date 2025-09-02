import { describe, it, expect } from "vitest";
import counterReducer, { increment } from "./counterSlice";

describe("counterSlice", () => {
  it("should increment", () => {
    const initialState = { value: 0 };
    const result = counterReducer(initialState, increment());
    expect(result.value).toBe(1);
  });
});
