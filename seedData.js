const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Donor = require('./models/Donor');
const Hospital = require('./models/Hospital');
const BloodBank = require('./models/BloodBank');

// Donor data from the list
const donorsData = [
    { name: 'ADARSH D', bloodGroup: 'O+', phone: '9080688281' },
    { name: 'ARUNACHALA M', bloodGroup: 'O+', phone: '6384105469' },
    { name: 'BHARATH S', bloodGroup: 'AB+', phone: '9025071930' },
    { name: 'CHARULATHA S', bloodGroup: 'O+', phone: '9360146406' },
    { name: 'BHAVANI S', bloodGroup: 'A+', phone: '8838361260' },
    { name: 'DEEPAK M', bloodGroup: 'A+', phone: '9994783624' },
    { name: 'DHANUSPRIYA R', bloodGroup: 'B+', phone: '6369379256' },
    { name: 'DHARSHINI K', bloodGroup: 'B+', phone: '9342693923' },
    { name: 'DIVYESH B', bloodGroup: 'O+', phone: '9043025949' },
    { name: 'GIRIDHARRAJA T', bloodGroup: 'O+', phone: '9566336365' },
    { name: 'GOBI KRISHNA S', bloodGroup: 'B+', phone: '7708753986' },
    { name: 'GOKULAPRIYA L', bloodGroup: 'A+', phone: '9025534955' },
    { name: 'GOWTHAM B', bloodGroup: 'O+', phone: '7092882250' },
    { name: 'HAJIATASLIM M', bloodGroup: 'B+', phone: '8248889073' },
    { name: 'HARINI G', bloodGroup: 'B+', phone: '6383496172' },
    { name: 'HARISH BALAJI', bloodGroup: 'AB+', phone: '8610755204' },
    { name: 'HARISHNNI K R', bloodGroup: 'A+', phone: '6380766722' },
    { name: 'KALAIVANI R', bloodGroup: 'O+', phone: '9952226551' },
    { name: 'KAVINDRAN T', bloodGroup: 'O+', phone: '8015031042' },
    { name: 'KAVIPRIYAN S', bloodGroup: 'B+', phone: '8122008028' },
    { name: 'KAVIYARASI S', bloodGroup: 'A+', phone: '8610982515' },
    { name: 'KEERTHANA S V', bloodGroup: 'O+', phone: '9787376056' },
    { name: 'KEERTHIKA P R', bloodGroup: 'A+', phone: '9043652966' },
    { name: 'KIRUTHIKASHREE A V', bloodGroup: 'O+', phone: '9585634924' },
    { name: 'LINGESHVAR N J', bloodGroup: 'A+', phone: '9655888236' },
    { name: 'MADHUMITHA G', bloodGroup: 'A+', phone: '9500706230' },
    { name: 'MATHIR VISHNU M', bloodGroup: 'O+', phone: '8248759797' },
    { name: 'MITHUL PAYANDIYA S', bloodGroup: 'O+', phone: '6380679339' },
    { name: 'MITHUNA S', bloodGroup: 'O+', phone: '6380885153' },
    { name: 'NATHEESH S M', bloodGroup: 'A+', phone: '7810092545' },
    { name: 'NEVETHA V', bloodGroup: 'B+', phone: '9943338773' },
    { name: 'NIRUPAMA R', bloodGroup: 'O+', phone: '9363296833' },
    { name: 'POOJASRI G', bloodGroup: 'A+', phone: '8778755405' },
    { name: 'PRADEEP R', bloodGroup: 'O+', phone: '7418862116' },
    { name: 'PRADEEPA A', bloodGroup: 'O+', phone: '9677559545' },
    { name: 'PRAVEEN E', bloodGroup: 'A+', phone: '8675569147' },
    { name: 'ROHAN RAMESH A', bloodGroup: 'B+', phone: '8072318607' },
    { name: 'SANDHIYA S', bloodGroup: 'O+', phone: '6374531375' },
    { name: 'SANJAI S', bloodGroup: 'O-', phone: '9345008098' },
    { name: 'SANJAY SIVA HEMANTH S', bloodGroup: 'A+', phone: '8248289466' },
    { name: 'SANJAY RAJ S K', bloodGroup: 'O+', phone: '8825645865' },
    { name: 'SARAVANAN S', bloodGroup: 'O+', phone: '9585781738' },
    { name: 'SARJANA NAGAMANIKANDAN', bloodGroup: 'B+', phone: '8778768282' },
    { name: 'SHANMEENA G', bloodGroup: 'O+', phone: '9342893104' },
    { name: 'SHANMUGA PRIYA K S', bloodGroup: 'O+', phone: '6369285020' },
    { name: 'SHOBANA JASMINE R', bloodGroup: 'AB-', phone: '6379503350' },
    { name: 'SONIA V', bloodGroup: 'O+', phone: '9788424288' },
    { name: 'SOUNDARYA R', bloodGroup: 'O+', phone: '6382745833' },
    { name: 'SOWBARNIKA E', bloodGroup: 'O-', phone: '9361488497' },
    { name: 'SRIHARI E S', bloodGroup: 'B-', phone: '9345466998' },
    { name: 'SRITHARAN R', bloodGroup: 'O+', phone: '8072428883' },
    { name: 'SUGITHAA V M', bloodGroup: 'O+', phone: '9486128283' },
    { name: 'SURYA S', bloodGroup: 'O+', phone: '7358412012' },
    { name: 'SURYAKALA R', bloodGroup: 'B+', phone: '9994092119' },
    { name: 'VENGADESHWARAN K', bloodGroup: 'B+', phone: '9025913594' },
    { name: 'VISHNUSABARI V', bloodGroup: 'B+', phone: '6374051482' },
    { name: 'YUVAPADMAVATHY T', bloodGroup: 'A+', phone: '9344541611' }
];

