import { NextResponse } from "next/server"
import { readStore, writeStore } from "@/lib/farmers-store"

export async function GET() {
  const store = readStore()
  return NextResponse.json({ verifiedFarmersCount: store.farmers.length })
}

export async function POST(request: Request) {
  const body = await request.json()
  const name = String(body.name || "").trim()
  const phone = String(body.phone || "").trim()
  const village = String(body.village || "Dakshina Kannada").trim()
  const crops = String(body.crops || "Arecanut, Paddy").trim()

  const digits = phone.replace(/\D/g, "").slice(-10)
  if (!name || digits.length !== 10) {
    return NextResponse.json({ error: "Name and a valid 10-digit phone number are required." }, { status: 400 })
  }

  const store = readStore()
  const existing = store.farmers.find((f) => f.phoneDigits === digits)
  if (existing) {
    return NextResponse.json({ id: existing.id, name: existing.name, verified: existing.verified })
  }

  const newFarmer = {
    id: `farmer-${Date.now()}`,
    name,
    phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
    phoneDigits: digits,
    whatsappNumber: `91${digits}`,
    village,
    crops,
    experienceYears: 5,
    verified: true,
  }
  store.farmers.push(newFarmer)
  writeStore(store)
  return NextResponse.json({ id: newFarmer.id, name: newFarmer.name, verified: newFarmer.verified }, { status: 201 })
}
