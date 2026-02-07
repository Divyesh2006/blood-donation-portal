// Admin Dashboard JavaScript
const socket = io();
let currentAdmin = null;
let currentSection = 'dashboard';
let allDonors = [];
let allHospitals = [];
let allBloodBanks = [];
let allRequests = [];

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

    await loadDashboardStats();
    setupNavigation();
    setupSocketListeners();
    setupForms();
});

// Setup navigation
function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            // Skip if it's a direct link (has href attribute without #)
            if (link.getAttribute('href') && !link.getAttribute('href').startsWith('#')) {
                return; // Let the browser handle the navigation
            }
            
            e.preventDefault();
            const section = link.dataset.section;
            if (section) {
                navigateToSection(section);
            }
        });
    });
}

function navigateToSection(section) {
    currentSection = section;

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    const targetLink = document.querySelector(`[data-section="${section}"]`);
    if (targetLink) {
        targetLink.classList.add('active');
    }

    // Show/hide sections
    document.querySelectorAll('.content-section').forEach(sec => {
        sec.classList.remove('active');
    });
    
    const targetSection = document.getElementById(`${section}-section`);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Load section-specific data
    loadSectionData(section);
}

// Load section-specific data
async function loadSectionData(section) {
    switch (section) {
        case 'dashboard':
            await loadDashboardStats();
            break;
        case 'donors':
            await loadDonors();
            break;
        case 'hospitals':
            await loadHospitals();
            break;
        case 'bloodbanks':
            await loadBloodBanks();
            break;
        case 'requests':
            await loadRequests();
            break;
    }
}

// Setup Socket.IO listeners
function setupSocketListeners() {
    socket.on('connect', () => {
        console.log('Connected to server');
        socket.emit('join-dashboard', { userType: 'admin' });
    });

    socket.on('new-blood-request', () => {
        if (currentSection === 'dashboard' || currentSection === 'requests') {
            loadDashboardStats();
            loadRequests();
        }
    });

    socket.on('donor-availability-changed', () => {
        if (currentSection === 'dashboard' || currentSection === 'donors') {
            loadDashboardStats();
            loadDonors();
        }
    });

    socket.on('inventory-updated', () => {
        if (currentSection === 'dashboard' || currentSection === 'bloodbanks') {
            loadDashboardStats();
            loadBloodBanks();
        }
    });
}

// Load dashboard statistics
async function loadDashboardStats() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/dashboard', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401 || response.status === 403) {
            console.warn('Auth error loading stats');
            if (response.status === 403) {
                const userType = localStorage.getItem('userType');
                const mainContent = document.getElementById('main-content') || document.body;
                mainContent.innerHTML = `
                    <div style="text-align:center; padding:50px; background:white; border-radius:10px; margin:20px;">
                        <h2>❌ Wrong Dashboard</h2>
                        <p style="font-size:18px; margin:20px 0;">You're logged in as <strong>${userType || 'unknown'}</strong>, but this is the Admin Dashboard.</p>
                        <p style="margin:20px 0;">Please go to your correct dashboard:</p>
                        <div style="display:flex; gap:15px; justify-content:center; margin-top:30px; flex-wrap:wrap;">
                            ${userType === 'donor' ? '<a href="/donor-dashboard.html" style="padding:12px 24px; background:#28a745; color:white; text-decoration:none; border-radius:5px;">Go to Donor Dashboard</a>' : ''}
                            ${userType === 'hospital' ? '<a href="/hospital-dashboard.html" style="padding:12px 24px; background:#17a2b8; color:white; text-decoration:none; border-radius:5px;">Go to Hospital Dashboard</a>' : ''}
                            ${userType === 'bloodbank' ? '<a href="/bloodbank-dashboard.html" style="padding:12px 24px; background:#dc3545; color:white; text-decoration:none; border-radius:5px;">Go to Blood Bank Dashboard</a>' : ''}
                            <button onclick="localStorage.clear(); window.location.href='/login.html'" style="padding:12px 24px; background:#6c757d; color:white; border:none; border-radius:5px; cursor:pointer;">Logout & Login as Admin</button>
                        </div>
                    </div>
                `;
            }
            return;
        }

        if (response.ok) {
            const data = await response.json();
            console.log('Dashboard data received:', data);
            updateDashboardUI(data.statistics);
        } else {
            throw new Error('Failed to load dashboard stats');
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        showNotification('Error', 'Failed to load dashboard statistics', 'error');
    }
}

