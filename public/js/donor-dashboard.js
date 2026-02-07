// Donor Dashboard Handler

let socket;
let currentUser;

document.addEventListener('DOMContentLoaded', () => {
    // Check authentication - only redirect if no token at all
    const token = localStorage.getItem('token');
    
    if (!token) {
        console.warn('No token found - redirecting to login');
        window.location.href = '/login.html';
        return;
    }
    
    // Trust the token and let server validate on API calls
    console.log('Token found, loading donor dashboard...');
    
    currentUser = JSON.parse(localStorage.getItem('user'));
    
    // Initialize Socket.IO
    socket = io({
        auth: { token }
    });
    
    socket.emit('join-dashboard', 'donor');
    
    // Setup real-time listeners
    setupSocketListeners();
    
    // Load initial data
    loadDashboardData();
    
    // Setup navigation
    setupNavigation();
    
    // Setup form handlers
    setupFormHandlers();
    
    // Setup availability toggles
    setupAvailabilityToggles();
});

function setupSocketListeners() {
    socket.on('new-blood-request', (data) => {
        showNotification('New Blood Request!', `${data.hospital.name} needs ${data.request.bloodGroup} blood`);
        loadBloodRequests();
        updateNotificationCount();
        loadDashboardData(); // Refresh stats
    });
    
    socket.on('matching-request-found', (data) => {
        if (data.bloodGroup === currentUser.bloodGroup) {
            showNotification('Match Found!', `Your blood group matches a ${data.urgency} request`);
            loadMatchingRequests();
            loadBloodRequests();
        }
    });
    
    socket.on('request-response-received', () => {
        loadBloodRequests();
        loadDashboardData();
    });
    
    // Blood request updated
    socket.on('blood-request-updated', (data) => {
        console.log('Blood request updated:', data);
        loadBloodRequests();
        loadMatchingRequests();
        loadDashboardData();
    });
    
    // Donor profile updated
    socket.on('donor-updated', (data) => {
        console.log('Donor updated:', data);
        if (data.donorId === currentUser._id) {
            loadDashboardData();
            showNotification('Profile Updated', 'Your profile has been updated');
        }
    });
    
    // Donation recorded
    socket.on('donation-recorded', (data) => {
        console.log('Donation recorded:', data);
        if (data.donorId === currentUser._id) {
            loadDashboardData();
            showNotification('Donation Recorded', 'Your donation has been recorded successfully');
        }
    });
    
    // Certificate issued
    socket.on('certificate-issued', (data) => {
        console.log('Certificate issued:', data);
        if (data.donorId === currentUser._id) {
            showNotification('Certificate Issued!', `Your certificate for ${data.campName} is now available`, 'success');
            if (currentSection === 'certificates') {
                loadCertificates();
            }
            updateNotificationCount();
        }
    });
}

function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.content-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Remove active class from all links and sections
            navLinks.forEach(l => l.classList.remove('active'));
            sections.forEach(s => s.classList.remove('active'));
            
            // Add active class to clicked link
            link.classList.add('active');
            
            // Show corresponding section
            const sectionId = link.dataset.section + '-section';
            document.getElementById(sectionId).classList.add('active');
            
            // Load section-specific data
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
            loadMatchingRequests();
            break;
        case 'camps':
            loadDonationCamps();
            break;
        case 'history':
            loadDonationHistory();
            break;
        case 'certificates':
            loadCertificates();
            break;
        case 'statistics':
            loadStatistics();
            break;
    }
}

