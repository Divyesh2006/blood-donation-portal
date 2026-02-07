const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Donor = require('./models/Donor');
const Hospital = require('./models/Hospital');
const BloodBank = require('./models/BloodBank');
const Admin = require('./models/Admin');

// Tamil Nadu Cities
const tnCities = [
    { city: 'Chennai', pincode: '600001', state: 'Tamil Nadu' },
    { city: 'Coimbatore', pincode: '641001', state: 'Tamil Nadu' },
    { city: 'Madurai', pincode: '625001', state: 'Tamil Nadu' },
    { city: 'Tiruchirappalli', pincode: '620001', state: 'Tamil Nadu' },
    { city: 'Salem', pincode: '636001', state: 'Tamil Nadu' },
    { city: 'Tirunelveli', pincode: '627001', state: 'Tamil Nadu' },
    { city: 'Erode', pincode: '638001', state: 'Tamil Nadu' },
    { city: 'Vellore', pincode: '632001', state: 'Tamil Nadu' },
    { city: 'Thoothukudi', pincode: '628001', state: 'Tamil Nadu' },
    { city: 'Dindigul', pincode: '624001', state: 'Tamil Nadu' },
    { city: 'Thanjavur', pincode: '613001', state: 'Tamil Nadu' },
    { city: 'Kancheepuram', pincode: '631501', state: 'Tamil Nadu' },
    { city: 'Nagercoil', pincode: '629001', state: 'Tamil Nadu' },
    { city: 'Karur', pincode: '639001', state: 'Tamil Nadu' },
    { city: 'Cuddalore', pincode: '607001', state: 'Tamil Nadu' }
];

// Tamil Names for donors - Expanded list
const firstNames = [
    'Aravind', 'Priya', 'Karthik', 'Divya', 'Suresh', 'Meena', 'Rajesh', 'Sangeetha', 'Vijay', 'Lakshmi',
    'Ramesh', 'Deepa', 'Kumar', 'Kavitha', 'Senthil', 'Nithya', 'Murugan', 'Revathi', 'Prakash', 'Shanthi',
    'Ganesh', 'Pavithra', 'Arjun', 'Bhavani', 'Mohan', 'Sumathi', 'Vinoth', 'Anitha', 'Bala', 'Radhika',
    'Saravanan', 'Gowri', 'Mahesh', 'Swathi', 'Naveen', 'Yamuna', 'Ashok', 'Vaishali', 'Krishna', 'Mythili',
    'Prabhu', 'Durga', 'Siva', 'Pooja', 'Babu', 'Saranya', 'Gopal', 'Renuka', 'Vignesh', 'Anjali',
    'Rajkumar', 'Indira', 'Bharath', 'Soundarya', 'Thirumal', 'Vasanthi', 'Anand', 'Kamala', 'Selvam', 'Nirmala',
    'Dinesh', 'Gayathri', 'Ravi', 'Padmini', 'Arun', 'Malini', 'Chandran', 'Rekha', 'Sathish', 'Vanitha',
    'Ramkumar', 'Shobana', 'Venkat', 'Usha', 'Manoj', 'Lalitha', 'Sanjay', 'Madhavi', 'Surya', 'Archana',
    'Muthu', 'Nalini', 'Jagan', 'Prema', 'Kiran', 'Radha', 'Praveen', 'Shalini', 'Mahendran', 'Jayanthi',
    'Selvakumar', 'Vijaya', 'Balaji', 'Vasantha', 'Sunil', 'Manjula', 'Rajendran', 'Ambika', 'Vimal', 'Chitra'
];

const lastNames = [
    'Kumar', 'Raj', 'Prasad', 'Babu', 'Rajan', 'Lakshmi', 'Devi', 'Priya', 'Raja', 'Shankar',
    'Krishnan', 'Murugan', 'Selvam', 'Moorthy', 'Sundaram', 'Venkat', 'Ramesh', 'Bharathi', 'Kannan', 'Subramanian'
];

