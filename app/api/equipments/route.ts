import { NextResponse } from "next/server"
import { readStore, writeStore } from "@/lib/farmers-store"

function toPublicEquipment(eq: ReturnType<typeof readStore>["equipments"][number]) {
  return {
    id: eq.id,
    name: eq.name,
    category: eq.category,
    pricePerHour: eq.pricePerHour,
    pricePerDay: eq.pricePerDay,
    rating: eq.rating,
    reviews: eq.reviews,
    location: eq.location,
    available: eq.available,
    image: eq.image,
    features: eq.features,
  }
}

export async function GET() {
  const store = readStore()
  return NextResponse.json(store.equipments.map(toPublicEquipment))
}

export async function POST(request: Request) {
  const body = await request.json()
  const store = readStore()

  const phoneDigits = String(body.ownerPhone || "").replace(/\D/g, "").slice(-10)
  const owner = store.farmers.find(
    (f) => f.id === body.ownerId || (phoneDigits && f.phoneDigits === phoneDigits)
  )
  if (!owner) {
    return NextResponse.json(
      { error: "Registered farmer phone number not found. Please check your mobile number." },
      { status: 404 }
    )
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
    features: Array.isArray(body.features) && body.features.length ? body.features : ["Verified Owner", "Ready for Rent"],
    ownerId: owner.id,
    ownerName: owner.name,
    ownerPhone: owner.phone,
    ownerWhatsapp: owner.whatsappNumber,
    ownerLocation: owner.village,
    ownerVerified: owner.verified,
  }

  store.equipments.push(newEquipment)
  writeStore(store)
  return NextResponse.json(toPublicEquipment(newEquipment), { status: 201 })
}
