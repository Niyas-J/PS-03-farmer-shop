"use client"

import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Star, MapPin, Clock, Phone, ShieldCheck, MessageCircle } from "lucide-react"

export interface Equipment {
  id: string
  name: string
  category: string
  pricePerHour: number
  pricePerDay: number
  rating: number
  reviews: number
  location: string
  available: boolean
  image: string
  features: string[]
  ownerId?: string
  ownerName?: string
  ownerPhone?: string
  ownerWhatsapp?: string
  ownerLocation?: string
  ownerVerified?: boolean
}

interface EquipmentCardProps {
  equipment: Equipment
  onBook: (equipment: Equipment) => void
}

export function EquipmentCard({ equipment, onBook }: EquipmentCardProps) {
  return (
    <Card className="group overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 border-border/50 flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={equipment.image}
          alt={equipment.name}
          className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex gap-2">
          <Badge variant="secondary" className="bg-card/90 backdrop-blur-sm text-card-foreground capitalize">
            {equipment.category}
          </Badge>
          {equipment.available ? (
            <Badge className="bg-primary text-primary-foreground">Available</Badge>
          ) : (
            <Badge variant="destructive">Booked</Badge>
          )}
        </div>
      </div>
      <CardContent className="p-5 flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-lg text-foreground leading-tight">{equipment.name}</h3>
          <div className="flex items-center gap-1 text-accent shrink-0">
            <Star className="w-4 h-4 fill-current" />
            <span className="text-sm font-medium">{equipment.rating}</span>
            <span className="text-xs text-muted-foreground">({equipment.reviews})</span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-muted-foreground text-sm mb-3">
          <MapPin className="w-4 h-4 shrink-0" />
          <span>{equipment.location}</span>
        </div>

        {equipment.ownerName && (
          <div className="p-2.5 mb-3 rounded-lg bg-secondary/70 border border-border/60 text-sm space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                {equipment.ownerName}
              </span>
              {equipment.ownerVerified && (
                <Badge variant="outline" className="text-[11px] border-primary/30 text-primary">
                  Verified Farmer
                </Badge>
              )}
            </div>
            {equipment.ownerPhone && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="w-3.5 h-3.5 text-primary" />
                <a href={`tel:${equipment.ownerPhone}`} className="font-medium text-foreground hover:underline">
                  {equipment.ownerPhone}
                </a>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 mb-4">
          {equipment.features.slice(0, 3).map((feature) => (
            <span
              key={feature}
              className="text-xs px-2 py-1 bg-secondary text-secondary-foreground rounded-full"
            >
              {feature}
            </span>
          ))}
        </div>

        <div className="flex items-baseline gap-3 pt-3 border-t border-border">
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span className="text-lg font-bold text-foreground">₹{equipment.pricePerHour}</span>
            <span className="text-sm text-muted-foreground">/hr</span>
          </div>
          <div className="text-sm text-muted-foreground">
            ₹{equipment.pricePerDay}/day
          </div>
        </div>
      </CardContent>
      <CardFooter className="p-5 pt-0 flex gap-2">
        <Button
          className="flex-1"
          onClick={() => onBook(equipment)}
          disabled={!equipment.available}
        >
          {equipment.available ? "Book Now" : "Not Available"}
        </Button>
        {equipment.ownerWhatsapp && (
          <Button variant="outline" size="icon" asChild title={`WhatsApp ${equipment.ownerName}`}>
            <a
              href={`https://wa.me/${equipment.ownerWhatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="w-4 h-4 text-primary" />
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
