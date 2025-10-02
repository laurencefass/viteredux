// fileA.ts
import { TypeB } from './fileB'  

export type TypeA = {
  a: string
  b?: TypeB
}

export const constA: TypeA = { a: 'from A' }