// Real hospitals in Erode
const hospitalsData = [
    {
        hospitalName: 'Erode Government Hospital',
        type: 'Government',
        phone: '0424-2253333',
        email: 'erodegh@tn.gov.in',
        street: 'Brough Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638001',
        regNumber: 'TN-GOV-ERD-001'
    },
    {
        hospitalName: 'Kongunadu Hospital',
        type: 'Private',
        phone: '0424-2240666',
        email: 'info@kongunaduhospital.com',
        street: 'Perundurai Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638052',
        regNumber: 'TN-PVT-ERD-002'
    },
    {
        hospitalName: 'Erode Cancer Centre',
        type: 'Private',
        phone: '0424-2244444',
        email: 'info@erodecancercentre.com',
        street: 'Sathy Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638003',
        regNumber: 'TN-PVT-ERD-003'
    },
    {
        hospitalName: 'KG Hospital',
        type: 'Private',
        phone: '0424-2277777',
        email: 'contact@kghospital.com',
        street: 'Arts College Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638001',
        regNumber: 'TN-PVT-ERD-004'
    },
    {
        hospitalName: 'Vignesh Hospital',
        type: 'Private',
        phone: '0424-2255555',
        email: 'info@vigneshhospital.com',
        street: 'Rangampalayam',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638009',
        regNumber: 'TN-PVT-ERD-005'
    },
    {
        hospitalName: 'Sri Ramakrishna Hospital',
        type: 'Private',
        phone: '0424-2266666',
        email: 'contact@sriramakrishnahospital.com',
        street: 'Perundurai Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638011',
        regNumber: 'TN-PVT-ERD-006'
    },
    {
        hospitalName: 'Shanmuga Hospital',
        type: 'Private',
        phone: '0424-2288888',
        email: 'info@shanmugahospital.com',
        street: 'Sathy Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638003',
        regNumber: 'TN-PVT-ERD-007'
    },
    {
        hospitalName: 'Bharathi Hospital',
        type: 'Private',
        phone: '0424-2299999',
        email: 'bharathihospital@gmail.com',
        street: 'Karur Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638001',
        regNumber: 'TN-PVT-ERD-008'
    },
    {
        hospitalName: 'Sowdambika Hospital',
        type: 'Private',
        phone: '0424-2211111',
        email: 'sowdambikahospital@gmail.com',
        street: 'Bhavani Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638012',
        regNumber: 'TN-PVT-ERD-009'
    },
    {
        hospitalName: 'GVN Hospital',
        type: 'Private',
        phone: '0424-2233333',
        email: 'info@gvnhospital.com',
        street: 'Mysore Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638001',
        regNumber: 'TN-PVT-ERD-010'
    }
];

// Real blood banks in Erode
const bloodBanksData = [
    {
        bloodBankName: 'Erode Government Hospital Blood Bank',
        registrationNumber: 'REG-BB-TN-ERD-001',
        licenseNumber: 'BB-TN-ERD-001',
        bloodBankType: 'Government',
        phone: '0424-2253334',
        email: 'bloodbank@erodegh.tn.gov.in',
        street: 'Brough Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638001',
        is24x7: true
    },
    {
        bloodBankName: 'Kongunadu Hospital Blood Bank',
        registrationNumber: 'REG-BB-TN-ERD-002',
        licenseNumber: 'BB-TN-ERD-002',
        bloodBankType: 'Hospital-based',
        phone: '0424-2240667',
        email: 'bloodbank@kongunaduhospital.com',
        street: 'Perundurai Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638052',
        is24x7: true
    },
    {
        bloodBankName: 'KG Hospital Blood Bank',
        registrationNumber: 'REG-BB-TN-ERD-003',
        licenseNumber: 'BB-TN-ERD-003',
        bloodBankType: 'Hospital-based',
        phone: '0424-2277778',
        email: 'bloodbank@kghospital.com',
        street: 'Arts College Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638001',
        is24x7: false
    },
    {
        bloodBankName: 'Erode Red Cross Blood Bank',
        registrationNumber: 'REG-BB-TN-ERD-004',
        licenseNumber: 'BB-TN-ERD-004',
        bloodBankType: 'Red Cross',
        phone: '0424-2244455',
        email: 'eroderedcross@gmail.com',
        street: 'NGO Colony',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638001',
        is24x7: true
    },
    {
        bloodBankName: 'Sri Ramakrishna Blood Bank',
        registrationNumber: 'REG-BB-TN-ERD-005',
        licenseNumber: 'BB-TN-ERD-005',
        bloodBankType: 'Private',
        phone: '0424-2266667',
        email: 'bloodbank@sriramakrishnahospital.com',
        street: 'Perundurai Road',
        city: 'Erode',
        state: 'Tamil Nadu',
        pincode: '638011',
        is24x7: false
    }
];

