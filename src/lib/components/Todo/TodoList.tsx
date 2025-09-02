import { addTodo, toggleTodo, removeTodo } from "@/lib/redux/slices/TodoList/todoSlice";
import { selectTodos } from "@/lib/redux/slices/TodoList/todoSelector";
import { AppDispatch } from "@/lib/redux/store";
import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";

export function TodoList() {
  const [text, setText] = useState("");
  const todos = useSelector(selectTodos);
  const dispatch = useDispatch<AppDispatch>();

  const handleAdd = () => {
    if (text.trim()) {
      dispatch(addTodo(text));
      setText("");
    }
  };

  return (
    <div>
      <h2>Todos</h2>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Add todo"
      />
      <button onClick={handleAdd}>Add</button>
      <ul>
        {todos.map((todo) => (
          <li key={todo.id}>
            <span
              onClick={() => dispatch(toggleTodo(todo.id))}
              style={{ textDecoration: todo.completed ? "line-through" : "none", cursor: "pointer" }}
            >
              {todo.text}
            </span>
            <button onClick={() => dispatch(removeTodo(todo.id))}>
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
