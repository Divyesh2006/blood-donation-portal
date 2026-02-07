// Blood Bank Dashboard JavaScript
const socket = io();
let currentBloodBank = null;
let currentSection = 'dashboard';

// Helper function to handle API responses with auth check
async function fetchWithAuth(url, options = {}) {
    const token = localStorage.getItem('token');
    
    if (!options.headers) {
        options.headers = {};
    }
    options.headers['Authorization'] = `Bearer ${token}`;
    
    const response = await fetch(url, options);
    
    // If unauthorized, log error but don't redirect (let page refresh handle it)
    if (response.status === 401 || response.status === 403) {
        console.warn('Authentication error - token may be invalid, but not redirecting');
    }
    
    return response;
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    
    // Only redirect if there's absolutely no token
    if (!token) {
        console.warn('No token found - redirecting to login');
        window.location.href = '/login.html';
        return;
    }
    
    // Trust the token and let server validate on API calls
    console.log('Token found, loading dashboard...');

    await loadBloodBankProfile();
    await loadDashboardData();
    setupNavigation();
    setupSocketListeners();
    setupForms();
});

// Setup navigation
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.dataset.section;
            navigateToSection(section);
        });
    });
}

function navigateToSection(section) {
    currentSection = section;

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    document.querySelector(`[data-section="${section}"]`).classList.add('active');

    // Show/hide sections
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.remove('active');
    });
    document.getElementById(`${section}-section`).classList.add('active');

    // Load section-specific data
    loadSectionData(section);
}

// Load section-specific data
async function loadSectionData(section) {
    switch (section) {
        case 'dashboard':
            await loadDashboardData();
            break;
        case 'inventory':
            await loadInventoryData();
            break;
        case 'requests':
            await loadRequests();
            break;
        case 'donors':
            await loadDonors();
            break;
        case 'camps':
            await loadCamps();
            break;
        case 'statistics':
            await loadStatistics();
            break;
    }
}

// Setup Socket.IO listeners
function setupSocketListeners() {
    socket.on('connect', () => {
        console.log('Connected to server');
        socket.emit('join-dashboard', { userType: 'bloodbank' });
    });

    socket.on('new-blood-request', (data) => {
        showNotification('New Blood Request', `New request for ${data.bloodGroup} blood`, 'info');
        if (currentSection === 'dashboard' || currentSection === 'requests') {
            loadDashboardData();
            loadRequests();
        }
    });

    socket.on('donor-availability-changed', (data) => {
        console.log('Donor availability updated:', data);
        if (currentSection === 'donors') {
            loadDonors();
        }
        loadDashboardData(); // Refresh stats
    });

    socket.on('broadcast-notification', (data) => {
        showNotification(data.title, data.message, data.urgency.toLowerCase());
    });
    
    // Blood request updated
    socket.on('blood-request-updated', (data) => {
        console.log('Blood request updated:', data);
        loadRequests();
        loadDashboardData();
    });
    
    // Blood bank profile updated
    socket.on('bloodbank-updated', (data) => {
        console.log('Blood bank updated:', data);
        if (data.bloodBankId === currentBloodBank._id) {
            loadDashboardData();
            showNotification('Profile Updated', 'Your profile has been updated', 'success');
        }
    });
    
    // Inventory updated
    socket.on('inventory-updated', (data) => {
        console.log('Inventory updated:', data);
        if (!data.bloodBankId || data.bloodBankId === currentBloodBank._id) {
            loadDashboardData();
            showNotification('Inventory Updated', 'Blood inventory has been updated', 'success');
        }
    });
    
    // Donation recorded
    socket.on('donation-recorded', (data) => {
        console.log('Donation recorded:', data);
        loadDashboardData();
        if (currentSection === 'donors') {
            loadDonors();
        }
    });
    
    // Donor updated
    socket.on('donor-updated', (data) => {
        console.log('Donor updated:', data);
        if (currentSection === 'donors') {
            loadDonors();
        }
    });
}

