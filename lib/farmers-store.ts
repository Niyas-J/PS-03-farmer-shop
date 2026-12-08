import fs from "fs"
import path from "path"

export interface FarmerRecord {
  id: string
  name: string
  phone: string
  phoneDigits: string
  whatsappNumber: string
  village: string
  crops: string
  experienceYears: number
  verified: boolean
}

export interface EquipmentRecord {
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
  ownerId: string
  ownerName: string
  ownerPhone: string
  ownerWhatsapp: string
  ownerLocation: string
  ownerVerified: boolean
}

export interface BookingRecord {
  id: string
  equipmentId: string
  equipmentName: string
  equipmentImage: string
  ownerName: string
  ownerPhone: string
  customerName: string
  customerPhone: string
  date: string
  startTime: string
  duration: number
  status: "pending" | "confirmed" | "completed" | "cancelled"
  totalPrice: number
  location: string
}

interface StoreData {
  farmers: FarmerRecord[]
  equipments: EquipmentRecord[]
  bookings: BookingRecord[]
}

const SEED_FARMERS: FarmerRecord[] = [
  {
    id: "farmer-haneef",
    name: "Haneef SM",
    phone: "+91 91644 01710",
    phoneDigits: "9164401710",
    whatsappNumber: "919164401710",
    village: "Sullia, Dakshina Kannada",
    crops: "Arecanut, Coconut, Rubber",
    experienceYears: 12,
    verified: true,
  },
  {
    id: "farmer-basheer",
    name: "Basheer",
    phone: "+91 98470 07243",
    phoneDigits: "9847007243",
    whatsappNumber: "919847007243",
    village: "Uppala, Kasaragod Border",
    crops: "Coconut, Paddy, Banana",
    experienceYears: 15,
    verified: true,
  },
  {
    id: "farmer-visvanath",
    name: "VISVANATH RAV",
    phone: "+91 94481 41455",
    phoneDigits: "9448141455",
    whatsappNumber: "919448141455",
    village: "Puttur, Dakshina Kannada",
    crops: "Arecanut, Black Pepper, Cocoa",
    experienceYears: 18,
    verified: true,
  },
  {
    id: "farmer-rkbhat",
    name: "R K Bhat",
    phone: "+91 81057 09858",
    phoneDigits: "8105709858",
    whatsappNumber: "918105709858",
    village: "Vittal, Bantwal",
    crops: "Arecanut, Cashew, Paddy",
    experienceYears: 14,
    verified: true,
  },
  {
    id: "farmer-hivarnad",
    name: "hivarnad adike",
    phone: "+91 94810 23778",
    phoneDigits: "9481023778",
    whatsappNumber: "919481023778",
    village: "Hivarnad, Bellare",
    crops: "Arecanut (Adike), Pepper, Cardamom",
    experienceYears: 10,
    verified: true,
  },
  {
    id: "farmer-vinkatramana",
    name: "vinkatramana",
    phone: "+91 94839 23530",
    phoneDigits: "9483923530",
    whatsappNumber: "919483923530",
    village: "Subrahmanya, Kadaba",
    crops: "Paddy, Arecanut, Ginger",
    experienceYears: 16,
    verified: true,
  },
]

