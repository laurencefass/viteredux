import { configureStore } from "@reduxjs/toolkit";
import counterReducer from "./slices/Counter/counterSlice";
import todoReducer from "./slices/TodoList/todoSlice"

export const store = configureStore({
  reducer: {
    counter: counterReducer,
    todoList: todoReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
