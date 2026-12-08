import os
import sys
from urllib.parse import quote

from flask import Flask, jsonify, redirect, render_template, request, session, url_for

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

import db as database  # noqa: E402

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "agrirent_super_secret_key")

CATEGORY_IMAGE_MAP = {
    "Tractors": "/static/tractor.jpg",
    "Harvesters": "/static/harvester.jpg",
    "Rotavators": "/static/rotavator.jpg",
    "Sprayers": "/static/sprayer.jpg",
    "Cultivators": "/static/cultivator.jpg",
    "Seed drills": "/static/seed-drill.png",
    "Power tillers": "/static/powertiller.png",
    "Threshers": "/static/thresher.png",
    "Mini transport vehicles": "/static/minitransport.png",
    "Water pumps": "/static/waterpump.jpg",
    "Drone sprayers": "/static/drone.jpg",
}

# Initialize SQLite database on startup
database.init_db()


def current_farmer():
    """Return the logged-in farmer record from SQLite, or None."""
    farmer_id = session.get("farmer_id")
    if not farmer_id:
        return None
    return database.get_farmer_by_id(farmer_id)


@app.route("/")
def index():
    equipments = database.list_equipments(include_owner=False)
    farmers_count = len(database.list_farmers())
    return render_template(
        "index.html",
        farmers_count=farmers_count,
        equipments=equipments,
        active_farmer=current_farmer(),
    )


@app.route("/api/farmers", methods=["GET", "POST"])
def api_farmers():
    if request.method == "POST":
        data = request.get_json(silent=True) or {}
        name = (data.get("name") or "").strip()
        phone = (data.get("phone") or "").strip()
        village = (data.get("village") or "").strip()
        crops = (data.get("crops") or "Arecanut, Paddy").strip()
        if not name or not phone or not village:
            return jsonify({"success": False, "message": "Name, phone, and village are required."}), 400
        try:
            farmer = database.create_farmer(name, phone, village, crops)
            return jsonify({"success": True, "farmer": farmer}), 201
        except ValueError as err:
            return jsonify({"success": False, "message": str(err)}), 400

    # Keep farmer names and phone numbers private until an item is requested/booked
    farmers = database.list_farmers()
    return jsonify({"verifiedFarmersCount": len(farmers)})


@app.route("/api/equipments", methods=["GET", "POST"])
def api_equipments():
    if request.method == "POST":
        farmer = current_farmer()
        data = request.get_json(silent=True) or {}
        farmer_id = farmer["id"] if farmer else data.get("farmer_id")
        if not farmer_id:
            return jsonify({"success": False, "message": "Please login as a farmer first."}), 401

        name = (data.get("name") or "").strip()
        category = (data.get("category") or "Tractors").strip()
        price = data.get("price")
        unit = (data.get("unit") or "hour").strip()
        description = (data.get("description") or "").strip()
        image = CATEGORY_IMAGE_MAP.get(category, "/static/tractor.jpg")

        if not name or not price:
            return jsonify({"success": False, "message": "Equipment name and price are required."}), 400

        try:
            item = database.create_equipment(
                farmer_id=farmer_id,
                name=name,
                category=category,
                price=int(price),
                unit=unit,
                description=description or f"Well-maintained {category.lower()} available for farm rental.",
                image=image,
            )
            return jsonify({"success": True, "equipment": item}), 201
        except (ValueError, TypeError) as err:
            return jsonify({"success": False, "message": str(err)}), 400

    category = request.args.get("category")
    search = request.args.get("search")
    return jsonify(database.list_equipments(category=category, search=search, include_owner=False))


@app.route("/api/equipments/<int:equipment_id>/toggle", methods=["POST"])
def api_toggle_equipment(equipment_id):
    farmer = current_farmer()
    if not farmer:
        return jsonify({"success": False, "message": "Login required."}), 401

    new_status = database.toggle_equipment_availability(equipment_id, farmer["id"])
    if not new_status:
        return jsonify({"success": False, "message": "Equipment not found or unauthorized."}), 404
    return jsonify({"success": True, "availability": new_status})


@app.route("/api/bookings", methods=["GET"])
def api_bookings():
    farmer = current_farmer()
    if farmer:
        incoming, outgoing = database.list_bookings_for_farmer(farmer["id"])
        return jsonify({"incoming": incoming, "outgoing": outgoing})
    return jsonify(database.list_all_bookings())


@app.route("/api/bookings/<int:booking_id>/status", methods=["POST"])
def api_update_booking_status(booking_id):
    farmer = current_farmer()
    if not farmer:
        return jsonify({"success": False, "message": "Login required."}), 401

    data = request.get_json(silent=True) or {}
    new_status = data.get("status")
    updated, err = database.update_booking_status(booking_id, farmer["id"], new_status)
    if err:
        return jsonify({"success": False, "message": err}), 400
    return jsonify({"success": True, "booking": updated})