async function seedDatabase() {
    try {
        console.log('🌱 Starting database seeding...');

        // Clear existing data
        await Donor.deleteMany({});
        await Hospital.deleteMany({});
        await BloodBank.deleteMany({});
        console.log('✅ Cleared existing data');

        // Hash password for all users
        const hashedPassword = await bcrypt.hash('demo123', 10);

        // Seed Donors
        const donors = [];
        for (let i = 0; i < donorsData.length; i++) {
            const donor = donorsData[i];
            donors.push({
                fullName: donor.name,
                email: `${donor.name.toLowerCase().replace(/ /g, '.')}@demo.com`,
                password: hashedPassword,
                phone: donor.phone,
                contactInfo: { phone: donor.phone },
                dateOfBirth: new Date(2000 + Math.floor(Math.random() * 5), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
                gender: donor.name.match(/(PRIYA|DEVI|VANI|SHREE|MITHA|NIKA|MEENA|BANA|KALA|MAYA)/i) ? 'Female' : 'Male',
                bloodGroup: donor.bloodGroup,
                weight: 55 + Math.floor(Math.random() * 30),
                address: {
                    city: 'Erode',
                    state: 'Tamil Nadu',
                    pincode: '638001'
                },
                isAvailable: Math.random() > 0.3,
                availableForEmergency: Math.random() > 0.5,
                lastDonationDate: Math.random() > 0.5 ? new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1) : null,
                totalDonations: Math.floor(Math.random() * 10)
            });
        }
        await Donor.insertMany(donors);
        console.log(`✅ Added ${donors.length} donors`);

        // Seed Hospitals
        const hospitals = [];
        for (const hospital of hospitalsData) {
            hospitals.push({
                hospitalName: hospital.hospitalName,
                email: hospital.email,
                password: hashedPassword,
                registrationNumber: hospital.regNumber,
                hospitalType: hospital.type,
                phone: hospital.phone,
                emergencyPhone: hospital.phone,
                address: {
                    street: hospital.street,
                    city: hospital.city,
                    state: hospital.state,
                    pincode: hospital.pincode
                },
                isActive: true,
                totalBeds: 100 + Math.floor(Math.random() * 400),
                contactPerson: {
                    name: 'Hospital Administrator',
                    designation: 'Medical Superintendent'
                }
            });
        }
        await Hospital.insertMany(hospitals);
        console.log(`✅ Added ${hospitals.length} hospitals`);

        // Seed Blood Banks
        const bloodBanks = [];
        for (const bank of bloodBanksData) {
            const inventory = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => ({
                bloodGroup: bg,
                unitsAvailable: Math.floor(Math.random() * 50) + 10,
                minimumThreshold: 10,
                lastUpdated: new Date()
            }));

            bloodBanks.push({
                bloodBankName: bank.bloodBankName,
                email: bank.email,
                password: hashedPassword,
                registrationNumber: bank.registrationNumber,
                licenseNumber: bank.licenseNumber,
                bloodBankType: bank.bloodBankType,
                phone: bank.phone,
                emergencyPhone: bank.phone,
                address: {
                    street: bank.street,
                    city: bank.city,
                    state: bank.state,
                    pincode: bank.pincode
                },
                is24x7: bank.is24x7,
                operatingHours: bank.is24x7 ? '24/7' : '8:00 AM - 8:00 PM',
                bloodInventory: inventory,
                isActive: true,
                storageCapacity: 500 + Math.floor(Math.random() * 500)
            });
        }
        await BloodBank.insertMany(bloodBanks);
        console.log(`✅ Added ${bloodBanks.length} blood banks`);

        console.log('\n🎉 Database seeding completed successfully!');
        console.log('\n📝 Login credentials for all users:');
        console.log('   Password: demo123');
        console.log('\n👥 Sample Donor Emails:');
        console.log('   - adarsh.d@demo.com');
        console.log('   - arunachala.m@demo.com');
        console.log('   - bharath.s@demo.com');
        console.log('\n🏥 Sample Hospital Emails:');
        console.log('   - erodegh@tn.gov.in');
        console.log('   - info@kongunaduhospital.com');
        console.log('   - info@kghospital.com');
        console.log('\n🩸 Sample Blood Bank Emails:');
        console.log('   - bloodbank@erodegh.tn.gov.in');
        console.log('   - bloodbank@kongunaduhospital.com');
        console.log('   - bloodbank@kghospital.com');

    } catch (error) {
        console.error('❌ Error seeding database:', error);
    }
}

module.exports = seedDatabase;
