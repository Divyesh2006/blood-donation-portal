const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');

async function checkAdmin() {
    try {
        await mongoose.connect('mongodb://localhost:27017/blood_donation_portal');
        console.log('✅ Connected to MongoDB');
        
        const admin = await Admin.findOne({ email: 'admin@bloodportal.tn.in' });
        if (admin) {
            console.log('\n✅ Admin found:');
            console.log('   Email:', admin.email);
            console.log('   Name:', admin.fullName);
            console.log('   Role:', admin.role);
            console.log('   Active:', admin.isActive);
            
            // Test password
            const testPassword = 'admin123';
            const isMatch = await bcrypt.compare(testPassword, admin.password);
            console.log('\n🔐 Password "admin123" match:', isMatch);
            
            if (!isMatch) {
                console.log('\n⚠️  Password mismatch! Updating...');
                admin.password = await bcrypt.hash('admin123', 10);
                await admin.save();
                console.log('✅ Password updated to: admin123');
            }
        } else {
            console.log('\n❌ Admin not found! Creating...');
            const hashedPassword = await bcrypt.hash('admin123', 10);
            const newAdmin = new Admin({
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
            await newAdmin.save();
            console.log('✅ Admin created successfully!');
        }
        
        await mongoose.connection.close();
        console.log('\n✅ Done!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkAdmin();