const SEED_EQUIPMENTS: EquipmentRecord[] = [
  {
    id: "eq-1",
    name: "Mahindra 575 DI Tractor",
    category: "tractor",
    pricePerHour: 600,
    pricePerDay: 3600,
    rating: 4.9,
    reviews: 42,
    location: "Sullia, Dakshina Kannada",
    available: true,
    image: "/images/tractor.jpg",
    features: ["45 HP", "Ploughing & Haulage", "Operator Included"],
    ownerId: "farmer-haneef",
    ownerName: "Haneef SM",
    ownerPhone: "+91 91644 01710",
    ownerWhatsapp: "919164401710",
    ownerLocation: "Sullia, Dakshina Kannada",
    ownerVerified: true,
  },
  {
    id: "eq-2",
    name: "Agricultural Diesel Water Pump",
    category: "sprayer",
    pricePerHour: 200,
    pricePerDay: 1200,
    rating: 4.8,
    reviews: 28,
    location: "Sullia, Dakshina Kannada",
    available: true,
    image: "/images/waterpump.jpg",
    features: ["High Flow", "Diesel Engine", "Irrigation Hose"],
    ownerId: "farmer-haneef",
    ownerName: "Haneef SM",
    ownerPhone: "+91 91644 01710",
    ownerWhatsapp: "919164401710",
    ownerLocation: "Sullia, Dakshina Kannada",
    ownerVerified: true,
  },
  {
    id: "eq-3",
    name: "Mini Farm Transport Vehicle",
    category: "tillage",
    pricePerHour: 400,
    pricePerDay: 2400,
    rating: 4.8,
    reviews: 35,
    location: "Uppala, Kasaragod Border",
    available: true,
    image: "/images/minitransport.png",
    features: ["1.5 Ton Payload", "Tipping Bed", "Farm Pickup"],
    ownerId: "farmer-basheer",
    ownerName: "Basheer",
    ownerPhone: "+91 98470 07243",
    ownerWhatsapp: "919847007243",
    ownerLocation: "Uppala, Kasaragod Border",
    ownerVerified: true,
  },
  {
    id: "eq-4",
    name: "Heavy-Duty Rotavator",
    category: "tillage",
    pricePerHour: 500,
    pricePerDay: 3000,
    rating: 4.7,
    reviews: 31,
    location: "Uppala, Kasaragod Border",
    available: true,
    image: "/images/rotavator.jpg",
    features: ["36 Blades", "Paddy Puddling", "Tractor Mounted"],
    ownerId: "farmer-basheer",
    ownerName: "Basheer",
    ownerPhone: "+91 98470 07243",
    ownerWhatsapp: "919847007243",
    ownerLocation: "Uppala, Kasaragod Border",
    ownerVerified: true,
  },
  {
    id: "eq-5",
    name: "John Deere Combine Harvester",
    category: "harvester",
    pricePerHour: 2000,
    pricePerDay: 12000,
    rating: 4.9,
    reviews: 64,
    location: "Puttur, Dakshina Kannada",
    available: true,
    image: "/images/harvester.jpg",
    features: ["Paddy & Grain", "Trained Operator", "High Yield"],
    ownerId: "farmer-visvanath",
    ownerName: "VISVANATH RAV",
    ownerPhone: "+91 94481 41455",
    ownerWhatsapp: "919448141455",
    ownerLocation: "Puttur, Dakshina Kannada",
    ownerVerified: true,
  },
  {
    id: "eq-6",
    name: "9-Tine Spring Cultivator",
    category: "tillage",
    pricePerHour: 350,
    pricePerDay: 2100,
    rating: 4.7,
    reviews: 22,
    location: "Puttur, Dakshina Kannada",
    available: true,
    image: "/images/cultivator.jpg",
    features: ["9 Tines", "Soil Aeration", "Inter-Row Weeding"],
    ownerId: "farmer-visvanath",
    ownerName: "VISVANATH RAV",
    ownerPhone: "+91 94481 41455",
    ownerWhatsapp: "919448141455",
    ownerLocation: "Puttur, Dakshina Kannada",
    ownerVerified: true,
  },
  {
    id: "eq-7",
    name: "Agri-Drone Crop Sprayer",
    category: "sprayer",
    pricePerHour: 550,
    pricePerDay: 3200,
    rating: 4.9,
    reviews: 48,
    location: "Vittal, Bantwal",
    available: true,
    image: "/images/drone.jpg",
    features: ["10L Tank", "GPS Auto-Flight", "Arecanut & Paddy"],
    ownerId: "farmer-rkbhat",
    ownerName: "R K Bhat",
    ownerPhone: "+91 81057 09858",
    ownerWhatsapp: "918105709858",
    ownerLocation: "Vittal, Bantwal",
    ownerVerified: true,
  },
  {
    id: "eq-8",
    name: "Precision Seed Drill Machine",
    category: "seeder",
    pricePerHour: 450,
    pricePerDay: 2600,
    rating: 4.8,
    reviews: 26,
    location: "Vittal, Bantwal",
    available: true,
    image: "/images/seed-drill.png",
    features: ["Uniform Spacing", "Fertilizer Box", "Low Seed Waste"],
    ownerId: "farmer-rkbhat",
    ownerName: "R K Bhat",
    ownerPhone: "+91 81057 09858",
    ownerWhatsapp: "918105709858",
    ownerLocation: "Vittal, Bantwal",
    ownerVerified: true,
  },
  {
    id: "eq-9",
    name: "High-Pressure Arecanut Sprayer",
    category: "sprayer",
    pricePerHour: 300,
    pricePerDay: 1800,
    rating: 4.9,
    reviews: 53,
    location: "Hivarnad, Bellare",
    available: true,
    image: "/images/sprayer.jpg",
    features: ["High Reach", "Bordeaux Spray", "Motorized Pump"],
    ownerId: "farmer-hivarnad",
    ownerName: "hivarnad adike",
    ownerPhone: "+91 94810 23778",
    ownerWhatsapp: "919481023778",
    ownerLocation: "Hivarnad, Bellare",
    ownerVerified: true,
  },
  {
    id: "eq-10",
    name: "Kubota Power Tiller",
    category: "tractor",
    pricePerHour: 400,
    pricePerDay: 2400,
    rating: 4.8,
    reviews: 39,
    location: "Hivarnad, Bellare",
    available: true,
    image: "/images/powertiller.png",
    features: ["Compact 14 HP", "Terrace Friendly", "Diesel"],
    ownerId: "farmer-hivarnad",
    ownerName: "hivarnad adike",
    ownerPhone: "+91 94810 23778",
    ownerWhatsapp: "919481023778",
    ownerLocation: "Hivarnad, Bellare",
    ownerVerified: true,
  },
  {
    id: "eq-11",
    name: "Multi-Crop Thresher Machine",
    category: "harvester",
    pricePerHour: 700,
    pricePerDay: 4200,
    rating: 4.8,
    reviews: 37,
    location: "Subrahmanya, Kadaba",
    available: true,
    image: "/images/thresher.png",
    features: ["Paddy & Maize", "Clean Grain Output", "High Speed"],
    ownerId: "farmer-vinkatramana",
    ownerName: "vinkatramana",
    ownerPhone: "+91 94839 23530",
    ownerWhatsapp: "919483923530",
    ownerLocation: "Subrahmanya, Kadaba",
    ownerVerified: true,
  },
  {
    id: "eq-12",
    name: "Swaraj 744 FE Tractor",
    category: "tractor",
    pricePerHour: 650,
    pricePerDay: 3900,
    rating: 4.9,
    reviews: 51,
    location: "Subrahmanya, Kadaba",
    available: true,
    image: "/images/tractor.jpg",
    features: ["48 HP", "Heavy Tilling", "Trailer Ready"],
    ownerId: "farmer-vinkatramana",
    ownerName: "vinkatramana",
    ownerPhone: "+91 94839 23530",
    ownerWhatsapp: "919483923530",
    ownerLocation: "Subrahmanya, Kadaba",
    ownerVerified: true,
  },
]