async function loadDashboardData() {
    try {
        const token = localStorage.getItem('token');
        
        // Load donor profile
        const profileRes = await fetch('/api/donors/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        // Check for authorization errors (wrong account type)
        if (profileRes.status === 403) {
            console.error('403 Forbidden - wrong account type');
            const userType = localStorage.getItem('userType');
            const container = document.querySelector('.dashboard-container') || document.body;
            container.innerHTML = `
                <div style="text-align:center; padding:50px; background:white; border-radius:10px; margin:20px;">
                    <h2>❌ Wrong Dashboard</h2>
                    <p style="font-size:18px; margin:20px 0;">You're logged in as <strong>${userType || 'unknown'}</strong>, but this is the Donor Dashboard.</p>
                    <p style="margin:20px 0;">Please go to your correct dashboard:</p>
                    <div style="display:flex; gap:15px; justify-content:center; margin-top:30px; flex-wrap:wrap;">
                        ${userType === 'admin' ? '<a href="/admin-dashboard.html" style="padding:12px 24px; background:#007bff; color:white; text-decoration:none; border-radius:5px;">Go to Admin Dashboard</a>' : ''}
                        ${userType === 'hospital' ? '<a href="/hospital-dashboard.html" style="padding:12px 24px; background:#17a2b8; color:white; text-decoration:none; border-radius:5px;">Go to Hospital Dashboard</a>' : ''}
                        ${userType === 'bloodbank' ? '<a href="/bloodbank-dashboard.html" style="padding:12px 24px; background:#dc3545; color:white; text-decoration:none; border-radius:5px;">Go to Blood Bank Dashboard</a>' : ''}
                        <button onclick="localStorage.clear(); window.location.href='/login.html'" style="padding:12px 24px; background:#6c757d; color:white; border:none; border-radius:5px; cursor:pointer;">Logout & Login as Donor</button>
                    </div>
                </div>
            `;
            return;
        }
        
        if (profileRes.status === 401) {
            console.warn('Auth error loading data');
            return;
        }
        
        const profileData = await profileRes.json();
        
        if (profileData.success) {
            const donor = profileData.donor;
            currentUser = donor;
            
            // Update dashboard
            document.getElementById('donorName').textContent = donor.fullName;
            document.getElementById('totalDonations').textContent = donor.totalDonations || 0;
            document.getElementById('livesImpacted').textContent = (donor.totalDonations || 0) * 3;
            document.getElementById('bloodGroup').textContent = donor.bloodGroup;
            
            if (donor.lastDonationDate) {
                document.getElementById('lastDonation').textContent = formatDate(donor.lastDonationDate);
            }
            
            // Update availability toggles
            document.getElementById('availabilityToggle').checked = donor.isAvailable;
            document.getElementById('emergencyToggle').checked = donor.availableForEmergency;
            updateAvailabilityStatus();
            
            // Calculate and display eligibility
            calculateEligibility(donor.lastDonationDate, donor.totalDonations);
        }
        
        // Load urgent requests
        await loadBloodRequests();
        
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showNotification('Error', 'Failed to load dashboard data', 'error');
    }
}

async function loadBloodRequests() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/requests', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        const listElement = document.getElementById('urgentRequestsList');
        
        if (data.success && data.requests.length > 0) {
            listElement.innerHTML = data.requests.slice(0, 5).map(request => `
                <div class="request-item ${request.urgency.toLowerCase()}">
                    <div class="request-header">
                        <span class="badge badge-${request.urgency.toLowerCase()}">${request.urgency}</span>
                        <span class="request-id">#${request.requestNumber}</span>
                    </div>
                    <div class="request-body">
                        <h4>${request.requestedBy.hospitalName || request.requestedBy.bloodBankName}</h4>
                        <p><i class="fas fa-tint"></i> ${request.bloodGroup} - ${request.unitsRequired} units</p>
                        <p><i class="fas fa-map-marker-alt"></i> ${request.requestedBy.address.city}, ${request.requestedBy.address.state}</p>
                        <p><i class="fas fa-clock"></i> Required by: ${formatDateTime(request.requiredBy)}</p>
                    </div>
                    <div class="request-footer">
                        <button class="btn btn-sm btn-primary" onclick="viewRequestDetails('${request._id}')">
                            View Details
                        </button>
                        <button class="btn btn-sm btn-secondary" onclick="respondToRequest('${request._id}')">
                            I Can Donate
                        </button>
                    </div>
                </div>
            `).join('');
        } else {
            listElement.innerHTML = '<p class="text-center">No urgent requests at the moment</p>';
        }
    } catch (error) {
        console.error('Error loading requests:', error);
    }
}

async function loadMatchingRequests() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/requests', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        const tbody = document.getElementById('requestsTableBody');
        
        if (data.success && data.requests.length > 0) {
            tbody.innerHTML = data.requests.map(request => `
                <tr>
                    <td>${request.requestNumber}</td>
                    <td>${request.requestedBy.hospitalName || request.requestedBy.bloodBankName}<br>
                        <small>${request.requestedBy.address.city}</small>
                    </td>
                    <td><span class="badge">${request.bloodGroup}</span></td>
                    <td>${request.unitsRequired}</td>
                    <td><span class="badge badge-${request.urgency.toLowerCase()}">${request.urgency}</span></td>
                    <td>${formatDateTime(request.requiredBy)}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="respondToRequest('${request._id}')">
                            Respond
                        </button>
                    </td>
                </tr>
            `).join('');
        } else {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">No matching requests found</td></tr>';
        }
    } catch (error) {
        console.error('Error loading matching requests:', error);
    }
}

