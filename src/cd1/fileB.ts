// fileB.ts
import { constA } from './fileA'       // runtime import (should be reported)

export type TypeB = {
  b: string
  a?: typeof constA
}

export const constB: TypeB = { b: 'from B', a: constA }
