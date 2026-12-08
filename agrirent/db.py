"""
AgriRent SQLite Database Layer
==============================
Manages persistent SQLite storage for real farmers, farm equipment, and bookings.
Automatically seeds the 6 verified local farmers and their equipment on initialization.
"""

import os
import shutil
import sqlite3
from datetime import date, datetime, timedelta

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_DB_PATH = os.path.join(BASE_DIR, "agrirent.db")
TMP_DB_PATH = os.path.join("/tmp", "agrirent.db")


def get_db_path():
    """Return a writable SQLite database path (local repo file or /tmp copy on serverless)."""
    env_path = os.environ.get("AGRIRENT_DB_PATH")
    if env_path:
        return env_path

    # On local runs the repo directory is writable; persist directly to agrirent/agrirent.db.
    if os.access(BASE_DIR, os.W_OK):
        if not os.path.exists(REPO_DB_PATH) or os.access(REPO_DB_PATH, os.W_OK):
            return REPO_DB_PATH

    # On read-only serverless deployments (e.g. Vercel), copy the seeded DB to /tmp once.
    if not os.path.exists(TMP_DB_PATH) and os.path.exists(REPO_DB_PATH):
        shutil.copy2(REPO_DB_PATH, TMP_DB_PATH)
    return TMP_DB_PATH


def get_connection():
    """Open a SQLite connection with row_factory set to sqlite3.Row."""
    db_path = get_db_path()
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def normalize_phone_digits(phone_str):
    """Extract the last 10 Indian mobile digits from any phone format."""
    digits = "".join(ch for ch in (phone_str or "") if ch.isdigit())
    if len(digits) > 10 and digits.startswith("91"):
        digits = digits[-10:]
    return digits


def format_indian_phone(digits):
    """Format 10-digit Indian phone number as '+91 XXXXX XXXXX'."""
    clean = normalize_phone_digits(digits)
    if len(clean) == 10:
        return f"+91 {clean[:5]} {clean[5:]}"
    return digits


REAL_FARMERS_SEED = [
    {
        "name": "Haneef SM",
        "phone": "+91 91644 01710",
        "phone_digits": "9164401710",
        "whatsapp_number": "919164401710",
        "village": "Sullia, Dakshina Kannada",
        "crops": "Arecanut, Coconut, Rubber",
        "experience_years": 12,
        "lat": 12.5642,
        "lng": 75.3905,
    },
    {
        "name": "Basheer",
        "phone": "+91 98470 07243",
        "phone_digits": "9847007243",
        "whatsapp_number": "919847007243",
        "village": "Uppala, Kasaragod Border",
        "crops": "Coconut, Paddy, Banana",
        "experience_years": 15,
        "lat": 12.6710,
        "lng": 74.9185,
    },
    {
        "name": "VISVANATH RAV",
        "phone": "+91 94481 41455",
        "phone_digits": "9448141455",
        "whatsapp_number": "919448141455",
        "village": "Puttur, Dakshina Kannada",
        "crops": "Arecanut, Black Pepper, Cocoa",
        "experience_years": 18,
        "lat": 12.7686,
        "lng": 75.2071,
    },
    {
        "name": "R K Bhat",
        "phone": "+91 81057 09858",
        "phone_digits": "8105709858",
        "whatsapp_number": "918105709858",
        "village": "Vittal, Bantwal",
        "crops": "Arecanut, Cashew, Paddy",
        "experience_years": 14,
        "lat": 12.7758,
        "lng": 75.0982,
    },
    {
        "name": "hivarnad adike",
        "phone": "+91 94810 23778",
        "phone_digits": "9481023778",
        "whatsapp_number": "919481023778",
        "village": "Hivarnad, Bellare",
        "crops": "Arecanut (Adike), Pepper, Cardamom",
        "experience_years": 10,
        "lat": 12.6524,
        "lng": 75.3418,
    },
    {
        "name": "vinkatramana",
        "phone": "+91 94839 23530",
        "phone_digits": "9483923530",
        "whatsapp_number": "919483923530",
        "village": "Subrahmanya, Kadaba",
        "crops": "Paddy, Arecanut, Ginger",
        "experience_years": 16,
        "lat": 12.6638,
        "lng": 75.6147,
    },
]

