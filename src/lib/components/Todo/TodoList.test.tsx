import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import todoReducer from "@/lib/redux/slices/TodoList/todoSlice";
import { TodoList } from "./TodoList";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";

function renderWithProvider() {
  const store = configureStore({
    reducer: {
      todoList: todoReducer,
    },
  });

  return render(
    <Provider store={store}>
      <TodoList />
    </Provider>
  );
}

describe("TodoList component", () => {
  it("adds a todo called 'todo1'", () => {
    renderWithProvider();

    fireEvent.change(screen.getByPlaceholderText("Add todo"), {
      target: { value: "todo1" },
    });
    fireEvent.click(screen.getByText("Add"));

    expect(screen.getByText("todo1")).toBeInTheDocument();
  });

  it("adds 'todo1' and 'todo2', then removes 'todo2'", () => {
    renderWithProvider();

    fireEvent.change(screen.getByPlaceholderText("Add todo"), {
      target: { value: "todo1" },
    });
    fireEvent.click(screen.getByText("Add"));

    fireEvent.change(screen.getByPlaceholderText("Add todo"), {
      target: { value: "todo2" },
    });
    fireEvent.click(screen.getByText("Add"));

    expect(screen.getByText("todo1")).toBeInTheDocument();
    expect(screen.getByText("todo2")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "✕" })[1]);

    expect(screen.queryByText("todo2")).not.toBeInTheDocument();
    expect(screen.getByText("todo1")).toBeInTheDocument();
  });
});
