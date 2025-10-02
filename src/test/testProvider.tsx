import { ReactNode } from "react";
import { Provider } from "react-redux";
import { configureStore, ReducersMapObject } from "@reduxjs/toolkit";
import type { RootState } from "@/lib/redux/store";

export function makeTestProvider(
  reducerMap: ReducersMapObject,
  preloadedState?: RootState
) {
  const store = configureStore({
    reducer: reducerMap,
    preloadedState,
  });

  const TestProvider = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );

  return { store, TestProvider };
}