REAL_EQUIPMENTS_SEED = [
    {
        "farmer_digits": "9164401710",
        "name": "Mahindra 575 DI Tractor",
        "category": "Tractors",
        "price": 600,
        "unit": "hour",
        "description": "45 HP heavy-duty farm tractor ready for ploughing, tilling, and trailer haulage.",
        "availability": "Available",
        "image": "/static/tractor.jpg",
        "lat_offset": 0.004,
        "lng_offset": -0.003,
    },
    {
        "farmer_digits": "9164401710",
        "name": "Agricultural Diesel Water Pump",
        "category": "Water pumps",
        "price": 200,
        "unit": "hour",
        "description": "High-flow diesel irrigation pump ideal for arecanut and coconut plantations.",
        "availability": "Available",
        "image": "/static/waterpump.jpg",
        "lat_offset": -0.002,
        "lng_offset": 0.005,
    },
    {
        "farmer_digits": "9847007243",
        "name": "Mini Farm Transport Vehicle",
        "category": "Mini transport vehicles",
        "price": 400,
        "unit": "trip",
        "description": "Reliable mini pickup for transporting harvested coconut, paddy, and manure.",
        "availability": "Available",
        "image": "/static/minitransport.png",
        "lat_offset": 0.003,
        "lng_offset": 0.004,
    },
    {
        "farmer_digits": "9847007243",
        "name": "Heavy-Duty Rotavator",
        "category": "Rotavators",
        "price": 500,
        "unit": "hour",
        "description": "36-blade tractor-mounted rotavator for fast paddy field puddling and seedbed preparation.",
        "availability": "Available",
        "image": "/static/rotavator.jpg",
        "lat_offset": -0.004,
        "lng_offset": 0.002,
    },
    {
        "farmer_digits": "9448141455",
        "name": "John Deere Combine Harvester",
        "category": "Harvesters",
        "price": 2000,
        "unit": "hour",
        "description": "High-efficiency paddy and grain combine harvester with trained operator.",
        "availability": "Available",
        "image": "/static/harvester.jpg",
        "lat_offset": 0.002,
        "lng_offset": -0.004,
    },
    {
        "farmer_digits": "9448141455",
        "name": "9-Tine Spring Cultivator",
        "category": "Cultivators",
        "price": 350,
        "unit": "hour",
        "description": "Durable 9-tine cultivator for deep inter-row weeding and soil aeration.",
        "availability": "Available",
        "image": "/static/cultivator.jpg",
        "lat_offset": -0.003,
        "lng_offset": 0.003,
    },
    {
        "farmer_digits": "8105709858",
        "name": "Agri-Drone Crop Sprayer",
        "category": "Drone sprayers",
        "price": 550,
        "unit": "hour",
        "description": "10L autonomous agricultural drone for precision arecanut & paddy spraying.",
        "availability": "Available",
        "image": "/static/drone.jpg",
        "lat_offset": 0.005,
        "lng_offset": -0.002,
    },
    {
        "farmer_digits": "8105709858",
        "name": "Precision Seed Drill Machine",
        "category": "Seed drills",
        "price": 450,
        "unit": "hour",
        "description": "Multi-row seed drill for uniform sowing depth and optimal germination across dry and wet plots.",
        "availability": "Available",
        "image": "/static/seed-drill.png",
        "lat_offset": -0.002,
        "lng_offset": -0.005,
    },
    {
        "farmer_digits": "9481023778",
        "name": "High-Pressure Arecanut Sprayer",
        "category": "Sprayers",
        "price": 300,
        "unit": "hour",
        "description": "Motorized high-reach sprayer ideal for Bordeaux mixture & kole roga protection.",
        "availability": "Available",
        "image": "/static/sprayer.jpg",
        "lat_offset": 0.003,
        "lng_offset": 0.002,
    },
    {
        "farmer_digits": "9481023778",
        "name": "Kubota Power Tiller",
        "category": "Power tillers",
        "price": 400,
        "unit": "hour",
        "description": "Compact diesel power tiller tailored for terraced arecanut gardens and narrow plantation rows.",
        "availability": "Available",
        "image": "/static/powertiller.png",
        "lat_offset": -0.004,
        "lng_offset": -0.002,
    },
    {
        "farmer_digits": "9483923530",
        "name": "Multi-Crop Thresher Machine",
        "category": "Threshers",
        "price": 700,
        "unit": "hour",
        "description": "High-output paddy and grain thresher for clean, low-loss threshing.",
        "availability": "Available",
        "image": "/static/thresher.png",
        "lat_offset": 0.002,
        "lng_offset": 0.005,
    },
    {
        "farmer_digits": "9483923530",
        "name": "Swaraj 744 FE Tractor",
        "category": "Tractors",
        "price": 650,
        "unit": "hour",
        "description": "48 HP rugged tractor ready for heavy rotavation, land leveling, and farm transport.",
        "availability": "Available",
        "image": "/static/tractor.jpg",
        "lat_offset": -0.003,
        "lng_offset": -0.003,
    },
]