function setupAvailabilityToggles() {
    const availabilityToggle = document.getElementById('availabilityToggle');
    const emergencyToggle = document.getElementById('emergencyToggle');
    
    availabilityToggle.addEventListener('change', async (e) => {
        await updateAvailability(e.target.checked, emergencyToggle.checked);
    });
    
    emergencyToggle.addEventListener('change', async (e) => {
        await updateAvailability(availabilityToggle.checked, e.target.checked);
    });
}

async function updateAvailability(isAvailable, availableForEmergency) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/availability', {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ isAvailable, availableForEmergency })
        });
        
        const data = await response.json();
        
        if (data.success) {
            updateAvailabilityStatus();
            showNotification('Success', data.message, 'success');
        }
    } catch (error) {
        console.error('Error updating availability:', error);
        showNotification('Error', 'Failed to update availability', 'error');
    }
}

function updateAvailabilityStatus() {
    const isAvailable = document.getElementById('availabilityToggle').checked;
    const isEmergency = document.getElementById('emergencyToggle').checked;
    
    document.getElementById('availabilityStatus').textContent = 
        isAvailable ? 'Available to Donate' : 'Not Available';
    document.getElementById('emergencyStatus').textContent = 
        isEmergency ? 'Emergency On' : 'Emergency Off';
    
    document.getElementById('currentAvailability').textContent = 
        isAvailable ? 'Available' : 'Not Available';
    document.getElementById('currentEmergency').textContent = 
        isEmergency ? 'Available' : 'Not Available';
    document.getElementById('lastUpdated').textContent = formatDateTime(new Date());
}

function setupFormHandlers() {
    // Profile form
    document.getElementById('profileForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await updateProfile();
    });
}

async function loadProfileData() {
    if (!currentUser) return;
    
    document.getElementById('profile_fullName').value = currentUser.fullName || '';
    document.getElementById('profile_email').value = currentUser.email || '';
    document.getElementById('profile_phone').value = currentUser.phone || '';
    document.getElementById('profile_alternatePhone').value = currentUser.alternatePhone || '';
    document.getElementById('profile_bloodGroup').value = currentUser.bloodGroup || '';
    document.getElementById('profile_weight').value = currentUser.weight || '';
    document.getElementById('profile_city').value = currentUser.address?.city || '';
    document.getElementById('profile_state').value = currentUser.address?.state || '';
    document.getElementById('profile_pincode').value = currentUser.address?.pincode || '';
}

