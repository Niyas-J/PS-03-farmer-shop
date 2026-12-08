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

  const booking = {
    id: `bk-${Date.now()}`,
    equipmentId: eq.id,
    equipmentName: eq.name,
    equipmentImage: eq.image,
    ownerName: eq.ownerName,
    ownerPhone: eq.ownerPhone,
    customerName: String(body.name || "Farmer").trim(),
    customerPhone: String(body.phone || "").trim(),
    date: String(body.date || new Date().toISOString().split("T")[0]),
    startTime: String(body.startTime || "08:00"),
    duration: Number(body.duration || 1),
    status: "confirmed" as const,
    totalPrice: Number(body.totalPrice || eq.pricePerHour),
    location: String(body.location || eq.location),
  }

  store.bookings.unshift(booking)
  writeStore(store)
  return NextResponse.json(booking, { status: 201 })
}
