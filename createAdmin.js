const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');

async function createAdmin() {
    try {
        await mongoose.connect('mongodb://localhost:27017/blood_donation_portal');
        console.log('✅ Connected to MongoDB');
        
        // Check if admin exists
        const existingAdmin = await Admin.findOne({ email: 'admin@bloodportal.tn.in' });
        if (existingAdmin) {
            console.log('ℹ️  Admin already exists');
            await mongoose.connection.close();
            return;
        }
        
        // Create admin
        const hashedPassword = await bcrypt.hash('admin123', 10);
        const admin = new Admin({
            fullName: 'System Administrator',
            email: 'admin@bloodportal.tn.in',
            password: hashedPassword,
            phone: '9876543210',
            role: 'Super Admin',
            permissions: {
                manageDonors: true,
                manageHospitals: true,
                manageBloodBanks: true,
                manageRequests: true,
                viewReports: true,
                sendNotifications: true,
                manageAdmins: true
            },
            isActive: true
        });
        
        await admin.save();
        console.log('✅ Admin created successfully!');
        console.log('\n🔐 Admin Login Credentials:');
        console.log('   Email: admin@bloodportal.tn.in');
        console.log('   Password: admin123');
        
        await mongoose.connection.close();
        console.log('✅ Connection closed');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

createAdmin();