@app.route("/login", methods=["GET", "POST"])
def login():
    error = None

    if request.method == "POST":
        action = request.form.get("action", "login")
        if action == "register":
            name = (request.form.get("name") or "").strip()
            phone = (request.form.get("phone") or "").strip()
            village = (request.form.get("village") or "").strip()
            crops = (request.form.get("crops") or "Arecanut, Coconut").strip()
            if not name or not phone or not village:
                error = "Please enter your name, 10-digit phone number, and village."
            else:
                try:
                    farmer = database.create_farmer(name, phone, village, crops)
                    session["user"] = farmer["name"]
                    session["farmer_id"] = farmer["id"]
                    session["farmer_phone"] = farmer["phone"]
                    return redirect(url_for("dashboard"))
                except ValueError as err:
                    error = str(err)
        else:
            identifier = (request.form.get("identifier") or request.form.get("username") or "").strip()
            farmer = database.find_farmer_by_identifier(identifier)
            if farmer:
                session["user"] = farmer["name"]
                session["farmer_id"] = farmer["id"]
                session["farmer_phone"] = farmer["phone"]
                return redirect(url_for("dashboard"))
            error = "Farmer account not found. Enter your registered mobile number or farmer name, or register below."

    return render_template("login.html", error=error)


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("index"))


@app.route("/dashboard")
def dashboard():
    farmer = current_farmer()
    if not farmer:
        return redirect(url_for("login"))

    my_equipments = database.list_equipments(farmer_id=farmer["id"], include_owner=True)
    incoming_bookings, outgoing_bookings = database.list_bookings_for_farmer(farmer["id"])
    total_earnings = sum(
        b["total_price"] for b in incoming_bookings if b["status"] in ("Confirmed", "Completed")
    )

    return render_template(
        "dashboard.html",
        farmer=farmer,
        equipments=my_equipments,
        incoming_bookings=incoming_bookings,
        outgoing_bookings=outgoing_bookings,
        total_earnings=total_earnings,
        categories=list(CATEGORY_IMAGE_MAP.keys()),
    )


@app.route("/dashboard/add-equipment", methods=["POST"])
def dashboard_add_equipment():
    farmer = current_farmer()
    if not farmer:
        return redirect(url_for("login"))

    name = (request.form.get("name") or "").strip()
    category = (request.form.get("category") or "Tractors").strip()
    price = request.form.get("price", type=int) or 500
    unit = (request.form.get("unit") or "hour").strip()
    description = (request.form.get("description") or "").strip()
    image = CATEGORY_IMAGE_MAP.get(category, "/static/tractor.jpg")

    if name:
        database.create_equipment(
            farmer_id=farmer["id"],
            name=name,
            category=category,
            price=price,
            unit=unit,
            description=description or f"Well-maintained {category.lower()} from {farmer['name']}.",
            image=image,
        )
    return redirect(url_for("dashboard"))


@app.route("/book", methods=["POST"])
def book():
    data = request.get_json(silent=True) or {}
    equipment_id = data.get("equipment_id")
    booking_date = (data.get("date") or "").strip()
    booking_time = (data.get("time") or "").strip()
    duration = data.get("duration") or 1
    customer_name = (data.get("customer_name") or session.get("user") or "Guest Farmer").strip()
    customer_phone = (data.get("customer_phone") or session.get("farmer_phone") or "Not provided").strip()
    pickup_location = (data.get("location") or "").strip()

    if not equipment_id or not booking_date or not booking_time:
        return jsonify({"success": False, "message": "Equipment, date, and time are required."}), 400

    booking, err = database.create_booking(
        equipment_id=equipment_id,
        customer_name=customer_name,
        customer_phone=customer_phone,
        booking_date=booking_date,
        booking_time=booking_time,
        duration_hours=duration,
        pickup_location=pickup_location,
    )
    if err:
        return jsonify({"success": False, "message": err}), 400

    msg = (
        f"Namaste {booking['owner_name']}! I would like to book your *{booking['equipment_name']}* "
        f"on {booking['booking_date']} at {booking['booking_time']} for {booking['duration_hours']} "
        f"{booking['equipment_unit']}(s) (Total: ₹{booking['total_price']}). "
        f"Booked by {booking['customer_name']} ({booking['customer_phone']})."
    )
    whatsapp_url = f"https://wa.me/{booking['owner_whatsapp']}?text={quote(msg)}"

    return jsonify(
        {
            "success": True,
            "booking": booking,
            "connection": {
                "farmerName": booking["owner_name"],
                "phone": booking["owner_phone"],
                "whatsappNumber": booking["owner_whatsapp"],
                "village": booking["owner_village"],
                "crops": booking["owner_crops"],
                "experienceYears": booking["owner_experience"],
                "verified": True,
                "telUrl": f"tel:{booking['owner_phone']}",
                "whatsappUrl": whatsapp_url,
            },
            "whatsapp_number": booking["owner_whatsapp"],
            "whatsapp_url": whatsapp_url,
        }
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)
