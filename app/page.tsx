"use client"

import { useState, useMemo, useEffect } from "react"
import { Header } from "@/components/header"
import { EquipmentCard, type Equipment } from "@/components/equipment-card"
import { EquipmentFilter } from "@/components/equipment-filter"
import { BookingModal, type BookingData } from "@/components/booking-modal"
import { BookingsTable, type Booking } from "@/components/bookings-table"
import { StatCard } from "@/components/stats-cards"
import {
  Calendar,
  IndianRupee,
  Tractor,
  Users,
  Sprout,
  ArrowRight,
  Phone,
  MapPin,
  ShieldCheck,
  MessageCircle,
  Plus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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

interface FarmerProfile {
  id: string
  name: string
  phone: string
  phoneDigits: string
  whatsappNumber: string
  village: string
  crops: string
  experienceYears: number
  verified: boolean
  equipmentCount?: number
}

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
  const [selectedFarmerId, setSelectedFarmerId] = useState<string>("all")
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null)
  const [bookingModalOpen, setBookingModalOpen] = useState(false)
  const [listModalOpen, setListModalOpen] = useState(false)

  const [farmers, setFarmers] = useState<FarmerProfile[]>([])
  const [equipments, setEquipments] = useState<Equipment[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])

  // List Equipment modal state
  const [newOwnerId, setNewOwnerId] = useState("")
  const [newEqName, setNewEqName] = useState("")
  const [newEqCategory, setNewEqCategory] = useState("tractor")
  const [newEqPrice, setNewEqPrice] = useState("500")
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
        setFarmers(fData)
        if (fData.length && !newOwnerId) setNewOwnerId(fData[0].id)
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
      console.error("Failed to load farmer database:", error)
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
        (eq.ownerName || "").toLowerCase().includes(q) ||
        (eq.ownerPhone || "").toLowerCase().includes(q)
      const matchesCategory = selectedCategory === "all" || eq.category === selectedCategory
      const matchesFarmer = selectedFarmerId === "all" || eq.ownerId === selectedFarmerId
      return matchesSearch && matchesCategory && matchesFarmer
    })
  }, [equipments, searchQuery, selectedCategory, selectedFarmerId])

  const handleBookEquipment = (equipment: Equipment) => {
    setSelectedEquipment(equipment)
    setBookingModalOpen(true)
  }

  const handleSubmitBooking = async (data: BookingData) => {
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
      await loadData()
    }
  }

  const handleAddEquipment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newOwnerId || !newEqName || !newEqPrice) return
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
          ownerId: newOwnerId,
          name: newEqName,
          category: newEqCategory,
          pricePerHour: Number(newEqPrice),
          image: imageMap[newEqCategory] || "/images/tractor.jpg",
        }),
      })
      if (res.ok) {
        setNewEqName("")
        setNewEqPrice("500")
        setListModalOpen(false)
        await loadData()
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
                    {farmers.length} Verified Local Farmers Connected
                  </div>
                  <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground leading-tight text-balance mb-4">
                    Rent Farm Equipment Directly From Local Farmers
                  </h1>
                  <p className="text-lg text-muted-foreground mb-6 text-pretty">
                    Connect with verified farmers in your region for tractors, harvesters, arecanut sprayers,
                    and agri-drones with instant phone and WhatsApp booking.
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

            {/* Verified Farmers Directory */}
            <section className="mb-10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Verified Farmers ({farmers.length})</h2>
                  <p className="text-muted-foreground">Select a farmer to filter their machinery or contact them directly</p>
                </div>
                {selectedFarmerId !== "all" && (
                  <Button variant="outline" size="sm" onClick={() => setSelectedFarmerId("all")}>
                    Show All Farmers
                  </Button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {farmers.map((farmer) => {
                  const isSelected = selectedFarmerId === farmer.id
                  return (
                    <Card
                      key={farmer.id}
                      className={`transition-all ${isSelected ? "border-primary ring-2 ring-primary/20" : "border-border/60"}`}
                    >
                      <CardContent className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 font-semibold text-foreground text-lg">
                              <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                              <span>{farmer.name}</span>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground mt-0.5">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span>{farmer.village}</span>
                            </div>
                          </div>
                          <Badge variant="secondary">{farmer.equipmentCount ?? 2} items</Badge>
                        </div>

                        <div className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">Crops:</span> {farmer.crops}
                        </div>

                        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                          <Phone className="w-3.5 h-3.5 text-primary" />
                          <a href={`tel:${farmer.phone}`} className="hover:underline">
                            {farmer.phone}
                          </a>
                        </div>

                        <div className="flex gap-2 pt-1">
                          <Button
                            size="sm"
                            variant={isSelected ? "default" : "outline"}
                            className="flex-1"
                            onClick={() => setSelectedFarmerId(isSelected ? "all" : farmer.id)}
                          >
                            {isSelected ? "Showing Items" : "View Equipment"}
                          </Button>
                          <Button size="sm" variant="secondary" asChild>
                            <a
                              href={`https://wa.me/${farmer.whatsappNumber}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="gap-1"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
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
              <p className="text-muted-foreground">Track live bookings and rental performance across all verified farmers</p>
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
                value={farmers.length}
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

      {/* Booking Modal */}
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
              Publish machinery under any verified farmer profile in the database.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddEquipment} className="space-y-4">
            <div className="space-y-2">
              <Label>Farmer Owner</Label>
              <Select value={newOwnerId} onValueChange={setNewOwnerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select farmer" />
                </SelectTrigger>
                <SelectContent>
                  {farmers.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name} ({f.phone})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