async function updateProfile() {
    try {
        const token = localStorage.getItem('token');
        const formData = {
            fullName: document.getElementById('profile_fullName').value,
            phone: document.getElementById('profile_phone').value,
            alternatePhone: document.getElementById('profile_alternatePhone').value,
            weight: parseInt(document.getElementById('profile_weight').value),
            address: {
                city: document.getElementById('profile_city').value,
                state: document.getElementById('profile_state').value,
                pincode: document.getElementById('profile_pincode').value
            }
        };
        
        const response = await fetch('/api/donors/profile', {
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
            
            // Update stored user data
            localStorage.setItem('user', JSON.stringify(data.donor));
            currentUser = data.donor;
        } else {
            alert.className = 'alert alert-error';
            alert.textContent = data.message || 'Failed to update profile';
            alert.style.display = 'block';
        }
        
        setTimeout(() => {
            alert.style.display = 'none';
        }, 3000);
    } catch (error) {
        console.error('Error updating profile:', error);
    }
}

async function loadDonationHistory() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        const historyElement = document.getElementById('donationHistory');
        
        if (data.success && data.donor.donationHistory && data.donor.donationHistory.length > 0) {
            historyElement.innerHTML = data.donor.donationHistory
                .sort((a, b) => new Date(b.donationDate) - new Date(a.donationDate))
                .map((donation, index) => `
                <div class="timeline-item">
                    <div class="timeline-marker">
                        <span>${index + 1}</span>
                    </div>
                    <div class="timeline-content">
                        <div class="donation-header">
                            <h4><i class="fas fa-calendar-check"></i> ${formatDate(donation.donationDate)}</h4>
                            <span class="badge badge-success">${donation.unitsCollected} Unit(s)</span>
                        </div>
                        <div class="donation-details">
                            <p><i class="fas fa-map-marker-alt"></i> <strong>Location:</strong> ${donation.location || 'N/A'}</p>
                            ${donation.bloodBank ? `<p><i class="fas fa-hospital"></i> <strong>Blood Bank:</strong> ${donation.bloodBank.bloodBankName || 'N/A'}</p>` : ''}
                            ${donation.hospital ? `<p><i class="fas fa-hospital-user"></i> <strong>Hospital:</strong> ${donation.hospital.hospitalName || 'N/A'}</p>` : ''}
                            ${donation.remarks ? `<p><i class="fas fa-comment"></i> <strong>Note:</strong> ${donation.remarks}</p>` : ''}
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            historyElement.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <h3>No Donation History Yet</h3>
                    <p>Start your journey as a life-saver by donating blood at a camp or blood bank!</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading donation history:', error);
        document.getElementById('donationHistory').innerHTML = '<p class="text-center error">Error loading donation history</p>';
    }
}

async function loadStatistics() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/statistics', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        if (data.success) {
            const stats = data.statistics;
            document.getElementById('stats_totalDonations').textContent = stats.totalDonations;
            document.getElementById('stats_livesImpacted').textContent = stats.livesImpacted;
            document.getElementById('stats_memberSince').textContent = formatDate(stats.memberSince);
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

function respondToRequest(requestId) {
    // Implementation for responding to request
    showNotification('Info', 'Contact the hospital directly at the number provided', 'info');
}

async function viewRequestDetails(requestId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/requests', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        
        const request = data.requests.find(r => r._id === requestId);
        
        if (!request) {
            alert('Request not found');
            return;
        }
        
        const modal = document.getElementById('requestModal');
        const details = document.getElementById('requestDetails');
        
        details.innerHTML = `
            <div class="request-full-details">
                <div class="detail-header">
                    <h3>Request #${request.requestNumber}</h3>
                    <span class="badge badge-${request.urgency.toLowerCase()}">${request.urgency}</span>
                </div>
                <div class="detail-body">
                    <p><i class="fas fa-hospital"></i> <strong>Requested By:</strong> ${request.requestedBy.hospitalName || request.requestedBy.bloodBankName}</p>
                    <p><i class="fas fa-tint"></i> <strong>Blood Group:</strong> ${request.bloodGroup}</p>
                    <p><i class="fas fa-flask"></i> <strong>Units Required:</strong> ${request.unitsRequired}</p>
                    <p><i class="fas fa-map-marker-alt"></i> <strong>Location:</strong> ${request.requestedBy.address.street}, ${request.requestedBy.address.city}, ${request.requestedBy.address.state} - ${request.requestedBy.address.pincode}</p>
                    <p><i class="fas fa-phone"></i> <strong>Contact:</strong> ${request.requestedBy.phone}</p>
                    <p><i class="fas fa-clock"></i> <strong>Required By:</strong> ${formatDateTime(request.requiredBy)}</p>
                    <p><i class="fas fa-calendar"></i> <strong>Requested On:</strong> ${formatDateTime(request.requestedAt)}</p>
                    <p><i class="fas fa-info-circle"></i> <strong>Status:</strong> <span class="badge badge-info">${request.status}</span></p>
                    ${request.patientName ? `<p><i class="fas fa-user-injured"></i> <strong>Patient:</strong> ${request.patientName}</p>` : ''}
                    ${request.purpose ? `<p><i class="fas fa-notes-medical"></i> <strong>Purpose:</strong> ${request.purpose}</p>` : ''}
                    ${request.additionalNotes ? `<p><i class="fas fa-comment"></i> <strong>Notes:</strong> ${request.additionalNotes}</p>` : ''}
                </div>
                <div class="detail-actions">
                    <button class="btn btn-success" onclick="respondToRequest('${request._id}')">
                        <i class="fas fa-hand-holding-heart"></i> I Can Donate
                    </button>
                    <button class="btn btn-secondary" onclick="closeModal('requestModal')">
                        <i class="fas fa-times"></i> Close
                    </button>
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
        
        // Setup modal close handlers
        const closeBtn = modal.querySelector('.close');
        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };
        
        window.onclick = (event) => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        };
    } catch (error) {
        console.error('Error loading request details:', error);
        alert('Error loading request details');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

function showNotification(title, message, type = 'info') {
    const toast = document.getElementById('notificationToast');
    toast.innerHTML = `<strong>${title}:</strong> ${message}`;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 5000);
}

