import { randomInt } from "node:crypto"

const GACHA_API = "https://gacha.collectorcrypt.com"
export const DEMO_PACK_CODE = "pokemon_1000"
const PAGE_LIMIT = 100
const MACHINE_TTL_MS = 2 * 60 * 1000
const POOL_TTL_MS = 10 * 60 * 1000

export {
  TIER_ORDER,
  type Tier,
  type TierRange,
  type DemoCard,
  type DemoMachine,
  type DemoPackInfo,
  type DemoRip,
} from "./demo-pack-types"
import { TIER_ORDER, type DemoCard, type DemoMachine, type DemoPackInfo, type DemoRip, type Tier, type TierRange } from "./demo-pack-types"

type MachineCache = { at: number; machine: DemoMachine }
type PoolCache = { at: number; cards: Record<Tier, DemoCard[]> }

let machineCache: MachineCache | null = null
let poolCache: PoolCache | null = null
const poolInflight: Partial<Record<Tier, Promise<DemoCard[]>>> = {}
let machineInflight: Promise<DemoMachine> | null = null

function isTier(value: string): value is Tier {
  return (TIER_ORDER as readonly string[]).includes(value)
}

async function gachaJson(path: string): Promise<unknown> {
  const response = await fetch(`${GACHA_API}${path}`, {
    headers: { Accept: "application/json", "User-Agent": "collectorcrypt-pnl-demo" },
    cache: "no-store",
  })
  if (!response.ok) {
    throw new Error(`Collector Crypt API ${path} returned ${response.status}.`)
  }
  return response.json()
}

function numberish(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value)
  }
  return null
}

function parseOdds(raw: unknown): Record<Tier, number> {
  if (!raw || typeof raw !== "object") {
    throw new Error("Collector Crypt /api/machines did not include odds for this pack.")
  }
  const src = raw as Record<string, unknown>
  const odds = {} as Record<Tier, number>
  for (const tier of TIER_ORDER) {
    const value = numberish(src[tier])
    if (value == null || value < 0) {
      throw new Error(`Collector Crypt odds are missing a usable ${tier} weight.`)
    }
    odds[tier] = value
  }
  const total = TIER_ORDER.reduce((sum, tier) => sum + odds[tier], 0)
  if (!(total > 0)) {
    throw new Error("Collector Crypt odds for this pack summed to zero.")
  }
  return odds
}

function parseRanges(raw: unknown): Record<Tier, TierRange> {
  const ranges = {} as Record<Tier, TierRange>
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
  for (const tier of TIER_ORDER) {
    const row = src[tier]
    if (row && typeof row === "object") {
      const start = numberish((row as { start?: unknown }).start) ?? 0
      const end = numberish((row as { end?: unknown }).end)
      ranges[tier] = { start, end }
    } else {
      ranges[tier] = { start: 0, end: null }
    }
  }
  return ranges
}

function parseStock(raw: unknown): Record<Tier, number> {
  const stock = {} as Record<Tier, number>
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
  for (const tier of TIER_ORDER) {
    stock[tier] = Math.max(0, Math.floor(numberish(src[tier]) ?? 0))
  }
  return stock
}

function attribute(card: Record<string, unknown>, trait: string): string | null {
  const attributes = card.attributes
  if (!Array.isArray(attributes)) return null
  for (const item of attributes) {
    if (!item || typeof item !== "object") continue
    const row = item as { trait_type?: unknown; value?: unknown }
    if (row.trait_type === trait && row.value != null && String(row.value).trim()) {
      return String(row.value)
    }
  }
  return null
}

function parseCard(raw: unknown): DemoCard | null {
  if (!raw || typeof raw !== "object") return null
  const card = raw as Record<string, unknown>
  const rarityRaw = typeof card.rarity === "string" ? card.rarity.toLowerCase() : ""
  if (!isTier(rarityRaw)) return null
  const name = typeof card.name === "string" ? card.name.trim() : ""
  if (!name) return null
  const image =
    (typeof card.image === "string" && card.image) ||
    (card.content &&
    typeof card.content === "object" &&
    Array.isArray((card.content as { files?: { cc_cdn?: string; uri?: string }[] }).files)
      ? (card.content as { files: { cc_cdn?: string; uri?: string }[] }).files[0]?.cc_cdn ||
        (card.content as { files: { cc_cdn?: string; uri?: string }[] }).files[0]?.uri
      : null)
  if (!image) return null
  const insured =
    numberish(card.insured_value) ?? numberish(attribute(card, "Insured Value"))
  if (insured == null) return null
  const nftAddress =
    (typeof card.nft_address === "string" && card.nft_address) ||
    (typeof card.id === "string" && card.id) ||
    name
  const grade =
    (typeof card.gemGrade === "string" && card.gemGrade) ||
    attribute(card, "The Grade")
  return {
    nftAddress,
    name,
    image,
    insuredValue: insured,
    rarity: rarityRaw,
    grade: grade && grade.trim() ? grade.trim() : null,
  }
}

