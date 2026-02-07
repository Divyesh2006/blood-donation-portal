// Registration Form Handler

document.addEventListener('DOMContentLoaded', () => {
    // User type switching
    const userTypeBtns = document.querySelectorAll('.user-type-btn');
    const forms = document.querySelectorAll('.registration-form');
    
    userTypeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons
            userTypeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Hide all forms
            forms.forEach(f => f.classList.remove('active'));
            
            // Show selected form
            const userType = btn.dataset.type;
            document.getElementById(`${userType}Form`).classList.add('active');
        });
    });
    
    // Donor Registration
    document.getElementById('donorForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = {
            userType: 'donor',
            fullName: document.getElementById('donor_fullName').value,
            email: document.getElementById('donor_email').value,
            password: document.getElementById('donor_password').value,
            phone: document.getElementById('donor_phone').value,
            dateOfBirth: document.getElementById('donor_dob').value,
            gender: document.getElementById('donor_gender').value,
            bloodGroup: document.getElementById('donor_bloodGroup').value,
            weight: parseInt(document.getElementById('donor_weight').value),
            address: {
                city: document.getElementById('donor_city').value,
                state: document.getElementById('donor_state').value,
                pincode: document.getElementById('donor_pincode').value
            }
        };
        
        await registerUser(formData, 'donor');
    });
    
    // Hospital Registration
    document.getElementById('hospitalForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = {
            userType: 'hospital',
            hospitalName: document.getElementById('hospital_name').value,
            registrationNumber: document.getElementById('hospital_regNumber').value,
            email: document.getElementById('hospital_email').value,
            password: document.getElementById('hospital_password').value,
            phone: document.getElementById('hospital_phone').value,
            hospitalType: document.getElementById('hospital_type').value,
            address: {
                street: document.getElementById('hospital_street').value,
                city: document.getElementById('hospital_city').value,
                state: document.getElementById('hospital_state').value,
                pincode: document.getElementById('hospital_pincode').value
            },
            contactPerson: {
                name: document.getElementById('hospital_contactPerson').value
            }
        };
        
        await registerUser(formData, 'hospital');
    });
    
    // Blood Bank Registration
    document.getElementById('bloodbankForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = {
            userType: 'bloodbank',
            bloodBankName: document.getElementById('bb_name').value,
            registrationNumber: document.getElementById('bb_regNumber').value,
            licenseNumber: document.getElementById('bb_license').value,
            bloodBankType: document.getElementById('bb_type').value,
            email: document.getElementById('bb_email').value,
            password: document.getElementById('bb_password').value,
            phone: document.getElementById('bb_phone').value,
            emergencyPhone: document.getElementById('bb_emergencyPhone').value,
            address: {
                street: document.getElementById('bb_street').value,
                city: document.getElementById('bb_city').value,
                state: document.getElementById('bb_state').value,
                pincode: document.getElementById('bb_pincode').value
            },
            contactPerson: {
                name: document.getElementById('bb_contactPerson').value
            },
            is24x7: document.getElementById('bb_24x7').checked
        };
        
        await registerUser(formData, 'bb');
    });
});

async function registerUser(formData, prefix) {
    const errorElement = document.getElementById(`${prefix}_error`);
    const successElement = document.getElementById(`${prefix}_success`);
    
    errorElement.style.display = 'none';
    successElement.style.display = 'none';
    
    // Validate pincode exists
    if (formData.address && !formData.address.pincode) {
        errorElement.innerHTML = 'Pincode is required. Please enter a 6-digit pincode.';
        errorElement.style.display = 'block';
        return;
    }
    
    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Store token and user info
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            localStorage.setItem('userType', formData.userType);
            
            successElement.textContent = 'Registration successful! Redirecting to your dashboard...';
            successElement.style.display = 'block';
            
            // Redirect to appropriate dashboard
            setTimeout(() => {
                switch(formData.userType) {
                    case 'donor':
                        window.location.href = '/donor-dashboard';
                        break;
                    case 'hospital':
                        window.location.href = '/hospital-dashboard';
                        break;
                    case 'bloodbank':
                        window.location.href = '/bloodbank-dashboard';
                        break;
                    default:
                        window.location.href = '/login';
                }
            }, 1500);
        } else {
            errorElement.innerHTML = `<strong>Registration Failed:</strong><br>${data.message || 'Please check your information and try again.'}`;
            errorElement.style.display = 'block';
        }
    } catch (error) {
        errorElement.innerHTML = '<strong>Error:</strong><br>Unable to connect to the server. Please try again.';
        errorElement.style.display = 'block';
        console.error('Registration error:', error);
    }
}