const streetNames = [
    'Main Road', 'Anna Salai', 'Gandhi Road', 'Bharathi Street', 'Nehru Street', 'Rajaji Road', 
    'Kamarajar Street', 'Periyar Nagar', 'Ambedkar Street', 'MG Road', 'Bazaar Street', 'Temple Street',
    'Station Road', 'Church Road', 'Market Street', 'Cross Street', 'Park Road', 'Lake View Road',
    'College Road', 'Hospital Road', 'Bus Stand Road', 'Railway Colony', 'New Street', 'Old Street'
];

// Blood groups distribution
const bloodGroups = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

// Real Hospitals in Tamil Nadu
const hospitals = [
    // Chennai
    { name: 'Apollo Hospitals', city: 'Chennai', type: 'Private', street: 'Greams Road', phone: '044-28293333' },
    { name: 'Fortis Malar Hospital', city: 'Chennai', type: 'Private', street: 'Adyar', phone: '044-42899999' },
    { name: 'MIOT International', city: 'Chennai', type: 'Private', street: 'Manapakkam', phone: '044-42005000' },
    { name: 'Rajiv Gandhi Government General Hospital', city: 'Chennai', type: 'Government', street: 'Park Town', phone: '044-25305000' },
    { name: 'Stanley Medical College Hospital', city: 'Chennai', type: 'Government', street: 'Old Jail Road', phone: '044-25281351' },
    { name: 'Government Kilpauk Medical College Hospital', city: 'Chennai', type: 'Government', street: 'Kilpauk', phone: '044-26442011' },
    { name: 'Sri Ramachandra Medical Centre', city: 'Chennai', type: 'Private', street: 'Porur', phone: '044-24768027' },
    { name: 'Gleneagles Global Health City', city: 'Chennai', type: 'Private', street: 'Perumbakkam', phone: '044-44777000' },
    
    // Coimbatore
    { name: 'Kovai Medical Center and Hospital', city: 'Coimbatore', type: 'Private', street: 'Avinashi Road', phone: '0422-4323800' },
    { name: 'PSG Hospitals', city: 'Coimbatore', type: 'Private', street: 'Peelamedu', phone: '0422-4345000' },
    { name: 'GEM Hospital', city: 'Coimbatore', type: 'Private', street: 'Pankaja Mills Road', phone: '0422-2474000' },
    { name: 'Coimbatore Medical College Hospital', city: 'Coimbatore', type: 'Government', street: 'Civil Aerodrome Post', phone: '0422-2526041' },
    { name: 'Royal Care Super Specialty Hospital', city: 'Coimbatore', type: 'Private', street: 'Sathy Road', phone: '0422-2587000' },
    
    // Madurai
    { name: 'Apollo Speciality Hospitals', city: 'Madurai', type: 'Private', street: 'Lake View Road', phone: '0452-4598500' },
    { name: 'Meenakshi Mission Hospital', city: 'Madurai', type: 'Private', street: 'Melur Road', phone: '0452-2583333' },
    { name: 'Madurai Medical College Hospital', city: 'Madurai', type: 'Government', street: 'Alagar Koil Road', phone: '0452-2531014' },
    { name: 'Devadoss Multi Specialty Hospital', city: 'Madurai', type: 'Private', street: 'Surveyor Colony', phone: '0452-4399000' },
    
    // Tiruchirappalli
    { name: 'Apollo Speciality Hospital', city: 'Tiruchirappalli', type: 'Private', street: 'Tennur', phone: '0431-4077777' },
    { name: 'Kauvery Hospital', city: 'Tiruchirappalli', type: 'Private', street: 'Tennur High Road', phone: '0431-4077777' },
    { name: 'Mahatma Gandhi Memorial Government Hospital', city: 'Tiruchirappalli', type: 'Government', street: 'Puthur', phone: '0431-2414391' },
    
    // Salem
    { name: 'Manipal Hospital', city: 'Salem', type: 'Private', street: 'Mohan Nagar', phone: '0427-2345100' },
    { name: 'Salem Government Hospital', city: 'Salem', type: 'Government', street: 'Alagapuram', phone: '0427-2363001' },
    { name: 'Vinayaka Mission Hospital', city: 'Salem', type: 'Private', street: 'Ariyanoor', phone: '0427-2471919' },
    
    // Tirunelveli
    { name: 'Tirunelveli Medical College Hospital', city: 'Tirunelveli', type: 'Government', street: 'High Ground', phone: '0462-2571711' },
    { name: 'CSI Rainy Multispecialty Hospital', city: 'Tirunelveli', type: 'Private', street: 'Junction', phone: '0462-2576200' },
    
    // Erode
    { name: 'Erode Government Hospital', city: 'Erode', type: 'Government', street: 'Brough Road', phone: '0424-2253334' },
    { name: 'Kongunadu Hospital', city: 'Erode', type: 'Private', street: 'Perundurai Road', phone: '0424-2240667' },
    { name: 'KG Hospital', city: 'Erode', type: 'Private', street: 'Arts College Road', phone: '0424-2277778' },
    
    // Vellore
    { name: 'Christian Medical College', city: 'Vellore', type: 'Private', street: 'Ida Scudder Road', phone: '0416-2282020' },
    { name: 'Vellore Government Hospital', city: 'Vellore', type: 'Government', street: 'Old Jail Street', phone: '0416-2222102' },
    
    // Other Cities
    { name: 'Thoothukudi Medical College Hospital', city: 'Thoothukudi', type: 'Government', street: 'Kamaraj Nagar', phone: '0461-2323145' },
    { name: 'Dindigul Government Hospital', city: 'Dindigul', type: 'Government', street: 'Gandhi Road', phone: '0451-2420781' },
    { name: 'Thanjavur Medical College Hospital', city: 'Thanjavur', type: 'Government', street: 'Medical College Road', phone: '04362-282200' },
    { name: 'Cuddalore Government Hospital', city: 'Cuddalore', type: 'Government', street: 'Manjakuppam', phone: '04142-222111' }
];

