import { connection } from "next/server"
import { ripDemoPack } from "@/lib/demo-pack"

export async function POST() {
  await connection()
  try {
    const result = await ripDemoPack()
    return Response.json(result)
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not rip a demo pack."
    return Response.json({ error: message }, { status: 502 })
  }
}
