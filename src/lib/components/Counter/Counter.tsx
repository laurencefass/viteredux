import { useSelector, useDispatch } from "react-redux";
import { increment, decrement, incrementByAmount } from "@/lib/redux/slices/Counter/counterSlice";
import { selectCount } from "@/lib/redux/slices/Counter/counterSelector";
import type { AppDispatch } from "@/lib/redux/store";

import "./counter.css";

export function Counter() {
  const count = useSelector(selectCount);
  const dispatch = useDispatch<AppDispatch>();

  return (
    <>
      <h1>Redux Counter</h1>
      <div className="card">
        <button onClick={() => dispatch(increment())}>
          Increment
        </button>
        <button onClick={() => dispatch(decrement())}>
          Decrement
        </button>
        <button onClick={() => dispatch(incrementByAmount(5))}>
          Increment by 5
        </button>
        <p>Count is {count}</p>
      </div>
    </>
  );
}