// fileC.ts
import { constD } from './fileD'        // runtime import

export type TypeC = {
  c: string
  d?: typeof constD
}

export const constC: TypeC = { c: 'from C', d: constD }
