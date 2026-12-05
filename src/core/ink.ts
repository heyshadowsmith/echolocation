import { acoustics } from './acoustics'
import { runOperation } from './contracts/acoustics/acoustics.generated'
import { tunings } from './acoustics.tunings'
import type { InkMaterial, Platform } from './types'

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

const signatures = inkSignatures([
  'stone',
  'moss',
  'hazard',
  'chime',
  'exit',
  'hollow',
  'crystal',
  'crumble',
])

export const inkOf = (material: InkMaterial): InkSignature => signatures[material] ?? fallback

export const paintOf = (platform: Platform): InkMaterial => {
  const result = runOperation(acoustics, 'paint_surface', {
    material: platform.mat,
    crumbles: platform.crumble === true,
  })
  return result.ok ? result.value.material : platform.mat
}
