// Hospital Dashboard Handler

let socket;
let currentHospital;
let donorsMap;
let mapMarkers = [];
let allDonors = [];
let isMapView = false;

document.addEventListener('DOMContentLoaded', () => {
    // Check authentication - only redirect if no token at all
    const token = localStorage.getItem('token');
    
    if (!token) {
        console.warn('No token found - redirecting to login');
        window.location.href = '/login.html';
        return;
    }
    
    // Trust the token and let server validate on API calls
    console.log('Token found, loading hospital dashboard...');
    
    currentHospital = JSON.parse(localStorage.getItem('user'));
    
    socket = io({ auth: { token } });
    socket.emit('join-dashboard', 'hospital');
    
    setupSocketListeners();
    loadDashboardData();
    setupNavigation();
    setupFormHandlers();
});

function setupSocketListeners() {
    // Donor availability changed
    socket.on('donor-availability-changed', (data) => {
        console.log('Donor availability changed:', data);
        if (data.location.city === currentHospital.address.city) {
            showNotification('Donor Available', `A ${data.bloodGroup} donor is now available`, 'success');
            loadAvailableDonors();
        }
    });
    
    // Blood request updates
    socket.on('blood-request-updated', (data) => {
        console.log('Blood request updated:', data);
        loadAllRequests();
        loadDashboardData();
        showNotification('Request Updated', 'A blood request has been updated', 'info');
    });
    
    // New blood request created
    socket.on('new-blood-request', (data) => {
        console.log('New blood request:', data);
        loadAllRequests();
        loadDashboardData();
    });
    
    // Blood bank inventory updated
    socket.on('inventory-updated', (data) => {
        console.log('Inventory updated:', data);
        loadBloodBanks(); // Reload blood banks immediately
        showNotification('Inventory Updated', `Blood inventory has been updated for ${data.bloodGroup}`, 'info');
    });
    
    // Low inventory alert
    socket.on('low-inventory-alert', (data) => {
        console.log('Low inventory alert:', data);
        loadBloodBanks(); // Reload to show updated inventory
    });
    
    // Hospital profile updated
    socket.on('hospital-updated', (data) => {
        console.log('Hospital updated:', data);
        if (data.hospitalId === currentHospital._id) {
            loadDashboardData();
            showNotification('Profile Updated', 'Your profile has been updated', 'success');
        }
    });
    
    // Donor registered or updated
    socket.on('donor-updated', (data) => {
        console.log('Donor updated:', data);
        loadAvailableDonors();
    });
    
    // Donation recorded
    socket.on('donation-recorded', (data) => {
        console.log('Donation recorded:', data);
        loadAvailableDonors();
        loadDashboardData();
    });
}

function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.content-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            navLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            link.classList.add('active');
            
            const sectionId = link.dataset.section + '-section';
            document.getElementById(sectionId).classList.add('active');
            loadSectionData(link.dataset.section);
        });
    });
}

function loadSectionData(section) {
    switch(section) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'profile':
            loadProfileData();
            break;
        case 'requests':
            loadAllRequests();
            break;
        case 'donors':
            loadAvailableDonors();
            break;
        case 'blood-banks':
            loadBloodBanks();
            break;
        case 'statistics':
            loadStatistics();
            break;
    }
}