// Blood Banks in Tamil Nadu
const bloodBanks = [
    // Chennai
    { name: 'State Blood Transfusion Council', city: 'Chennai', type: 'Government', street: 'Kilpauk', phone: '044-26442142' },
    { name: 'Apollo Blood Bank Chennai', city: 'Chennai', type: 'Hospital-based', street: 'Greams Road', phone: '044-28293648' },
    { name: 'Rajiv Gandhi Hospital Blood Bank', city: 'Chennai', type: 'Government', street: 'Park Town', phone: '044-25305006' },
    { name: 'Fortis Blood Bank Chennai', city: 'Chennai', type: 'Hospital-based', street: 'Adyar', phone: '044-42899898' },
    { name: 'Red Cross Blood Bank Chennai', city: 'Chennai', type: 'Red Cross', street: 'Anna Salai', phone: '044-28523404' },
    
    // Coimbatore
    { name: 'Kovai Medical Center Blood Bank', city: 'Coimbatore', type: 'Hospital-based', street: 'Avinashi Road', phone: '0422-4323850' },
    { name: 'PSG Blood Bank', city: 'Coimbatore', type: 'Hospital-based', street: 'Peelamedu', phone: '0422-4345100' },
    { name: 'Coimbatore Medical College Blood Bank', city: 'Coimbatore', type: 'Government', street: 'Civil Aerodrome', phone: '0422-2526150' },
    
    // Madurai
    { name: 'Madurai Medical College Blood Bank', city: 'Madurai', type: 'Government', street: 'Alagar Koil Road', phone: '0452-2531100' },
    { name: 'Apollo Blood Bank Madurai', city: 'Madurai', type: 'Hospital-based', street: 'Lake View Road', phone: '0452-4598550' },
    { name: 'Meenakshi Mission Blood Bank', city: 'Madurai', type: 'Hospital-based', street: 'Melur Road', phone: '0452-2583400' },
    
    // Tiruchirappalli
    { name: 'Mahatma Gandhi Hospital Blood Bank', city: 'Tiruchirappalli', type: 'Government', street: 'Puthur', phone: '0431-2414500' },
    { name: 'Kauvery Blood Bank', city: 'Tiruchirappalli', type: 'Hospital-based', street: 'Tennur', phone: '0431-4077800' },
    
    // Salem
    { name: 'Salem Government Hospital Blood Bank', city: 'Salem', type: 'Government', street: 'Alagapuram', phone: '0427-2363100' },
    { name: 'Manipal Blood Bank Salem', city: 'Salem', type: 'Hospital-based', street: 'Mohan Nagar', phone: '0427-2345200' },
    
    // Other Cities
    { name: 'Tirunelveli Medical College Blood Bank', city: 'Tirunelveli', type: 'Government', street: 'High Ground', phone: '0462-2571800' },
    { name: 'Erode Government Hospital Blood Bank', city: 'Erode', type: 'Government', street: 'Brough Road', phone: '0424-2253400' },
    { name: 'CMC Blood Bank Vellore', city: 'Vellore', type: 'Hospital-based', street: 'Ida Scudder Road', phone: '0416-2282100' },
    { name: 'Thanjavur Medical College Blood Bank', city: 'Thanjavur', type: 'Government', street: 'Medical College Road', phone: '04362-282300' },
    { name: 'Dindigul Government Blood Bank', city: 'Dindigul', type: 'Government', street: 'Gandhi Road', phone: '0451-2420900' }
];

