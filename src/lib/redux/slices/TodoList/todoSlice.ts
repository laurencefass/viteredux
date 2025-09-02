import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";

interface Todo {
  id: string;
  text: string;
  completed: boolean;
}

interface TodoList {
  items: Todo[];
}

const initialState: TodoList = {
  items: [],
};

const todoSlice = createSlice({
  name: "todoList",
  initialState,
  reducers: {
    addTodo: (state, action: PayloadAction<string>) => {
      state.items.push({
        id: crypto.randomUUID(),
        text: action.payload,
        completed: false,
      });
    },
    toggleTodo: (state, action: PayloadAction<string>) => {
      const todo = state.items.find((t) => t.id === action.payload);
      if (todo) todo.completed = !todo.completed;
    },
    removeTodo: (state, action: PayloadAction<string>) => {
      state.items = state.items.filter((t) => t.id !== action.payload);
    },
  },
});

export const { addTodo, toggleTodo, removeTodo } = todoSlice.actions;
export default todoSlice.reducer;

// Selectors
export const selectTodos = (state: RootState) => state.todoList.items;
export const selectActiveTodos = (state: RootState) =>
  state.todoList.items.filter((t) => !t.completed);
export const selectCompletedTodos = (state: RootState) =>
  state.todoList.items.filter((t) => t.completed);
