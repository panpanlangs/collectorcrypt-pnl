import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { rollTier } from "./demo-pack"
import type { Tier } from "./demo-pack-types"

const odds = { common: 0.75, uncommon: 0.2, rare: 0.04, epic: 0.01 }

describe("demo pack rolls", () => {
  it("uses only official weights from the available tiers", () => {
    const counts: Record<Tier, number> = { common: 0, uncommon: 0, rare: 0, epic: 0 }
    const n = 4000
    for (let i = 0; i < n; i++) {
      counts[rollTier(odds, ["common", "uncommon", "rare", "epic"])]++
    }
    // Loose bounds so the test is stable, but still close to 75/20/4/1.
    assert.ok(counts.common > 2500 && counts.common < 3500)
    assert.ok(counts.uncommon > 500 && counts.uncommon < 1100)
    assert.ok(counts.rare > 80 && counts.rare < 280)
    assert.ok(counts.epic > 10 && counts.epic < 120)
  })

  it("renormalizes when a tier has no live cards", () => {
    for (let i = 0; i < 200; i++) {
      const tier = rollTier(odds, ["rare", "epic"])
      assert.ok(tier === "rare" || tier === "epic")
    }
  })
})
