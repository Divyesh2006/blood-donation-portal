// Shared authentication utility functions

// Check if user is authenticated
function isAuthenticated() {
    const token = localStorage.getItem('token');
    if (!token) return false;

    try {
        // Decode JWT token and check expiration
        const payload = JSON.parse(atob(token.split('.')[1]));
        const now = Date.now() / 1000;
        
        if (payload.exp && payload.exp < now) {
            // Token expired
            localStorage.removeItem('token');
            return false;
        }
        
        return true;
    } catch (error) {
        console.error('Error validating token:', error);
        return false;
    }
}

// Get user info from token
function getUserFromToken() {
    const token = localStorage.getItem('token');
    if (!token) return null;

    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userInfo = {
            id: payload.id,
            userType: payload.userType,
            email: payload.email
        };
        // Ensure userType is also stored separately for quick access
        if (userInfo.userType && !localStorage.getItem('userType')) {
            localStorage.setItem('userType', userInfo.userType);
        }
        return userInfo;
    } catch (error) {
        console.error('Error parsing token:', error);
        return null;
    }
}

// Redirect to appropriate dashboard based on user type
function redirectToDashboard() {
    const user = getUserFromToken();
    if (!user) {
        window.location.href = '/login.html';
        return;
    }

    const dashboards = {
        'donor': '/donor-dashboard.html',
        'hospital': '/hospital-dashboard.html',
        'bloodbank': '/bloodbank-dashboard.html',
        'admin': '/admin-dashboard.html'
    };

    const dashboard = dashboards[user.userType];
    if (dashboard && window.location.pathname !== dashboard) {
        window.location.href = dashboard;
    }
}

// Handle API errors globally
async function handleApiResponse(response) {
    if (response.status === 401) {
        // Unauthorized - token expired or invalid
        // Just log the error, don't redirect (let page refresh handle it)
        console.warn('401 Unauthorized - token may be invalid');
        throw new Error('Session expired. Please refresh the page or login again.');
    }
    
    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(error.message || 'Request failed');
    }
    
    return response.json();
}

// Logout function
function logout() {
    // Clear all auth data on explicit logout
    localStorage.clear();
    window.location.href = '/login.html';
}

// Format date for display
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Format datetime for display
function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Validate email format
function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Validate phone number
function isValidPhone(phone) {
    const re = /^[0-9]{10}$/;
    return re.test(phone.replace(/\D/g, ''));
}

// Show loading indicator
function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> Loading...</div>';
    }
}

// Hide loading indicator
function hideLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        const spinner = element.querySelector('.loading-spinner');
        if (spinner) spinner.remove();
    }
}

// Capitalize first letter
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Debounce function for search inputs
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Check if page requires authentication
if (window.location.pathname !== '/login.html' && 
    window.location.pathname !== '/register.html' && 
    window.location.pathname !== '/' && 
    window.location.pathname !== '/index.html') {
    if (!isAuthenticated()) {
        window.location.href = '/login.html';
    }
}
