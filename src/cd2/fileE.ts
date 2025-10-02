// fileD.ts
import { TypeC } from './fileC'    // type-only import

export type TypeD = {
  d: string
  c?: TypeC
}

export const constD: TypeD = { d: 'from D' }
