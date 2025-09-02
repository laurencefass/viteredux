import { ReactNode } from "react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import type { RootState } from "@/lib/redux/store";

import counterReducer from "@/lib/redux/slices/Counter/counterSlice";
import todoReducer from "@/lib/redux/slices/TodoList/todoSlice";

export function makeTestProvider(preloadedState?: RootState) {
  const store = configureStore({
    reducer: {
      counter: counterReducer,
      todoList: todoReducer,
    },
    preloadedState,
  });

  const TestProvider = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );

  return { store, TestProvider };
}
