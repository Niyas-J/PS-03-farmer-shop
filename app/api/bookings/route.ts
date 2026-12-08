import { NextResponse } from "next/server"
import { readStore, writeStore } from "@/lib/farmers-store"

export async function GET() {
  const store = readStore()
  return NextResponse.json(store.bookings)
}

export async function POST(request: Request) {
  const body = await request.json()
  const store = readStore()
  const eq = store.equipments.find((item) => item.id === body.equipmentId)
  if (!eq) {
    return NextResponse.json({ error: "Equipment not found" }, { status: 404 })
  }

  const owner = store.farmers.find((f) => f.id === eq.ownerId)
  const ownerName = owner?.name || eq.ownerName
  const ownerPhone = owner?.phone || eq.ownerPhone
  const ownerWhatsapp = owner?.whatsappNumber || eq.ownerWhatsapp
  const ownerVillage = owner?.village || eq.ownerLocation || eq.location
  const ownerCrops = owner?.crops || "Mixed Crops"
  const ownerExperience = owner?.experienceYears || 10

  const customerName = String(body.name || "Farmer").trim()
  const customerPhone = String(body.phone || "").trim()
  const date = String(body.date || new Date().toISOString().split("T")[0])
  const startTime = String(body.startTime || "08:00")
  const duration = Number(body.duration || 1)
  const totalPrice = Number(body.totalPrice || eq.pricePerHour)

  const booking = {
    id: `bk-${Date.now()}`,
    equipmentId: eq.id,
    equipmentName: eq.name,
    equipmentImage: eq.image,
    ownerName,
    ownerPhone,
    customerName,
    customerPhone,
    date,
    startTime,
    duration,
    status: "confirmed" as const,
    totalPrice,
    location: String(body.location || eq.location),
  }

  store.bookings.unshift(booking)
  writeStore(store)

  const message = `Namaste ${ownerName}! I need your *${eq.name}* on ${date} at ${startTime} for ${duration} hr(s) (Total: ₹${totalPrice}). Requested by ${customerName} (${customerPhone}).`
  const whatsappUrl = `https://wa.me/${ownerWhatsapp}?text=${encodeURIComponent(message)}`

  return NextResponse.json(
    {
      booking,
      connection: {
        farmerName: ownerName,
        phone: ownerPhone,
        whatsappNumber: ownerWhatsapp,
        village: ownerVillage,
        crops: ownerCrops,
        experienceYears: ownerExperience,
        verified: true,
        whatsappUrl,
      },
    },
    { status: 201 }
  )
}
