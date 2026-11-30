import { ImageResponse } from "next/og"
import { connection } from "next/server"
import { isSolanaAddress, loadWallet } from "@/lib/collectorcrypt"
import { ShareCardImage } from "@/lib/share-card"
import { summarize } from "@/lib/series"
import {
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
  buildSharePayload,
} from "@/lib/share"

export const alt = "Collector Crypt PnL card"
export const size = { width: SHARE_CARD_WIDTH, height: SHARE_CARD_HEIGHT }
export const contentType = "image/png"

type ImageProps = {
  params: Promise<{ wallet: string }>
}

export default async function Image({ params }: ImageProps) {
  await connection()
  const { wallet } = await params
  if (!isSolanaAddress(wallet)) {
    return new ImageResponse(<ShareCardImage error="Enter a valid Solana wallet address." />, size)
  }
  try {
    const report = await loadWallet(wallet)
    const payload = buildSharePayload(report, summarize(report.transactions, "UTC"))
    return new ImageResponse(<ShareCardImage payload={payload} />, size)
  } catch {
    return new ImageResponse(<ShareCardImage error="Could not load this wallet right now." />, size)
  }
}
