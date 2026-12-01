import { describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createAgent } from '@ui-sdk/vue/agent'
import { mountApp } from './mount-app'

const agent = createAgent()

describe('agent access', () => {
  it('gives every control a name', async () => {
    await mountApp()
    const labels = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== 'more')
      .map((entry) => entry.label)
    expect(
      labels.filter((label) => !label),
      'unnamed components',
    ).toStrictEqual([])
    expect(labels).toContain('Endless descent')
  })

  it('starts the endless descent', async () => {
    const wrapper = await mountApp()
    const result = await agent.act({
      steps: [{ ref: 'Endless descent', action: 'press' }],
    })
    await flushPromises()
    expect(result.ok, result.error?.message).toBe(true)
    expect(wrapper.text()).toContain('DEPTH 1 ·')
  })
})
