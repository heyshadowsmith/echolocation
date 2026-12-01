export type Result<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: string }

export const succeeded = <T>(value: T): Result<T> => ({ ok: true, value })

export const failed = (error: string): Result<never> => ({ ok: false, error })