// Load blood bank profile
async function loadBloodBankProfile() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            console.warn('Auth error loading profile');
            if (response.status === 403) {
                const userType = localStorage.getItem('userType');
                const mainContent = document.getElementById('main-content') || document.body;
                mainContent.innerHTML = `
                    <div style="text-align:center; padding:50px; background:white; border-radius:10px; margin:20px;">
                        <h2>❌ Wrong Dashboard</h2>
                        <p style="font-size:18px; margin:20px 0;">You're logged in as <strong>${userType || 'unknown'}</strong>, but this is the Blood Bank Dashboard.</p>
                        <p style="margin:20px 0;">Please go to your correct dashboard:</p>
                        <div style="display:flex; gap:15px; justify-content:center; margin-top:30px; flex-wrap:wrap;">
                            ${userType === 'admin' ? '<a href="/admin-dashboard.html" style="padding:12px 24px; background:#007bff; color:white; text-decoration:none; border-radius:5px;">Go to Admin Dashboard</a>' : ''}
                            ${userType === 'donor' ? '<a href="/donor-dashboard.html" style="padding:12px 24px; background:#28a745; color:white; text-decoration:none; border-radius:5px;">Go to Donor Dashboard</a>' : ''}
                            ${userType === 'hospital' ? '<a href="/hospital-dashboard.html" style="padding:12px 24px; background:#17a2b8; color:white; text-decoration:none; border-radius:5px;">Go to Hospital Dashboard</a>' : ''}
                            <button onclick="localStorage.clear(); window.location.href='/login.html'" style="padding:12px 24px; background:#6c757d; color:white; border:none; border-radius:5px; cursor:pointer;">Logout & Login as Blood Bank</button>
                        </div>
                    </div>
                `;
            }
            return;
        }

        if (response.ok) {
            const result = await response.json();
            currentBloodBank = result.bloodBank || result;
            document.getElementById('bloodBankName').textContent = currentBloodBank.bloodBankName;
            populateProfileForm();
        } else {
            throw new Error('Failed to load profile');
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        if (error.message.includes('Authentication')) {
            return; // Already handled redirect
        }
        showNotification('Error', 'Failed to load blood bank profile', 'error');
    }
}

// Populate profile form
function populateProfileForm() {
    if (!currentBloodBank) return;

    document.getElementById('profile_bloodBankName').value = currentBloodBank.bloodBankName || '';
    document.getElementById('profile_registrationNumber').value = currentBloodBank.registrationNumber || '';
    document.getElementById('profile_licenseNumber').value = currentBloodBank.licenseNumber || '';
    document.getElementById('profile_bloodBankType').value = currentBloodBank.bloodBankType || '';
    document.getElementById('profile_phone').value = currentBloodBank.contactInfo?.phone || '';
    document.getElementById('profile_emergencyPhone').value = currentBloodBank.contactInfo?.emergencyPhone || '';
    document.getElementById('profile_street').value = currentBloodBank.address?.street || '';
    document.getElementById('profile_city').value = currentBloodBank.address?.city || '';
    document.getElementById('profile_state').value = currentBloodBank.address?.state || '';
    document.getElementById('profile_is24x7').checked = currentBloodBank.operatingHours?.is24x7 || false;
}

// Load dashboard data
async function loadDashboardData() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const result = await response.json();
            const data = result.bloodBank || result;
            currentBloodBank = data;

            // Calculate total units
            const totalUnits = data.bloodInventory?.reduce((sum, item) => sum + item.unitsAvailable, 0) || 0;
            const lowInventory = data.bloodInventory?.filter(item => item.unitsAvailable < item.minimumThreshold).length || 0;

            document.getElementById('totalUnits').textContent = totalUnits;
            document.getElementById('lowInventory').textContent = lowInventory;
            document.getElementById('registeredDonors').textContent = data.registeredDonors?.length || 0;
            document.getElementById('pendingRequests').textContent = data.pendingRequests?.length || 0;

            // Display inventory overview
            displayInventoryOverview(data.bloodInventory);
            
            // Load pending requests
            await loadPendingRequests();
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showNotification('Error', 'Failed to load dashboard data', 'error');
    }
}

