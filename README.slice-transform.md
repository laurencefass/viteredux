#slice-transformer summary

- Takes a slice file path as an argument (testSlice.ts).
- Makes a backup copy alongside it with __XXX.ts prefix (e.g. __testSlice.ts).
- Parses the file with ts-morph and finds the createSlice call.
- Extracts all reducer functions from reducers: { ... }, noting their payload types if they use PayloadAction<T>.
- Clears out the reducers body, replacing it with an empty object.
- Removes the export const { ... } = slice.actions line.
- Writes an actions.ts file containing createAction exports for each extracted reducer.
- Adds a new import at the top that pulls action creators from ./actions.
- Insert an extraReducers property that uses builder.addCase for each extracted action, preserving the original reducer function bodies.
- Saves the modified slice file (testSlice.ts).
