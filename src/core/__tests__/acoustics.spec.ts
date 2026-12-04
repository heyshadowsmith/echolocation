import { describe, expect, it } from 'vitest'
import { acoustics } from '../acoustics'
import { runOperation } from '../contracts/acoustics/acoustics.generated'
import { inkOf, inkSignatures, paintOf } from '../ink'
import type { InkMaterial, Platform } from '../types'

describe('acoustics through the contract', () => {
  it('gives each verb its radius', () => {
    const radii = (['footstep', 'landing', 'tap', 'yell', 'pebble', 'chime'] as const).map(
      (verb) => {
        const result = runOperation(acoustics, 'emit_sound', {
          verb,
          surface: 'stone',
          intensity: 1,
        })
        return result.ok && result.output === 'ripple' && result.value.radius
      },
    )
    expect(radii).toStrictEqual([110, 330, 210, 650, 330, 360])
  })

  it('resolves each contact', () => {
    const outputs = (['hazard', 'hunter', 'exit', 'stone', 'moss'] as const).map(
      (material) => runOperation(acoustics, 'resolve_contact', { material }).ok,
    )
    expect(outputs).toStrictEqual([true, true, true, true, true])
  })
})

describe('ink', () => {
  it('gives each material the ink of the contract', () => {
    expect([
      inkOf('stone'),
      inkOf('moss'),
      inkOf('hollow').color,
      inkOf('crystal').lasting,
    ]).toStrictEqual([
      { color: '#F5F5F5', reflects: true, lasting: false },
      { color: '#3A5A40', reflects: false, lasting: false },
      '#C9A66B',
      true,
    ])
  })

  it('falls back to white ink for an unknown material', () => {
    expect([inkOf('glass' as InkMaterial), inkSignatures(['glass' as InkMaterial])]).toStrictEqual([
      { color: '#F5F5F5', reflects: true, lasting: false },
      { glass: { color: '#F5F5F5', reflects: true, lasting: false } },
    ])
  })

  it('paints a crumbling ledge in its own ink, and keeps an unknown material', () => {
    const ledge = { x: 0, y: 0, w: 60, h: 14, mat: 'stone' as const }
    const odd = { ...ledge, mat: 'glass' } as unknown as Platform
    expect([
      paintOf({ ...ledge, crumble: true }),
      paintOf(ledge),
      paintOf(odd),
      inkOf('crumble').color === inkOf('stone').color,
    ]).toStrictEqual(['crumble', 'stone', 'glass', false])
  })
})