// Display inventory overview
function displayInventoryOverview(inventory) {
    const container = document.getElementById('inventoryOverview');
    if (!inventory || inventory.length === 0) {
        container.innerHTML = '<p>No inventory data available</p>';
        return;
    }

    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    let html = '<div class="blood-groups-grid">';

    bloodGroups.forEach(group => {
        const item = inventory.find(inv => inv.bloodGroup === group) || { 
            bloodGroup: group, 
            unitsAvailable: 0, 
            minimumThreshold: 10 
        };
        
        const isLow = item.unitsAvailable < item.minimumThreshold;
        const statusClass = isLow ? 'low-stock' : 'in-stock';

        html += `
            <div class="blood-group-card ${statusClass}">
                <h3>${item.bloodGroup}</h3>
                <div class="units">${item.unitsAvailable} units</div>
                <div class="threshold">Min: ${item.minimumThreshold}</div>
                ${isLow ? '<span class="badge badge-danger">Low Stock</span>' : ''}
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

// Load pending requests
async function loadPendingRequests() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/requests?status=Open', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            // Handle both array and object responses
            const requests = Array.isArray(data) ? data : (data.requests || []);
            displayPendingRequests(requests);
        }
    } catch (error) {
        console.error('Error loading pending requests:', error);
        displayPendingRequests([]);
    }
}

// Display pending requests
function displayPendingRequests(requests) {
    const tbody = document.getElementById('pendingRequestsBody');
    
    if (!requests || !Array.isArray(requests) || requests.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No pending requests</td></tr>';
        return;
    }

    tbody.innerHTML = requests.map(request => `
        <tr>
            <td>${request.requestNumber || request._id}</td>
            <td>${request.requestedBy?.hospitalName || 'N/A'}</td>
            <td><span class="blood-type">${request.bloodGroup}</span></td>
            <td>${request.unitsNeeded}</td>
            <td><span class="badge badge-${getUrgencyClass(request.urgency)}">${request.urgency}</span></td>
            <td>${new Date(request.createdAt).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="respondToRequest('${request._id}')">
                    <i class="fas fa-reply"></i> Respond
                </button>
            </td>
        </tr>
    `).join('');
}

// Load inventory data for management
async function loadInventoryData() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/inventory', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const result = await response.json();
            const inventory = result.bloodInventory || result.inventory || result;
            populateInventoryInputs(inventory);
        }
    } catch (error) {
        console.error('Error loading inventory:', error);
    }
}

// Populate inventory inputs
function populateInventoryInputs(inventory) {
    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    
    bloodGroups.forEach(group => {
        const item = inventory.find(inv => inv.bloodGroup === group);
        const input = document.getElementById(`inv_${group}`);
        if (input && item) {
            input.value = item.unitsAvailable;
        }
    });
}

// Update inventory for a specific blood group
async function updateInventory(bloodGroup) {
    try {
        const input = document.getElementById(`inv_${bloodGroup}`);
        const units = parseInt(input.value);

        if (isNaN(units) || units < 0) {
            showNotification('Error', 'Please enter a valid number of units', 'error');
            return;
        }

        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/inventory', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                bloodGroup,
                unitsAvailable: units
            })
        });

        if (response.ok) {
            showNotification('Success', `${bloodGroup} inventory updated successfully`, 'success');
            await loadDashboardData();
        } else {
            const error = await response.json();
            showNotification('Error', error.message || 'Failed to update inventory', 'error');
        }
    } catch (error) {
        console.error('Error updating inventory:', error);
        showNotification('Error', 'Failed to update inventory', 'error');
    }
}

// Load all requests
async function loadRequests() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/requests', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            // Handle both array and object responses
            const requests = Array.isArray(data) ? data : (data.requests || []);
            displayAllRequests(requests);
        }
    } catch (error) {
        console.error('Error loading requests:', error);
        displayAllRequests([]);
    }
}

// Display all requests
function displayAllRequests(requests) {
    const container = document.getElementById('requestsList');
    
    if (!requests || !Array.isArray(requests) || requests.length === 0) {
        container.innerHTML = '<p class="text-center">No requests found</p>';
        return;
    }

    container.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Request ID</th>
                    <th>Hospital</th>
                    <th>Blood Group</th>
                    <th>Units</th>
                    <th>Urgency</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${requests.map(request => `
                    <tr>
                        <td>${request.requestNumber || request._id}</td>
                        <td>${request.requestedBy?.hospitalName || 'N/A'}</td>
                        <td><span class="blood-type">${request.bloodGroup}</span></td>
                        <td>${request.unitsRequired || request.unitsNeeded || 0}</td>
                        <td><span class="badge badge-${getUrgencyClass(request.urgency)}">${request.urgency}</span></td>
                        <td><span class="badge badge-${getStatusClass(request.status)}">${request.status}</span></td>
                        <td>${new Date(request.createdAt).toLocaleDateString()}</td>
                        <td>
                            ${request.status === 'Open' ? 
                                `<button class="btn btn-sm btn-success" onclick="approveRequest('${request._id}', '${request.bloodGroup}', ${request.unitsRequired || request.unitsNeeded || 0})">
                                    <i class="fas fa-check"></i> Approve
                                </button>
                                <button class="btn btn-sm btn-primary" onclick="respondToRequest('${request._id}')">
                                    <i class="fas fa-reply"></i> Respond
                                </button>` : 
                                '<span class="text-muted">Responded</span>'
                            }
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Approve blood request and deduct from inventory
async function approveRequest(requestId, bloodGroup, unitsRequired) {
    if (!confirm(`Approve request for ${unitsRequired} units of ${bloodGroup}?\nThis will deduct from your inventory.`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        
        // First, respond to the request with acceptance
        const respondResponse = await fetch('/api/bloodbanks/respond-request', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                requestId,
                unitsOffered: parseInt(unitsRequired),
                status: 'Accepted',
                message: 'Request approved. Blood units ready for collection.'
            })
        });

        if (!respondResponse.ok) {
            const error = await respondResponse.json();
            showNotification('Error', error.message || 'Failed to approve request', 'error');
            return;
        }

        // Get current inventory
        const inventoryResponse = await fetch('/api/bloodbanks/inventory', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (inventoryResponse.ok) {
            const inventoryData = await inventoryResponse.json();
            const currentInventory = inventoryData.inventory.find(inv => inv.bloodGroup === bloodGroup);
            
            if (!currentInventory) {
                showNotification('Error', `No inventory found for blood group ${bloodGroup}`, 'error');
                return;
            }
            
            if (currentInventory.unitsAvailable < unitsRequired) {
                showNotification('Warning', `Insufficient units. Available: ${currentInventory.unitsAvailable}, Required: ${unitsRequired}`, 'warning');
                return;
            }
            
            // Deduct from inventory
            const newUnits = currentInventory.unitsAvailable - unitsRequired;
            const updateResponse = await fetch('/api/bloodbanks/inventory', {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    bloodGroup,
                    unitsAvailable: newUnits,
                    minimumThreshold: currentInventory.minimumThreshold
                })
            });
            
            if (updateResponse.ok) {
                showNotification('Success', `Request approved! ${unitsRequired} units of ${bloodGroup} allocated. Remaining: ${newUnits}`, 'success');
                await loadRequests();
                await loadDashboardData();
                await loadInventoryData();
            } else {
                showNotification('Error', 'Failed to update inventory', 'error');
            }
        }
    } catch (error) {
        console.error('Error approving request:', error);
        showNotification('Error', 'Failed to approve request', 'error');
    }
}

// Respond to blood request
async function respondToRequest(requestId) {
    const units = prompt('How many units can you provide?');
    
    if (!units || isNaN(units) || parseInt(units) <= 0) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/respond-request', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                requestId,
                unitsOffered: parseInt(units),
                status: 'Offered',
                message: 'Blood units available for collection'
            })
        });

        if (response.ok) {
            showNotification('Success', 'Response sent to hospital', 'success');
            await loadRequests();
            await loadDashboardData();
        } else {
            const error = await response.json();
            showNotification('Error', error.message || 'Failed to send response', 'error');
        }
    } catch (error) {
        console.error('Error responding to request:', error);
        showNotification('Error', 'Failed to send response', 'error');
    }
}

