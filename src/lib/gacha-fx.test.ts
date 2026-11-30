import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { GACHA_FX, gachaFxFor, normalizeGachaTier } from "./gacha-fx"

describe("gacha reveal FX", () => {
  it("escalates confetti, shake, beams, and suspense with rarity", () => {
    const order = ["common", "uncommon", "rare", "epic", "legendary"] as const
    for (let i = 1; i < order.length; i += 1) {
      const lower = GACHA_FX[order[i - 1]]
      const higher = GACHA_FX[order[i]]
      assert.ok(higher.confetti > lower.confetti)
      assert.ok(higher.shake > lower.shake)
      assert.ok(higher.beams >= lower.beams)
      assert.ok(higher.suspenseMs > lower.suspenseMs)
    }
    assert.equal(GACHA_FX.common.flash, false)
    assert.equal(GACHA_FX.epic.flash, true)
    assert.equal(GACHA_FX.epic.slowReveal, true)
    assert.equal(GACHA_FX.legendary.slowReveal, true)
  })

  it("treats mythic as legendary and unknown labels as common", () => {
    assert.equal(normalizeGachaTier("Mythic"), "legendary")
    assert.equal(normalizeGachaTier("EPIC"), "epic")
    assert.equal(normalizeGachaTier("nope"), "common")
    assert.equal(gachaFxFor("legendary").confetti, GACHA_FX.legendary.confetti)
  })
})
