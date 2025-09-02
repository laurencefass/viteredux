import type { RootState } from "@/lib/redux/types";

export const selectTodos = (state: RootState) => state.todoList.items;
export const selectActiveTodos = (state: RootState) =>
  state.todoList.items.filter((t) => !t.completed);
export const selectCompletedTodos = (state: RootState) =>
  state.todoList.items.filter((t) => t.completed);