async function seedMassiveData() {
    try {
        console.log('🌱 Starting massive database seeding for Tamil Nadu...\n');

        // Clear existing data
        await Donor.deleteMany({});
        await Hospital.deleteMany({});
        await BloodBank.deleteMany({});
        await Admin.deleteMany({});
        console.log('✅ Cleared existing data\n');

        // Hash password once
        const hashedPassword = await bcrypt.hash('demo123', 10);

        // Seed 100 Donors PER CITY (1500 total donors)
        console.log('👥 Creating 100 donors per city (1500 total) across Tamil Nadu...');
        const donors = [];
        let donorCounter = 0;
        
        for (const location of tnCities) {
            for (let i = 0; i < 100; i++) {
                const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
                const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
                const fullName = `${firstName} ${lastName}`;
                const bloodGroup = bloodGroups[Math.floor(Math.random() * bloodGroups.length)];
                const isAvailable = Math.random() > 0.25; // 75% available
                const age = 18 + Math.floor(Math.random() * 47); // 18-65 years
                const gender = Math.random() > 0.5 ? 'Male' : 'Female';
                const weight = gender === 'Male' ? 60 + Math.floor(Math.random() * 30) : 50 + Math.floor(Math.random() * 25);
                const street = streetNames[Math.floor(Math.random() * streetNames.length)];
                
                const totalDonations = Math.floor(Math.random() * 20);
                const lastDonationDate = isAvailable ? null : new Date(Date.now() - Math.floor(Math.random() * 90) * 24 * 60 * 60 * 1000);
                
                // Create donation history for donors with donations
                const donationHistory = [];
                if (totalDonations > 0) {
                    for (let d = 0; d < Math.min(totalDonations, 5); d++) {
                        const donationDate = new Date(Date.now() - (d + 1) * 120 * 24 * 60 * 60 * 1000); // Every 120 days
                        donationHistory.push({
                            donationDate: donationDate,
                            location: `${location.city} Blood Bank`,
                            unitsCollected: 1,
                            remarks: d === 0 ? 'Most recent donation' : 'Regular donation'
                        });
                    }
                }
                
                donors.push({
                    fullName: fullName,
                    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${donorCounter}@donor.tn.in`,
                    password: hashedPassword,
                    phone: `${9000000000 + donorCounter}`,
                    contactInfo: { phone: `${9000000000 + donorCounter}` },
                    dateOfBirth: new Date(new Date().getFullYear() - age, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
                    gender: gender,
                    bloodGroup: bloodGroup,
                    weight: weight,
                    isAvailable: isAvailable,
                    isVerified: Math.random() > 0.1, // 90% verified
                    address: {
                        street: street,
                        city: location.city,
                        state: location.state,
                        pincode: location.pincode
                    },
                    lastDonationDate: lastDonationDate,
                    totalDonations: totalDonations,
                    donationHistory: donationHistory,
                    medicalHistory: {
                        chronicDiseases: [],
                        currentMedications: [],
                        allergies: []
                    }
                });
                donorCounter++;
            }
            console.log(`  ✓ Added 100 donors for ${location.city}`);
        }
        
        await Donor.insertMany(donors);
        console.log(`\n✅ Added ${donors.length} donors across ${tnCities.length} cities\n`);

        // Seed 35 Hospitals
        console.log('🏥 Creating 35 hospitals across Tamil Nadu...');
        const hospitalDocs = [];
        for (let i = 0; i < hospitals.length; i++) {
            const hospital = hospitals[i];
            const location = tnCities.find(l => l.city === hospital.city);
            
            hospitalDocs.push({
                hospitalName: hospital.name,
                registrationNumber: `TN-HOSP-${hospital.city.substring(0, 3).toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
                email: `${hospital.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@hospital.tn.in`,
                password: hashedPassword,
                phone: hospital.phone,
                emergencyPhone: hospital.phone,
                hospitalType: hospital.type,
                address: {
                    street: hospital.street,
                    city: hospital.city,
                    state: location.state,
                    pincode: location.pincode
                },
                totalBeds: 100 + Math.floor(Math.random() * 400),
                availableBeds: 20 + Math.floor(Math.random() * 100),
                contactPerson: {
                    name: `Dr. ${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
                    designation: 'Medical Superintendent',
                    phone: hospital.phone
                },
                isVerified: true,
                isActive: true
            });
        }
        await Hospital.insertMany(hospitalDocs);
        console.log(`✅ Added ${hospitalDocs.length} hospitals\n`);

        // Seed 20 Blood Banks
        console.log('🩸 Creating 20 blood banks across Tamil Nadu...');
        const bloodBankDocs = [];
        for (let i = 0; i < bloodBanks.length; i++) {
            const bank = bloodBanks[i];
            const location = tnCities.find(l => l.city === bank.city);
            
            // Create inventory for all blood groups
            const inventory = bloodGroups.map(bg => ({
                bloodGroup: bg,
                unitsAvailable: Math.floor(Math.random() * 100) + 20,
                minimumThreshold: 10,
                lastUpdated: new Date()
            }));
            
            // Create upcoming donation camps (2-3 per blood bank)
            const donationCamps = [];
            const numCamps = Math.floor(Math.random() * 2) + 2; // 2-3 camps
            for (let c = 0; c < numCamps; c++) {
                const startDate = new Date(Date.now() + (c + 1) * 7 * 24 * 60 * 60 * 1000); // Every week
                const endDate = new Date(startDate.getTime() + 6 * 60 * 60 * 1000); // 6 hours duration
                donationCamps.push({
                    campName: `${bank.city} Blood Donation Drive ${c + 1}`,
                    location: `${streetNames[c % streetNames.length]}, ${bank.city}`,
                    startDate: startDate,
                    endDate: endDate,
                    organizer: `${firstNames[c % firstNames.length]} ${lastNames[c % lastNames.length]}`,
                    organizerContact: bank.phone,
                    expectedDonors: 50 + Math.floor(Math.random() * 100),
                    actualDonors: 0,
                    status: 'Planned',
                    donors: []
                });
            }
            
            bloodBankDocs.push({
                bloodBankName: bank.name,
                registrationNumber: `TN-BB-${bank.city.substring(0, 3).toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
                licenseNumber: `LIC-BB-TN-${String(i + 1).padStart(4, '0')}`,
                bloodBankType: bank.type,
                email: `${bank.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@bloodbank.tn.in`,
                password: hashedPassword,
                phone: bank.phone,
                emergencyPhone: bank.phone,
                address: {
                    street: bank.street,
                    city: bank.city,
                    state: location.state,
                    pincode: location.pincode
                },
                bloodInventory: inventory,
                donationCamps: donationCamps,
                is24x7: Math.random() > 0.4, // 60% are 24x7
                contactPerson: {
                    name: `${firstNames[i % firstNames.length]} ${lastNames[i % lastNames.length]}`,
                    designation: 'Blood Bank Officer',
                    phone: bank.phone
                },
                isVerified: true,
                isActive: true,
                totalCollections: Math.floor(Math.random() * 500) + 100,
                totalDistributions: Math.floor(Math.random() * 400) + 80
            });
        }
        await BloodBank.insertMany(bloodBankDocs);
        console.log(`✅ Added ${bloodBankDocs.length} blood banks\n`);

        // Create Admin Account
        console.log('👨‍💼 Creating admin account...');
        const admin = new Admin({
            fullName: 'System Administrator',
            email: 'admin@bloodportal.tn.in',
            password: 'admin123', // Plain password - will be hashed by pre-save hook
            phone: '9876543210',
            role: 'Super Admin',
            permissions: {
                manageDonors: true,
                manageHospitals: true,
                manageBloodBanks: true,
                manageRequests: true,
                viewReports: true,
                verifyAccounts: true,
                sendNotifications: true,
                manageAdmins: true
            },
            isActive: true
        });
        await admin.save();
        console.log('✅ Admin account created\n');

        console.log('🎉 Massive database seeding completed successfully!\n');
        console.log('📊 Summary:');
        console.log(`   👥 Donors: ${donors.length} (across 15 cities, with donation history)`);
        console.log(`   🏥 Hospitals: ${hospitalDocs.length} (Government & Private)`);
        console.log(`   🩸 Blood Banks: ${bloodBankDocs.length} (with full inventory & upcoming camps)`);
        console.log(`   🎪 Donation Camps: ${bloodBankDocs.length * 2}-${bloodBankDocs.length * 3} (upcoming in all cities)`);
        console.log(`   👨‍💼 Admin: 1 (Super Admin)`);
        console.log('\n📝 All users password: demo123');
        console.log('\n🔐 Login Credentials:');
        console.log('   🔑 Admin: admin@bloodportal.tn.in / admin123');
        console.log('   👤 Donor: aravind.kumar0@donor.tn.in / demo123');
        console.log('   🏥 Hospital: apollohospitals@hospital.tn.in / demo123');
        console.log('   🩸 Blood Bank: statebloodtransfusioncouncil@bloodbank.tn.in / demo123');
        console.log('\n✨ Real-time updates enabled - all dashboards sync automatically!\n');

    } catch (error) {
        console.error('❌ Error seeding database:', error);
        throw error;
    }
}

// Run if executed directly
if (require.main === module) {
    const mongoose = require('mongoose');
    
    mongoose.connect('mongodb://localhost:27017/blood_donation_portal', {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(async () => {
        console.log('✅ MongoDB Connected\n');
        await seedMassiveData();
        await mongoose.disconnect();
        console.log('\n✅ MongoDB Disconnected');
        process.exit(0);
    })
    .catch(error => {
        console.error('❌ MongoDB Connection Error:', error);
        process.exit(1);
    });
}

module.exports = seedMassiveData;