// Load registered donors
async function loadDonors() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/donors', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            // Handle both array and object responses
            const donors = Array.isArray(data) ? data : (data.donors || []);
            displayDonors(donors);
        }
    } catch (error) {
        console.error('Error loading donors:', error);
        displayDonors([]);
    }
}

// Display donors
function displayDonors(donors) {
    const container = document.getElementById('donorsList');
    
    if (!donors || !Array.isArray(donors) || donors.length === 0) {
        container.innerHTML = '<p class="text-center">No registered donors</p>';
        return;
    }

    container.innerHTML = `
        <div class="donors-grid">
            ${donors.map(registeredDonor => {
                const donor = registeredDonor.donor || registeredDonor; // Handle both structures
                return `
                <div class="donor-card">
                    <h3><i class="fas fa-user-circle"></i> ${donor.fullName || 'N/A'}</h3>
                    <p><strong>Blood Group:</strong> <span class="blood-type">${donor.bloodGroup || 'N/A'}</span></p>
                    <p><i class="fas fa-phone"></i> ${donor.phone || 'N/A'}</p>
                    <p><i class="fas fa-map-marker-alt"></i> ${donor.address?.city || 'N/A'}, ${donor.address?.state || 'N/A'}</p>
                    <p><strong>Total Donations:</strong> ${donor.totalDonations || registeredDonor.totalDonations || 0}</p>
                    ${donor.lastDonationDate ? `<p><small><i class="fas fa-calendar"></i> Last Donation: ${new Date(donor.lastDonationDate).toLocaleDateString()}</small></p>` : ''}
                    <p class="status ${donor.isAvailable ? 'available' : 'unavailable'}">
                        <i class="fas fa-circle"></i> ${donor.isAvailable ? 'Available' : 'Not Available'}
                    </p>
                </div>
            `}).join('')}
        </div>
    `;
}

