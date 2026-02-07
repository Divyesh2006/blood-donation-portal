// Initialize Socket.IO
const socket = io();

// Global data storage
let allHospitals = [];
let allBloodBanks = [];

// Check authentication - only redirect if no token at all
const token = localStorage.getItem('token');

if (!token) {
    console.warn('No token found - redirecting to login');
    window.location.href = '/login.html';
} else {
    console.log('Token found, loading admin list view...');
}

// Fetch all hospitals
async function loadHospitals() {
    try {
        const response = await fetch('/api/admin/hospitals?limit=100', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            console.warn('Auth error loading hospitals - will retry on next action');
            return;
        }

        const data = await response.json();
        allHospitals = data.hospitals || [];
        renderHospitals(allHospitals);
        populateHospitalFilters();
    } catch (error) {
        console.error('Error loading hospitals:', error);
        document.getElementById('hospitals-list').innerHTML = `
            <div class="empty-state">
                <h3>❌ Error Loading Hospitals</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// Fetch all blood banks
async function loadBloodBanks() {
    try {
        const response = await fetch('/api/admin/blood-banks?limit=100', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.status === 401) {
            console.warn('Auth error loading blood banks - will retry on next action');
            return;
        }

        const data = await response.json();
        allBloodBanks = data.bloodBanks || [];
        renderBloodBanks(allBloodBanks);
        populateBloodBankFilters();
    } catch (error) {
        console.error('Error loading blood banks:', error);
        document.getElementById('bloodbanks-list').innerHTML = `
            <div class="empty-state">
                <h3>❌ Error Loading Blood Banks</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}

// Render hospitals
function renderHospitals(hospitals) {
    const container = document.getElementById('hospitals-list');
    
    if (!hospitals || hospitals.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>🏥 No Hospitals Found</h3>
                <p>No hospitals match your filters.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = hospitals.map(hospital => `
        <div class="list-item" onclick="showHospitalDetails('${hospital._id}')">
            <div class="list-item-info">
                <div class="list-item-name">${hospital.hospitalName}</div>
                <div class="list-item-details">
                    <span class="detail-badge">📍 ${hospital.address.city}</span>
                    <span class="detail-badge">🏛️ ${hospital.hospitalType}</span>
                    <span class="detail-badge">📞 ${hospital.phone}</span>
                    <span class="detail-badge">🛏️ ${hospital.availableBeds}/${hospital.totalBeds} beds</span>
                </div>
            </div>
            <span class="status-badge ${hospital.isActive ? 'status-active' : 'status-inactive'}">
                ${hospital.isActive ? '✅ Active' : '❌ Inactive'}
            </span>
        </div>
    `).join('');
}

// Render blood banks
function renderBloodBanks(bloodBanks) {
    const container = document.getElementById('bloodbanks-list');
    
    if (!bloodBanks || bloodBanks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>🩸 No Blood Banks Found</h3>
                <p>No blood banks match your filters.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = bloodBanks.map(bank => {
        const totalUnits = bank.bloodInventory?.reduce((sum, inv) => sum + inv.unitsAvailable, 0) || 0;
        return `
            <div class="list-item" onclick="showBloodBankDetails('${bank._id}')">
                <div class="list-item-info">
                    <div class="list-item-name">${bank.bloodBankName}</div>
                    <div class="list-item-details">
                        <span class="detail-badge">📍 ${bank.address.city}</span>
                        <span class="detail-badge">🏛️ ${bank.bloodBankType}</span>
                        <span class="detail-badge">📞 ${bank.phone}</span>
                        <span class="detail-badge">🩸 ${totalUnits} units total</span>
                        ${bank.is24x7 ? '<span class="detail-badge">🕐 24x7</span>' : ''}
                    </div>
                </div>
                <span class="status-badge ${bank.isActive ? 'status-active' : 'status-inactive'}">
                    ${bank.isActive ? '✅ Active' : '❌ Inactive'}
                </span>
            </div>
        `;
    }).join('');
}

// Show hospital details modal
async function showHospitalDetails(hospitalId) {
    try {
        const response = await fetch(`/api/admin/hospitals/${hospitalId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        const hospital = data.hospital;

        document.getElementById('hospital-modal-body').innerHTML = `
            <div class="detail-section">
                <h3>🏥 Basic Information</h3>
                <div class="detail-row">
                    <span class="detail-label">Hospital Name:</span>
                    <span class="detail-value">${hospital.hospitalName}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Registration No:</span>
                    <span class="detail-value">${hospital.registrationNumber}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Hospital Type:</span>
                    <span class="detail-value">${hospital.hospitalType}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Status:</span>
                    <span class="detail-value">
                        <span class="status-badge ${hospital.isActive ? 'status-active' : 'status-inactive'}">
                            ${hospital.isActive ? '✅ Active' : '❌ Inactive'}
                        </span>
                    </span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Verified:</span>
                    <span class="detail-value">${hospital.isVerified ? '✅ Yes' : '❌ No'}</span>
                </div>
            </div>

            <div class="detail-section">
                <h3>📍 Address</h3>
                <div class="detail-row">
                    <span class="detail-label">Street:</span>
                    <span class="detail-value">${hospital.address.street}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">City:</span>
                    <span class="detail-value">${hospital.address.city}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">State:</span>
                    <span class="detail-value">${hospital.address.state}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Pincode:</span>
                    <span class="detail-value">${hospital.address.pincode}</span>
                </div>
            </div>

            <div class="detail-section">
                <h3>📞 Contact Information</h3>
                <div class="detail-row">
                    <span class="detail-label">Phone:</span>
                    <span class="detail-value">${hospital.phone}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Emergency Phone:</span>
                    <span class="detail-value">${hospital.emergencyPhone}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Email:</span>
                    <span class="detail-value">${hospital.email}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Contact Person:</span>
                    <span class="detail-value">${hospital.contactPerson.name} (${hospital.contactPerson.designation})</span>
                </div>
            </div>

            <div class="detail-section">
                <h3>🛏️ Capacity</h3>
                <div class="detail-row">
                    <span class="detail-label">Total Beds:</span>
                    <span class="detail-value">${hospital.totalBeds}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Available Beds:</span>
                    <span class="detail-value">${hospital.availableBeds}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Occupancy Rate:</span>
                    <span class="detail-value">${((hospital.totalBeds - hospital.availableBeds) / hospital.totalBeds * 100).toFixed(1)}%</span>
                </div>
            </div>

            <button class="edit-btn" onclick="editHospital('${hospital._id}')">✏️ Edit Hospital Details</button>
        `;

        document.getElementById('hospital-modal').classList.add('active');
    } catch (error) {
        console.error('Error loading hospital details:', error);
        alert('❌ Error loading hospital details');
    }
}

// Show blood bank details modal
async function showBloodBankDetails(bankId) {
    try {
        const response = await fetch(`/api/admin/blood-banks/${bankId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        const bank = data.bloodBank;

        const inventoryHTML = bank.bloodInventory && bank.bloodInventory.length > 0 ? `
            <div class="inventory-grid">
                ${bank.bloodInventory.map(inv => `
                    <div class="inventory-item">
                        <div class="inventory-blood-group">${inv.bloodGroup}</div>
                        <div class="inventory-units">${inv.unitsAvailable} units</div>
                    </div>
                `).join('')}
            </div>
        ` : '<p style="color: rgba(255,255,255,0.7);">No inventory data available</p>';

        document.getElementById('bloodbank-modal-body').innerHTML = `
            <div class="detail-section">
                <h3>🩸 Basic Information</h3>
                <div class="detail-row">
                    <span class="detail-label">Blood Bank Name:</span>
                    <span class="detail-value">${bank.bloodBankName}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Registration No:</span>
                    <span class="detail-value">${bank.registrationNumber}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">License No:</span>
                    <span class="detail-value">${bank.licenseNumber}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Type:</span>
                    <span class="detail-value">${bank.bloodBankType}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">24x7 Service:</span>
                    <span class="detail-value">${bank.is24x7 ? '✅ Yes' : '❌ No'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Status:</span>
                    <span class="detail-value">
                        <span class="status-badge ${bank.isActive ? 'status-active' : 'status-inactive'}">
                            ${bank.isActive ? '✅ Active' : '❌ Inactive'}
                        </span>
                    </span>
                </div>
            </div>

            <div class="detail-section">
                <h3>📍 Address</h3>
                <div class="detail-row">
                    <span class="detail-label">Street:</span>
                    <span class="detail-value">${bank.address.street}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">City:</span>
                    <span class="detail-value">${bank.address.city}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">State:</span>
                    <span class="detail-value">${bank.address.state}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Pincode:</span>
                    <span class="detail-value">${bank.address.pincode}</span>
                </div>
            </div>

            <div class="detail-section">
                <h3>📞 Contact Information</h3>
                <div class="detail-row">
                    <span class="detail-label">Phone:</span>
                    <span class="detail-value">${bank.phone}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Emergency Phone:</span>
                    <span class="detail-value">${bank.emergencyPhone}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Email:</span>
                    <span class="detail-value">${bank.email}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Contact Person:</span>
                    <span class="detail-value">${bank.contactPerson.name} (${bank.contactPerson.designation})</span>
                </div>
            </div>

            <div class="detail-section">
                <h3>🩸 Blood Inventory</h3>
                ${inventoryHTML}
            </div>

            <div class="detail-section">
                <h3>📊 Statistics</h3>
                <div class="detail-row">
                    <span class="detail-label">Total Collections:</span>
                    <span class="detail-value">${bank.totalCollections || 0}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Total Distributions:</span>
                    <span class="detail-value">${bank.totalDistributions || 0}</span>
                </div>
            </div>

            <button class="edit-btn" onclick="editBloodBank('${bank._id}')">✏️ Edit Blood Bank Details</button>
        `;

        document.getElementById('bloodbank-modal').classList.add('active');
    } catch (error) {
        console.error('Error loading blood bank details:', error);
        alert('❌ Error loading blood bank details');
    }
}

// Edit hospital (redirect to admin dashboard with edit mode)
function editHospital(hospitalId) {
    localStorage.setItem('editHospitalId', hospitalId);
    window.location.href = '/admin-dashboard.html?edit=hospital&id=' + hospitalId;
}

// Edit blood bank (redirect to admin dashboard with edit mode)
function editBloodBank(bankId) {
    localStorage.setItem('editBloodBankId', bankId);
    window.location.href = '/admin-dashboard.html?edit=bloodbank&id=' + bankId;
}

// Close modal
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Switch tabs
function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.list-view').forEach(view => view.classList.remove('active'));

    if (tab === 'hospitals') {
        document.querySelector('.tab-btn:nth-child(1)').classList.add('active');
        document.getElementById('hospitals-view').classList.add('active');
        if (allHospitals.length === 0) loadHospitals();
    } else {
        document.querySelector('.tab-btn:nth-child(2)').classList.add('active');
        document.getElementById('bloodbanks-view').classList.add('active');
        if (allBloodBanks.length === 0) loadBloodBanks();
    }
}

// Populate filters
function populateHospitalFilters() {
    const cities = [...new Set(allHospitals.map(h => h.address.city))].sort();
    const cityFilter = document.getElementById('hospital-city-filter');
    cityFilter.innerHTML = '<option value="">All Cities</option>' +
        cities.map(city => `<option value="${city}">${city}</option>`).join('');
}

function populateBloodBankFilters() {
    const cities = [...new Set(allBloodBanks.map(b => b.address.city))].sort();
    const cityFilter = document.getElementById('bloodbank-city-filter');
    cityFilter.innerHTML = '<option value="">All Cities</option>' +
        cities.map(city => `<option value="${city}">${city}</option>`).join('');
}

// Filter hospitals
function filterHospitals() {
    const search = document.getElementById('hospital-search').value.toLowerCase();
    const city = document.getElementById('hospital-city-filter').value;
    const type = document.getElementById('hospital-type-filter').value;

    const filtered = allHospitals.filter(hospital => {
        const matchSearch = hospital.hospitalName.toLowerCase().includes(search) ||
                          hospital.address.city.toLowerCase().includes(search);
        const matchCity = !city || hospital.address.city === city;
        const matchType = !type || hospital.hospitalType === type;
        return matchSearch && matchCity && matchType;
    });

    renderHospitals(filtered);
}

// Filter blood banks
function filterBloodBanks() {
    const search = document.getElementById('bloodbank-search').value.toLowerCase();
    const city = document.getElementById('bloodbank-city-filter').value;
    const type = document.getElementById('bloodbank-type-filter').value;

    const filtered = allBloodBanks.filter(bank => {
        const matchSearch = bank.bloodBankName.toLowerCase().includes(search) ||
                          bank.address.city.toLowerCase().includes(search);
        const matchCity = !city || bank.address.city === city;
        const matchType = !type || bank.bloodBankType === type;
        return matchSearch && matchCity && matchType;
    });

    renderBloodBanks(filtered);
}

// Logout
function logout() {
    localStorage.clear();
    window.location.href = '/login.html';
}

// Socket.IO real-time updates
socket.on('hospitalUpdated', (data) => {
    console.log('Hospital updated:', data);
    const index = allHospitals.findIndex(h => h._id === data.hospital._id);
    if (index !== -1) {
        allHospitals[index] = data.hospital;
        filterHospitals(); // Re-render with current filters
    }
});

socket.on('bloodBankUpdated', (data) => {
    console.log('Blood bank updated:', data);
    const index = allBloodBanks.findIndex(b => b._id === data.bloodBank._id);
    if (index !== -1) {
        allBloodBanks[index] = data.bloodBank;
        filterBloodBanks(); // Re-render with current filters
    }
});

socket.on('hospitalRegistered', (data) => {
    console.log('New hospital registered:', data);
    allHospitals.push(data.hospital);
    filterHospitals();
    populateHospitalFilters();
});

socket.on('bloodBankRegistered', (data) => {
    console.log('New blood bank registered:', data);
    allBloodBanks.push(data.bloodBank);
    filterBloodBanks();
    populateBloodBankFilters();
});

socket.on('inventoryUpdated', (data) => {
    console.log('Inventory updated:', data);
    loadBloodBanks(); // Reload to get latest inventory
});

// Initialize
loadHospitals();
