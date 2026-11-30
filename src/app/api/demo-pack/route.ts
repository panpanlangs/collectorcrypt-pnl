import { connection } from "next/server"
import { getDemoPackInfo } from "@/lib/demo-pack"

export async function GET() {
  await connection()
  try {
    const info = await getDemoPackInfo()
    return Response.json(info)
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not load the Collector Crypt pack."
    return Response.json({ error: message }, { status: 502 })
  }
}