function updateNotificationCount() {
    const badge = document.getElementById('notificationCount');
    const currentCount = parseInt(badge.textContent) || 0;
    badge.textContent = currentCount + 1;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function navigateToSection(section) {
    const link = document.querySelector(`[data-section="${section}"]`);
    if (link) link.click();
}

// Load Donation Camps
async function loadDonationCamps() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/donation-camps', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        const container = document.getElementById('donationCampsList');
        
        if (!data.success || data.camps.length === 0) {
            container.innerHTML = '<p class="text-center">No upcoming donation camps in your city.</p>';
            return;
        }
        
        // Get donor info to check registration status
        const profileResponse = await fetch('/api/donors/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const profileData = await profileResponse.json();
        const donorId = profileData.donor._id;
        
        container.innerHTML = data.camps.map(camp => {
            const isRegistered = camp.donors && camp.donors.some(d => d.donor && d.donor.toString() === donorId);
            const isFull = camp.actualDonors >= camp.expectedDonors;
            
            return `
            <div class="camp-card" onclick="viewCampDetails('${camp._id}', '${camp.bloodBankId}')">
                <div class="camp-header">
                    <h3>${camp.campName}</h3>
                    <div>
                        <span class="badge badge-${camp.status === 'Planned' ? 'info' : 'success'}">${camp.status}</span>
                        ${isRegistered ? '<span class="badge badge-success" style="margin-left: 5px;"><i class="fas fa-check"></i> Registered</span>' : ''}
                        ${isFull && !isRegistered ? '<span class="badge badge-danger" style="margin-left: 5px;">Full</span>' : ''}
                    </div>
                </div>
                <div class="camp-details">
                    <p><i class="fas fa-hospital"></i> <strong>${camp.bloodBankName}</strong></p>
                    <p><i class="fas fa-map-marker-alt"></i> ${camp.location}</p>
                    <p><i class="fas fa-calendar"></i> ${formatDateTime(camp.startDate)}</p>
                    <p><i class="fas fa-clock"></i> ${formatDateTime(camp.endDate)}</p>
                    <p><i class="fas fa-users"></i> ${camp.actualDonors}/${camp.expectedDonors} registered</p>
                    ${camp.organizer ? `<p><i class="fas fa-user-tie"></i> ${camp.organizer}</p>` : ''}
                    <p><i class="fas fa-phone"></i> ${camp.organizerContact}</p>
                </div>
                <button class="btn btn-primary btn-block">
                    ${isRegistered ? '<i class="fas fa-info-circle"></i> View Details' : '<i class="fas fa-user-plus"></i> Register Now'}
                </button>
            </div>
        `;
        }).join('');
    } catch (error) {
        console.error('Error loading camps:', error);
        document.getElementById('donationCampsList').innerHTML = '<p class="text-center error">Error loading donation camps.</p>';
    }
}

// View Camp Details
function viewCampDetails(campId, bloodBankId) {
    const modal = document.getElementById('campModal');
    const details = document.getElementById('campDetails');
    
    // Setup modal close handlers
    const closeBtn = modal.querySelector('.close');
    if (closeBtn) {
        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };
    }
    
    window.onclick = (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    };
    
    details.innerHTML = `
        <div class="loading-spinner">
            <i class="fas fa-spinner fa-spin"></i> Loading camp details...
        </div>
    `;
    modal.style.display = 'block';
    
    // In a real scenario, you'd fetch detailed camp info
    // For now, just show the camp info we already have
    setTimeout(() => {
        details.innerHTML = `
            <div class="camp-full-details">
                <p class="info-message">
                    <i class="fas fa-info-circle"></i>
                    Come and donate blood at this camp to help save lives!
                    After your donation, you'll receive a certificate of appreciation.
                </p>
                <div class="camp-actions">
                    <button class="btn btn-success" onclick="registerForCamp('${campId}', '${bloodBankId}')">
                        <i class="fas fa-user-plus"></i> Register for Camp
                    </button>
                </div>
            </div>
        `;
    }, 500);
}

