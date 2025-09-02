import type { RootState } from "@/lib/redux/types";

export const selectCount = (state: RootState) => state.counter.value;