import { render, screen, fireEvent } from "@testing-library/react";
import type { RootState } from "@/lib/redux/store";
import { makeTestProvider } from "@/test/testProvider";
import { Counter } from "./Counter/Counter";
import { TodoList } from "./Todo/TodoList";
import { describe, it, expect } from "vitest";

describe("Integration: Counter + TodoList", () => {
  it("increments counter and adds a todo", () => {
    const preloaded: RootState = {
      counter: { value: 5 },
      todoList: { items: [] },
    };

    const { TestProvider } = makeTestProvider(preloaded);

    render(
      <TestProvider>
        <Counter />
        <TodoList />
      </TestProvider>
    );

    // counter starts at 5
    expect(screen.getByText(/Count is 5/i)).toBeInTheDocument();

    // increment counter
    fireEvent.click(screen.getByText("Increment"));
    expect(screen.getByText(/Count is 6/i)).toBeInTheDocument();

    // add todo
    fireEvent.change(screen.getByPlaceholderText("Add todo"), {
      target: { value: "buy milk" },
    });
    fireEvent.click(screen.getByText("Add"));
    expect(screen.getByText("buy milk")).toBeInTheDocument();
  });
});