function parseMachine(raw: unknown): DemoMachine {
  if (!raw || typeof raw !== "object") {
    throw new Error("Collector Crypt /api/machines returned an empty machine.")
  }
  const row = raw as Record<string, unknown>
  const code = typeof row.code === "string" ? row.code : DEMO_PACK_CODE
  const name = typeof row.name === "string" && row.name.trim() ? row.name : "Grail Pokémon Gacha Pack"
  const price = numberish(row.price)
  if (price == null) {
    throw new Error("Collector Crypt /api/machines did not include a pack price.")
  }
  const image =
    (typeof row.imageNobg === "string" && row.imageNobg) ||
    (typeof row.thumbnailUrl === "string" && row.thumbnailUrl.startsWith("http")
      ? row.thumbnailUrl
      : null)
  return {
    code,
    name,
    price,
    ev: numberish(row.ev),
    instantBuyback: numberish(row.instantBuyback),
    image,
    odds: parseOdds(row.odds),
    tierRanges: parseRanges(row.tierRanges),
    stock: parseStock(row.stock),
  }
}

export async function loadMachine(force = false): Promise<DemoMachine> {
  if (!force && machineCache && Date.now() - machineCache.at < MACHINE_TTL_MS) {
    return machineCache.machine
  }
  if (machineInflight) return machineInflight
  machineInflight = (async () => {
    const raw = await gachaJson(`/api/machines/${DEMO_PACK_CODE}`)
    const machine = parseMachine(raw)
    machineCache = { at: Date.now(), machine }
    return machine
  })().finally(() => {
    machineInflight = null
  })
  return machineInflight
}

async function fetchRarityPages(tier: Tier): Promise<DemoCard[]> {
  const cards: DemoCard[] = []
  const seen = new Set<string>()
  let cursor: string | null = null
  for (let page = 0; page < 40; page++) {
    const params = new URLSearchParams({
      code: DEMO_PACK_CODE,
      rarity: tier,
      limit: String(PAGE_LIMIT),
    })
    if (cursor) params.set("cursor", cursor)
    const raw = (await gachaJson(`/api/getNfts?${params.toString()}`)) as {
      nfts?: unknown[]
      hasMore?: boolean
      nextCursor?: string | null
    }
    const nfts = Array.isArray(raw.nfts) ? raw.nfts : []
    for (const item of nfts) {
      const card = parseCard(item)
      if (!card || seen.has(card.nftAddress)) continue
      seen.add(card.nftAddress)
      cards.push(card)
    }
    if (!raw.hasMore || !raw.nextCursor) break
    cursor = raw.nextCursor
  }
  return cards
}

export async function loadTierCards(tier: Tier): Promise<DemoCard[]> {
  if (poolCache && Date.now() - poolCache.at < POOL_TTL_MS && poolCache.cards[tier]?.length) {
    return poolCache.cards[tier]
  }
  if (poolInflight[tier]) return poolInflight[tier] as Promise<DemoCard[]>
  const request = fetchRarityPages(tier).then((cards) => {
    if (!poolCache || Date.now() - poolCache.at >= POOL_TTL_MS) {
      poolCache = {
        at: Date.now(),
        cards: { common: [], uncommon: [], rare: [], epic: [] },
      }
    }
    poolCache.cards[tier] = cards
    return cards
  })
  poolInflight[tier] = request
  try {
    return await request
  } finally {
    delete poolInflight[tier]
  }
}

export function warmPackCache(): void {
  void loadMachine()
    .then((machine) =>
      Promise.all(
        TIER_ORDER.filter((tier) => machine.stock[tier] > 0).map((tier) => loadTierCards(tier)),
      ),
    )
    .catch(() => {})
}

export function rollTier(
  odds: Record<Tier, number>,
  available: readonly Tier[],
): Tier {
  const entries = available
    .map((tier) => [tier, odds[tier] ?? 0] as const)
    .filter(([, weight]) => weight > 0)
  if (entries.length === 0) {
    throw new Error("No rarity tiers with both official odds and live cards are available.")
  }
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0)
  let ticket = (randomInt(0, 1_000_000_000) / 1_000_000_000) * total
  for (const [tier, weight] of entries) {
    if (ticket < weight) return tier
    ticket -= weight
  }
  return entries[entries.length - 1][0]
}

export async function ripDemoPack(): Promise<DemoRip> {
  const machine = await loadMachine()
  const skippedEmptyTiers: Tier[] = []
  const remaining = TIER_ORDER.filter((tier) => (machine.odds[tier] ?? 0) > 0)
  while (remaining.length > 0) {
    const tier = rollTier(machine.odds, remaining)
    const pool = await loadTierCards(tier)
    if (pool.length === 0) {
      skippedEmptyTiers.push(tier)
      remaining.splice(remaining.indexOf(tier), 1)
      continue
    }
    const card = pool[randomInt(0, pool.length)]
    if (!card) {
      throw new Error("The live Collector Crypt inventory for the rolled tier was empty.")
    }
    return { source: "gacha.collectorcrypt.com", machine, tier, card, skippedEmptyTiers }
  }
  throw new Error("No live Collector Crypt cards were available in any rarity for this pack.")
}

export async function getDemoPackInfo(): Promise<DemoPackInfo> {
  const machine = await loadMachine()
  warmPackCache()
  return { source: "gacha.collectorcrypt.com", machine }
}
