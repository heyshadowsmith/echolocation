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
    expect(labels).toContain('Stage 01 · THE HOLLOW')
    expect(labels).toContain('Art style')
  })

  it('starts a stage', async () => {
    const wrapper = await mountApp()
    const result = await agent.act({
      steps: [{ ref: 'Stage 03 · THE LISTENER', action: 'press' }],
    })
    await flushPromises()
    expect(result.ok, result.error?.message).toBe(true)
    expect(wrapper.text()).toContain('Stage 03 · THE LISTENER')
  })
})