// Load donation camps
async function loadCamps() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/donation-camps', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            // Handle both array and object responses
            const camps = Array.isArray(data) ? data : (data.camps || []);
            displayCamps(camps);
        }
    } catch (error) {
        console.error('Error loading camps:', error);
        displayCamps([]);
    }
}

// Display camps
function displayCamps(camps) {
    const container = document.getElementById('campsList');
    
    if (!camps || !Array.isArray(camps) || camps.length === 0) {
        container.innerHTML = '<p class="text-center">No donation camps scheduled</p>';
        return;
    }

    container.innerHTML = camps.map(camp => `
        <div class="camp-card" onclick="viewCampDetails('${camp._id}')" style="cursor: pointer;">
            <div class="camp-header">
                <h3>${camp.campName || camp.name}</h3>
                <span class="badge badge-${camp.status === 'Planned' ? 'info' : camp.status === 'Completed' ? 'success' : camp.status === 'Ongoing' ? 'warning' : 'secondary'}">${camp.status}</span>
            </div>
            <div class="camp-details">
                <p><i class="fas fa-map-marker-alt"></i> ${camp.location}</p>
                <p><i class="fas fa-calendar"></i> ${new Date(camp.startDate).toLocaleString()}</p>
                <p><i class="fas fa-calendar-check"></i> ${new Date(camp.endDate).toLocaleString()}</p>
                <p><i class="fas fa-users"></i> Expected: ${camp.expectedDonors} | Actual: ${camp.actualDonors || 0} ${camp.donors?.length ? `(${camp.donors.length} registered)` : ''}</p>
                ${camp.unitsCollected ? `<p><i class="fas fa-tint"></i> Units Collected: ${camp.unitsCollected}</p>` : ''}
                ${camp.maleCount || camp.femaleCount ? `<p><i class="fas fa-venus-mars"></i> Male: ${camp.maleCount || 0} | Female: ${camp.femaleCount || 0}</p>` : ''}
            </div>
            <button class="btn btn-primary btn-block" onclick="event.stopPropagation(); viewCampDetails('${camp._id}')">
                <i class="fas fa-info-circle"></i> View Details ${camp.donors?.length ? `(${camp.donors.length} donors)` : ''}
            </button>
        </div>
    `).join('');
}

