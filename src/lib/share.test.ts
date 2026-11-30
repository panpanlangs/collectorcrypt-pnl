import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { summarize } from "./series"
import {
  SHARE_SITE_HOST,
  buildSharePayload,
  buildTweetText,
  findBestPull,
  intentPostUrl,
  shareUrl,
} from "./share"
import type { LedgerTransaction, WalletReport } from "./types"

const WALLET = "5oBE7Mct8cwESsNscGgMFM1NYQsf298y2BjWy5GLUPBM"

function pack(partial: Partial<LedgerTransaction> & Pick<LedgerTransaction, "id" | "title">): LedgerTransaction {
  return {
    at: "2026-11-13T14:00:00.000Z",
    kind: "pack",
    detail: null,
    rarity: null,
    spentMicros: 25_000_000,
    returnedMicros: 0,
    pnlMicros: -25_000_000,
    unconfirmedReturnMicros: null,
    signature: null,
    buybackSignature: null,
    source: "cc",
    flags: [],
    counted: true,
    ...partial,
  }
}

const transactions: LedgerTransaction[] = [
  pack({ id: "a", title: "Common Card", spentMicros: 100_000_000, returnedMicros: 40_000_000, pnlMicros: -60_000_000 }),
  pack({
    id: "b",
    title: "Rayquaza GX",
    rarity: "rare",
    spentMicros: 100_000_000,
    returnedMicros: 2_100_000_000,
    pnlMicros: 2_000_000_000,
  }),
  pack({
    id: "refund",
    title: "Refunded Grailed",
    spentMicros: 100_000_000,
    returnedMicros: 9_000_000_000,
    pnlMicros: null,
    counted: false,
    flags: ["refunded"],
  }),
  pack({
    id: "kept",
    title: "Kept Card",
    spentMicros: 50_000_000,
    returnedMicros: 0,
    pnlMicros: -50_000_000,
    flags: ["kept"],
  }),
]

const report: WalletReport = {
  wallet: WALLET,
  fetchedAt: "2026-11-30T08:00:00.000Z",
  transactions,
  marketplace: { status: "ok", ignored: 0 },
  truncated: false,
}

describe("share card and tweet", () => {
  it("builds a share URL on the canonical host", () => {
    assert.equal(shareUrl(WALLET), `https://${SHARE_SITE_HOST}/share/${WALLET}`)
  })

  it("picks the counted pack with the highest buyback as the best pull", () => {
    const best = findBestPull(transactions)
    assert.equal(best?.title, "Rayquaza GX")
    assert.equal(best?.returnedMicros, 2_100_000_000)
    assert.equal(best?.rarity, "rare")
  })

  it("omits a best pull when no counted pack has a return", () => {
    assert.equal(
      findBestPull([
        pack({ id: "k", title: "Kept", flags: ["kept"], returnedMicros: 0, pnlMicros: -25_000_000 }),
        pack({
          id: "r",
          title: "Refund",
          counted: false,
          flags: ["refunded"],
          returnedMicros: 9_000_000_000,
          pnlMicros: null,
        }),
      ]),
      null,
    )
  })

  it("writes a tweet with a prominent PnL, the tag, and the share link", () => {
    const payload = buildSharePayload(report, summarize(transactions, "UTC"))
    assert.equal(payload.netMicros, 1_890_000_000)
    assert.equal(payload.packs, 3)
    assert.equal(payload.kept, 1)
    assert.equal(payload.bestPull?.title, "Rayquaza GX")
    const tweet = buildTweetText(payload)
    assert.match(tweet, /^📈 \+\$1,890\.00 PnL on @Collector_Crypt/m)
    assert.match(tweet, /3 pulls · spent \$250\.00 vs \$2,140\.00 back/)
    assert.match(tweet, /Best pull: Rayquaza GX \(\$2,100\.00\)/)
    assert.ok(tweet.includes(`https://${SHARE_SITE_HOST}/share/${WALLET}`))
    assert.doesNotMatch(tweet, /Jakarta|WIB|UTC\+7|Indonesia|Asia\/Jakarta/i)
    const intent = intentPostUrl(tweet)
    assert.ok(intent.startsWith("https://x.com/intent/post?text="))
    assert.ok(intent.includes(encodeURIComponent("@Collector_Crypt")))
  })

  it("uses a down emoji when the wallet is in the red", () => {
    const loss = [
      pack({
        id: "l",
        title: "Miss",
        spentMicros: 100_000_000,
        returnedMicros: 0,
        pnlMicros: -100_000_000,
        flags: ["kept"],
      }),
    ]
    const payload = buildSharePayload({ ...report, transactions: loss }, summarize(loss, "UTC"))
    const tweet = buildTweetText(payload)
    assert.match(tweet, /^📉 -\$100\.00 PnL on @Collector_Crypt/m)
    assert.doesNotMatch(tweet, /Best pull/)
  })
})
