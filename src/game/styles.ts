import { inkOf } from '@/core/ink'
import type { InkMaterial } from '@/core/types'

export type StyleName = 'ink' | 'neon' | 'chalk' | 'phosphor' | 'sumi' | 'pixel'
type WaveLook = 'band' | 'ring' | 'dashed' | 'wash'
export type Overlay = 'paper' | 'scanlines' | 'dust' | 'parchment' | 'none'

export interface Style {
  name: StyleName
  label: string
  background: string
  hud: string
  accent: string
  figure: string
  colors: Readonly<Record<InkMaterial, string>>
  glow: number
  width: number
  strands: number
  additive: boolean
  waves: WaveLook
  overlay: Overlay
  trail: number
  pixel: number
}

const contract: Readonly<Record<InkMaterial, string>> = {
  stone: inkOf('stone').color,
  moss: inkOf('moss').color,
  hazard: inkOf('hazard').color,
  chime: inkOf('chime').color,
  exit: inkOf('exit').color,
}

export const styles: readonly Style[] = [
  {
    name: 'ink',
    label: 'Wet ink',
    background: '#050505',
    hud: '#F5F5F5',
    accent: '#FFD166',
    figure: contract.stone,
    colors: contract,
    glow: 1,
    width: 1,
    strands: 1,
    additive: true,
    waves: 'band',
    overlay: 'paper',
    trail: 1,
    pixel: 1,
  },
  {
    name: 'neon',
    label: 'Neon',
    background: '#0B0420',
    hud: '#FF9BEA',
    accent: '#FFD166',
    figure: '#FFFFFF',
    colors: {
      stone: '#FF4FD8',
      moss: '#39FF88',
      hazard: '#FF3355',
      chime: '#00E5FF',
      exit: '#FFD166',
    },
    glow: 2.6,
    width: 1.25,
    strands: 1,
    additive: true,
    waves: 'ring',
    overlay: 'scanlines',
    trail: 1,
    pixel: 1,
  },
  {
    name: 'chalk',
    label: 'Chalk',
    background: '#1E2A24',
    hud: '#E9E6DA',
    accent: '#FFD166',
    figure: '#F4F1E6',
    colors: {
      stone: '#E9E6DA',
      moss: '#9FC5A0',
      hazard: '#F08A7E',
      chime: '#9AD9E8',
      exit: '#F2D27A',
    },
    glow: 0,
    width: 0.7,
    strands: 3,
    additive: false,
    waves: 'dashed',
    overlay: 'dust',
    trail: 1,
    pixel: 1,
  },
  {
    name: 'phosphor',
    label: 'Phosphor',
    background: '#020B04',
    hud: '#7CFF8A',
    accent: '#FFD166',
    figure: '#A8FFB4',
    colors: {
      stone: '#7CFF8A',
      moss: '#2E9B45',
      hazard: '#FFB000',
      chime: '#C8FFD0',
      exit: '#E6FFB0',
    },
    glow: 1.4,
    width: 1,
    strands: 1,
    additive: true,
    waves: 'ring',
    overlay: 'scanlines',
    trail: 0.22,
    pixel: 1,
  },
  {
    name: 'sumi',
    label: 'Sumi-e',
    background: '#EFE6D2',
    hud: '#1B1B1B',
    accent: '#8A5A00',
    figure: '#111111',
    colors: {
      stone: '#1B1B1B',
      moss: '#5B6B3A',
      hazard: '#B3261E',
      chime: '#2C5D73',
      exit: '#9C6B12',
    },
    glow: 0.5,
    width: 1.7,
    strands: 1,
    additive: false,
    waves: 'wash',
    overlay: 'parchment',
    trail: 1,
    pixel: 1,
  },
  {
    name: 'pixel',
    label: 'Pixel',
    background: '#0E0E12',
    hud: '#FFF1E8',
    accent: '#FFD166',
    figure: '#FFF1E8',
    colors: {
      stone: '#C2C3C7',
      moss: '#00E436',
      hazard: '#FF004D',
      chime: '#29ADFF',
      exit: '#FFEC27',
    },
    glow: 0,
    width: 1.4,
    strands: 1,
    additive: false,
    waves: 'ring',
    overlay: 'none',
    trail: 1,
    pixel: 4,
  },
]

export const styleNamed = (name: string): Style =>
  styles.find((style) => style.name === name) ?? (styles[0] as Style)
