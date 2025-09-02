import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { store } from "../../redux/store";
import { Counter } from "./Counter";

describe("Counter component with Redux counter", () => {
  it("renders initial count and responds to increment/decrement", () => {
    render(
      <Provider store={store}>
        <Counter />
      </Provider>
    );

    expect(screen.getByText(/Count is 0/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText("Increment"));
    expect(screen.getByText(/Count is 1/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText("Decrement"));
    expect(screen.getByText(/Count is 0/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText("Increment by 5"));
    expect(screen.getByText(/Count is 5/i)).toBeInTheDocument();
  });
});
