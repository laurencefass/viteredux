import { useSelector, useDispatch } from "react-redux";
import { increment, decrement, incrementByAmount, selectCount } from "../../redux/slices/Counter/counterSlice";
import type { AppDispatch } from "../../redux/store";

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