// View Camp Details
async function viewCampDetails(campId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/bloodbanks/camp/${campId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        
        if (!data.success) {
            alert('Error loading camp details');
            return;
        }
        
        const camp = data.camp;
        console.log('Camp data:', camp);
        console.log('Donors:', camp.donors);
        
        // Check if donors exist and have data
        const donorsList = camp.donors && camp.donors.length > 0 ? camp.donors.map((d, index) => {
            console.log('Donor entry:', d);
            const donorInfo = d.donor || {};
            const donorIdValue = donorInfo._id || d.donor;
            return `
            <tr>
                <td>${index + 1}</td>
                <td>${donorInfo.fullName || 'N/A'}</td>
                <td>${donorInfo.email || 'N/A'}</td>
                <td>${d.bloodGroup || donorInfo.bloodGroup || 'N/A'}</td>
                <td>${donorInfo.gender || 'N/A'}</td>
                <td>${donorInfo.phone || 'N/A'}</td>
                <td>${d.unitsCollected || 1}</td>
                <td>${d.donationTime ? new Date(d.donationTime).toLocaleString() : 'N/A'}</td>
                <td>
                    ${d.certificateIssued 
                        ? `<span class="badge badge-success"><i class="fas fa-check"></i> ${d.certificateNumber}</span>`
                        : `<button class="btn btn-sm btn-primary" onclick="event.stopPropagation(); issueCertificate('${campId}', '${donorIdValue}')">
                            <i class="fas fa-certificate"></i> Issue
                           </button>`
                    }
                </td>
            </tr>
        `;
        }).join('') : '<tr><td colspan="9" class="text-center">No donors registered for this camp yet</td></tr>';
        
        const modalContent = `
            <div class="camp-details-modal">
                <div class="camp-summary">
                    <h3>${camp.campName}</h3>
                    <div class="camp-stats-grid">
                        <div class="stat-box">
                            <i class="fas fa-users"></i>
                            <div>
                                <h4>${camp.actualDonors}</h4>
                                <p>Total Donors</p>
                            </div>
                        </div>
                        <div class="stat-box">
                            <i class="fas fa-tint"></i>
                            <div>
                                <h4>${camp.unitsCollected}</h4>
                                <p>Units Collected</p>
                            </div>
                        </div>
                        <div class="stat-box">
                            <i class="fas fa-male"></i>
                            <div>
                                <h4>${camp.maleCount || 0}</h4>
                                <p>Male Donors</p>
                            </div>
                        </div>
                        <div class="stat-box">
                            <i class="fas fa-female"></i>
                            <div>
                                <h4>${camp.femaleCount || 0}</h4>
                                <p>Female Donors</p>
                            </div>
                        </div>
                    </div>
                    
                    <div class="camp-info">
                        <p><i class="fas fa-map-marker-alt"></i> <strong>Location:</strong> ${camp.location}</p>
                        <p><i class="fas fa-calendar"></i> <strong>Date:</strong> ${new Date(camp.startDate).toLocaleString()}</p>
                        <p><i class="fas fa-clock"></i> <strong>Duration:</strong> ${new Date(camp.startDate).toLocaleString()} - ${new Date(camp.endDate).toLocaleString()}</p>
                        ${camp.organizer ? `<p><i class="fas fa-user-tie"></i> <strong>Organizer:</strong> ${camp.organizer}</p>` : ''}
                        <p><i class="fas fa-phone"></i> <strong>Contact:</strong> ${camp.organizerContact}</p>
                    </div>
                </div>
                
                <div class="donors-section">
                    <div class="section-header">
                        <h4><i class="fas fa-list"></i> Donor List</h4>
                        ${camp.donors && camp.donors.length > 0 && camp.donors.some(d => !d.certificateIssued) 
                            ? `<button class="btn btn-success" onclick="issueAllCertificates('${campId}')">
                                <i class="fas fa-certificate"></i> Issue All Certificates
                               </button>`
                            : ''
                        }
                    </div>
                    <div class="table-responsive">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Donor Name</th>
                                    <th>Email</th>
                                    <th>Blood Group</th>
                                    <th>Gender</th>
                                    <th>Phone</th>
                                    <th>Units</th>
                                    <th>Donation Time</th>
                                    <th>Certificate</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${donorsList}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        
        // Show in modal
        showModal('Camp Details - ' + data.bloodBankName, modalContent);
        
    } catch (error) {
        console.error('Error viewing camp details:', error);
        alert('Error loading camp details');
    }
}

// Issue Certificate to Single Donor
async function issueCertificate(campId, donorId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/bloodbanks/camp/${campId}/certificate`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ donorId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Certificate Issued', data.message, 'success');
            // Reload camp details
            viewCampDetails(campId);
        } else {
            showNotification('Error', data.message, 'error');
        }
    } catch (error) {
        console.error('Error issuing certificate:', error);
        showNotification('Error', 'Failed to issue certificate', 'error');
    }
}

