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
      '01 THE HOLLOW',
      '02 VELVET SILENCE',
      '03 THE LISTENER',
      '04 THE ROLLING DARK',
      'Endless descent',
      'Random cavern',
      'Controls',
    ])
  })

  it('sends an unknown path to the title screen', async () => {
    const wrapper = await mountApp('/missing')
    expect(wrapper.find('h1').exists()).toBe(true)
  })
})

describe('menu', () => {
  it('names each stage in full for screen readers', async () => {
    const wrapper = await mountApp()
    expect(wrapper.findAll('button')[2]?.attributes('aria-label')).toBe('Stage 03 · THE LISTENER')
  })

  it('shows the controls on request', async () => {
    const wrapper = await mountApp()
    const before = wrapper.text().includes('hold Space, then release')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Controls')
      ?.trigger('click')
    expect([before, wrapper.text().includes('hold Space, then release')]).toStrictEqual([
      false,
      true,
    ])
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
