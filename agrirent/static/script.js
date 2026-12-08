// script.js

let map;
let userPos = { lat: 12.6900, lng: 75.2500 }; // Default: Dakshina Kannada / Puttur-Sullia belt
let userMarker = null;
let farmers = Array.isArray(window.INITIAL_FARMERS) ? window.INITIAL_FARMERS : [];
let equipments = Array.isArray(window.INITIAL_EQUIPMENTS) ? window.INITIAL_EQUIPMENTS : [];
let markers = [];
let markerCluster = null;

function initApp() {
    setupMap();
}

document.addEventListener('DOMContentLoaded', () => {
    const dateInput = document.getElementById('bookDate');
    if (dateInput && !dateInput.value) {
        dateInput.value = new Date().toISOString().split('T')[0];
    }
    const timeInput = document.getElementById('bookTime');
    if (timeInput && !timeInput.value) {
        timeInput.value = '08:00';
    }
    loadDatabaseState();
});

async function loadDatabaseState() {
    try {
        const [farmersRes, eqRes] = await Promise.all([
            fetch('/api/farmers'),
            fetch('/api/equipments')
        ]);
        if (farmersRes.ok) farmers = await farmersRes.json();
        if (eqRes.ok) equipments = await eqRes.json();
    } catch (err) {
        console.warn('Using initial server-rendered database state:', err);
    }

    renderFarmerCards(farmers);
    calculateDistances();
    applyFilters();
    setupFilters();

    if (typeof google !== 'undefined' && map) {
        renderMapMarkers();
    }
}

function requestUserLocation() {
    const loader = document.getElementById('mapLoader');
    if (loader) loader.style.display = 'block';

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                userPos = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                };
                calculateDistances();
                applyFilters();
                setupMap();
                if (loader) loader.style.display = 'none';
            },
            () => {
                showLocationError();
                if (loader) loader.style.display = 'none';
            },
            { timeout: 10000, enableHighAccuracy: true }
        );
    } else {
        showLocationError();
        if (loader) loader.style.display = 'none';
    }
}

function showLocationError() {
    const alertEl = document.getElementById('locationAlert');
    if (alertEl) alertEl.style.display = 'block';
}

function setupMap() {
    const loader = document.getElementById('mapLoader');
    if (loader) loader.style.display = 'none';
    if (typeof google === 'undefined') return;

    map = new google.maps.Map(document.getElementById('map'), {
        center: userPos,
        zoom: 10,
        mapTypeId: google.maps.MapTypeId.ROADMAP
    });

    userMarker = new google.maps.Marker({
        position: userPos,
        map: map,
        title: "Your Location",
        icon: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
    });

    if (equipments.length > 0) {
        renderMapMarkers();
    }
}