// Register for Camp
async function registerForCamp(campId, bloodBankId) {
    try {
        const token = localStorage.getItem('token');
        
        if (!confirm('Are you sure you want to register for this donation camp?')) {
            return;
        }
        
        const response = await fetch('/api/donors/register-camp', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ bloodBankId, campId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showNotification('Registration Successful', data.message, 'success');
            
            // Close modal
            document.getElementById('campModal').style.display = 'none';
            
            // Reload camps to show updated status
            await loadDonationCamps();
        } else {
            showNotification('Registration Failed', data.message, 'error');
        }
    } catch (error) {
        console.error('Error registering for camp:', error);
        showNotification('Error', 'Failed to register for camp. Please try again.', 'error');
    }
}

// Load Certificates
async function loadCertificates() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        const container = document.getElementById('certificatesList');
        
        if (!data.success || !data.donor.certificates || data.donor.certificates.length === 0) {
            container.innerHTML = '<p class="text-center">No certificates yet. Donate blood to earn your first certificate!</p>';
            return;
        }
        
        container.innerHTML = data.donor.certificates.map(cert => `
            <div class="certificate-card" onclick="viewCertificate('${cert.certificateNumber}')">
                <div class="certificate-icon">
                    <i class="fas fa-certificate"></i>
                </div>
                <div class="certificate-info">
                    <h3>Blood Donation Certificate</h3>
                    <p><strong>Certificate No:</strong> ${cert.certificateNumber}</p>
                    <p><strong>Camp:</strong> ${cert.campName}</p>
                    <p><strong>Date:</strong> ${formatDate(cert.campDate)}</p>
                    <p><strong>Blood Group:</strong> ${cert.bloodGroup}</p>
                    <p><strong>Units:</strong> ${cert.unitsCollected}</p>
                    <p><strong>Issued:</strong> ${formatDate(cert.issuedAt)}</p>
                </div>
                <button class="btn btn-primary">View Certificate</button>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading certificates:', error);
        document.getElementById('certificatesList').innerHTML = '<p class="text-center error">Error loading certificates.</p>';
    }
}

// View Certificate
async function viewCertificate(certificateNumber) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        const cert = data.donor.certificates.find(c => c.certificateNumber === certificateNumber);
        
        if (!cert) {
            alert('Certificate not found');
            return;
        }
        
        const modal = document.getElementById('certificateModal');
        const view = document.getElementById('certificateView');
        
        view.innerHTML = `
            <div class="certificate-display">
                <div class="certificate-border">
                    <div class="certificate-content">
                        <div class="certificate-header">
                            <div class="certificate-logo">
                                <i class="fas fa-heartbeat"></i>
                            </div>
                            <h1>Certificate of Appreciation</h1>
                            <p class="certificate-subtitle">Blood Donation</p>
                        </div>
                        
                        <div class="certificate-body">
                            <p class="certificate-text">This is to certify that</p>
                            <h2 class="donor-name">${data.donor.fullName}</h2>
                            <p class="certificate-text">has generously donated</p>
                            <div class="donation-details">
                                <div class="detail-item">
                                    <strong>${cert.unitsCollected} Unit(s)</strong>
                                    <span>Blood Donated</span>
                                </div>
                                <div class="detail-item">
                                    <strong>${cert.bloodGroup}</strong>
                                    <span>Blood Group</span>
                                </div>
                            </div>
                            <p class="certificate-text">at</p>
                            <h3 class="camp-name">${cert.campName}</h3>
                            <p class="camp-location">${cert.campLocation}</p>
                            <p class="camp-date">${formatDate(cert.campDate)}</p>
                            
                            <div class="certificate-message">
                                <p>${cert.message}</p>
                            </div>
                        </div>
                        
                        <div class="certificate-footer">
                            <div class="certificate-number">
                                Certificate No: ${cert.certificateNumber}
                            </div>
                            <div class="issue-date">
                                Issued on: ${formatDate(cert.issuedAt)}
                            </div>
                        </div>
                        
                        <div class="certificate-seal">
                            <i class="fas fa-stamp"></i>
                        </div>
                    </div>
                </div>
                
                <div class="certificate-actions">
                    <button class="btn btn-primary" onclick="window.print()">
                        <i class="fas fa-print"></i> Print Certificate
                    </button>
                    <button class="btn btn-secondary" onclick="downloadCertificate('${certificateNumber}')">
                        <i class="fas fa-download"></i> Download PDF
                    </button>
                </div>
            </div>
        `;
        
        modal.style.display = 'block';
        
        // Setup modal close handlers
        const closeBtn = modal.querySelector('.close');
        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };
        
        window.onclick = (event) => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        };
    } catch (error) {
        console.error('Error viewing certificate:', error);
        alert('Error loading certificate');
    }
}

// Download Certificate as PDF
async function downloadCertificate(certificateNumber) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/donors/profile', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = await response.json();
        const cert = data.donor.certificates.find(c => c.certificateNumber === certificateNumber);
        
        if (!cert) {
            alert('Certificate not found');
            return;
        }
        
        // Create a temporary container for PDF generation
        const pdfContainer = document.createElement('div');
        pdfContainer.style.position = 'absolute';
        pdfContainer.style.left = '-9999px';
        pdfContainer.style.width = '210mm'; // A4 width
        pdfContainer.style.padding = '20mm';
        pdfContainer.style.backgroundColor = 'white';
        pdfContainer.style.fontFamily = 'Poppins, sans-serif';
        
        pdfContainer.innerHTML = `
            <div style="border: 8px solid #d4af37; border-radius: 20px; padding: 40px; background: linear-gradient(135deg, #fff9e6 0%, #ffffff 100%);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <div style="width: 80px; height: 80px; background: linear-gradient(135deg, #d4af37 0%, #f4d03f 100%); border-radius: 50%; display: inline-block; line-height: 80px; margin-bottom: 20px;">
                        <span style="font-size: 40px; color: white;">❤</span>
                    </div>
                    <h1 style="font-size: 42px; color: #d4af37; margin: 10px 0; font-weight: 700; letter-spacing: 2px;">Certificate of Appreciation</h1>
                    <p style="font-size: 18px; color: #666; font-weight: 500;">Blood Donation</p>
                </div>
                
                <div style="text-align: center; margin: 40px 0;">
                    <p style="font-size: 16px; color: #555; margin: 10px 0;">This is to certify that</p>
                    <h2 style="font-size: 36px; color: #2c3e50; margin: 20px 0; font-weight: 700; border-bottom: 2px solid #d4af37; display: inline-block; padding-bottom: 10px;">${data.donor.fullName}</h2>
                    <p style="font-size: 16px; color: #555; margin: 20px 0;">has generously donated</p>
                    
                    <div style="display: flex; justify-content: center; gap: 40px; margin: 30px 0;">
                        <div style="text-align: center;">
                            <strong style="display: block; font-size: 28px; color: #d4af37; margin-bottom: 5px;">${cert.unitsCollected} Unit(s)</strong>
                            <span style="font-size: 14px; color: #777;">Blood Donated</span>
                        </div>
                        <div style="text-align: center;">
                            <strong style="display: block; font-size: 28px; color: #d4af37; margin-bottom: 5px;">${cert.bloodGroup}</strong>
                            <span style="font-size: 14px; color: #777;">Blood Group</span>
                        </div>
                    </div>
                    
                    <p style="font-size: 16px; color: #555; margin: 20px 0;">at</p>
                    <h3 style="font-size: 24px; color: #2c3e50; margin: 10px 0; font-weight: 600;">${cert.campName}</h3>
                    <p style="font-size: 16px; color: #666; margin: 5px 0;">${cert.campLocation}</p>
                    <p style="font-size: 14px; color: #888; margin: 5px 0;">${formatDate(cert.campDate)}</p>
                    
                    <div style="background: rgba(212, 175, 55, 0.1); border-left: 4px solid #d4af37; padding: 20px; margin: 30px 0; text-align: left;">
                        <p style="font-size: 14px; color: #555; line-height: 1.6; margin: 0;">${cert.message}</p>
                    </div>
                </div>
                
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 40px; padding-top: 20px; border-top: 2px solid #d4af37;">
                    <div>
                        <strong style="font-size: 12px; color: #777;">Certificate No:</strong>
                        <span style="font-size: 12px; color: #555; font-weight: 600;">${cert.certificateNumber}</span>
                    </div>
                    <div>
                        <strong style="font-size: 12px; color: #777;">Issued on:</strong>
                        <span style="font-size: 12px; color: #555; font-weight: 600;">${formatDate(cert.issuedAt)}</span>
                    </div>
                </div>
                
                <div style="text-align: center; margin-top: 20px;">
                    <div style="width: 60px; height: 60px; background: linear-gradient(135deg, #d4af37 0%, #f4d03f 100%); border-radius: 50%; display: inline-block; line-height: 60px;">
                        <span style="font-size: 30px; color: white;">✓</span>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(pdfContainer);
        
        // Configure PDF options
        const opt = {
            margin: 10,
            filename: `Blood_Donation_Certificate_${certificateNumber}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        
        // Generate and download PDF
        await html2pdf().set(opt).from(pdfContainer).save();
        
        // Remove temporary container
        document.body.removeChild(pdfContainer);
        
        showNotification('Success', 'Certificate downloaded successfully!', 'success');
    } catch (error) {
        console.error('Error downloading certificate:', error);
        alert('Error downloading certificate. Please try again.');
    }
}

function logout() {
    localStorage.clear();
    window.location.href = '/login.html';
}

// Next Eligibility Calculator
function calculateEligibility(lastDonationDate, totalDonations) {
    const statusIndicator = document.getElementById('statusIndicator');
    const statusTitle = document.getElementById('statusTitle');
    const statusMessage = document.getElementById('statusMessage');
    const timelineProgress = document.getElementById('timelineProgress');
    const timelineMarker = document.getElementById('daysRemaining');
    const lastDonationDateEl = document.getElementById('lastDonationDate');
    const nextEligibleDateEl = document.getElementById('nextEligibleDate');
    const findCampsBtn = document.getElementById('findCampsBtn');
    const eligibilityTimeline = document.getElementById('eligibilityTimeline');
    
    // If never donated
    if (!lastDonationDate || totalDonations === 0) {
        statusIndicator.className = 'status-indicator never-donated';
        statusIndicator.innerHTML = '<i class="fas fa-star"></i>';
        statusTitle.textContent = '🎉 Ready to Start!';
        statusMessage.textContent = 'This will be your first donation! You\'re eligible to donate anytime.';
        eligibilityTimeline.style.display = 'none';
        findCampsBtn.style.display = 'block';
        findCampsBtn.onclick = () => {
            document.querySelector('[data-section="camps"]').click();
        };
        return;
    }
    
    // Show timeline for previous donors
    eligibilityTimeline.style.display = 'block';
    
    const lastDonation = new Date(lastDonationDate);
    const today = new Date();
    const daysSinceLastDonation = Math.floor((today - lastDonation) / (1000 * 60 * 60 * 24));
    const daysRequired = 90; // 3 months
    const daysRemaining = daysRequired - daysSinceLastDonation;
    
    // Calculate next eligible date
    const nextEligibleDate = new Date(lastDonation);
    nextEligibleDate.setDate(nextEligibleDate.getDate() + daysRequired);
    
    // Update timeline labels
    lastDonationDateEl.textContent = formatDate(lastDonationDate);
    nextEligibleDateEl.textContent = formatDate(nextEligibleDate);
    
    // Calculate progress percentage
    const progressPercentage = Math.min((daysSinceLastDonation / daysRequired) * 100, 100);
    timelineProgress.style.width = progressPercentage + '%';
    
    if (daysRemaining <= 0) {
        // Eligible to donate
        statusIndicator.className = 'status-indicator eligible';
        statusIndicator.innerHTML = '<i class="fas fa-check-circle"></i>';
        statusTitle.textContent = '✅ You\'re Eligible!';
        statusMessage.textContent = `Great news! It's been ${daysSinceLastDonation} days since your last donation. You can donate again now!`;
        timelineMarker.textContent = 'Eligible Now!';
        timelineMarker.style.background = 'linear-gradient(135deg, #28a745, #20c997)';
        timelineMarker.style.color = 'white';
        findCampsBtn.style.display = 'block';
        findCampsBtn.onclick = () => {
            document.querySelector('[data-section="camps"]').click();
        };
    } else {
        // Not yet eligible
        statusIndicator.className = 'status-indicator not-eligible';
        statusIndicator.innerHTML = '<i class="fas fa-clock"></i>';
        statusTitle.textContent = '⏳ Please Wait';
        statusMessage.textContent = `You donated ${daysSinceLastDonation} days ago. You can donate again in ${daysRemaining} more day${daysRemaining === 1 ? '' : 's'}.`;
        timelineMarker.textContent = `${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`;
        timelineMarker.style.background = 'white';
        timelineMarker.style.color = '#667eea';
        findCampsBtn.style.display = 'none';
    }
}
