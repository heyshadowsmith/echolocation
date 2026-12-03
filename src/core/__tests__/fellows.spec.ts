import { describe, expect, it } from 'vitest'
import { keepPartners, meetPartner, partnersShown, poseOf } from '../fellows'
import type { Game, PartnerPose } from '../types'
import { room, settled } from './fixtures'

const base = settled({ ...room, enemies: [] })
const host: Game = { ...base, party: { hosting: true, runsWorld: true, seat: 0, partners: [] } }
const pose: PartnerPose = { ...poseOf(base), x: 300, y: 470 }

describe('poses', () => {
  it('tells the partner if this wanderer is alive or home', () => {
    expect([
      poseOf({ ...base, status: 'dead' }).alive,
      poseOf({ ...base, status: 'home' }).home,
      poseOf({ ...base, status: 'escaped' }).home,
    ]).toStrictEqual([false, true, true])
  })
})

describe('drawing the partner', () => {
  it('gives the body of each partner who plays, and how much of them shows', () => {
    const met = meetPartner(meetPartner(host, 2, { ...pose, x: 500 }), 1, pose)
    const shown = partnersShown(met).map((item) => [item.seat, item.body.x, item.shown])
    expect([
      shown,
      partnersShown(host),
      partnersShown(meetPartner(host, 1, { ...pose, alive: false })),
      partnersShown(meetPartner(host, 1, { ...pose, home: true })),
    ]).toStrictEqual([
      [
        [1, 300, 0],
        [2, 500, 0],
      ],
      [],
      [],
      [],
    ])
  })

  it('meets a partner again in its seat, and forgets a partner who left', () => {
    const met = meetPartner(meetPartner(host, 2, pose), 2, { ...pose, x: 500 })
    const kept = keepPartners(meetPartner(met, 1, pose), [0, 1])
    expect([
      met.party?.partners.map((item) => item.pose.x),
      kept.party?.partners.map((item) => item.seat),
    ]).toStrictEqual([[500], [1]])
  })
})
