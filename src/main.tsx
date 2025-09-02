import React from "react";
import ReactDOM from "react-dom/client";
import { Counter }  from "./lib/components/Counter/Counter";
import { Provider } from "react-redux";
import { store } from "./lib/redux/store";
import { TodoList } from "./lib/components/Todo/TodoList";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <Counter />
      <TodoList />
    </Provider>
  </React.StrictMode>
);
