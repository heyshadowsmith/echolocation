import { acoustics } from './acoustics'
import { runOperation } from './contracts/acoustics/acoustics.generated'
import { Arguments } from './acoustics.numbers'
import type { InkMaterial } from './types'

export interface InkSignature {
  color: string
  reflects: boolean
}

const fallback: InkSignature = {
  color: Arguments.outputs.ink_signature.ink.stone_is_crisp_white.color,
  reflects: true,
}

export const inkSignatures = (
  materials: readonly InkMaterial[],
): Readonly<Partial<Record<InkMaterial, InkSignature>>> =>
  Object.fromEntries(
    materials.map((material) => {
      const result = runOperation(acoustics, 'ink_signature', { material })
      return [material, result.ok ? result.value : fallback]
    }),
  )

const signatures = inkSignatures(['stone', 'moss', 'hazard', 'chime', 'exit'])

export const inkOf = (material: InkMaterial): InkSignature => signatures[material] ?? fallback