const SEED_BOOKINGS: BookingRecord[] = [
  {
    id: "bk-1",
    equipmentId: "eq-1",
    equipmentName: "Mahindra 575 DI Tractor",
    equipmentImage: "/images/tractor.jpg",
    ownerName: "Haneef SM",
    ownerPhone: "+91 91644 01710",
    customerName: "Basheer",
    customerPhone: "+91 98470 07243",
    date: "2026-12-07",
    startTime: "07:30",
    duration: 4,
    status: "completed",
    totalPrice: 2400,
    location: "Uppala, Kasaragod Border",
  },
  {
    id: "bk-2",
    equipmentId: "eq-7",
    equipmentName: "Agri-Drone Crop Sprayer",
    equipmentImage: "/images/drone.jpg",
    ownerName: "R K Bhat",
    ownerPhone: "+91 81057 09858",
    customerName: "hivarnad adike",
    customerPhone: "+91 94810 23778",
    date: "2026-12-10",
    startTime: "08:00",
    duration: 2,
    status: "confirmed",
    totalPrice: 1100,
    location: "Hivarnad, Bellare",
  },
  {
    id: "bk-3",
    equipmentId: "eq-9",
    equipmentName: "High-Pressure Arecanut Sprayer",
    equipmentImage: "/images/sprayer.jpg",
    ownerName: "hivarnad adike",
    ownerPhone: "+91 94810 23778",
    customerName: "vinkatramana",
    customerPhone: "+91 94839 23530",
    date: "2026-12-11",
    startTime: "09:00",
    duration: 3,
    status: "confirmed",
    totalPrice: 900,
    location: "Subrahmanya, Kadaba",
  },
]

const REPO_DATA_FILE = path.join(process.cwd(), "data", "agrirent-db.json")
const TMP_DATA_FILE = path.join("/tmp", "agrirent-db.json")

function getSeedData(): StoreData {
  return {
    farmers: SEED_FARMERS,
    equipments: SEED_EQUIPMENTS,
    bookings: SEED_BOOKINGS,
  }
}

function getWritableDataPath(): string {
  try {
    const dir = path.dirname(REPO_DATA_FILE)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    fs.accessSync(dir, fs.constants.W_OK)
    return REPO_DATA_FILE
  } catch {
    return TMP_DATA_FILE
  }
}

export function readStore(): StoreData {
  const dataPath = getWritableDataPath()
  if (fs.existsSync(dataPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(dataPath, "utf8")) as StoreData
      if (parsed?.farmers?.length && parsed?.equipments?.length) {
        return parsed
      }
    } catch {
      // Fallback to repo seed or default seed
    }
  }
  if (dataPath !== REPO_DATA_FILE && fs.existsSync(REPO_DATA_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(REPO_DATA_FILE, "utf8")) as StoreData
    } catch {
      // Fallback below
    }
  }
  const seeded = getSeedData()
  try {
    fs.writeFileSync(dataPath, JSON.stringify(seeded, null, 2), "utf8")
  } catch {
    // Ignore write failure on read-only environments
  }
  return seeded
}

export function writeStore(data: StoreData): void {
  const dataPath = getWritableDataPath()
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), "utf8")
}
