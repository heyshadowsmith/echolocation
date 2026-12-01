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
    expect(wrapper.text()).not.toMatch(/Seed 42(?!\d)/)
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

describe('pause', () => {
  it('pauses and resumes a stage', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[0]?.trigger('click')
    await wrapper.get('[aria-label="Menu"]').trigger('click')
    const paused = wrapper.text().includes('Paused')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Resume')
      ?.trigger('click')
    expect([paused, wrapper.text().includes('Paused')]).toStrictEqual([true, false])
  })

  it('pauses when the page is hidden', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[0]?.trigger('click')
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await flushPromises()
    expect(wrapper.text()).toContain('Paused')
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
  })

  it('restarts the level from the menu, and keeps playing', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[0]?.trigger('click')
    await wrapper.get('[aria-label="Menu"]').trigger('click')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Restart')
      ?.trigger('click')
    expect([wrapper.text().includes('Paused'), wrapper.text()]).toStrictEqual([
      false,
      expect.stringContaining('Stage 01 · THE HOLLOW'),
    ])
  })

  it('shows the controls in the menu', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[0]?.trigger('click')
    await wrapper.get('[aria-label="Menu"]').trigger('click')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Controls')
      ?.trigger('click')
    expect(wrapper.text()).toContain('hold Space, then release')
  })

  it('goes back to the menu from the pause screen', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[0]?.trigger('click')
    await wrapper.get('[aria-label="Menu"]').trigger('click')
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Main menu')
      ?.trigger('click')
    expect(wrapper.find('h1').text()).toBe('ECHOLOCATION')
  })
})
