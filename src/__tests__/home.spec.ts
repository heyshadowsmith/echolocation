import { describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountApp } from './mount-app'

describe('title screen', () => {
  it('shows the name of the game', async () => {
    const wrapper = await mountApp()
    expect(wrapper.get('h1').text()).toBe('ECHOLOCATION')
  })

  it('offers each stage', async () => {
    const wrapper = await mountApp()
    expect(wrapper.findAll('button').map((button) => button.text())).toStrictEqual([
      'Stage 01 · THE HOLLOW',
      'Stage 02 · VELVET SILENCE',
      'Stage 03 · THE LISTENER',
      'Stage 04 · THE ROLLING DARK',
      'Endless descent',
      'Random cavern',
      'Wet ink',
      'Neon',
      'Chalk',
      'Phosphor',
      'Sumi-e',
      'Pixel',
    ])
  })

  it('sends an unknown path to the title screen', async () => {
    const wrapper = await mountApp('/missing')
    expect(wrapper.find('h1').exists()).toBe(true)
  })
})

describe('a stage', () => {
  it('starts when the player picks it', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[1]?.trigger('click')
    expect([wrapper.find('h1').exists(), wrapper.text()]).toStrictEqual([
      false,
      expect.stringContaining('Stage 02 · VELVET SILENCE'),
    ])
  })
})

describe('endless descent', () => {
  it('starts at depth 1 of the cavern of the seed in the address', async () => {
    const wrapper = await mountApp('/?seed=42')
    await wrapper.findAll('button')[4]?.trigger('click')
    expect([
      wrapper.text().includes('DEPTH 1 ·'),
      wrapper.text().includes('Seed 42'),
    ]).toStrictEqual([true, true])
  })

  it('starts a new cavern without a seed in the address', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[4]?.trigger('click')
    expect(wrapper.text()).toMatch(/Seed \d+/)
  })
})

describe('random cavern', () => {
  it('starts one generated cavern with a fresh seed, even with a seed in the address', async () => {
    const wrapper = await mountApp('/?seed=42')
    await wrapper.findAll('button')[5]?.trigger('click')
    expect([/DEPTH [1-6] ·/.test(wrapper.text()), /Seed \d+/.test(wrapper.text())]).toStrictEqual([
      true,
      true,
    ])
    expect(wrapper.text()).not.toContain('Seed 42')
  })
})

describe('shared cavern', () => {
  it('puts the seed and the depth of a random cavern in the address', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[5]?.trigger('click')
    await flushPromises()
    const { seed, depth } = wrapper.vm.$router.currentRoute.value.query
    expect([/^\d+$/.test(String(seed)), /^[1-6]$/.test(String(depth))]).toStrictEqual([true, true])
  })

  it('offers the cavern of a shared address', async () => {
    const wrapper = await mountApp('/?seed=42&depth=3')
    expect(wrapper.findAll('button').map((button) => button.text())).toContain(
      'Shared cavern · depth 3',
    )
  })

  it('plays the exact cavern of a shared address', async () => {
    const wrapper = await mountApp('/?seed=42&depth=3')
    await wrapper.findAll('button')[6]?.trigger('click')
    expect([
      wrapper.text().includes('DEPTH 3 ·'),
      wrapper.text().includes('Seed 42'),
    ]).toStrictEqual([true, true])
  })

  it('offers no shared cavern without a depth in the address', async () => {
    const wrapper = await mountApp('/?seed=42&depth=x')
    expect(wrapper.text()).not.toContain('Shared cavern')
  })
})

describe('art style', () => {
  it('remembers the chosen style', async () => {
    const wrapper = await mountApp()
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Chalk')
      ?.trigger('click')
    await flushPromises()
    expect(localStorage.getItem('echolocation-style')).toBe('chalk')
  })

  it('moves to the next style with the V key', async () => {
    localStorage.setItem('echolocation-style', 'pixel')
    await mountApp()
    dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }))
    await flushPromises()
    expect(localStorage.getItem('echolocation-style')).toBe('ink')
  })

  it('starts in the saved style', async () => {
    localStorage.setItem('echolocation-style', 'sumi')
    const wrapper = await mountApp()
    expect(wrapper.get('main').attributes('style')).toContain('rgb(239, 230, 210)')
  })
})
