export const TIER_ORDER = ["common", "uncommon", "rare", "epic"] as const
export type Tier = (typeof TIER_ORDER)[number]

export type TierRange = { start: number; end: number | null }

export type DemoCard = {
  nftAddress: string
  name: string
  image: string
  insuredValue: number
  rarity: Tier
  grade: string | null
}

export type DemoMachine = {
  code: string
  name: string
  price: number
  ev: number | null
  instantBuyback: number | null
  image: string | null
  odds: Record<Tier, number>
  tierRanges: Record<Tier, TierRange>
  stock: Record<Tier, number>
}

export type DemoPackInfo = {
  source: "gacha.collectorcrypt.com"
  machine: DemoMachine
}

export type DemoRip = {
  source: "gacha.collectorcrypt.com"
  machine: DemoMachine
  tier: Tier
  card: DemoCard
  skippedEmptyTiers: Tier[]
}
