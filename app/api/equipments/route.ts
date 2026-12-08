import { NextResponse } from "next/server"
import { readStore, writeStore } from "@/lib/farmers-store"

export async function GET() {
  const store = readStore()
  return NextResponse.json(store.equipments)
}

export async function POST(request: Request) {
  const body = await request.json()
  const store = readStore()
  const owner = store.farmers.find((f) => f.id === body.ownerId)
  if (!owner) {
    return NextResponse.json({ error: "Farmer owner not found" }, { status: 404 })
  }

  const pricePerHour = Number(body.pricePerHour || 500)
  const newEquipment = {
    id: `eq-${Date.now()}`,
    name: String(body.name || "").trim(),
    category: String(body.category || "tractor"),
    pricePerHour,
    pricePerDay: Number(body.pricePerDay || pricePerHour * 6),
    rating: 5.0,
    reviews: 1,
    location: owner.village,
    available: true,
    image: String(body.image || "/images/tractor.jpg"),
    features: Array.isArray(body.features) && body.features.length ? body.features : ["Verified Farmer", "Ready for Rent"],
    ownerId: owner.id,
    ownerName: owner.name,
    ownerPhone: owner.phone,
    ownerWhatsapp: owner.whatsappNumber,
    ownerLocation: owner.village,
    ownerVerified: owner.verified,
  }

  store.equipments.push(newEquipment)
  writeStore(store)
  return NextResponse.json(newEquipment, { status: 201 })
}