function calculateDistances() {
    const R = 6371;
    equipments.forEach(eq => {
        const eqLat = Number(eq.lat) || userPos.lat;
        const eqLng = Number(eq.lng) || userPos.lng;
        const dLat = (eqLat - userPos.lat) * Math.PI / 180;
        const dLon = (eqLng - userPos.lng) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(userPos.lat * Math.PI / 180) * Math.cos(eqLat * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        eq.distance = R * c;
    });
    equipments.sort((a, b) => a.distance - b.distance);
}

function renderFarmerCards(items) {
    const container = document.getElementById('farmersList');
    const countEl = document.getElementById('farmerCount');
    if (countEl) countEl.textContent = items.length;
    if (!container) return;

    const selectedFarmerId = document.getElementById('farmerFilter')?.value || 'All';
    container.innerHTML = '';

    items.forEach(f => {
        const isSelected = String(selectedFarmerId) === String(f.id);
        const card = document.createElement('div');
        card.className = `farmer-card ${isSelected ? 'farmer-card-active' : ''}`;
        card.innerHTML = `
            <div class="farmer-card-header">
                <div>
                    <div class="farmer-name">
                        <i class="fa-solid fa-circle-check" style="color: var(--dark-green);"></i>
                        <span>${escapeHtml(f.name)}</span>
                    </div>
                    <div class="farmer-village"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(f.village)}</div>
                </div>
                <span class="farmer-eq-badge">${f.equipment_count} items</span>
            </div>
            <div class="farmer-crops"><i class="fa-solid fa-seedling"></i> ${escapeHtml(f.crops)}</div>
            <div class="farmer-phone"><i class="fa-solid fa-phone"></i> <a href="tel:${escapeHtml(f.phone)}">${escapeHtml(f.phone)}</a></div>
            <div class="farmer-card-actions">
                <button class="btn-secondary" onclick="selectFarmerFilter('${f.id}')">
                    ${isSelected ? 'Showing Items' : 'View Equipment'}
                </button>
                <a class="btn-whatsapp" href="https://wa.me/${encodeURIComponent(f.whatsapp_number)}" target="_blank" rel="noopener">
                    <i class="fa-brands fa-whatsapp"></i> WhatsApp
                </a>
            </div>
        `;
        container.appendChild(card);
    });
}

function selectFarmerFilter(farmerId) {
    const farmerFilter = document.getElementById('farmerFilter');
    const clearBtn = document.getElementById('clearFarmerFilterBtn');
    if (farmerFilter) {
        farmerFilter.value = String(farmerId);
    }
    if (clearBtn) {
        clearBtn.style.display = farmerId === 'All' ? 'none' : 'inline-flex';
    }
    renderFarmerCards(farmers);
    applyFilters();
    if (farmerId !== 'All') {
        document.getElementById('equipments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function renderMapMarkers() {
    if (typeof google === 'undefined' || !map) return;

    if (markerCluster) markerCluster.clearMarkers();
    markers.forEach(m => m.setMap(null));
    markers = [];

    const infoWindow = new google.maps.InfoWindow();

    equipments.forEach(eq => {
        const pos = { lat: Number(eq.lat), lng: Number(eq.lng) };
        const iconColor = eq.availability === 'Available' ? 'green' : 'red';

        const marker = new google.maps.Marker({
            position: pos,
            map: map,
            title: `${eq.name} (${eq.farmer_name})`,
            icon: `https://maps.google.com/mapfiles/ms/icons/${iconColor}-dot.png`
        });

        marker.addListener('click', () => {
            const content = `
                <div class="info-window">
                    <img src="${eq.image}" class="info-img" alt="${escapeHtml(eq.name)}">
                    <h3 style="margin-bottom:5px;">${escapeHtml(eq.name)}</h3>
                    <p style="font-size: 0.9em; margin-bottom:5px;">
                        <b>Farmer:</b> ${escapeHtml(eq.farmer_name)}<br>
                        <b>Phone:</b> ${escapeHtml(eq.farmer_phone)}<br>
                        <b>Price:</b> ₹${eq.price}/${eq.unit || 'hour'}<br>
                        <b>Dist:</b> ${(eq.distance || 0).toFixed(1)} km
                    </p>
                    <p class="card-status ${eq.availability === 'Available' ? 'status-available' : 'status-booked'}">${eq.availability}</p>
                    ${eq.availability === 'Available' ?
                    `<button class="btn-primary" style="padding: 5px 10px; width: 100%; margin-top:5px;" onclick="openModal(${eq.id})">Book Now</button>`
                    : ''}
                </div>
            `;
            infoWindow.setContent(content);
            infoWindow.open(map, marker);
        });

        markers.push(marker);
        eq.marker = marker;
    });

    if (typeof markerClusterer !== 'undefined') {
        markerCluster = new markerClusterer.MarkerClusterer({ map, markers });
    }
}

function renderEquipmentCards(items) {
    const list = document.getElementById('equipmentList');
    if (!list) return;
    list.innerHTML = '';

    if (items.length === 0) {
        list.innerHTML = `<p style="grid-column: 1/-1; text-align:center; padding: 2rem;">No equipment found matching criteria.</p>`;
        return;
    }

    items.forEach(eq => {
        const isAvail = eq.availability === 'Available';
        const distStr = (eq.distance || 0).toFixed(1);
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <img src="${eq.image}" alt="${escapeHtml(eq.name)}" class="card-img" loading="lazy">
            <div class="card-content">
                <div class="card-category">${escapeHtml(eq.category)} • ${distStr} km away</div>
                <h3 class="card-title">${escapeHtml(eq.name)}</h3>
                <p class="card-status ${isAvail ? 'status-available' : 'status-booked'}">${eq.availability}</p>
                <div class="card-desc">${escapeHtml(eq.description)}</div>

                <div class="card-owner-box">
                    <div class="owner-row">
                        <i class="fa-solid fa-user-check" style="color: var(--dark-green);"></i>
                        <strong>${escapeHtml(eq.farmer_name)}</strong>
                        <span class="verified-pill">Verified</span>
                    </div>
                    <div class="owner-meta"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(eq.farmer_village || eq.location)}</div>
                    <div class="owner-meta">
                        <i class="fa-solid fa-phone"></i>
                        <a href="tel:${escapeHtml(eq.farmer_phone)}">${escapeHtml(eq.farmer_phone)}</a>
                    </div>
                </div>

                <div class="card-price">₹${eq.price} / ${escapeHtml(eq.unit || 'hour')}</div>
                <div class="card-actions-row">
                    <button class="btn-primary" style="flex:1;" ${!isAvail ? 'disabled' : ''} onclick="openModal(${eq.id})">
                        ${isAvail ? 'Book Now' : 'Currently Booked'}
                    </button>
                    <a class="btn-whatsapp" href="https://wa.me/${encodeURIComponent(eq.farmer_whatsapp)}" target="_blank" rel="noopener" title="Message ${escapeHtml(eq.farmer_name)} on WhatsApp">
                        <i class="fa-brands fa-whatsapp"></i>
                    </a>
                </div>
            </div>
        `;
        list.appendChild(card);
    });
}

function applyFilters() {
    const query = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
    const cat = document.getElementById('categoryFilter')?.value || 'All';
    const farmerId = document.getElementById('farmerFilter')?.value || 'All';

    const filtered = equipments.filter(eq => {
        const matchesSearch = !query ||
            eq.name.toLowerCase().includes(query) ||
            eq.category.toLowerCase().includes(query) ||
            (eq.farmer_name || '').toLowerCase().includes(query) ||
            (eq.farmer_phone || '').toLowerCase().includes(query) ||
            (eq.farmer_village || '').toLowerCase().includes(query);
        const matchesCat = cat === 'All' || eq.category === cat;
        const matchesFarmer = farmerId === 'All' || String(eq.farmer_id) === String(farmerId);
        return matchesSearch && matchesCat && matchesFarmer;
    });

    renderEquipmentCards(filtered);
}

let filtersInitialized = false;
function setupFilters() {
    if (filtersInitialized) return;
    filtersInitialized = true;

    const searchInput = document.getElementById('searchInput');
    const catFilter = document.getElementById('categoryFilter');
    const farmerFilter = document.getElementById('farmerFilter');

    searchInput?.addEventListener('input', applyFilters);
    catFilter?.addEventListener('change', applyFilters);
    farmerFilter?.addEventListener('change', () => {
        const clearBtn = document.getElementById('clearFarmerFilterBtn');
        if (clearBtn) clearBtn.style.display = farmerFilter.value === 'All' ? 'none' : 'inline-flex';
        renderFarmerCards(farmers);
        applyFilters();
    });
}

function findNearest() {
    if (equipments.length === 0) return;
    const nearest = equipments.find(e => e.availability === 'Available') || equipments[0];
    if (map && nearest.marker) {
        map.setZoom(13);
        map.panTo(nearest.marker.getPosition());
        google.maps.event.trigger(nearest.marker, 'click');
    } else {
        alert(`Nearest available equipment: ${nearest.name} owned by ${nearest.farmer_name} (${nearest.farmer_phone}) - ${(nearest.distance || 0).toFixed(1)} km away.`);
    }
}

function openModal(eqId) {
    const eq = equipments.find(item => Number(item.id) === Number(eqId));
    if (!eq) return;

    document.getElementById('modalEquipmentId').value = eq.id;
    document.getElementById('modalEquipmentName').value = eq.name;
    document.getElementById('modalBasePrice').value = eq.price;
    document.getElementById('modalEquipmentUnit').value = eq.unit || 'hour';
    document.getElementById('modalOwnerWhatsapp').value = eq.farmer_whatsapp;
    document.getElementById('modalTitle').textContent = `Book: ${eq.name}`;
    document.getElementById('modalOwnerInfo').textContent = `Owner Farmer: ${eq.farmer_name} (${eq.farmer_phone}) • ${eq.farmer_village}`;
    document.getElementById('modalUnitLabel').textContent = `${eq.unit || 'hour'}s`;

    updateModalPrice();
    document.getElementById('bookingModal').classList.add('active');
}

function updateModalPrice() {
    const basePrice = Number(document.getElementById('modalBasePrice').value || 0);
    const duration = Math.max(1, Number(document.getElementById('bookDuration').value || 1));
    const unit = document.getElementById('modalEquipmentUnit').value || 'hour';
    document.getElementById('modalPrice').textContent = `Total: ₹${basePrice * duration} (₹${basePrice}/${unit} × ${duration})`;
}

function closeModal() {
    document.getElementById('bookingModal').classList.remove('active');
}

async function submitBooking() {
    const eqId = document.getElementById('modalEquipmentId').value;
    const eqName = document.getElementById('modalEquipmentName').value;
    const customerName = document.getElementById('customerName').value.trim();
    const customerPhone = document.getElementById('customerPhone').value.trim();
    const date = document.getElementById('bookDate').value;
    const time = document.getElementById('bookTime').value;
    const duration = Number(document.getElementById('bookDuration').value || 1);
    const location = document.getElementById('bookLocation').value.trim();

    if (!customerName || !customerPhone || !date || !time) {
        alert("Please fill in your name, phone number, date, and time.");
        return;
    }

    const btn = document.getElementById('confirmBookingBtn');
    btn.disabled = true;

    try {
        const res = await fetch('/book', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                equipment_id: eqId,
                customer_name: customerName,
                customer_phone: customerPhone,
                date: date,
                time: time,
                duration: duration,
                location: location
            })
        });
        const data = await res.json();
        if (!data.success) {
            alert(data.message || 'Could not complete booking.');
            return;
        }

        alert(`Booking #${data.booking.id} saved in database for ${eqName}! Opening WhatsApp to ${data.booking.owner_name} (${data.booking.owner_phone}).`);
        if (data.whatsapp_url) {
            window.open(data.whatsapp_url, '_blank');
        }

        closeModal();
        await loadDatabaseState();
    } catch (err) {
        console.error(err);
        alert("Error saving booking to database.");
    } finally {
        btn.disabled = false;
    }
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
