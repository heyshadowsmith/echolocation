const scramble = (value: number): number => {
  const a = Math.imul(value ^ (value >>> 16), 0x4_5d_9f_3b)
  const b = Math.imul(a ^ (a >>> 16), 0x4_5d_9f_3b)
  return (b ^ (b >>> 16)) >>> 0
}

export const unit = (seed: number, salt: number): number =>
  scramble(scramble(seed >>> 0) ^ Math.imul(salt + 1, 0x9e_37_79_b1)) / 4_294_967_296

export const between = (seed: number, salt: number, low: number, high: number): number =>
  low + unit(seed, salt) * (high - low)

export const mix = (seed: number, salt: number): number =>
  scramble((seed >>> 0) ^ Math.imul(salt + 7, 0x85_eb_ca_6b))