// Issue Certificates to All Donors
async function issueAllCertificates(campId) {
    console.log('issueAllCertificates called with campId:', campId);
    
    if (!confirm('Issue certificates to all donors in this camp?')) {
        console.log('User cancelled certificate issuance');
        return;
    }
    
    try {
        console.log('Sending bulk certificate request to:', `/api/bloodbanks/camp/${campId}/certificates/bulk`);
        // Show loading notification
        showNotification('Processing', 'Issuing certificates to all donors...', 'info');
        
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/bloodbanks/camp/${campId}/certificates/bulk`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        const data = await response.json();
        
        console.log('Bulk certificate response:', data);
        
        if (data.success) {
            let message = `Successfully issued ${data.issued} certificates`;
            if (data.alreadyIssued > 0) {
                message += `\n${data.alreadyIssued} donors already had certificates`;
            }
            if (data.errors > 0) {
                message += `\n${data.errors} errors occurred`;
            }
            
            showNotification('Success', message, 'success');
            
            // Reload camp details after a brief delay
            setTimeout(() => {
                viewCampDetails(campId);
            }, 1500);
        } else {
            showNotification('Error', data.message || 'Failed to issue certificates', 'error');
        }
    } catch (error) {
        console.error('Error issuing certificates:', error);
        showNotification('Error', 'Failed to issue certificates. Please try again.', 'error');
    }
}

// Helper function to show modal
function showModal(title, content) {
    // Create or get modal
    let modal = document.getElementById('campDetailsModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'campDetailsModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content modal-large">
                <span class="close" onclick="document.getElementById('campDetailsModal').style.display='none'">&times;</span>
                <h2 id="modalTitle"></h2>
                <div id="modalBody"></div>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Close when clicking outside
        window.onclick = function(event) {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        };
    }
    
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = content;
    modal.style.display = 'block';
}

// Load statistics
async function loadStatistics() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const result = await response.json();
            const data = result.bloodBank || result;
            
            document.getElementById('stats_collections').textContent = data.totalCollections || 0;
            document.getElementById('stats_distributions').textContent = data.totalDistributions || 0;
            document.getElementById('stats_partners').textContent = data.partnerHospitals?.length || 0;
            
            // Count upcoming camps
            const upcomingCamps = data.donationCamps?.filter(camp => 
                camp.status === 'Scheduled' && new Date(camp.startDate) > new Date()
            ).length || 0;
            document.getElementById('stats_camps').textContent = upcomingCamps;
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// Setup forms
function setupForms() {
    // Profile form
    document.getElementById('profileForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await updateProfile();
    });

    // Add camp form
    document.getElementById('addCampForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await addDonationCamp();
    });
}

// Update profile
async function updateProfile() {
    try {
        const formData = {
            bloodBankName: document.getElementById('profile_bloodBankName').value,
            bloodBankType: document.getElementById('profile_bloodBankType').value,
            contactInfo: {
                phone: document.getElementById('profile_phone').value,
                emergencyPhone: document.getElementById('profile_emergencyPhone').value
            },
            address: {
                street: document.getElementById('profile_street').value,
                city: document.getElementById('profile_city').value,
                state: document.getElementById('profile_state').value
            },
            operatingHours: {
                is24x7: document.getElementById('profile_is24x7').checked
            }
        };

        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/profile', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            showAlert('profileAlert', 'Profile updated successfully!', 'success');
            await loadBloodBankProfile();
        } else {
            const error = await response.json();
            showAlert('profileAlert', error.message || 'Failed to update profile', 'error');
        }
    } catch (error) {
        console.error('Error updating profile:', error);
        showAlert('profileAlert', 'Failed to update profile', 'error');
    }
}

// Add donation camp
async function addDonationCamp() {
    try {
        const campData = {
            name: document.getElementById('camp_name').value,
            location: document.getElementById('camp_location').value,
            startDate: document.getElementById('camp_startDate').value,
            endDate: document.getElementById('camp_endDate').value
        };

        const token = localStorage.getItem('token');
        const response = await fetch('/api/bloodbanks/donation-camp', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(campData)
        });

        if (response.ok) {
            showNotification('Success', 'Donation camp added successfully', 'success');
            document.getElementById('addCampForm').reset();
            hideCampForm();
            await loadCamps();
        } else {
            const error = await response.json();
            showNotification('Error', error.message || 'Failed to add camp', 'error');
        }
    } catch (error) {
        console.error('Error adding camp:', error);
        showNotification('Error', 'Failed to add camp', 'error');
    }
}

// Show/hide camp form
function showAddCampForm() {
    document.getElementById('campForm').style.display = 'block';
}

function hideCampForm() {
    document.getElementById('campForm').style.display = 'none';
}

// Helper functions
function getUrgencyClass(urgency) {
    const classes = {
        'Critical': 'danger',
        'Urgent': 'warning',
        'Normal': 'info'
    };
    return classes[urgency] || 'secondary';
}

function getStatusClass(status) {
    const classes = {
        'Open': 'info',
        'In Progress': 'warning',
        'Fulfilled': 'success',
        'Cancelled': 'secondary'
    };
    return classes[status] || 'secondary';
}

function showAlert(elementId, message, type) {
    const alert = document.getElementById(elementId);
    alert.textContent = message;
    alert.className = `alert alert-${type}`;
    alert.style.display = 'block';
    setTimeout(() => {
        alert.style.display = 'none';
    }, 5000);
}

function showNotification(title, message, type) {
    const toast = document.getElementById('notificationToast');
    toast.innerHTML = `
        <strong>${title}</strong>
        <p>${message}</p>
    `;
    toast.className = `toast toast-${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 5000);
}

function logout() {
    localStorage.clear();
    window.location.href = '/login.html';
}
