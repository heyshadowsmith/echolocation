import { describe, expect, it } from 'vitest'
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
