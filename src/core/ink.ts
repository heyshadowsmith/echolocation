import { acoustics } from './acoustics'
import { runOperation } from './contracts/acoustics/acoustics.generated'
import { tunings } from './acoustics.tunings'
import type { InkMaterial } from './types'

export interface InkSignature {
  color: string
  reflects: boolean
  lasting: boolean
}

const fallback: InkSignature = {
  color: tunings.ink.stone,
  reflects: true,
  lasting: false,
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

const signatures = inkSignatures(['stone', 'moss', 'hazard', 'chime', 'exit', 'hollow', 'crystal'])

export const inkOf = (material: InkMaterial): InkSignature => signatures[material] ?? fallback