def init_db():
    """Create tables if missing and seed real farmers, equipment, and initial bookings."""
    conn = get_connection()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS farmers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL UNIQUE,
                phone_digits TEXT NOT NULL UNIQUE,
                whatsapp_number TEXT NOT NULL,
                village TEXT NOT NULL,
                crops TEXT NOT NULL DEFAULT 'Mixed Crops',
                experience_years INTEGER NOT NULL DEFAULT 5,
                verified INTEGER NOT NULL DEFAULT 1,
                lat REAL NOT NULL DEFAULT 12.7000,
                lng REAL NOT NULL DEFAULT 75.2500,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS equipments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                farmer_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price INTEGER NOT NULL,
                unit TEXT NOT NULL DEFAULT 'hour',
                description TEXT NOT NULL,
                availability TEXT NOT NULL DEFAULT 'Available',
                image TEXT NOT NULL,
                location TEXT NOT NULL,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (farmer_id) REFERENCES farmers (id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS bookings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                equipment_id INTEGER NOT NULL,
                farmer_owner_id INTEGER NOT NULL,
                customer_name TEXT NOT NULL,
                customer_phone TEXT NOT NULL,
                booking_date TEXT NOT NULL,
                booking_time TEXT NOT NULL,
                duration_hours INTEGER NOT NULL DEFAULT 1,
                total_price INTEGER NOT NULL,
                pickup_location TEXT,
                status TEXT NOT NULL DEFAULT 'Confirmed',
                created_at TEXT NOT NULL,
                FOREIGN KEY (equipment_id) REFERENCES equipments (id) ON DELETE CASCADE,
                FOREIGN KEY (farmer_owner_id) REFERENCES farmers (id) ON DELETE CASCADE
            );
            """
        )

        existing_farmers = conn.execute("SELECT COUNT(*) FROM farmers").fetchone()[0]
        if existing_farmers == 0:
            now = datetime.utcnow().isoformat(timespec="seconds")
            farmer_map = {}
            for f in REAL_FARMERS_SEED:
                cur = conn.execute(
                    """
                    INSERT INTO farmers
                        (name, phone, phone_digits, whatsapp_number, village, crops, experience_years, verified, lat, lng, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
                    """,
                    (
                        f["name"],
                        f["phone"],
                        f["phone_digits"],
                        f["whatsapp_number"],
                        f["village"],
                        f["crops"],
                        f["experience_years"],
                        f["lat"],
                        f["lng"],
                        now,
                    ),
                )
                farmer_map[f["phone_digits"]] = {
                    "id": cur.lastrowid,
                    "village": f["village"],
                    "lat": f["lat"],
                    "lng": f["lng"],
                }

            eq_ids = {}
            for eq in REAL_EQUIPMENTS_SEED:
                owner = farmer_map[eq["farmer_digits"]]
                cur = conn.execute(
                    """
                    INSERT INTO equipments
                        (farmer_id, name, category, price, unit, description, availability, image, location, lat, lng, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        owner["id"],
                        eq["name"],
                        eq["category"],
                        eq["price"],
                        eq["unit"],
                        eq["description"],
                        eq["availability"],
                        eq["image"],
                        owner["village"],
                        owner["lat"] + eq["lat_offset"],
                        owner["lng"] + eq["lng_offset"],
                        now,
                    ),
                )
                eq_ids[eq["name"]] = (cur.lastrowid, owner["id"], eq["price"], owner["village"])

            # Seed realistic completed/confirmed sample bookings between the real farmers
            today = date.today()
            sample_bookings = [
                (
                    "Mahindra 575 DI Tractor",
                    "Basheer",
                    "+91 98470 07243",
                    (today - timedelta(days=2)).isoformat(),
                    "07:30",
                    4,
                    "Completed",
                ),
                (
                    "Agri-Drone Crop Sprayer",
                    "hivarnad adike",
                    "+91 94810 23778",
                    (today + timedelta(days=1)).isoformat(),
                    "08:00",
                    2,
                    "Confirmed",
                ),
                (
                    "High-Pressure Arecanut Sprayer",
                    "vinkatramana",
                    "+91 94839 23530",
                    (today + timedelta(days=2)).isoformat(),
                    "09:00",
                    3,
                    "Confirmed",
                ),
            ]
            for eq_name, cust_name, cust_phone, b_date, b_time, hours, status in sample_bookings:
                eq_id, owner_id, price, loc = eq_ids[eq_name]
                conn.execute(
                    """
                    INSERT INTO bookings
                        (equipment_id, farmer_owner_id, customer_name, customer_phone, booking_date, booking_time, duration_hours, total_price, pickup_location, status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        eq_id,
                        owner_id,
                        cust_name,
                        cust_phone,
                        b_date,
                        b_time,
                        hours,
                        price * hours,
                        loc,
                        status,
                        now,
                    ),
                )

        conn.commit()
    finally:
        conn.close()


def list_farmers():
    """Return all farmers with their equipment counts."""
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT f.*, COUNT(e.id) AS equipment_count
            FROM farmers f
            LEFT JOIN equipments e ON e.farmer_id = f.id
            GROUP BY f.id
            ORDER BY f.id ASC
            """
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def find_farmer_by_identifier(identifier):
    """Find a farmer by exact phone digits, full phone, or case-insensitive name."""
    if not identifier:
        return None
    cleaned = identifier.strip()
    digits = normalize_phone_digits(cleaned)

    conn = get_connection()
    try:
        if digits and len(digits) >= 8:
            row = conn.execute(
                "SELECT * FROM farmers WHERE phone_digits = ? OR phone = ?",
                (digits, cleaned),
            ).fetchone()
            if row:
                return dict(row)

        row = conn.execute(
            "SELECT * FROM farmers WHERE LOWER(name) = LOWER(?)",
            (cleaned,),
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def get_farmer_by_id(farmer_id):
    """Return a single farmer row dict by ID."""
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM farmers WHERE id = ?", (farmer_id,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def create_farmer(name, phone, village, crops="Arecanut, Paddy", experience_years=5):
    """Register a new real farmer in the SQLite database."""
    digits = normalize_phone_digits(phone)
    if len(digits) != 10:
        raise ValueError("Please enter a valid 10-digit Indian mobile number.")

    formatted = format_indian_phone(digits)
    whatsapp = f"91{digits}"
    now = datetime.utcnow().isoformat(timespec="seconds")

    conn = get_connection()
    try:
        existing = conn.execute(
            "SELECT id FROM farmers WHERE phone_digits = ?", (digits,)
        ).fetchone()
        if existing:
            raise ValueError("A farmer with this phone number is already registered.")

        cur = conn.execute(
            """
            INSERT INTO farmers
                (name, phone, phone_digits, whatsapp_number, village, crops, experience_years, verified, lat, lng, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, 12.7000, 75.2500, ?)
            """,
            (name.strip(), formatted, digits, whatsapp, village.strip(), crops.strip(), int(experience_years), now),
        )
        conn.commit()
        return get_farmer_by_id(cur.lastrowid)
    finally:
        conn.close()


def list_equipments(farmer_id=None, category=None, search=None, include_owner=False):
    """Return equipment listings; omit farmer contact details on public browse."""
    conn = get_connection()
    try:
        owner_cols = (
            ", f.name AS farmer_name, f.phone AS farmer_phone, f.whatsapp_number AS farmer_whatsapp, "
            "f.village AS farmer_village, f.crops AS farmer_crops, f.verified AS farmer_verified"
            if include_owner
            else ""
        )
        sql = f"""
            SELECT
                e.id, e.farmer_id, e.name, e.category, e.price, e.unit,
                e.description, e.availability, e.image, e.location, e.lat, e.lng, e.created_at
                {owner_cols}
            FROM equipments e
            JOIN farmers f ON f.id = e.farmer_id
            WHERE 1 = 1
        """
        params = []
        if farmer_id:
            sql += " AND e.farmer_id = ?"
            params.append(int(farmer_id))
        if category and category != "All":
            sql += " AND e.category = ?"
            params.append(category)
        if search:
            term = f"%{search.strip()}%"
            sql += " AND (e.name LIKE ? OR e.category LIKE ? OR e.location LIKE ? OR e.description LIKE ?)"
            params.extend([term, term, term, term])

        sql += " ORDER BY e.id ASC"
        rows = conn.execute(sql, params).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def create_equipment(farmer_id, name, category, price, unit, description, image):
    """Create a new equipment listing owned by a real farmer."""
    farmer = get_farmer_by_id(farmer_id)
    if not farmer:
        raise ValueError("Farmer account not found.")

    now = datetime.utcnow().isoformat(timespec="seconds")
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO equipments
                (farmer_id, name, category, price, unit, description, availability, image, location, lat, lng, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'Available', ?, ?, ?, ?, ?)
            """,
            (
                farmer["id"],
                name.strip(),
                category.strip(),
                int(price),
                unit.strip() or "hour",
                description.strip(),
                image.strip(),
                farmer["village"],
                farmer["lat"],
                farmer["lng"],
                now,
            ),
        )
        conn.commit()
        row = conn.execute(
            """
            SELECT e.*, f.name AS farmer_name, f.phone AS farmer_phone,
                   f.whatsapp_number AS farmer_whatsapp, f.village AS farmer_village,
                   f.crops AS farmer_crops, f.verified AS farmer_verified
            FROM equipments e
            JOIN farmers f ON f.id = e.farmer_id
            WHERE e.id = ?
            """,
            (cur.lastrowid,),
        ).fetchone()
        return dict(row)
    finally:
        conn.close()


def toggle_equipment_availability(equipment_id, farmer_id):
    """Toggle equipment availability between Available and Booked for its owner."""
    conn = get_connection()
    try:
        eq = conn.execute(
            "SELECT * FROM equipments WHERE id = ? AND farmer_id = ?",
            (int(equipment_id), int(farmer_id)),
        ).fetchone()
        if not eq:
            return None
        new_status = "Booked" if eq["availability"] == "Available" else "Available"
        conn.execute(
            "UPDATE equipments SET availability = ? WHERE id = ?",
            (new_status, int(equipment_id)),
        )
        conn.commit()
        return new_status
    finally:
        conn.close()


def create_booking(equipment_id, customer_name, customer_phone, booking_date, booking_time, duration_hours=1, pickup_location=""):
    """Insert a booking into SQLite and return booking + owner farmer details."""
    conn = get_connection()
    try:
        eq = conn.execute(
            """
            SELECT e.*, f.name AS farmer_name, f.phone AS farmer_phone,
                   f.whatsapp_number AS farmer_whatsapp, f.village AS farmer_village
            FROM equipments e
            JOIN farmers f ON f.id = e.farmer_id
            WHERE e.id = ?
            """,
            (int(equipment_id),),
        ).fetchone()
        if not eq:
            return None, "Equipment not found."
        if eq["availability"] == "Booked":
            return None, "Equipment is currently booked!"

        hours = max(1, int(duration_hours or 1))
        total_price = int(eq["price"]) * hours
        now = datetime.utcnow().isoformat(timespec="seconds")

        cur = conn.execute(
            """
            INSERT INTO bookings
                (equipment_id, farmer_owner_id, customer_name, customer_phone, booking_date, booking_time, duration_hours, total_price, pickup_location, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)
            """,
            (
                eq["id"],
                eq["farmer_id"],
                customer_name.strip(),
                customer_phone.strip(),
                booking_date.strip(),
                booking_time.strip(),
                hours,
                total_price,
                (pickup_location or eq["location"]).strip(),
                now,
            ),
        )
        conn.execute("UPDATE equipments SET availability = 'Booked' WHERE id = ?", (eq["id"],))
        conn.commit()

        booking = dict(
            conn.execute(
                """
                SELECT b.*, e.name AS equipment_name, e.category AS equipment_category,
                       e.unit AS equipment_unit, e.price AS equipment_price,
                       f.name AS owner_name, f.phone AS owner_phone,
                       f.whatsapp_number AS owner_whatsapp, f.village AS owner_village,
                       f.crops AS owner_crops, f.experience_years AS owner_experience
                FROM bookings b
                JOIN equipments e ON e.id = b.equipment_id
                JOIN farmers f ON f.id = b.farmer_owner_id
                WHERE b.id = ?
                """,
                (cur.lastrowid,),
            ).fetchone()
        )
        return booking, None
    finally:
        conn.close()


def list_bookings_for_farmer(farmer_id):
    """Return both incoming bookings (for farmer's equipment) and outgoing bookings made by the farmer."""
    farmer = get_farmer_by_id(farmer_id)
    if not farmer:
        return [], []

    conn = get_connection()
    try:
        incoming = conn.execute(
            """
            SELECT b.*, e.name AS equipment_name, e.category AS equipment_category, e.unit AS equipment_unit
            FROM bookings b
            JOIN equipments e ON e.id = b.equipment_id
            WHERE b.farmer_owner_id = ?
            ORDER BY b.id DESC
            """,
            (int(farmer_id),),
        ).fetchall()

        outgoing = conn.execute(
            """
            SELECT b.*, e.name AS equipment_name, e.category AS equipment_category,
                   f.name AS owner_name, f.phone AS owner_phone, f.whatsapp_number AS owner_whatsapp
            FROM bookings b
            JOIN equipments e ON e.id = b.equipment_id
            JOIN farmers f ON f.id = b.farmer_owner_id
            WHERE LOWER(b.customer_name) = LOWER(?)
               OR b.customer_phone LIKE ?
            ORDER BY b.id DESC
            """,
            (farmer["name"], f"%{farmer['phone_digits']}%"),
        ).fetchall()

        return [dict(r) for r in incoming], [dict(r) for r in outgoing]
    finally:
        conn.close()


def list_all_bookings():
    """Return recent bookings across the platform."""
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT b.*, e.name AS equipment_name, e.category AS equipment_category,
                   f.name AS owner_name, f.phone AS owner_phone
            FROM bookings b
            JOIN equipments e ON e.id = b.equipment_id
            JOIN farmers f ON f.id = b.farmer_owner_id
            ORDER BY b.id DESC
            """
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


def update_booking_status(booking_id, farmer_id, new_status):
    """Allow the owning farmer to update a booking's status and free the equipment when completed/cancelled."""
    valid = {"Pending", "Confirmed", "Completed", "Cancelled"}
    if new_status not in valid:
        return None, "Invalid booking status."

    conn = get_connection()
    try:
        booking = conn.execute(
            "SELECT * FROM bookings WHERE id = ? AND farmer_owner_id = ?",
            (int(booking_id), int(farmer_id)),
        ).fetchone()
        if not booking:
            return None, "Booking not found for this farmer."

        conn.execute(
            "UPDATE bookings SET status = ? WHERE id = ?",
            (new_status, int(booking_id)),
        )
        if new_status in ("Completed", "Cancelled"):
            conn.execute(
                "UPDATE equipments SET availability = 'Available' WHERE id = ?",
                (booking["equipment_id"],),
            )
        conn.commit()
        return dict(conn.execute("SELECT * FROM bookings WHERE id = ?", (int(booking_id),)).fetchone()), None
    finally:
        conn.close()