// Update dashboard UI with stats
function updateDashboardUI(statistics) {
    const overview = statistics.overview || {};
    
    document.getElementById('totalDonors').textContent = overview.totalDonors || 0;
    document.getElementById('availableDonors').textContent = `${overview.availableDonors || 0} Available`;
    document.getElementById('totalHospitals').textContent = overview.totalHospitals || 0;
    document.getElementById('totalBloodBanks').textContent = overview.totalBloodBanks || 0;
    document.getElementById('openRequests').textContent = overview.openRequests || 0;
    document.getElementById('criticalRequests').textContent = `${overview.criticalRequests || 0} Critical`;

    // Display blood group distribution
    if (statistics.bloodGroupDistribution) {
        displayBloodGroupChart(statistics.bloodGroupDistribution);
    }

    // Display recent activity
    if (statistics.recentActivity) {
        displayRecentActivity(statistics.recentActivity);
    }
}

// Display blood group distribution
function displayBloodGroupChart(distribution) {
    const container = document.getElementById('bloodGroupChart');
    
    // Convert array format [{_id: 'A+', count: 5}] to object format {A+: 5}
    const distributionObj = {};
    if (Array.isArray(distribution)) {
        distribution.forEach(item => {
            distributionObj[item._id] = item.count;
        });
    } else {
        Object.assign(distributionObj, distribution);
    }
    
    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    let html = '<div class="blood-distribution-grid">';

    bloodGroups.forEach(group => {
        const count = distributionObj[group] || 0;
        html += `
            <div class="blood-dist-item">
                <div class="blood-type-label">${group}</div>
                <div class="blood-count">${count}</div>
                <div class="blood-bar">
                    <div class="blood-bar-fill" style="width: ${Math.min(count * 2, 100)}%"></div>
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

// Display recent activity
function displayRecentActivity(activityData) {
    const container = document.getElementById('recentActivity');
    
    if (!activityData) {
        container.innerHTML = '<p class="text-center">No recent activity</p>';
        return;
    }

    const activities = [];
    
    // Add recent donors
    if (activityData.recentDonors && activityData.recentDonors.length > 0) {
        activityData.recentDonors.forEach(donor => {
            activities.push({
                type: 'donor',
                message: `New donor registered: ${donor.fullName} (${donor.bloodGroup})`,
                timestamp: donor.createdAt,
                verified: donor.isVerified
            });
        });
    }
    
    // Add recent requests
    if (activityData.recentRequests && activityData.recentRequests.length > 0) {
        activityData.recentRequests.forEach(request => {
            const requester = request.requestedBy?.hospitalName || request.requestedBy?.bloodBankName || 'Unknown';
            activities.push({
                type: 'request',
                message: `Blood request for ${request.bloodGroup} by ${requester}`,
                timestamp: request.requestedAt,
                urgency: request.urgency
            });
        });
    }
    
    // Sort by timestamp
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    if (activities.length === 0) {
        container.innerHTML = '<p class="text-center">No recent activity</p>';
        return;
    }

    container.innerHTML = `
        <div class="activity-list">
            ${activities.slice(0, 10).map(activity => `
                <div class="activity-item">
                    <div class="activity-icon">
                        <i class="fas ${getActivityIcon(activity.type)}"></i>
                    </div>
                    <div class="activity-content">
                        <p>${activity.message}</p>
                        <small>${new Date(activity.timestamp).toLocaleString()}</small>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

// Load all donors
let currentCityFilter = null;

async function loadDonors(city = null) {
    try {
        const token = localStorage.getItem('token');
        let url = '/api/admin/donors?limit=10000';
        if (city) {
            url += `&city=${encodeURIComponent(city)}`;
        }
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            allDonors = data.donors || [];
            currentCityFilter = city;
            displayDonors(allDonors);
        }
    } catch (error) {
        console.error('Error loading donors:', error);
        showNotification('Error', 'Failed to load donors', 'error');
    }
}

// Get city statistics
function getCityStatistics(donors) {
    const cityStats = {};
    donors.forEach(donor => {
        const city = donor.address?.city || 'Unknown';
        if (!cityStats[city]) {
            cityStats[city] = {
                total: 0,
                available: 0,
                bloodGroups: {}
            };
        }
        cityStats[city].total++;
        if (donor.isAvailable) cityStats[city].available++;
        
        const bg = donor.bloodGroup;
        if (!cityStats[city].bloodGroups[bg]) {
            cityStats[city].bloodGroups[bg] = 0;
        }
        cityStats[city].bloodGroups[bg]++;
    });
    return cityStats;
}

// Display donors table
function displayDonors(donors) {
    const container = document.getElementById('donorsTable');
    
    if (!donors || donors.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-users"></i><p>No donors found</p></div>';
        return;
    }
    
    const bloodGroupFilter = document.getElementById('donorBloodGroupFilter')?.value;
    
    // Calculate city statistics from the provided donors array
    const cityStats = getCityStatistics(donors);
    const cities = Object.keys(cityStats).sort();
    
    // If no city filter is selected AND no blood group filter, show ONLY city cards
    if (!currentCityFilter && !bloodGroupFilter) {
        let html = `
            <div style="margin-bottom: 24px;">
                <div style="margin-bottom: 24px; text-align: center;">
                    <h2 style="color: #667eea; font-size: 32px; margin-bottom: 8px;">
                        <i class="fas fa-map-marked-alt"></i> Select a City
                    </h2>
                    <p style="color: #6b7280; font-size: 16px;">
                        Click on any city to view donors in that location
                    </p>
                </div>
                
                <div class="city-filter-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px;">
                    ${cities.map(city => `
                        <div class="city-card" onclick="loadDonors('${city}')" style="
                            background: linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%);
                            border: 2px solid rgba(102, 126, 234, 0.3);
                            border-radius: 16px;
                            padding: 24px;
                            cursor: pointer;
                            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                            position: relative;
                            overflow: hidden;
                        " onmouseover="this.style.transform='translateY(-6px) scale(1.02)'; this.style.boxShadow='0 12px 32px rgba(102, 126, 234, 0.25)'; this.style.borderColor='rgba(102, 126, 234, 0.6)'" 
                           onmouseout="this.style.transform='translateY(0) scale(1)'; this.style.boxShadow='none'; this.style.borderColor='rgba(102, 126, 234, 0.3)'">
                            <div style="position: absolute; top: -20px; right: -20px; width: 100px; height: 100px; background: radial-gradient(circle, rgba(102, 126, 234, 0.1) 0%, transparent 70%); border-radius: 50%;"></div>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; position: relative; z-index: 1;">
                                <h4 style="margin: 0; color: #667eea; font-size: 18px; font-weight: 700;">
                                    <i class="fas fa-city"></i> ${city}
                                </h4>
                                <i class="fas fa-arrow-right" style="color: #764ba2; font-size: 20px;"></i>
                            </div>
                            <div style="position: relative; z-index: 1;">
                                <div style="font-size: 36px; font-weight: 800; color: #1f2937; margin: 12px 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
                                    ${cityStats[city].total}
                                </div>
                                <div style="font-size: 14px; color: #6b7280; margin-bottom: 12px;">
                                    Total Donors
                                </div>
                                <div style="display: flex; gap: 12px; margin-top: 12px;">
                                    <div style="flex: 1; background: rgba(16, 185, 129, 0.1); padding: 8px; border-radius: 8px; text-align: center;">
                                        <div style="font-size: 18px; font-weight: 700; color: #10b981;">
                                            ${cityStats[city].available}
                                        </div>
                                        <div style="font-size: 11px; color: #059669; margin-top: 2px;">
                                            <i class="fas fa-check-circle"></i> Available
                                        </div>
                                    </div>
                                    <div style="flex: 1; background: rgba(239, 68, 68, 0.1); padding: 8px; border-radius: 8px; text-align: center;">
                                        <div style="font-size: 18px; font-weight: 700; color: #ef4444;">
                                            ${cityStats[city].total - cityStats[city].available}
                                        </div>
                                        <div style="font-size: 11px; color: #dc2626; margin-top: 2px;">
                                            <i class="fas fa-clock"></i> Unavailable
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        container.innerHTML = html;
        return; // Stop here - don't show the table
    }
    
    // If blood group is filtered but no city selected, show filtered by blood group across all cities
    if (!currentCityFilter && bloodGroupFilter) {
        let html = `
            <div style="margin-bottom: 24px;">
                <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 20px; padding: 20px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%); border-radius: 12px; border: 2px solid rgba(102, 126, 234, 0.2);">
                    <button onclick="document.getElementById('donorBloodGroupFilter').value=''; filterDonors();" class="btn" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; padding: 10px 20px; border-radius: 10px; cursor: pointer; font-weight: 600; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                        <i class="fas fa-arrow-left"></i> Show All Blood Groups
                    </button>
                    <div style="flex: 1;">
                        <h3 style="margin: 0; color: #667eea; font-size: 24px;">
                            <i class="fas fa-tint"></i> Blood Group: <span class="blood-badge ${bloodGroupFilter.replace('+', 'pos').replace('-', 'neg')}">${bloodGroupFilter}</span>
                        </h3>
                        <p style="margin: 4px 0 0 0; color: #6b7280; font-size: 14px;">
                            Showing ${donors.length} donors with blood group ${bloodGroupFilter} across all cities
                        </p>
                    </div>
                </div>
            </div>
        `;
        
        container.innerHTML = html + `<div class="table-responsive">
            <table class="data-table elegant-table">
                <thead>
                    <tr>
                        <th><i class="fas fa-user"></i> Full Name</th>
                        <th><i class="fas fa-envelope"></i> Email</th>
                        <th><i class="fas fa-tint"></i> Blood Group</th>
                        <th><i class="fas fa-phone"></i> Phone</th>
                        <th><i class="fas fa-map-marker-alt"></i> City</th>
                        <th><i class="fas fa-birthday-cake"></i> Age</th>
                        <th><i class="fas fa-weight"></i> Weight</th>
                        <th><i class="fas fa-venus-mars"></i> Gender</th>
                        <th><i class="fas fa-check-circle"></i> Available</th>
                        <th><i class="fas fa-calendar"></i> Last Donation</th>
                        <th><i class="fas fa-certificate"></i> Status</th>
                        <th><i class="fas fa-cogs"></i> Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${donors.map(donor => {
                        const age = donor.dateOfBirth ? Math.floor((new Date() - new Date(donor.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)) : 'N/A';
                        const lastDonation = donor.lastDonationDate ? new Date(donor.lastDonationDate).toLocaleDateString() : 'Never';
                        return `
                        <tr>
                            <td><strong>${donor.fullName}</strong></td>
                            <td><small>${donor.email}</small></td>
                            <td><span class="blood-badge ${donor.bloodGroup.replace('+', 'pos').replace('-', 'neg')}">${donor.bloodGroup}</span></td>
                            <td><i class="fas fa-phone-alt"></i> ${donor.phone || donor.contactInfo?.phone || 'N/A'}</td>
                            <td><i class="fas fa-city"></i> ${donor.address?.city || 'N/A'}</td>
                            <td>${age} years</td>
                            <td>${donor.weight || 'N/A'} kg</td>
                            <td><i class="fas fa-${donor.gender === 'Male' ? 'mars' : 'venus'}"></i> ${donor.gender || 'N/A'}</td>
                            <td>
                                <span class="status-badge ${donor.isAvailable ? 'status-active' : 'status-inactive'}">
                                    <i class="fas fa-circle"></i> ${donor.isAvailable ? 'Available' : 'Unavailable'}
                                </span>
                            </td>
                            <td><small>${lastDonation}</small></td>
                            <td>
                                <span class="status-badge ${donor.isVerified ? 'status-verified' : 'status-pending'}">
                                    <i class="fas fa-${donor.isVerified ? 'check-circle' : 'clock'}"></i> ${donor.isVerified ? 'Verified' : 'Pending'}
                                </span>
                            </td>
                            <td class="action-buttons">
                                ${!donor.isVerified ? 
                                    `<button class="btn-action btn-verify" onclick="verifyUser('donor', '${donor._id}')" title="Verify">
                                        <i class="fas fa-check"></i>
                                    </button>` : ''}
                                <button class="btn-action btn-delete" onclick="deleteUser('donor', '${donor._id}')" title="Delete">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
        </div>`;
        return;
    }
    
    // If a city is selected, show the city header and donors table
    let html = `
        <div style="margin-bottom: 24px;">
            <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 20px; padding: 20px; background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%); border-radius: 12px; border: 2px solid rgba(102, 126, 234, 0.2);">
                <button onclick="loadDonors(null); document.getElementById('donorBloodGroupFilter').value='';" class="btn" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; padding: 10px 20px; border-radius: 10px; cursor: pointer; font-weight: 600; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                    <i class="fas fa-arrow-left"></i> Back to Cities
                </button>
                <div style="flex: 1;">
                    <h3 style="margin: 0; color: #667eea; font-size: 24px;">
                        <i class="fas fa-map-marker-alt"></i> ${currentCityFilter}
                        ${bloodGroupFilter ? `<span class="blood-badge ${bloodGroupFilter.replace('+', 'pos').replace('-', 'neg')}" style="margin-left: 10px;">${bloodGroupFilter}</span>` : ''}
                    </h3>
                    <p style="margin: 4px 0 0 0; color: #6b7280; font-size: 14px;">
                        Showing ${donors.length} donors${bloodGroupFilter ? ` with blood group ${bloodGroupFilter}` : ''} in this city
                    </p>
                </div>
            </div>
        </div>
    `;
    
    html += `<div class="table-responsive">
        <table class="elegant-table">`;
    container.innerHTML = `
        <div class="table-responsive">
            <table class="data-table elegant-table">
                <thead>
                    <tr>
                        <th><i class="fas fa-user"></i> Full Name</th>
                        <th><i class="fas fa-envelope"></i> Email</th>
                        <th><i class="fas fa-tint"></i> Blood Group</th>
                        <th><i class="fas fa-phone"></i> Phone</th>
                        <th><i class="fas fa-map-marker-alt"></i> City</th>
                        <th><i class="fas fa-birthday-cake"></i> Age</th>
                        <th><i class="fas fa-weight"></i> Weight</th>
                        <th><i class="fas fa-venus-mars"></i> Gender</th>
                        <th><i class="fas fa-check-circle"></i> Available</th>
                        <th><i class="fas fa-calendar"></i> Last Donation</th>
                        <th><i class="fas fa-certificate"></i> Status</th>
                        <th><i class="fas fa-cogs"></i> Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${donors.map(donor => {
                        const age = donor.dateOfBirth ? Math.floor((new Date() - new Date(donor.dateOfBirth)) / (365.25 * 24 * 60 * 60 * 1000)) : 'N/A';
                        const lastDonation = donor.lastDonationDate ? new Date(donor.lastDonationDate).toLocaleDateString() : 'Never';
                        return `
                        <tr>
                            <td><strong>${donor.fullName}</strong></td>
                            <td><small>${donor.email}</small></td>
                            <td><span class="blood-badge ${donor.bloodGroup.replace('+', 'pos').replace('-', 'neg')}">${donor.bloodGroup}</span></td>
                            <td><i class="fas fa-phone-alt"></i> ${donor.phone || donor.contactInfo?.phone || 'N/A'}</td>
                            <td><i class="fas fa-city"></i> ${donor.address?.city || 'N/A'}</td>
                            <td>${age} years</td>
                            <td>${donor.weight || 'N/A'} kg</td>
                            <td><i class="fas fa-${donor.gender === 'Male' ? 'mars' : 'venus'}"></i> ${donor.gender || 'N/A'}</td>
                            <td>
                                <span class="status-badge ${donor.isAvailable ? 'status-active' : 'status-inactive'}">
                                    <i class="fas fa-circle"></i> ${donor.isAvailable ? 'Available' : 'Unavailable'}
                                </span>
                            </td>
                            <td><small>${lastDonation}</small></td>
                            <td>
                                <span class="status-badge ${donor.isVerified ? 'status-verified' : 'status-pending'}">
                                    <i class="fas fa-${donor.isVerified ? 'check-circle' : 'clock'}"></i> ${donor.isVerified ? 'Verified' : 'Pending'}
                                </span>
                            </td>
                            <td class="action-buttons">
                                ${!donor.isVerified ? 
                                    `<button class="btn-action btn-verify" onclick="verifyUser('donor', '${donor._id}')" title="Verify">
                                        <i class="fas fa-check"></i>
                                    </button>` : ''}
                                <button class="btn-action btn-delete" onclick="deleteUser('donor', '${donor._id}')" title="Delete">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Filter donors
function filterDonors() {
    const bloodGroup = document.getElementById('donorBloodGroupFilter').value;
    
    // If we're in city view, filter only that city's donors
    let donorsToFilter = allDonors;
    if (currentCityFilter) {
        donorsToFilter = allDonors.filter(donor => donor.address?.city === currentCityFilter);
    }
    
    if (!bloodGroup) {
        displayDonors(donorsToFilter);
        return;
    }

    const filtered = donorsToFilter.filter(donor => donor.bloodGroup === bloodGroup);
    displayDonors(filtered);
}

// Load all hospitals
async function loadHospitals() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/hospitals?limit=100', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            allHospitals = data.hospitals || [];
            displayHospitals(allHospitals);
        }
    } catch (error) {
        console.error('Error loading hospitals:', error);
        showNotification('Error', 'Failed to load hospitals', 'error');
    }
}

// Display hospitals table
function displayHospitals(hospitals) {
    const container = document.getElementById('hospitalsTable');
    
    if (!hospitals || hospitals.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-hospital"></i><p>No hospitals found</p></div>';
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="data-table elegant-table">
                <thead>
                    <tr>
                        <th><i class="fas fa-hospital-alt"></i> Hospital Name</th>
                        <th><i class="fas fa-id-card"></i> Registration No.</th>
                        <th><i class="fas fa-building"></i> Type</th>
                        <th><i class="fas fa-envelope"></i> Email</th>
                        <th><i class="fas fa-phone"></i> Phone</th>
                        <th><i class="fas fa-phone-volume"></i> Emergency</th>
                        <th><i class="fas fa-map-marker-alt"></i> Location</th>
                        <th><i class="fas fa-bed"></i> Beds (Available/Total)</th>
                        <th><i class="fas fa-user-md"></i> Contact Person</th>
                        <th><i class="fas fa-certificate"></i> Status</th>
                        <th><i class="fas fa-cogs"></i> Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${hospitals.map(hospital => `
                        <tr>
                            <td><strong>${hospital.hospitalName}</strong></td>
                            <td><code>${hospital.registrationNumber}</code></td>
                            <td><span class="type-badge type-${hospital.hospitalType?.toLowerCase().replace(' ', '-')}">${hospital.hospitalType || 'N/A'}</span></td>
                            <td><small>${hospital.email}</small></td>
                            <td><i class="fas fa-phone-alt"></i> ${hospital.phone || 'N/A'}</td>
                            <td><i class="fas fa-ambulance"></i> ${hospital.emergencyPhone || 'N/A'}</td>
                            <td>
                                <i class="fas fa-map-pin"></i> ${hospital.address?.city || 'N/A'}, ${hospital.address?.state || ''}<br>
                                <small class="text-muted">${hospital.address?.street || ''}</small>
                            </td>
                            <td>
                                <span class="bed-info">
                                    <strong class="text-success">${hospital.availableBeds || 0}</strong> / ${hospital.totalBeds || 0}
                                    <br><small class="text-muted">${hospital.totalBeds ? Math.round((hospital.availableBeds / hospital.totalBeds) * 100) : 0}% available</small>
                                </span>
                            </td>
                            <td>
                                <strong>${hospital.contactPerson?.name || 'N/A'}</strong><br>
                                <small class="text-muted">${hospital.contactPerson?.designation || ''}</small>
                            </td>
                            <td>
                                <span class="status-badge ${hospital.isVerified ? 'status-verified' : 'status-pending'}">
                                    <i class="fas fa-${hospital.isVerified ? 'check-circle' : 'clock'}"></i> ${hospital.isVerified ? 'Verified' : 'Pending'}
                                </span>
                                ${hospital.isActive ? '<br><span class="status-badge status-active"><i class="fas fa-circle"></i> Active</span>' : '<br><span class="status-badge status-inactive"><i class="fas fa-circle"></i> Inactive</span>'}
                            </td>
                            <td class="action-buttons">
                                ${!hospital.isVerified ? 
                                    `<button class="btn-action btn-verify" onclick="verifyUser('hospital', '${hospital._id}')" title="Verify">
                                        <i class="fas fa-check"></i>
                                    </button>` : ''}
                                <button class="btn-action btn-delete" onclick="deleteUser('hospital', '${hospital._id}')" title="Delete">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Load all blood banks
async function loadBloodBanks() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/bloodbanks?limit=100', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            allBloodBanks = data.bloodBanks || [];
            displayBloodBanks(allBloodBanks);
        }
    } catch (error) {
        console.error('Error loading blood banks:', error);
        showNotification('Error', 'Failed to load blood banks', 'error');
    }
}

// Display blood banks table
function displayBloodBanks(bloodBanks) {
    const container = document.getElementById('bloodBanksTable');
    
    if (!bloodBanks || bloodBanks.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-hospital"></i><p>No blood banks found</p></div>';
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="data-table elegant-table">
                <thead>
                    <tr>
                        <th><i class="fas fa-hospital"></i> Blood Bank Name</th>
                        <th><i class="fas fa-id-badge"></i> License No.</th>
                        <th><i class="fas fa-building"></i> Type</th>
                        <th><i class="fas fa-envelope"></i> Email</th>
                        <th><i class="fas fa-phone"></i> Phone</th>
                        <th><i class="fas fa-phone-volume"></i> Emergency</th>
                        <th><i class="fas fa-map-marker-alt"></i> Location</th>
                        <th><i class="fas fa-tint"></i> Inventory</th>
                        <th><i class="fas fa-clock"></i> Service</th>
                        <th><i class="fas fa-user"></i> Contact Person</th>
                        <th><i class="fas fa-certificate"></i> Status</th>
                        <th><i class="fas fa-cogs"></i> Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${bloodBanks.map(bank => {
                        const totalUnits = bank.bloodInventory?.reduce((sum, inv) => sum + inv.unitsAvailable, 0) || 0;
                        const inventoryPreview = bank.bloodInventory?.slice(0, 3).map(inv => 
                            `${inv.bloodGroup}: ${inv.unitsAvailable}`
                        ).join(', ') || 'N/A';
                        
                        return `
                        <tr>
                            <td><strong>${bank.bloodBankName}</strong></td>
                            <td><code>${bank.licenseNumber}</code></td>
                            <td><span class="type-badge type-${bank.bloodBankType?.toLowerCase().replace(' ', '-')}">${bank.bloodBankType || 'N/A'}</span></td>
                            <td><small>${bank.email}</small></td>
                            <td><i class="fas fa-phone-alt"></i> ${bank.phone || 'N/A'}</td>
                            <td><i class="fas fa-ambulance"></i> ${bank.emergencyPhone || 'N/A'}</td>
                            <td>
                                <i class="fas fa-map-pin"></i> ${bank.address?.city || 'N/A'}, ${bank.address?.state || ''}<br>
                                <small class="text-muted">${bank.address?.street || ''}</small>
                            </td>
                            <td>
                                <strong class="text-danger">${totalUnits} units</strong><br>
                                <small class="text-muted">${inventoryPreview}</small>
                            </td>
                            <td>
                                ${bank.is24x7 ? 
                                    '<span class="service-badge service-24x7"><i class="fas fa-clock"></i> 24x7</span>' : 
                                    '<span class="service-badge service-regular"><i class="fas fa-business-time"></i> Regular</span>'}
                            </td>
                            <td>
                                <strong>${bank.contactPerson?.name || 'N/A'}</strong><br>
                                <small class="text-muted">${bank.contactPerson?.designation || ''}</small>
                            </td>
                            <td>
                                <span class="status-badge ${bank.isVerified ? 'status-verified' : 'status-pending'}">
                                    <i class="fas fa-${bank.isVerified ? 'check-circle' : 'clock'}"></i> ${bank.isVerified ? 'Verified' : 'Pending'}
                                </span>
                                ${bank.isActive ? '<br><span class="status-badge status-active"><i class="fas fa-circle"></i> Active</span>' : '<br><span class="status-badge status-inactive"><i class="fas fa-circle"></i> Inactive</span>'}
                            </td>
                            <td class="action-buttons">
                                ${!bank.isVerified ? 
                                    `<button class="btn-action btn-verify" onclick="verifyUser('bloodbank', '${bank._id}')" title="Verify">
                                        <i class="fas fa-check"></i>
                                    </button>` : ''}
                                <button class="btn-action btn-delete" onclick="deleteUser('bloodbank', '${bank._id}')" title="Delete">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Load all requests
async function loadRequests() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/requests', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            allRequests = data.requests || data || [];
            displayRequests(allRequests);
        }
    } catch (error) {
        console.error('Error loading requests:', error);
        showNotification('Error', 'Failed to load requests', 'error');
    }
}

// Display requests table
function displayRequests(requests) {
    const container = document.getElementById('requestsTable');
    
    if (!requests || requests.length === 0) {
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
                    <th>Matched Donors</th>
                    <th>Date</th>
                </tr>
            </thead>
            <tbody>
                ${requests.map(request => `
                    <tr>
                        <td>${request.requestNumber || request._id}</td>
                        <td>${request.requestedBy?.hospitalName || 'N/A'}</td>
                        <td><span class="blood-type">${request.bloodGroup}</span></td>
                        <td>${request.unitsNeeded}</td>
                        <td><span class="badge badge-${getUrgencyClass(request.urgency)}">${request.urgency}</span></td>
                        <td><span class="badge badge-${getStatusClass(request.status)}">${request.status}</span></td>
                        <td>${request.matchedDonors?.length || 0}</td>
                        <td>${new Date(request.createdAt).toLocaleDateString()}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Filter requests
function filterRequests() {
    const status = document.getElementById('requestStatusFilter').value;
    
    if (!status) {
        displayRequests(allRequests);
        return;
    }

    const filtered = allRequests.filter(request => request.status === status);
    displayRequests(filtered);
}

// Verify user
async function verifyUser(userType, userId) {
    if (!confirm(`Are you sure you want to verify this ${userType}?`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/verify/${userType}/${userId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            showNotification('Success', `${userType} verified successfully`, 'success');
            
            // Reload the appropriate section
            if (userType === 'donor') await loadDonors();
            else if (userType === 'hospital') await loadHospitals();
            else if (userType === 'bloodbank') await loadBloodBanks();
            
            await loadDashboardStats();
        } else {
            const error = await response.json();
            showNotification('Error', error.message || 'Failed to verify user', 'error');
        }
    } catch (error) {
        console.error('Error verifying user:', error);
        showNotification('Error', 'Failed to verify user', 'error');
    }
}

// Delete user
async function deleteUser(userType, userId) {
    if (!confirm(`Are you sure you want to delete this ${userType}? This action cannot be undone.`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/user/${userType}/${userId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            showNotification('Success', `${userType} deleted successfully`, 'success');
            
            // Reload the appropriate section
            if (userType === 'donor') await loadDonors();
            else if (userType === 'hospital') await loadHospitals();
            else if (userType === 'bloodbank') await loadBloodBanks();
            
            await loadDashboardStats();
        } else {
            const error = await response.json();
            showNotification('Error', error.message || 'Failed to delete user', 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showNotification('Error', 'Failed to delete user', 'error');
    }
}

// Setup forms
function setupForms() {
    document.getElementById('broadcastForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await sendBroadcast();
    });
}

// Send broadcast notification
async function sendBroadcast() {
    try {
        const formData = {
            title: document.getElementById('broadcast_title').value,
            message: document.getElementById('broadcast_message').value,
            audience: document.getElementById('broadcast_audience').value,
            urgency: document.getElementById('broadcast_urgency').value
        };

        const token = localStorage.getItem('token');
        const response = await fetch('/api/admin/broadcast', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (response.ok) {
            showAlert('broadcastAlert', 'Broadcast sent successfully!', 'success');
            document.getElementById('broadcastForm').reset();
        } else {
            const error = await response.json();
            showAlert('broadcastAlert', error.message || 'Failed to send broadcast', 'error');
        }
    } catch (error) {
        console.error('Error sending broadcast:', error);
        showAlert('broadcastAlert', 'Failed to send broadcast', 'error');
    }
}

// Generate report
async function generateReport(reportType) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/admin/reports?type=${reportType}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displayReport(reportType, data);
        } else {
            showNotification('Error', 'Failed to generate report', 'error');
        }
    } catch (error) {
        console.error('Error generating report:', error);
        showNotification('Error', 'Failed to generate report', 'error');
    }
}

// Display report
function displayReport(type, data) {
    const container = document.getElementById('reportOutput');
    
    let html = `<div class="report-container">
        <h3>${type.charAt(0).toUpperCase() + type.slice(1)} Report</h3>
        <div class="report-content">`;

    if (type === 'donations') {
        html += `
            <p>Total Donations: <strong>${data.totalDonations || 0}</strong></p>
            <p>This Month: <strong>${data.thisMonth || 0}</strong></p>
            <p>Average per Day: <strong>${data.avgPerDay || 0}</strong></p>
        `;
    } else if (type === 'requests') {
        html += `
            <p>Total Requests: <strong>${data.totalRequests || 0}</strong></p>
            <p>Fulfilled: <strong>${data.fulfilled || 0}</strong></p>
            <p>Fulfillment Rate: <strong>${data.fulfillmentRate || 0}%</strong></p>
        `;
    } else if (type === 'users') {
        html += `
            <p>Total Users: <strong>${data.totalUsers || 0}</strong></p>
            <p>Donors: <strong>${data.donors || 0}</strong></p>
            <p>Hospitals: <strong>${data.hospitals || 0}</strong></p>
            <p>Blood Banks: <strong>${data.bloodBanks || 0}</strong></p>
        `;
    } else if (type === 'inventory') {
        html += '<h4>Blood Inventory Across All Banks</h4>';
        Object.entries(data.inventory || {}).forEach(([group, units]) => {
            html += `<p>${group}: <strong>${units} units</strong></p>`;
        });
    }

    html += `</div></div>`;
    container.innerHTML = html;
}

// Helper functions
function getActivityIcon(type) {
    const icons = {
        'registration': 'fa-user-plus',
        'request': 'fa-file-medical',
        'donation': 'fa-tint',
        'verification': 'fa-check-circle',
        'default': 'fa-circle'
    };
    return icons[type] || icons.default;
}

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
