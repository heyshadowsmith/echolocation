import type { GameEvent } from './types'

export interface Judged<T> {
  value: T
  faults: readonly string[]
}

export const faultOf = (
  operation: string,
  failures: readonly { failure_message: string }[],
): string => `${operation}: ${failures.map((failure) => failure.failure_message).join(', ')}`

export const violationsOf = (faults: readonly string[]): readonly GameEvent[] =>
  faults.map((message) => ({ kind: 'violation', message }))