async function loadDashboardData() {
    try {
        const token = localStorage.getItem('token');
        
        const [profileRes, statsRes, requestsRes] = await Promise.all([
            fetch('/api/hospitals/profile', { headers: { 'Authorization': `Bearer ${token}` } }),
            fetch('/api/hospitals/statistics', { headers: { 'Authorization': `Bearer ${token}` } }),
            fetch('/api/hospitals/blood-requests?status=Open', { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        
        // Check for authentication errors
        if (profileRes.status === 401 || statsRes.status === 401 || requestsRes.status === 401) {
            console.warn('Auth error loading data - token may be invalid');
            return;
        }
        
        // Check for authorization errors (wrong account type)
        if (profileRes.status === 403 || statsRes.status === 403 || requestsRes.status === 403) {
            console.error('403 Forbidden - wrong account type');
            const userType = localStorage.getItem('userType');
            const mainContent = document.querySelector('.main-content') || document.body;
            mainContent.innerHTML = `
                <div style="text-align:center; padding:50px; background:white; border-radius:10px; margin:20px;">
                    <h2>❌ Wrong Dashboard</h2>
                    <p style="font-size:18px; margin:20px 0;">You're logged in as <strong>${userType || 'unknown'}</strong>, but this is the Hospital Dashboard.</p>
                    <p style="margin:20px 0;">Please go to your correct dashboard:</p>
                    <div style="display:flex; gap:15px; justify-content:center; margin-top:30px; flex-wrap:wrap;">
                        ${userType === 'admin' ? '<a href="/admin-dashboard.html" style="padding:12px 24px; background:#007bff; color:white; text-decoration:none; border-radius:5px;">Go to Admin Dashboard</a>' : ''}
                        ${userType === 'donor' ? '<a href="/donor-dashboard.html" style="padding:12px 24px; background:#28a745; color:white; text-decoration:none; border-radius:5px;">Go to Donor Dashboard</a>' : ''}
                        ${userType === 'bloodbank' ? '<a href="/bloodbank-dashboard.html" style="padding:12px 24px; background:#dc3545; color:white; text-decoration:none; border-radius:5px;">Go to Blood Bank Dashboard</a>' : ''}
                        <button onclick="localStorage.clear(); window.location.href='/login.html'" style="padding:12px 24px; background:#6c757d; color:white; border:none; border-radius:5px; cursor:pointer;">Logout & Login as Hospital</button>
                    </div>
                </div>
            `;
            return;
        }
        
        const profileData = await profileRes.json();
        const statsData = await statsRes.json();
        const requestsData = await requestsRes.json();
        
        console.log('Profile data:', profileData);
        console.log('Stats data:', statsData);
        console.log('Requests data:', requestsData);
        
        if (profileData.success && profileData.hospital) {
            currentHospital = profileData.hospital;
            const hospitalNameElement = document.getElementById('hospitalName');
            if (hospitalNameElement) {
                hospitalNameElement.textContent = currentHospital.hospitalName || 'Hospital';
                console.log('Hospital name set to:', currentHospital.hospitalName);
            } else {
                console.error('hospitalName element not found!');
            }
        }
        
        if (statsData.success && statsData.statistics) {
            const stats = statsData.statistics;
            document.getElementById('openRequests').textContent = stats.openRequests || 0;
            document.getElementById('fulfilledRequests').textContent = stats.fulfilledRequests || 0;
            document.getElementById('totalUnitsReceived').textContent = stats.totalUnitsReceived || 0;
            document.getElementById('partnerBloodBanks').textContent = stats.partnerBloodBanks || 0;
            console.log('Stats updated:', stats);
        }
        
        if (requestsData.success && requestsData.requests) {
            displayRecentRequests(requestsData.requests.slice(0, 5));
        }
        
        displayCurrentRequirements();
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showNotification('Error', 'Failed to load dashboard data', 'error');
    }
}

function displayCurrentRequirements() {
    const requirementsDiv = document.getElementById('currentRequirements');
    
    if (currentHospital.currentRequirements && currentHospital.currentRequirements.length > 0) {
        const openReqs = currentHospital.currentRequirements.filter(r => r.status === 'Open');
        
        if (openReqs.length > 0) {
            requirementsDiv.innerHTML = openReqs.map(req => `
                <div class="requirement-card">
                    <h3>${req.bloodGroup}</h3>
                    <p><strong>${req.unitsNeeded}</strong> units needed</p>
                    <span class="badge badge-${req.urgency.toLowerCase()}">${req.urgency}</span>
                    <p class="small">Required by: ${formatDateTime(req.requiredBy)}</p>
                </div>
            `).join('');
        } else {
            requirementsDiv.innerHTML = '<p class="text-center">No current requirements</p>';
        }
    } else {
        requirementsDiv.innerHTML = '<p class="text-center">No current requirements</p>';
    }
}

function displayRecentRequests(requests) {
    const tbody = document.getElementById('recentRequestsBody');
    
    if (requests.length > 0) {
        tbody.innerHTML = requests.map(req => `
            <tr>
                <td>${req.requestNumber}</td>
                <td><span class="badge">${req.bloodGroup}</span></td>
                <td>${req.unitsRequired}</td>
                <td><span class="badge badge-${req.urgency.toLowerCase()}">${req.urgency}</span></td>
                <td><span class="badge badge-${req.status.toLowerCase().replace(' ', '-')}">${req.status}</span></td>
                <td>${formatDate(req.requestedAt)}</td>
                <td>
                    <button class="btn btn-sm" onclick="viewRequest('${req._id}')">View</button>
                </td>
            </tr>
        `).join('');
    } else {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No requests yet</td></tr>';
    }
}

function setupFormHandlers() {
    // Profile form
    document.getElementById('profileForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await updateProfile();
    });
    
    // Blood request form
    document.getElementById('bloodRequestForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await createBloodRequest();
    });
}

async function createBloodRequest() {
    try {
        const token = localStorage.getItem('token');
        const formData = {
            bloodGroup: document.getElementById('request_bloodGroup').value,
            unitsRequired: parseInt(document.getElementById('request_unitsRequired').value),
            urgency: document.getElementById('request_urgency').value,
            requiredBy: document.getElementById('request_requiredBy').value,
            purpose: document.getElementById('request_purpose').value,
            patientDetails: {
                name: document.getElementById('patient_name').value,
                age: parseInt(document.getElementById('patient_age').value) || null,
                gender: document.getElementById('patient_gender').value,
                wardNumber: document.getElementById('patient_wardNumber').value,
                condition: document.getElementById('patient_condition').value
            },
            additionalNotes: document.getElementById('request_notes').value
        };
        
        const response = await fetch('/api/hospitals/blood-request', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        const alert = document.getElementById('requestAlert');
        
        if (data.success) {
            alert.className = 'alert alert-success';
            alert.textContent = `Request created successfully! ${data.matchedDonors} matching donors found.`;
            alert.style.display = 'block';
            
            document.getElementById('bloodRequestForm').reset();
            
            setTimeout(() => {
                navigateToSection('requests');
            }, 2000);
        } else {
            alert.className = 'alert alert-error';
            alert.textContent = data.message || 'Failed to create request';
            alert.style.display = 'block';
        }
    } catch (error) {
        console.error('Error creating request:', error);
    }
}

async function loadAllRequests() {
    try {
        const token = localStorage.getItem('token');
        const status = document.getElementById('filterStatus')?.value || '';
        const url = status ? `/api/hospitals/blood-requests?status=${status}` : '/api/hospitals/blood-requests';
        
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        const tbody = document.getElementById('allRequestsBody');
        
        if (data.success && data.requests.length > 0) {
            tbody.innerHTML = data.requests.map(req => `
                <tr>
                    <td>${req.requestNumber}</td>
                    <td><span class="badge">${req.bloodGroup}</span></td>
                    <td>${req.unitsRequired}</td>
                    <td><span class="badge badge-${req.urgency.toLowerCase()}">${req.urgency}</span></td>
                    <td>${req.purpose}</td>
                    <td><span class="badge badge-${req.status.toLowerCase().replace(' ', '-')}">${req.status}</span></td>
                    <td>${formatDate(req.requestedAt)}</td>
                    <td>
                        <button class="btn btn-sm" onclick="viewRequest('${req._id}')">View</button>
                        ${req.status === 'Open' ? `<button class="btn btn-sm btn-danger" onclick="cancelRequest('${req._id}')">Cancel</button>` : ''}
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No requests found</td></tr>';
        }
    } catch (error) {
        console.error('Error loading requests:', error);
    }
}

async function loadAvailableDonors() {
    try {
        const token = localStorage.getItem('token');
        const bloodGroup = document.getElementById('filterBloodGroup')?.value || '';
        const url = bloodGroup ? `/api/hospitals/available-donors?bloodGroup=${encodeURIComponent(bloodGroup)}` : '/api/hospitals/available-donors';
        
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        allDonors = data.success ? data.donors : [];
        displayDonorsList(allDonors);
    } catch (error) {
        console.error('Error loading donors:', error);
        displayDonorsList([]);
    }
}

async function displayDonorsList(donors) {
    const donorsDiv = document.getElementById('donorsList');
    
    // Get hospital coordinates for distance calculation
    const hospitalLat = currentHospital?.address?.latitude;
    const hospitalLng = currentHospital?.address?.longitude;
    
    if (donors.length > 0) {
        // Calculate distances for each donor (with optimized geocoding)
        const donorsWithDistance = await Promise.all(donors.map(async (donor) => {
            let distance = null;
            let lat = donor.address?.latitude;
            let lng = donor.address?.longitude;
            
            // If coordinates not available, try city-based fallback first
            if (!lat || !lng) {
                const city = donor.address?.city;
                if (city && tamilNaduCityCoordinates[city]) {
                    lat = tamilNaduCityCoordinates[city].lat;
                    lng = tamilNaduCityCoordinates[city].lng;
                } else {
                    // Only geocode if city not in our list
                    const address = `${donor.address?.city}, ${donor.address?.state}, India`;
                    const coords = await geocodeAddress(address);
                    if (coords) {
                        lat = coords.lat;
                        lng = coords.lng;
                    }
                }
            }
            
            // Calculate distance if both coordinates available
            if (lat && lng && hospitalLat && hospitalLng) {
                distance = calculateDistance(hospitalLat, hospitalLng, lat, lng);
            }
            
            return { ...donor, distance };
        }));
        
        // Sort by distance (closest first)
        donorsWithDistance.sort((a, b) => {
            if (a.distance === null) return 1;
            if (b.distance === null) return -1;
            return a.distance - b.distance;
        });
        
        donorsDiv.innerHTML = donorsWithDistance.map((donor, index) => `
            <div class="donor-card" style="animation-delay: ${index * 0.1}s;">
                ${donor.distance !== null ? `<div class="distance-badge"><i class="fas fa-map-marker-alt"></i> ${donor.distance.toFixed(1)} km away</div>` : ''}
                <h3><i class="fas fa-user-circle"></i>${donor.fullName}</h3>
                <p><strong><i class="fas fa-tint"></i> Blood Group:</strong> <span class="blood-type">${donor.bloodGroup}</span></p>
                <p><strong><i class="fas fa-map-marked-alt"></i> Location:</strong> ${donor.address?.city || 'N/A'}, ${donor.address?.state || 'N/A'}</p>
                <p><strong><i class="fas fa-phone"></i> Phone:</strong> <a href="tel:${donor.phone || 'N/A'}" style="color: #667eea; text-decoration: none; font-weight: 600;">${donor.phone || 'N/A'}</a></p>
                <p><strong><i class="fas fa-heart"></i> Donations:</strong> ${donor.donationHistory?.length || 0} times</p>
                ${donor.lastDonationDate ? `<small><i class="fas fa-clock"></i> Last Donation: ${formatDate(donor.lastDonationDate)}</small>` : ''}
                <span class="badge badge-success">Available for Donation</span>
            </div>
        `).join('');
    } else {
        donorsDiv.innerHTML = `
            <div class="empty-state-grand">
                <i class="fas fa-users-slash"></i>
                <h3>No Donors Available</h3>
                <p>There are currently no donors matching your criteria.</p>
            </div>
        `;
    }
}

// Toggle between map and list view
function toggleMapView() {
    isMapView = !isMapView;
    const mapView = document.getElementById('donorsMapView');
    const listView = document.getElementById('donorsList');
    const toggleText = document.getElementById('viewToggleText');
    
    if (isMapView) {
        mapView.style.display = 'block';
        listView.style.display = 'none';
        toggleText.textContent = 'List View';
        initializeMap();
        displayDonorsOnMap(allDonors);
    } else {
        mapView.style.display = 'none';
        listView.style.display = 'grid';
        toggleText.textContent = 'Map View';
        displayDonorsList(allDonors);
    }
}

// Initialize the map
function initializeMap() {
    if (!donorsMap) {
        // Default center (India)
        donorsMap = L.map('donorsMap').setView([20.5937, 78.9629], 5);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        }).addTo(donorsMap);
        
        // Add a marker for the hospital
        if (currentHospital?.address?.latitude && currentHospital?.address?.longitude) {
            const hospitalIcon = L.divIcon({
                html: '<i class="fas fa-hospital" style="color: #3498db; font-size: 24px;"></i>',
                className: 'hospital-marker',
                iconSize: [30, 30]
            });
            
            L.marker([currentHospital.address.latitude, currentHospital.address.longitude], { icon: hospitalIcon })
                .addTo(donorsMap)
                .bindPopup(`<b>${currentHospital.hospitalName}</b><br>Your Hospital`);
        }
    }
    
    setTimeout(() => {
        donorsMap.invalidateSize();
    }, 100);
}

// Display donors on map
function displayDonorsOnMap(donors) {
    if (!donorsMap) return;
    
    // Clear existing markers
    mapMarkers.forEach(marker => donorsMap.removeLayer(marker));
    mapMarkers = [];
    
    // Get hospital coordinates for distance calculation
    const hospitalLat = currentHospital?.address?.latitude;
    const hospitalLng = currentHospital?.address?.longitude;
    
    donors.forEach(async (donor) => {
        let lat = donor.address?.latitude;
        let lng = donor.address?.longitude;
        
        // If coordinates not available, geocode the address
        if (!lat || !lng) {
            const address = `${donor.address?.city}, ${donor.address?.state}, India`;
            const coords = await geocodeAddress(address);
            if (coords) {
                lat = coords.lat;
                lng = coords.lng;
            } else {
                // Skip this donor if geocoding fails
                return;
            }
        }
        
        // Calculate distance if hospital has coordinates
        let distanceText = '';
        if (hospitalLat && hospitalLng) {
            const distance = calculateDistance(hospitalLat, hospitalLng, lat, lng);
            distanceText = `<p><strong>Distance:</strong> ${distance.toFixed(1)} km</p>`;
        }
        
        // Color based on blood group
        const colors = {
            'A+': '#e74c3c', 'A-': '#c0392b',
            'B+': '#3498db', 'B-': '#2980b9',
            'AB+': '#9b59b6', 'AB-': '#8e44ad',
            'O+': '#27ae60', 'O-': '#16a085'
        };
        
        const color = colors[donor.bloodGroup] || '#95a5a6';
        
        const donorIcon = L.divIcon({
            html: `<div style="background: ${color}; color: white; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">${donor.bloodGroup}</div>`,
            className: 'donor-marker',
            iconSize: [30, 30]
        });
        
        const marker = L.marker([lat, lng], { icon: donorIcon })
            .addTo(donorsMap)
            .bindPopup(`
                <div class="donor-popup">
                    <h4>${donor.fullName}</h4>
                    <p><strong>Blood Group:</strong> ${donor.bloodGroup}</p>
                    <p><strong>Location:</strong> ${donor.address?.city || 'N/A'}, ${donor.address?.state || 'N/A'}</p>
                    ${distanceText}
                    <p><strong>Phone:</strong> ${donor.contactInfo?.phone || 'N/A'}</p>
                    <p><strong>Donations:</strong> ${donor.donationHistory?.length || 0}</p>
                    <span style="color: green; font-weight: bold;">✓ Available</span>
                </div>
            `);
        
        mapMarkers.push(marker);
    });
    
    // Fit map to show all markers after a short delay
    setTimeout(() => {
        if (mapMarkers.length > 0) {
            const group = L.featureGroup(mapMarkers);
            donorsMap.fitBounds(group.getBounds().pad(0.1));
        }
    }, 500);
}

// Tamil Nadu city coordinates (fallback)
const tamilNaduCityCoordinates = {
    'Chennai': { lat: 13.0827, lng: 80.2707 },
    'Coimbatore': { lat: 11.0168, lng: 76.9558 },
    'Madurai': { lat: 9.9252, lng: 78.1198 },
    'Tiruchirappalli': { lat: 10.7905, lng: 78.7047 },
    'Salem': { lat: 11.6643, lng: 78.1460 },
    'Tirunelveli': { lat: 8.7139, lng: 77.7567 },
    'Erode': { lat: 11.3410, lng: 77.7172 },
    'Vellore': { lat: 12.9165, lng: 79.1325 },
    'Thoothukudi': { lat: 8.7642, lng: 78.1348 },
    'Dindigul': { lat: 10.3673, lng: 77.9803 },
    'Thanjavur': { lat: 10.7870, lng: 79.1378 },
    'Kancheepuram': { lat: 12.8342, lng: 79.7036 },
    'Nagercoil': { lat: 8.1790, lng: 77.4337 },
    'Karur': { lat: 10.9601, lng: 78.0766 },
    'Cuddalore': { lat: 11.7480, lng: 79.7714 }
};

// Geocode address with fallback to city coordinates
async function geocodeAddress(address) {
    // First, try to extract city name and use fallback coordinates
    const cityMatch = address.match(/(Chennai|Coimbatore|Madurai|Tiruchirappalli|Salem|Tirunelveli|Erode|Vellore|Thoothukudi|Dindigul|Thanjavur|Kancheepuram|Nagercoil|Karur|Cuddalore)/i);
    if (cityMatch) {
        const city = cityMatch[0];
        if (tamilNaduCityCoordinates[city]) {
            return tamilNaduCityCoordinates[city];
        }
    }
    
    // Try online geocoding as fallback (with error handling)
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout
        
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'BloodPortalApp/1.0'
            }
        });
        clearTimeout(timeoutId);
        
        const data = await response.json();
        
        if (data && data.length > 0) {
            return {
                lat: parseFloat(data[0].lat),
                lng: parseFloat(data[0].lon)
            };
        }
    } catch (error) {
        // Silently fail and return null
        console.log('Geocoding unavailable, using city coordinates');
    }
    return null;
}

// Calculate distance between two points (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return distance;
}

function toRad(degrees) {
    return degrees * (Math.PI / 180);
}

async function loadBloodBanks() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/hospitals/blood-banks', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        const bloodBanksDiv = document.getElementById('bloodBanksList');
        
        if (data.success && data.bloodBanks.length > 0) {
            bloodBanksDiv.innerHTML = data.bloodBanks.map((bb, index) => `
                <div class="blood-bank-card" style="animation-delay: ${index * 0.1}s;">
                    <h3><i class="fas fa-hospital"></i> ${bb.bloodBankName}</h3>
                    <p><i class="fas fa-map-marker-alt"></i> ${bb.address.street}, ${bb.address.city}</p>
                    <p><i class="fas fa-phone"></i> ${bb.phone}</p>
                    ${bb.emergencyPhone ? `<p><i class="fas fa-phone-alt"></i> Emergency: ${bb.emergencyPhone}</p>` : ''}
                    ${bb.is24x7 ? '<span class="badge badge-success"><i class="fas fa-clock"></i> 24x7 Available</span>' : ''}
                    <div class="inventory-summary">
                        <h4><i class="fas fa-tint"></i> Available Blood Inventory</h4>
                        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(80px, 1fr)); gap: 8px; margin-top: 10px;">
                            ${bb.bloodInventory && bb.bloodInventory.length > 0 ? 
                                bb.bloodInventory.map(inv => `
                                    <div style="text-align: center; padding: 8px; background: ${inv.unitsAvailable < inv.minimumThreshold ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)'}; border-radius: 8px; border: 1px solid ${inv.unitsAvailable < inv.minimumThreshold ? '#ef4444' : '#10b981'};">
                                        <div style="font-weight: bold; color: #667eea; font-size: 14px;">${inv.bloodGroup}</div>
                                        <div style="font-size: 18px; font-weight: 700; color: ${inv.unitsAvailable < inv.minimumThreshold ? '#ef4444' : '#10b981'}; margin: 4px 0;">${inv.unitsAvailable}</div>
                                        <div style="font-size: 10px; color: #6b7280;">units</div>
                                    </div>
                                `).join('') 
                                : '<p style="color: #6b7280; text-align: center; grid-column: 1 / -1;">No inventory data</p>'
                            }
                        </div>
                    </div>
                    <small style="color: #6b7280; display: block; margin-top: 10px; text-align: center;">
                        <i class="fas fa-sync-alt"></i> Last updated: ${new Date().toLocaleTimeString()}
                    </small>
                </div>
            `).join('');
        } else {
            bloodBanksDiv.innerHTML = '<p class="text-center">No blood banks found</p>';
        }
    } catch (error) {
        console.error('Error loading blood banks:', error);
    }
}

async function loadProfileData() {
    if (!currentHospital) return;
    
    document.getElementById('profile_hospitalName').value = currentHospital.hospitalName || '';
    document.getElementById('profile_registrationNumber').value = currentHospital.registrationNumber || '';
    document.getElementById('profile_hospitalType').value = currentHospital.hospitalType || '';
    document.getElementById('profile_phone').value = currentHospital.phone || '';
    document.getElementById('profile_emergencyPhone').value = currentHospital.emergencyPhone || '';
    document.getElementById('profile_email').value = currentHospital.email || '';
    document.getElementById('profile_street').value = currentHospital.address?.street || '';
    document.getElementById('profile_city').value = currentHospital.address?.city || '';
    document.getElementById('profile_state').value = currentHospital.address?.state || '';
    document.getElementById('profile_pincode').value = currentHospital.address?.pincode || '';
    document.getElementById('profile_totalBeds').value = currentHospital.totalBeds || '';
    document.getElementById('profile_contactPersonName').value = currentHospital.contactPerson?.name || '';
    document.getElementById('profile_contactPersonDesignation').value = currentHospital.contactPerson?.designation || '';
    
    // Update location status
    updateLocationStatus();
}

async function updateProfile() {
    try {
        const token = localStorage.getItem('token');
        const formData = {
            hospitalName: document.getElementById('profile_hospitalName').value,
            hospitalType: document.getElementById('profile_hospitalType').value,
            phone: document.getElementById('profile_phone').value,
            emergencyPhone: document.getElementById('profile_emergencyPhone').value,
            address: {
                street: document.getElementById('profile_street').value,
                city: document.getElementById('profile_city').value,
                state: document.getElementById('profile_state').value,
                pincode: document.getElementById('profile_pincode').value
            },
            totalBeds: parseInt(document.getElementById('profile_totalBeds').value) || 0,
            contactPerson: {
                name: document.getElementById('profile_contactPersonName').value,
                designation: document.getElementById('profile_contactPersonDesignation').value
            }
        };
        
        const response = await fetch('/api/hospitals/profile', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        const alert = document.getElementById('profileAlert');
        
        if (data.success) {
            alert.className = 'alert alert-success';
            alert.textContent = 'Profile updated successfully!';
            alert.style.display = 'block';
            localStorage.setItem('user', JSON.stringify(data.hospital));
            currentHospital = data.hospital;
        } else {
            alert.className = 'alert alert-error';
            alert.textContent = data.message || 'Failed to update profile';
            alert.style.display = 'block';
        }
        
        setTimeout(() => alert.style.display = 'none', 3000);
    } catch (error) {
        console.error('Error updating profile:', error);
    }
}

async function loadStatistics() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/hospitals/statistics', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        if (data.success) {
            const stats = data.statistics;
            document.getElementById('stats_totalRequests').textContent = stats.totalRequests;
            document.getElementById('stats_fulfilled').textContent = stats.fulfilledRequests;
            document.getElementById('stats_totalUnits').textContent = stats.totalUnitsReceived;
            const successRate = stats.totalRequests > 0 ? 
                ((stats.fulfilledRequests / stats.totalRequests) * 100).toFixed(1) : 0;
            document.getElementById('stats_successRate').textContent = successRate + '%';
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

function filterRequests() {
    loadAllRequests();
}

function filterDonors() {
    loadAvailableDonors();
}

function viewRequest(requestId) {
    // Implementation for viewing request details
    showNotification('Info', 'Loading request details...', 'info');
}

async function cancelRequest(requestId) {
    if (!confirm('Are you sure you want to cancel this request?')) return;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/hospitals/blood-request/${requestId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                status: 'Cancelled',
                cancellationReason: 'Cancelled by hospital'
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Success', 'Request cancelled successfully', 'success');
            loadAllRequests();
            loadDashboardData();
        }
    } catch (error) {
        console.error('Error cancelling request:', error);
    }
}

function showNotification(title, message, type = 'info') {
    const toast = document.getElementById('notificationToast');
    toast.innerHTML = `<strong>${title}:</strong> ${message}`;
    toast.className = `toast show ${type}`;
    setTimeout(() => toast.classList.remove('show'), 5000);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-IN', { 
        year: 'numeric', month: 'short', day: 'numeric' 
    });
}

function formatDateTime(dateString) {
    return new Date(dateString).toLocaleString('en-IN', { 
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function navigateToSection(section) {
    document.querySelector(`[data-section="${section}"]`).click();
}

// Geocode hospital location
async function geocodeHospitalLocation() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/hospitals/geocode', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Success', 'Location updated successfully! Map will now show accurate distances.', 'success');
            currentHospital.address.latitude = data.coordinates.lat;
            currentHospital.address.longitude = data.coordinates.lng;
            localStorage.setItem('user', JSON.stringify(currentHospital));
            updateLocationStatus();
            loadAvailableDonors(); // Reload donors with accurate distances
        } else {
            showNotification('Error', data.message || 'Could not geocode address', 'error');
        }
    } catch (error) {
        console.error('Error geocoding location:', error);
        showNotification('Error', 'Failed to update location', 'error');
    }
}

// Update location status display
function updateLocationStatus() {
    const locationText = document.getElementById('locationText');
    if (currentHospital?.address?.latitude && currentHospital?.address?.longitude) {
        locationText.innerHTML = `<span style="color: green;">✓ Map coordinates available (${currentHospital.address.latitude.toFixed(4)}, ${currentHospital.address.longitude.toFixed(4)})</span>`;
    } else {
        locationText.innerHTML = `<span style="color: orange;">⚠ Map coordinates not set - distances will be approximate</span>`;
    }
}

function logout() {
    localStorage.clear();
    window.location.href = '/login';
}
