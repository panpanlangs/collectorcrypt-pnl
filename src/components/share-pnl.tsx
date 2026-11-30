"use client"

import { useEffect, useRef, useState } from "react"
import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { XIcon } from "@/components/site-links"
import { drawShareCard } from "@/lib/share-canvas"
import { buildTweetText, intentPostUrl, type SharePayload } from "@/lib/share"

function fileName(payload: SharePayload): string {
  const compact = payload.shortWallet.replace("…", "-")
  return `collector-crypt-pnl-${compact}.png`
}

async function canvasPng(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png")
  })
  if (!blob) throw new Error("Could not create the share card image.")
  return blob
}

export function SharePnl({ payload }: { payload: SharePayload }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    drawShareCard(canvas, payload)
  }, [payload])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 6000)
    return () => window.clearTimeout(timer)
  }, [toast])

  function onShare() {
    window.open(intentPostUrl(buildTweetText(payload)), "_blank", "noopener,noreferrer")
    setToast("Download the card to attach it")
  }

  async function onDownload() {
    const canvas = canvasRef.current
    if (!canvas) return
    const blob = await canvasPng(canvas)
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = fileName(payload)
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <canvas
        ref={canvasRef}
        width={1200}
        height={630}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 -left-[2400px] h-[630px] w-[1200px] opacity-0"
      />
      <div className="flex flex-wrap gap-2 sm:justify-end">
        <Button
          type="button"
          onClick={onShare}
          className="btn-gacha h-11 px-5 text-sm"
          data-testid="share-to-x"
        >
          <XIcon className="size-4" />
          Share to X
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => void onDownload()}
          className="h-11 px-4"
          data-testid="download-share-card"
        >
          <Download className="size-4" />
          Download
        </Button>
      </div>
      <p className="max-w-sm text-xs leading-5 text-muted-foreground sm:text-right">
        Share opens a draft with your PnL and a preview link. Download the card if you want to
        attach the image.
      </p>
      {toast ? (
        <p
          role="status"
          data-testid="share-toast"
          className="share-toast fixed inset-x-4 bottom-5 z-50 mx-auto max-w-md rounded-xl px-4 py-3 text-center text-sm font-medium text-[#1A0F28] shadow-lg sm:inset-x-auto sm:right-6 sm:bottom-6"
        >
          {toast}
        </p>
      ) : null}
    </div>
  )
}
