import { describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountApp } from './mount-app'

const openMenu = async (wrapper: Awaited<ReturnType<typeof mountApp>>) => {
  await wrapper.get('[aria-label="Menu"]').trigger('click')
  return wrapper.get('[role="dialog"]').text()
}

describe('title screen', () => {
  it('shows the name of the game', async () => {
    const wrapper = await mountApp()
    expect(wrapper.get('h1').text()).toBe('ECHOLOCATION')
  })

  it('offers only generated caverns', async () => {
    const wrapper = await mountApp()
    expect(wrapper.findAll('button').map((button) => button.text())).toStrictEqual([
      'Endless descent',
      'Random cavern',
      'Play together',
      'Controls',
    ])
  })

  it('sends an unknown path to the title screen', async () => {
    const wrapper = await mountApp('/missing')
    expect(wrapper.find('h1').exists()).toBe(true)
  })
})

describe('menu', () => {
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

describe('endless descent', () => {
  it('starts at depth 1 of the cavern of the seed in the address', async () => {
    const wrapper = await mountApp('/?seed=42')
    await wrapper.findAll('button')[0]?.trigger('click')
    const menu = await openMenu(wrapper)
    expect([menu.includes('DEPTH 1 ·'), menu.includes('Seed 42')]).toStrictEqual([true, true])
  })

  it('shows the depth, the deaths and the seed only in the title card and the pause menu', async () => {
    const wrapper = await mountApp('/?seed=42')
    await wrapper.findAll('button')[0]?.trigger('click')
    const card = wrapper.get('.card').text()
    const playing = wrapper.text().replace(card, '')
    expect([card, /DEPTH|Deaths|Seed/.test(playing)]).toStrictEqual([
      expect.stringMatching(/^DEPTH 1 ·/),
      false,
    ])
  })

  it('starts at the depth in the address, and keeps the seed and the depth there', async () => {
    const wrapper = await mountApp('/?seed=33&depth=3')
    await wrapper.findAll('button')[0]?.trigger('click')
    await flushPromises()
    expect([
      wrapper.text().includes('DEPTH 3 ·'),
      wrapper.vm.$router.currentRoute.value.query,
    ]).toStrictEqual([true, { seed: '33', depth: '3' }])
  })

  it('shows no hint text in the cave', async () => {
    const wrapper = await mountApp('/?seed=42')
    await wrapper.findAll('button')[0]?.trigger('click')
    expect(wrapper.text()).not.toContain('Tap Space to listen')
  })

  it('starts at depth 1 when the depth in the address is not a depth', async () => {
    const wrapper = await mountApp('/?seed=33&depth=deep')
    await wrapper.findAll('button')[0]?.trigger('click')
    await flushPromises()
    expect([
      wrapper.text().includes('DEPTH 1 ·'),
      wrapper.vm.$router.currentRoute.value.query,
    ]).toStrictEqual([true, { seed: '33', depth: '1' }])
  })

  it('starts a new cavern without a seed in the address', async () => {
    const wrapper = await mountApp()
    await wrapper.findAll('button')[0]?.trigger('click')
    expect(await openMenu(wrapper)).toMatch(/Seed \d+/)
  })
})

describe('random cavern', () => {
  it('starts one generated cavern with a fresh seed, even with a seed in the address', async () => {
    const wrapper = await mountApp('/?seed=42')
    await wrapper.findAll('button')[1]?.trigger('click')
    const menu = await openMenu(wrapper)
    expect([/DEPTH [1-6] ·/.test(menu), /Seed \d+/.test(menu)]).toStrictEqual([true, true])
    expect(menu).not.toMatch(/Seed 42(?!\d)/)
  })
})

describe('shared cavern', () => {
  it('is not in the menu, even with a seed and a depth in the address', async () => {
    const wrapper = await mountApp('/?seed=42&depth=3')
    expect(wrapper.text()).not.toContain('Shared cavern')
  })

  it('leaves the address alone for a random cavern', async () => {
    const wrapper = await mountApp('/')
    await wrapper.findAll('button')[1]?.trigger('click')
    await flushPromises()
    expect(wrapper.vm.$router.currentRoute.value.query).toStrictEqual({})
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
      expect.stringMatching(/DEPTH 1 ·/),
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
