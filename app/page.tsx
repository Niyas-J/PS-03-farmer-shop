"use client"

import { useState, useMemo, useEffect } from "react"
import { Header } from "@/components/header"
import { EquipmentCard, type Equipment } from "@/components/equipment-card"
import { EquipmentFilter } from "@/components/equipment-filter"
import { BookingModal, type BookingData, type FarmerConnection } from "@/components/booking-modal"
import { BookingsTable, type Booking } from "@/components/bookings-table"
import { StatCard } from "@/components/stats-cards"
import {
  Calendar,
  IndianRupee,
  Tractor,
  Users,
  Sprout,
  ArrowRight,
  Plus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"

const revenueData = [
  { month: "Jul", revenue: 12400 },
  { month: "Aug", revenue: 18900 },
  { month: "Sep", revenue: 24500 },
  { month: "Oct", revenue: 21200 },
  { month: "Nov", revenue: 31800 },
  { month: "Dec", revenue: 36400 },
]

export default function AgriRentPage() {
  const [currentView, setCurrentView] = useState<"browse" | "dashboard">("browse")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null)
  const [bookingModalOpen, setBookingModalOpen] = useState(false)
  const [listModalOpen, setListModalOpen] = useState(false)

  const [verifiedFarmersCount, setVerifiedFarmersCount] = useState(6)
  const [equipments, setEquipments] = useState<Equipment[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])

  // List Equipment modal state (authenticated by registered farmer phone)
  const [ownerPhone, setOwnerPhone] = useState("")
  const [newEqName, setNewEqName] = useState("")
  const [newEqCategory, setNewEqCategory] = useState("tractor")
  const [newEqPrice, setNewEqPrice] = useState("500")
  const [listError, setListError] = useState("")
  const [submittingEq, setSubmittingEq] = useState(false)

  const loadData = async () => {
    try {
      const [farmersRes, eqRes, bookingsRes] = await Promise.all([
        fetch("/api/farmers"),
        fetch("/api/equipments"),
        fetch("/api/bookings"),
      ])
      if (farmersRes.ok) {
        const fData = await farmersRes.json()
        setVerifiedFarmersCount(fData.verifiedFarmersCount ?? 6)
      }
      if (eqRes.ok) {
        setEquipments(await eqRes.json())
      }
      if (bookingsRes.ok) {
        const bRaw = await bookingsRes.json()
        setBookings(
          bRaw.map((b: Booking & { date: string }) => ({
            ...b,
            date: new Date(b.date),
          }))
        )
      }
    } catch (error) {
      console.error("Failed to load equipment database:", error)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredEquipment = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return equipments.filter((eq) => {
      const matchesSearch =
        !q ||
        eq.name.toLowerCase().includes(q) ||
        eq.location.toLowerCase().includes(q) ||
        eq.category.toLowerCase().includes(q)
      const matchesCategory = selectedCategory === "all" || eq.category === selectedCategory
      return matchesSearch && matchesCategory
    })
  }, [equipments, searchQuery, selectedCategory])

  const handleBookEquipment = (equipment: Equipment) => {
    setSelectedEquipment(equipment)
    setBookingModalOpen(true)
  }

  const handleSubmitBooking = async (data: BookingData): Promise<FarmerConnection | null> => {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        equipmentId: data.equipmentId,
        date: data.date.toISOString().split("T")[0],
        startTime: data.startTime,
        duration: data.duration,
        name: data.name,
        phone: data.phone,
        location: data.location,
        totalPrice: data.totalPrice,
      }),
    })
    if (res.ok) {
      const payload = await res.json()
      await loadData()
      return payload.connection || null
    }
    return null
  }

  const handleAddEquipment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ownerPhone || !newEqName || !newEqPrice) return
    setListError("")
    setSubmittingEq(true)
    try {
      const imageMap: Record<string, string> = {
        tractor: "/images/tractor.jpg",
        harvester: "/images/harvester.jpg",
        seeder: "/images/seed-drill.png",
        sprayer: "/images/sprayer.jpg",
        tillage: "/images/rotavator.jpg",
      }
      const res = await fetch("/api/equipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerPhone,
          name: newEqName,
          category: newEqCategory,
          pricePerHour: Number(newEqPrice),
          image: imageMap[newEqCategory] || "/images/tractor.jpg",
        }),
      })
      if (res.ok) {
        setOwnerPhone("")
        setNewEqName("")
        setNewEqPrice("500")
        setListModalOpen(false)
        await loadData()
      } else {
        const err = await res.json().catch(() => ({}))
        setListError(err.error || "Could not verify farmer phone number.")
      }
    } finally {
      setSubmittingEq(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header
        currentView={currentView}
        onViewChange={setCurrentView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onListEquipment={() => setListModalOpen(true)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === "browse" ? (
          <>
            {/* Hero Section */}
            <section className="mb-10">
              <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent rounded-2xl p-8 md:p-12">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 rounded-full text-primary text-sm font-medium mb-4">
                    <Sprout className="w-4 h-4" />
                    {verifiedFarmersCount} Verified Local Owners Connected
                  </div>
                  <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground leading-tight text-balance mb-4">
                    Rent Farm Equipment When You Need It
                  </h1>
                  <p className="text-lg text-muted-foreground mb-6 text-pretty">
                    Browse tractors, harvesters, sprayers, and agri-drones. Request the machine you need
                    to unlock direct phone &amp; WhatsApp connection with the verified owner farmer.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      size="lg"
                      className="gap-2"
                      onClick={() => document.getElementById("equipment-section")?.scrollIntoView({ behavior: "smooth" })}
                    >
                      Browse Equipment
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                    <Button size="lg" variant="outline" onClick={() => setListModalOpen(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      List Your Equipment
                    </Button>
                  </div>
                </div>
              </div>
            </section>

            {/* Filter Section */}
            <section id="equipment-section" className="mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Available Equipment</h2>
                  <p className="text-muted-foreground">{filteredEquipment.length} machines ready for rent</p>
                </div>
              </div>
              <EquipmentFilter
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
              />
            </section>

            {/* Equipment Grid */}
            <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEquipment.map((equipment) => (
                <EquipmentCard
                  key={equipment.id}
                  equipment={equipment}
                  onBook={handleBookEquipment}
                />
              ))}
            </section>

            {filteredEquipment.length === 0 && (
              <div className="text-center py-16">
                <Tractor className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="text-xl font-semibold text-foreground mb-2">No equipment found</h3>
                <p className="text-muted-foreground">
                  Try adjusting your search or filter criteria
                </p>
              </div>
            )}
          </>
        ) : (
          /* Dashboard View */
          <>
            <section className="mb-8">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">Farmer Network Dashboard</h1>
              <p className="text-muted-foreground">Track active rentals and verified farmer connections</p>
            </section>

            {/* Stats Grid */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
              <StatCard
                title="Total Bookings"
                value={bookings.length}
                change={12}
                icon={Calendar}
              />
              <StatCard
                title="Active Rentals"
                value={bookings.filter(b => b.status === "confirmed").length}
                change={8}
                icon={Tractor}
                iconColor="text-accent"
              />
              <StatCard
                title="Total Revenue"
                value={`₹${bookings.reduce((acc, b) => acc + b.totalPrice, 0).toLocaleString()}`}
                change={23}
                icon={IndianRupee}
              />
              <StatCard
                title="Verified Farmers"
                value={verifiedFarmersCount}
                change={15}
                icon={Users}
                iconColor="text-chart-3"
              />
            </section>

            {/* Revenue Chart */}
            <section className="mb-8">
              <Card className="border-border/50">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold">Revenue Overview (₹)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueData}>
                        <defs>
                          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="oklch(0.52 0.15 145)" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="oklch(0.52 0.15 145)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.88 0.02 140)" />
                        <XAxis
                          dataKey="month"
                          stroke="oklch(0.45 0.02 145)"
                          fontSize={12}
                        />
                        <YAxis
                          stroke="oklch(0.45 0.02 145)"
                          fontSize={12}
                          tickFormatter={(value) => `₹${value / 1000}k`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "oklch(1 0 0)",
                            border: "1px solid oklch(0.88 0.02 140)",
                            borderRadius: "8px",
                          }}
                          formatter={(value: number) => [`₹${value.toLocaleString()}`, "Revenue"]}
                        />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="oklch(0.52 0.15 145)"
                          strokeWidth={2}
                          fillOpacity={1}
                          fill="url(#colorRevenue)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Bookings Table */}
            <section>
              <BookingsTable bookings={bookings} />
            </section>
          </>
        )}
      </main>

      {/* Booking & Farmer Connection Modal */}
      <BookingModal
        equipment={selectedEquipment}
        open={bookingModalOpen}
        onOpenChange={setBookingModalOpen}
        onSubmit={handleSubmitBooking}
      />

      {/* List Equipment Modal */}
      <Dialog open={listModalOpen} onOpenChange={setListModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>List Farmer Equipment</DialogTitle>
            <DialogDescription>
              Verify with your registered farmer mobile number to publish machinery.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddEquipment} className="space-y-4">
            {listError && (
              <div className="text-sm text-destructive bg-destructive/10 p-2.5 rounded-md">
                {listError}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="ownerPhone">Registered Farmer Phone</Label>
              <Input
                id="ownerPhone"
                type="tel"
                placeholder="Enter your 10-digit registered mobile"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newEqName">Equipment Name</Label>
              <Input
                id="newEqName"
                placeholder="e.g. Kubota Tractor 45 HP"
                value={newEqName}
                onChange={(e) => setNewEqName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={newEqCategory} onValueChange={setNewEqCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tractor">Tractor</SelectItem>
                    <SelectItem value="harvester">Harvester</SelectItem>
                    <SelectItem value="seeder">Seeder</SelectItem>
                    <SelectItem value="sprayer">Sprayer</SelectItem>
                    <SelectItem value="tillage">Tillage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="newEqPrice">Rate (₹/hr)</Label>
                <Input
                  id="newEqPrice"
                  type="number"
                  min={50}
                  value={newEqPrice}
                  onChange={(e) => setNewEqPrice(e.target.value)}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setListModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingEq}>
                {submittingEq ? "Publishing..." : "Publish Equipment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
