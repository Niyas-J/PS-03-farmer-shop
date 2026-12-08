"""
AgriRent Flask Backend
======================
A REST API for the AgriRent farm equipment rental platform.

Setup:
    pip install flask flask-cors flask-sqlalchemy

Run:
    python app.py
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, timedelta
from functools import wraps
import uuid
import os

# Initialize Flask app
app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'sqlite:///agrirent.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')

db = SQLAlchemy(app)

# =============================================================================
# Database Models
# =============================================================================

class Equipment(db.Model):
    """Model for farm equipment available for rent."""
    __tablename__ = 'equipment'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(200), nullable=False)
    category = db.Column(db.String(50), nullable=False)
    price_per_hour = db.Column(db.Float, nullable=False)
    price_per_day = db.Column(db.Float, nullable=False)
    rating = db.Column(db.Float, default=0.0)
    reviews_count = db.Column(db.Integer, default=0)
    location = db.Column(db.String(200), nullable=False)
    available = db.Column(db.Boolean, default=True)
    image_url = db.Column(db.String(500))
    features = db.Column(db.JSON, default=list)
    owner_id = db.Column(db.String(36), db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    bookings = db.relationship('Booking', backref='equipment', lazy='dynamic')
    
    def to_dict(self):
        owner = self.owner
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'pricePerHour': self.price_per_hour,
            'pricePerDay': self.price_per_day,
            'rating': self.rating,
            'reviews': self.reviews_count,
            'location': self.location,
            'available': self.available,
            'image': self.image_url,
            'features': self.features or [],
            'ownerId': self.owner_id,
            'ownerName': owner.name if owner else 'Local Farmer',
            'ownerPhone': owner.phone if owner else '',
            'ownerWhatsapp': owner.whatsapp_number if owner else '',
            'ownerLocation': owner.village if owner else self.location,
            'ownerCrops': owner.crops if owner else '',
            'ownerVerified': bool(owner.verified) if owner else False,
        }


class User(db.Model):
    """Model for platform users (farmers and equipment owners)."""
    __tablename__ = 'users'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(20))
    whatsapp_number = db.Column(db.String(20))
    village = db.Column(db.String(200), default='Dakshina Kannada')
    crops = db.Column(db.String(200), default='Arecanut, Paddy')
    verified = db.Column(db.Boolean, default=True)
    role = db.Column(db.String(20), default='farmer')  # 'farmer' or 'owner'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    equipment = db.relationship('Equipment', backref='owner', lazy='dynamic')
    bookings = db.relationship('Booking', backref='user', lazy='dynamic')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone,
            'whatsappNumber': self.whatsapp_number,
            'village': self.village,
            'crops': self.crops,
            'verified': self.verified,
            'role': self.role,
            'equipmentCount': self.equipment.count(),
        }


class Booking(db.Model):
    """Model for equipment bookings/rentals."""
    __tablename__ = 'bookings'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    equipment_id = db.Column(db.String(36), db.ForeignKey('equipment.id'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    booking_date = db.Column(db.Date, nullable=False)
    start_time = db.Column(db.String(10), nullable=False)
    duration_hours = db.Column(db.Integer, nullable=False)
    pickup_location = db.Column(db.String(200))
    total_price = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='pending')  # pending, confirmed, completed, cancelled
    customer_name = db.Column(db.String(100), nullable=False)
    customer_phone = db.Column(db.String(20), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        eq = Equipment.query.get(self.equipment_id)
        owner = eq.owner if eq else None
        return {
            'id': self.id,
            'equipmentId': self.equipment_id,
            'equipmentName': eq.name if eq else 'Unknown',
            'equipmentImage': eq.image_url if eq else '',
            'ownerName': owner.name if owner else 'Local Farmer',
            'ownerPhone': owner.phone if owner else '',
            'customerName': self.customer_name,
            'customerPhone': self.customer_phone,
            'date': self.booking_date.isoformat(),
            'startTime': self.start_time,
            'duration': self.duration_hours,
            'status': self.status,
            'totalPrice': self.total_price,
            'location': self.pickup_location,
        }


# =============================================================================
# API Routes - Farmers
# =============================================================================

@app.route('/api/farmers', methods=['GET'])
def get_farmers():
    """Return all registered real farmers."""
    farmers = User.query.order_by(User.created_at.asc()).all()
    return jsonify([f.to_dict() for f in farmers])


@app.route('/api/farmers', methods=['POST'])
def create_farmer():
    """Register a new farmer in the database."""
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    phone = (data.get('phone') or '').strip()
    village = (data.get('village') or 'Dakshina Kannada').strip()
    crops = (data.get('crops') or 'Arecanut, Paddy').strip()
    if not name or not phone:
        return jsonify({'error': 'Name and phone are required'}), 400

    digits = ''.join(ch for ch in phone if ch.isdigit())[-10:]
    if len(digits) != 10:
        return jsonify({'error': 'Valid 10-digit phone number is required'}), 400

    email = data.get('email') or f'{digits}@farmers.agrirent.in'
    existing = User.query.filter(db.or_(User.phone.ilike(f'%{digits}%'), User.email == email)).first()
    if existing:
        return jsonify(existing.to_dict()), 200

    farmer = User(
        name=name,
        email=email,
        phone=f'+91 {digits[:5]} {digits[5:]}',
        whatsapp_number=f'91{digits}',
        village=village,
        crops=crops,
        verified=True,
        role='owner',
    )
    db.session.add(farmer)
    db.session.commit()
    return jsonify(farmer.to_dict()), 201


# =============================================================================
# API Routes - Equipment
# =============================================================================

@app.route('/api/equipment', methods=['GET'])
def get_equipment():
    """
    Get all available equipment with optional filtering.
    
    Query Parameters:
        - category: Filter by equipment category (e.g., 'tractor', 'harvester')
        - search: Search by name or location
        - available: Filter by availability (true/false)
        - min_price: Minimum hourly price
        - max_price: Maximum hourly price
    
    Returns:
        JSON array of equipment objects
    """
    query = Equipment.query
    
    # Apply filters
    category = request.args.get('category')
    if category and category != 'all':
        query = query.filter(Equipment.category == category)
    
    search = request.args.get('search')
    if search:
        search_term = f'%{search}%'
        query = query.filter(
            db.or_(
                Equipment.name.ilike(search_term),
                Equipment.location.ilike(search_term)
            )
        )
    
    available = request.args.get('available')
    if available:
        query = query.filter(Equipment.available == (available.lower() == 'true'))
    
    min_price = request.args.get('min_price', type=float)
    if min_price:
        query = query.filter(Equipment.price_per_hour >= min_price)
    
    max_price = request.args.get('max_price', type=float)
    if max_price:
        query = query.filter(Equipment.price_per_hour <= max_price)
    
    equipment = query.order_by(Equipment.rating.desc()).all()
    return jsonify([eq.to_dict() for eq in equipment])


@app.route('/api/equipment/<equipment_id>', methods=['GET'])
def get_equipment_by_id(equipment_id):
    """Get a single equipment item by ID."""
    equipment = Equipment.query.get_or_404(equipment_id)
    return jsonify(equipment.to_dict())


@app.route('/api/equipment', methods=['POST'])
def create_equipment():
    """
    Create a new equipment listing.
    
    Request Body:
        {
            "name": "John Deere 6M Tractor",
            "category": "tractor",
            "pricePerHour": 75,
            "pricePerDay": 450,
            "location": "Greenfield Farm, Iowa",
            "image": "https://...",
            "features": ["140 HP", "4WD", "GPS Ready"]
        }
    """
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    required_fields = ['name', 'category', 'pricePerHour', 'pricePerDay', 'location']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'Missing required field: {field}'}), 400
    
    equipment = Equipment(
        name=data['name'],
        category=data['category'],
        price_per_hour=data['pricePerHour'],
        price_per_day=data['pricePerDay'],
        location=data['location'],
        image_url=data.get('image', ''),
        features=data.get('features', []),
        available=data.get('available', True),
    )
    
    db.session.add(equipment)
    db.session.commit()
    
    return jsonify(equipment.to_dict()), 201


@app.route('/api/equipment/<equipment_id>', methods=['PUT'])
def update_equipment(equipment_id):
    """Update an existing equipment listing."""
    equipment = Equipment.query.get_or_404(equipment_id)
    data = request.get_json()
    
    if 'name' in data:
        equipment.name = data['name']
    if 'category' in data:
        equipment.category = data['category']
    if 'pricePerHour' in data:
        equipment.price_per_hour = data['pricePerHour']
    if 'pricePerDay' in data:
        equipment.price_per_day = data['pricePerDay']
    if 'location' in data:
        equipment.location = data['location']
    if 'image' in data:
        equipment.image_url = data['image']
    if 'features' in data:
        equipment.features = data['features']
    if 'available' in data:
        equipment.available = data['available']
    
    db.session.commit()
    return jsonify(equipment.to_dict())


@app.route('/api/equipment/<equipment_id>', methods=['DELETE'])
def delete_equipment(equipment_id):
    """Delete an equipment listing."""
    equipment = Equipment.query.get_or_404(equipment_id)
    db.session.delete(equipment)
    db.session.commit()
    return jsonify({'message': 'Equipment deleted successfully'})


# =============================================================================
# API Routes - Bookings
# =============================================================================

@app.route('/api/bookings', methods=['GET'])
def get_bookings():
    """
    Get all bookings with optional filtering.
    
    Query Parameters:
        - status: Filter by booking status
        - equipment_id: Filter by equipment
        - from_date: Filter bookings from this date
        - to_date: Filter bookings until this date
    """
    query = Booking.query
    
    status = request.args.get('status')
    if status:
        query = query.filter(Booking.status == status)
    
    equipment_id = request.args.get('equipment_id')
    if equipment_id:
        query = query.filter(Booking.equipment_id == equipment_id)
    
    from_date = request.args.get('from_date')
    if from_date:
        query = query.filter(Booking.booking_date >= datetime.fromisoformat(from_date).date())
    
    to_date = request.args.get('to_date')
    if to_date:
        query = query.filter(Booking.booking_date <= datetime.fromisoformat(to_date).date())
    
    bookings = query.order_by(Booking.created_at.desc()).all()
    return jsonify([booking.to_dict() for booking in bookings])


@app.route('/api/bookings/<booking_id>', methods=['GET'])
def get_booking_by_id(booking_id):
    """Get a single booking by ID."""
    booking = Booking.query.get_or_404(booking_id)
    return jsonify(booking.to_dict())


@app.route('/api/bookings', methods=['POST'])
def create_booking():
    """
    Create a new booking.
    
    Request Body:
        {
            "equipmentId": "uuid",
            "date": "2026-03-28",
            "startTime": "08:00",
            "duration": 8,
            "name": "John Doe",
            "phone": "+1 555 000 0000",
            "location": "Farm address (optional)",
            "totalPrice": 450
        }
    """
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    required_fields = ['equipmentId', 'date', 'startTime', 'duration', 'name', 'phone', 'totalPrice']
    for field in required_fields:
        if field not in data:
            return jsonify({'error': f'Missing required field: {field}'}), 400
    
    # Check if equipment exists and is available
    equipment = Equipment.query.get(data['equipmentId'])
    if not equipment:
        return jsonify({'error': 'Equipment not found'}), 404
    
    if not equipment.available:
        return jsonify({'error': 'Equipment is not available'}), 400
    
    # Check for booking conflicts
    booking_date = datetime.fromisoformat(data['date']).date()
    existing_booking = Booking.query.filter(
        Booking.equipment_id == data['equipmentId'],
        Booking.booking_date == booking_date,
        Booking.status.in_(['pending', 'confirmed'])
    ).first()
    
    if existing_booking:
        return jsonify({'error': 'Equipment is already booked for this date'}), 409
    
    # Resolve or create a User record so foreign key constraint holds
    user_id = data.get('userId')
    if not user_id or not User.query.get(user_id):
        digits = ''.join(ch for ch in str(data['phone']) if ch.isdigit())[-10:]
        matched_user = User.query.filter(User.phone.ilike(f'%{digits}%')).first() if digits else None
        if matched_user:
            user_id = matched_user.id
        else:
            new_user = User(
                name=data['name'],
                email=f"{digits or uuid.uuid4().hex[:8]}@farmers.agrirent.in",
                phone=data['phone'],
                whatsapp_number=f"91{digits}" if len(digits) == 10 else data['phone'],
                village=data.get('location') or equipment.location,
                role='farmer',
            )
            db.session.add(new_user)
            db.session.flush()
            user_id = new_user.id

    # Create the booking
    booking = Booking(
        equipment_id=data['equipmentId'],
        user_id=user_id,
        booking_date=booking_date,
        start_time=data['startTime'],
        duration_hours=data['duration'],
        pickup_location=data.get('location', equipment.location),
        total_price=data['totalPrice'],
        customer_name=data['name'],
        customer_phone=data['phone'],
        status='confirmed',
    )
    
    db.session.add(booking)
    db.session.commit()
    
    return jsonify(booking.to_dict()), 201


@app.route('/api/bookings/<booking_id>', methods=['PUT'])
def update_booking(booking_id):
    """Update a booking (e.g., change status)."""
    booking = Booking.query.get_or_404(booking_id)
    data = request.get_json()
    
    if 'status' in data:
        valid_statuses = ['pending', 'confirmed', 'completed', 'cancelled']
        if data['status'] not in valid_statuses:
            return jsonify({'error': f'Invalid status. Must be one of: {valid_statuses}'}), 400
        booking.status = data['status']
    
    if 'date' in data:
        booking.booking_date = datetime.fromisoformat(data['date']).date()
    if 'startTime' in data:
        booking.start_time = data['startTime']
    if 'duration' in data:
        booking.duration_hours = data['duration']
    if 'location' in data:
        booking.pickup_location = data['location']
    
    db.session.commit()
    return jsonify(booking.to_dict())


@app.route('/api/bookings/<booking_id>/cancel', methods=['POST'])
def cancel_booking(booking_id):
    """Cancel a booking."""
    booking = Booking.query.get_or_404(booking_id)
    
    if booking.status in ['completed', 'cancelled']:
        return jsonify({'error': f'Cannot cancel a {booking.status} booking'}), 400
    
    booking.status = 'cancelled'
    db.session.commit()
    
    return jsonify(booking.to_dict())


# =============================================================================
# API Routes - Dashboard & Analytics
# =============================================================================

@app.route('/api/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    """
    Get dashboard statistics.
    
    Returns:
        {
            "totalBookings": 125,
            "activeRentals": 8,
            "totalRevenue": 45600,
            "equipmentCount": 24,
            "recentBookings": [...],
            "revenueByMonth": [...]
        }
    """
    # Total bookings
    total_bookings = Booking.query.count()
    
    # Active rentals (confirmed bookings for today or future)
    today = datetime.utcnow().date()
    active_rentals = Booking.query.filter(
        Booking.status == 'confirmed',
        Booking.booking_date >= today
    ).count()
    
    # Total revenue (from completed and confirmed bookings)
    revenue_result = db.session.query(db.func.sum(Booking.total_price)).filter(
        Booking.status.in_(['confirmed', 'completed'])
    ).scalar()
    total_revenue = float(revenue_result) if revenue_result else 0.0
    
    # Equipment count
    equipment_count = Equipment.query.count()
    
    # Recent bookings
    recent_bookings = Booking.query.order_by(
        Booking.created_at.desc()
    ).limit(5).all()
    
    # Revenue by month (last 6 months)
    six_months_ago = datetime.utcnow() - timedelta(days=180)
    revenue_by_month = db.session.query(
        db.func.strftime('%Y-%m', Booking.booking_date).label('month'),
        db.func.sum(Booking.total_price).label('revenue')
    ).filter(
        Booking.booking_date >= six_months_ago.date(),
        Booking.status.in_(['confirmed', 'completed'])
    ).group_by('month').order_by('month').all()
    
    return jsonify({
        'totalBookings': total_bookings,
        'activeRentals': active_rentals,
        'totalRevenue': total_revenue,
        'equipmentCount': equipment_count,
        'recentBookings': [b.to_dict() for b in recent_bookings],
        'revenueByMonth': [
            {'month': r[0], 'revenue': float(r[1]) if r[1] else 0}
            for r in revenue_by_month
        ],
    })


@app.route('/api/dashboard/availability', methods=['GET'])
def get_availability():
    """
    Get equipment availability for a specific date range.
    
    Query Parameters:
        - equipment_id: Equipment to check
        - from_date: Start of date range
        - to_date: End of date range
    """
    equipment_id = request.args.get('equipment_id')
    from_date = request.args.get('from_date')
    to_date = request.args.get('to_date')
    
    if not all([equipment_id, from_date, to_date]):
        return jsonify({'error': 'Missing required parameters'}), 400
    
    # Get existing bookings for this equipment in the date range
    bookings = Booking.query.filter(
        Booking.equipment_id == equipment_id,
        Booking.booking_date >= datetime.fromisoformat(from_date).date(),
        Booking.booking_date <= datetime.fromisoformat(to_date).date(),
        Booking.status.in_(['pending', 'confirmed'])
    ).all()
    
    booked_dates = [b.booking_date.isoformat() for b in bookings]
    
    return jsonify({
        'equipmentId': equipment_id,
        'fromDate': from_date,
        'toDate': to_date,
        'bookedDates': booked_dates,
    })


# =============================================================================
# Error Handlers
# =============================================================================

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Resource not found'}), 404


@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    return jsonify({'error': 'Internal server error'}), 500


# =============================================================================
# Database Initialization & Sample Data
# =============================================================================

def init_db():
    """Initialize the database with sample data."""
    db.create_all()
    
    # Check if data already exists
    if User.query.first() and Equipment.query.first():
        return

    real_farmers = [
        User(
            id="farmer-haneef",
            name="Haneef SM",
            email="9164401710@farmers.agrirent.in",
            phone="+91 91644 01710",
            whatsapp_number="919164401710",
            village="Sullia, Dakshina Kannada",
            crops="Arecanut, Coconut, Rubber",
            verified=True,
            role="owner",
        ),
        User(
            id="farmer-basheer",
            name="Basheer",
            email="9847007243@farmers.agrirent.in",
            phone="+91 98470 07243",
            whatsapp_number="919847007243",
            village="Uppala, Kasaragod Border",
            crops="Coconut, Paddy, Banana",
            verified=True,
            role="owner",
        ),
        User(
            id="farmer-visvanath",
            name="VISVANATH RAV",
            email="9448141455@farmers.agrirent.in",
            phone="+91 94481 41455",
            whatsapp_number="919448141455",
            village="Puttur, Dakshina Kannada",
            crops="Arecanut, Black Pepper, Cocoa",
            verified=True,
            role="owner",
        ),
        User(
            id="farmer-rkbhat",
            name="R K Bhat",
            email="8105709858@farmers.agrirent.in",
            phone="+91 81057 09858",
            whatsapp_number="918105709858",
            village="Vittal, Bantwal",
            crops="Arecanut, Cashew, Paddy",
            verified=True,
            role="owner",
        ),
        User(
            id="farmer-hivarnad",
            name="hivarnad adike",
            email="9481023778@farmers.agrirent.in",
            phone="+91 94810 23778",
            whatsapp_number="919481023778",
            village="Hivarnad, Bellare",
            crops="Arecanut (Adike), Pepper, Cardamom",
            verified=True,
            role="owner",
        ),
        User(
            id="farmer-vinkatramana",
            name="vinkatramana",
            email="9483923530@farmers.agrirent.in",
            phone="+91 94839 23530",
            whatsapp_number="919483923530",
            village="Subrahmanya, Kadaba",
            crops="Paddy, Arecanut, Ginger",
            verified=True,
            role="owner",
        ),
    ]
    for farmer in real_farmers:
        db.session.add(farmer)
    db.session.flush()

    sample_equipment = [
        Equipment(
            id="eq-1",
            name="Mahindra 575 DI Tractor",
            category="tractor",
            price_per_hour=600,
            price_per_day=3600,
            rating=4.9,
            reviews_count=42,
            location="Sullia, Dakshina Kannada",
            available=True,
            image_url="/images/tractor.jpg",
            features=["45 HP", "Ploughing & Haulage", "Operator Included"],
            owner_id="farmer-haneef",
        ),
        Equipment(
            id="eq-2",
            name="Agricultural Diesel Water Pump",
            category="sprayer",
            price_per_hour=200,
            price_per_day=1200,
            rating=4.8,
            reviews_count=28,
            location="Sullia, Dakshina Kannada",
            available=True,
            image_url="/images/waterpump.jpg",
            features=["High Flow", "Diesel Engine", "Irrigation Hose"],
            owner_id="farmer-haneef",
        ),
        Equipment(
            id="eq-3",
            name="Mini Farm Transport Vehicle",
            category="tillage",
            price_per_hour=400,
            price_per_day=2400,
            rating=4.8,
            reviews_count=35,
            location="Uppala, Kasaragod Border",
            available=True,
            image_url="/images/minitransport.png",
            features=["1.5 Ton Payload", "Tipping Bed", "Farm Pickup"],
            owner_id="farmer-basheer",
        ),
        Equipment(
            id="eq-4",
            name="Heavy-Duty Rotavator",
            category="tillage",
            price_per_hour=500,
            price_per_day=3000,
            rating=4.7,
            reviews_count=31,
            location="Uppala, Kasaragod Border",
            available=True,
            image_url="/images/rotavator.jpg",
            features=["36 Blades", "Paddy Puddling", "Tractor Mounted"],
            owner_id="farmer-basheer",
        ),
        Equipment(
            id="eq-5",
            name="John Deere Combine Harvester",
            category="harvester",
            price_per_hour=2000,
            price_per_day=12000,
            rating=4.9,
            reviews_count=64,
            location="Puttur, Dakshina Kannada",
            available=True,
            image_url="/images/harvester.jpg",
            features=["Paddy & Grain", "Trained Operator", "High Yield"],
            owner_id="farmer-visvanath",
        ),
        Equipment(
            id="eq-6",
            name="9-Tine Spring Cultivator",
            category="tillage",
            price_per_hour=350,
            price_per_day=2100,
            rating=4.7,
            reviews_count=22,
            location="Puttur, Dakshina Kannada",
            available=True,
            image_url="/images/cultivator.jpg",
            features=["9 Tines", "Soil Aeration", "Inter-Row Weeding"],
            owner_id="farmer-visvanath",
        ),
        Equipment(
            id="eq-7",
            name="Agri-Drone Crop Sprayer",
            category="sprayer",
            price_per_hour=550,
            price_per_day=3200,
            rating=4.9,
            reviews_count=48,
            location="Vittal, Bantwal",
            available=True,
            image_url="/images/drone.jpg",
            features=["10L Tank", "GPS Auto-Flight", "Arecanut & Paddy"],
            owner_id="farmer-rkbhat",
        ),
        Equipment(
            id="eq-8",
            name="Precision Seed Drill Machine",
            category="seeder",
            price_per_hour=450,
            price_per_day=2600,
            rating=4.8,
            reviews_count=26,
            location="Vittal, Bantwal",
            available=True,
            image_url="/images/seed-drill.png",
            features=["Uniform Spacing", "Fertilizer Box", "Low Seed Waste"],
            owner_id="farmer-rkbhat",
        ),
        Equipment(
            id="eq-9",
            name="High-Pressure Arecanut Sprayer",
            category="sprayer",
            price_per_hour=300,
            price_per_day=1800,
            rating=4.9,
            reviews_count=53,
            location="Hivarnad, Bellare",
            available=True,
            image_url="/images/sprayer.jpg",
            features=["High Reach", "Bordeaux Spray", "Motorized Pump"],
            owner_id="farmer-hivarnad",
        ),
        Equipment(
            id="eq-10",
            name="Kubota Power Tiller",
            category="tractor",
            price_per_hour=400,
            price_per_day=2400,
            rating=4.8,
            reviews_count=39,
            location="Hivarnad, Bellare",
            available=True,
            image_url="/images/powertiller.png",
            features=["Compact 14 HP", "Terrace Friendly", "Diesel"],
            owner_id="farmer-hivarnad",
        ),
        Equipment(
            id="eq-11",
            name="Multi-Crop Thresher Machine",
            category="harvester",
            price_per_hour=700,
            price_per_day=4200,
            rating=4.8,
            reviews_count=37,
            location="Subrahmanya, Kadaba",
            available=True,
            image_url="/images/thresher.png",
            features=["Paddy & Maize", "Clean Grain Output", "High Speed"],
            owner_id="farmer-vinkatramana",
        ),
        Equipment(
            id="eq-12",
            name="Swaraj 744 FE Tractor",
            category="tractor",
            price_per_hour=650,
            price_per_day=3900,
            rating=4.9,
            reviews_count=51,
            location="Subrahmanya, Kadaba",
            available=True,
            image_url="/images/tractor.jpg",
            features=["48 HP", "Heavy Tilling", "Trailer Ready"],
            owner_id="farmer-vinkatramana",
        ),
    ]
    for eq in sample_equipment:
        db.session.add(eq)

    today = datetime.utcnow().date()
    sample_bookings = [
        Booking(
            id="bk-1",
            equipment_id="eq-1",
            user_id="farmer-basheer",
            booking_date=today - timedelta(days=2),
            start_time="07:30",
            duration_hours=4,
            pickup_location="Uppala, Kasaragod Border",
            total_price=2400,
            status="completed",
            customer_name="Basheer",
            customer_phone="+91 98470 07243",
        ),
        Booking(
            id="bk-2",
            equipment_id="eq-7",
            user_id="farmer-hivarnad",
            booking_date=today + timedelta(days=1),
            start_time="08:00",
            duration_hours=2,
            pickup_location="Hivarnad, Bellare",
            total_price=1100,
            status="confirmed",
            customer_name="hivarnad adike",
            customer_phone="+91 94810 23778",
        ),
        Booking(
            id="bk-3",
            equipment_id="eq-9",
            user_id="farmer-vinkatramana",
            booking_date=today + timedelta(days=2),
            start_time="09:00",
            duration_hours=3,
            pickup_location="Subrahmanya, Kadaba",
            total_price=900,
            status="confirmed",
            customer_name="vinkatramana",
            customer_phone="+91 94839 23530",
        ),
    ]
    for bk in sample_bookings:
        db.session.add(bk)

    db.session.commit()
    print("Database initialized with 6 real farmers, equipment, and bookings!")


# =============================================================================
# Main Entry Point
# =============================================================================

if __name__ == '__main__':
    with app.app_context():
        init_db()
    
    # Run the development server
    app.run(
        host='0.0.0.0',
        port=int(os.environ.get('PORT', 5000)),
        debug=os.environ.get('FLASK_ENV') == 'development'
    )
