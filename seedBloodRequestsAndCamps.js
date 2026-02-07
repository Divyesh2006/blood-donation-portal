const mongoose = require('mongoose');
const BloodRequest = require('./models/BloodRequest');
const Hospital = require('./models/Hospital');
const BloodBank = require('./models/BloodBank');
const Donor = require('./models/Donor');

// Blood groups
const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Urgency levels
const urgencyLevels = ['Critical', 'Urgent', 'Normal'];

// Request statuses
const statuses = ['Open', 'In Progress', 'Fulfilled', 'Cancelled'];

// Reasons for blood requests  (matching purpose enum)
const requestReasons = [
    'Surgery',
    'Emergency',
    'Trauma',
    'Cancer Treatment',
    'Thalassemia',
    'Accident',
    'Blood Loss',
    'Other'
];

// Camp names
const campPrefixes = [
    'Life Saver', 'Red Cross', 'Hope', 'Unity', 'Community', 'Seva',
    'Helping Hands', 'Noble Cause', 'Blood Donation', 'Mega',
    'Super', 'Grand', 'Annual', 'Special', 'Emergency'
];

const campSuffixes = [
    'Blood Donation Camp', 'Blood Drive', 'Donation Campaign',
    'Blood Collection Drive', 'Donation Event', 'Blood Seva Camp'
];

// Camp organizers
const organizers = [
    'Rotary Club', 'Lions Club', 'NSS', 'Red Cross Society',
    'Youth Welfare Association', 'Social Service League',
    'Community Development Trust', 'Charitable Foundation',
    'NGO Blood Bank', 'Medical Association', 'College Student Union',
    'Corporate Social Responsibility', 'Religious Trust'
];

// Camp venues
const venues = [
    'Community Hall', 'Corporation Grounds', 'College Auditorium',
    'Temple Premises', 'Church Hall', 'Marriage Hall',
    'School Campus', 'Sports Complex', 'Cultural Center',
    'Municipal Office', 'Government Hospital', 'Shopping Mall',
    'Convention Center', 'Public Park'
];

async function seedBloodRequestsAndCamps() {
    try {
        await mongoose.connect('mongodb://localhost:27017/blood_donation_portal', {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('MongoDB connected...');

        // Get all hospitals and blood banks
        const hospitals = await Hospital.find({});
        const bloodBanks = await BloodBank.find({});
        const donors = await Donor.find({ isAvailable: true }).limit(500);

        if (hospitals.length === 0) {
            console.log('No hospitals found. Please run seedMassiveData.js first.');
            process.exit(1);
        }

        if (bloodBanks.length === 0) {
            console.log('No blood banks found. Please run seedMassiveData.js first.');
            process.exit(1);
        }

        console.log(`Found ${hospitals.length} hospitals, ${bloodBanks.length} blood banks, ${donors.length} donors`);

        // Clear existing blood requests
        await BloodRequest.deleteMany({});
        console.log('Cleared existing blood requests');

        // Create blood requests from hospitals
        const bloodRequests = [];
        const requestsPerHospital = Math.floor(80 / hospitals.length); // Total ~80 requests

        for (const hospital of hospitals) {
            // Create 2-5 requests per hospital
            const numRequests = Math.min(requestsPerHospital, Math.floor(Math.random() * 4) + 2);
            
            for (let i = 0; i < numRequests; i++) {
                const bloodGroup = bloodGroups[Math.floor(Math.random() * bloodGroups.length)];
                const urgency = urgencyLevels[Math.floor(Math.random() * urgencyLevels.length)];
                const status = i === 0 ? 'Open' : statuses[Math.floor(Math.random() * statuses.length)];
                const unitsNeeded = Math.floor(Math.random() * 8) + 1; // 1-8 units
                
                // Date within last 30 days
                const daysAgo = Math.floor(Math.random() * 30);
                const requestDate = new Date();
                requestDate.setDate(requestDate.getDate() - daysAgo);
                
                // Required by date (within next 2-7 days from request date)
                const requiredByDate = new Date(requestDate);
                requiredByDate.setDate(requiredByDate.getDate() + Math.floor(Math.random() * 6) + 2);
                
                // Match some donors for fulfilled requests
                const matchedDonorsList = [];
                if (status === 'Fulfilled' || status === 'In Progress') {
                    const numDonors = Math.min(unitsNeeded, Math.floor(Math.random() * 3) + 1);
                    const availableDonors = donors.filter(d => 
                        d.bloodGroup === bloodGroup && 
                        d.address.city === hospital.address.city
                    );
                    
                    for (let j = 0; j < numDonors && j < availableDonors.length; j++) {
                        const randomDonor = availableDonors[Math.floor(Math.random() * availableDonors.length)];
                        const alreadyMatched = matchedDonorsList.some(md => md.donor.equals(randomDonor._id));
                        if (!alreadyMatched) {
                            matchedDonorsList.push({
                                donor: randomDonor._id,
                                matchScore: Math.floor(Math.random() * 30) + 70, // 70-100 score
                                distance: Math.random() * 20, // 0-20 km
                                notified: true,
                                notifiedAt: requestDate,
                                responded: Math.random() > 0.3 // 70% response rate
                            });
                        }
                    }
                }
                
                // Priority score (higher for critical and urgent)
                let priorityScore = 50;
                if (urgency === 'Critical') priorityScore = 100;
                else if (urgency === 'Urgent') priorityScore = 75;
                
                const request = {
                    requestNumber: `REQ${Date.now()}${Math.floor(Math.random() * 1000)}`,
                    requestedBy: hospital._id,
                    requesterType: 'Hospital',
                    bloodGroup,
                    unitsRequired: unitsNeeded,
                    urgency,
                    purpose: requestReasons[Math.floor(Math.random() * requestReasons.length)],
                    additionalNotes: `${urgency} requirement for patient care`,
                    patientDetails: {
                        name: `Patient ${Math.floor(Math.random() * 10000)}`,
                        age: Math.floor(Math.random() * 70) + 10,
                        gender: Math.random() > 0.5 ? 'Male' : 'Female',
                        condition: requestReasons[Math.floor(Math.random() * requestReasons.length)]
                    },
                    requiredBy: requiredByDate,
                    status,
                    matchedDonors: matchedDonorsList,
                    location: {
                        city: hospital.address.city,
                        state: hospital.address.state,
                        pincode: hospital.address.pincode
                    },
                    priorityScore,
                    requestedAt: requestDate
                };
                
                // Add fulfillment date if fulfilled
                if (status === 'Fulfilled') {
                    const fulfillmentDate = new Date(requestDate);
                    fulfillmentDate.setDate(fulfillmentDate.getDate() + Math.floor(Math.random() * 5) + 1);
                    request.fulfilledAt = fulfillmentDate;
                }
                
                bloodRequests.push(request);
            }
        }

        // Insert blood requests
        const insertedRequests = await BloodRequest.insertMany(bloodRequests);
        console.log(`✅ Created ${insertedRequests.length} blood requests from hospitals`);

        // Add donation camps to blood banks with donors
        let totalCampsAdded = 0;
        let totalCampDonors = 0;
        
        for (const bloodBank of bloodBanks) {
            // Create 2-4 camps per blood bank
            const numCamps = Math.floor(Math.random() * 3) + 2;
            const camps = [];
            
            // Get donors from the same city
            const cityDonors = donors.filter(d => d.address.city === bloodBank.address.city);
            
            for (let i = 0; i < numCamps; i++) {
                // Generate random camp date (past, ongoing, or upcoming)
                const daysOffset = Math.floor(Math.random() * 90) - 30; // -30 to +60 days
                const campDate = new Date();
                campDate.setDate(campDate.getDate() + daysOffset);
                
                const endDate = new Date(campDate);
                endDate.setHours(campDate.getHours() + 6); // 6 hours duration
                
                const campName = `${campPrefixes[Math.floor(Math.random() * campPrefixes.length)]} ${campSuffixes[Math.floor(Math.random() * campSuffixes.length)]}`;
                const organizer = organizers[Math.floor(Math.random() * organizers.length)];
                const expectedDonors = Math.floor(Math.random() * 100) + 30; // 30-130 expected
                
                let status = 'Planned';
                if (daysOffset < -1) status = 'Completed';
                else if (daysOffset >= -1 && daysOffset <= 0) status = 'Ongoing';
                else if (Math.random() < 0.1) status = 'Cancelled'; // 10% cancelled
                
                // Add donors to completed/ongoing camps
                const donors = [];
                let maleCount = 0;
                let femaleCount = 0;
                let totalUnitsCollected = 0;
                
                if (status === 'Completed' || status === 'Ongoing') {
                    const numDonors = Math.floor(expectedDonors * (0.6 + Math.random() * 0.4)); // 60-100% turnout
                    const selectedDonors = [];
                    
                    for (let j = 0; j < Math.min(numDonors, cityDonors.length); j++) {
                        const randomDonor = cityDonors[Math.floor(Math.random() * cityDonors.length)];
                        if (!selectedDonors.includes(randomDonor._id.toString())) {
                            selectedDonors.push(randomDonor._id.toString());
                            const donorUnits = 1; // Each donor gives 1 unit
                            
                            donors.push({
                                donor: randomDonor._id,
                                donationTime: new Date(campDate.getTime() + Math.random() * 6 * 60 * 60 * 1000), // Random time during camp
                                bloodGroup: randomDonor.bloodGroup,
                                unitsCollected: donorUnits,
                                certificateIssued: false,
                                certificateNumber: null
                            });
                            
                            // Count gender
                            if (randomDonor.gender === 'Male') maleCount++;
                            else femaleCount++;
                            
                            totalUnitsCollected += donorUnits;
                        }
                    }
                }
                
                const camp = {
                    campName,
                    location: `${venues[Math.floor(Math.random() * venues.length)]}, ${bloodBank.address.city}`,
                    organizer,
                    startDate: campDate,
                    endDate,
                    organizerContact: `+91${Math.floor(Math.random() * 9000000000) + 1000000000}`,
                    expectedDonors,
                    actualDonors: donors.length,
                    unitsCollected: totalUnitsCollected,
                    maleCount,
                    femaleCount,
                    status,
                    donors
                };
                
                camps.push(camp);
                totalCampDonors += donors.length;
            }
            
            // Update blood bank with donation camps
            await BloodBank.findByIdAndUpdate(bloodBank._id, {
                $set: { donationCamps: camps }
            });
            
            totalCampsAdded += camps.length;
        }
        
        console.log(`✅ Created ${totalCampsAdded} donation camps across ${bloodBanks.length} blood banks with ${totalCampDonors} total camp donors`);

        // Add partner hospitals to blood banks
        let totalPartnerships = 0;
        for (const bloodBank of bloodBanks) {
            // Get hospitals from the same city
            const cityHospitals = hospitals.filter(h => h.address.city === bloodBank.address.city);
            const numPartners = Math.min(Math.floor(Math.random() * 4) + 2, cityHospitals.length); // 2-5 partner hospitals
            
            const partnerHospitalsList = [];
            for (let i = 0; i < numPartners; i++) {
                const randomHospital = cityHospitals[Math.floor(Math.random() * cityHospitals.length)];
                const alreadyPartner = partnerHospitalsList.some(ph => ph.hospital.equals(randomHospital._id));
                if (!alreadyPartner) {
                    partnerHospitalsList.push({
                        hospital: randomHospital._id,
                        partnershipDate: new Date(Date.now() - Math.floor(Math.random() * 730) * 24 * 60 * 60 * 1000), // Random date within last 2 years
                        isActive: Math.random() > 0.1 // 90% active partnerships
                    });
                }
            }
            
            await BloodBank.findByIdAndUpdate(bloodBank._id, {
                $set: { partnerHospitals: partnerHospitalsList }
            });
            
            totalPartnerships += partnerHospitalsList.length;
        }
        
        console.log(`✅ Created ${totalPartnerships} hospital partnerships across ${bloodBanks.length} blood banks`);

        // Register random donors to blood banks
        let totalRegistrations = 0;
        const updatedBloodBanks = await BloodBank.find({});
        
        for (const bloodBank of updatedBloodBanks) {
            // Get donors from the same city
            const cityDonors = donors.filter(d => d.address.city === bloodBank.address.city);
            const numToRegister = Math.min(30, cityDonors.length); // Register up to 30 donors per blood bank
            
            const registeredDonorsList = [];
            for (let i = 0; i < numToRegister; i++) {
                const randomDonor = cityDonors[Math.floor(Math.random() * cityDonors.length)];
                // Check if already registered
                const alreadyRegistered = registeredDonorsList.some(rd => rd.donor.equals(randomDonor._id));
                if (!alreadyRegistered) {
                    registeredDonorsList.push({
                        donor: randomDonor._id,
                        registrationDate: new Date(Date.now() - Math.floor(Math.random() * 365) * 24 * 60 * 60 * 1000), // Random date within last year
                        lastDonation: randomDonor.lastDonationDate || null,
                        totalDonations: randomDonor.totalDonations || 0
                    });
                }
            }
            
            await BloodBank.findByIdAndUpdate(bloodBank._id, {
                $set: { registeredDonors: registeredDonorsList }
            });
            
            totalRegistrations += registeredDonorsList.length;
        }
        
        console.log(`✅ Registered ${totalRegistrations} donors to blood banks`);

        // Summary
        console.log('\n📊 SUMMARY:');
        console.log(`Total Blood Requests: ${insertedRequests.length}`);
        console.log(`  - Open: ${bloodRequests.filter(r => r.status === 'Open').length}`);
        console.log(`  - In Progress: ${bloodRequests.filter(r => r.status === 'In Progress').length}`);
        console.log(`  - Fulfilled: ${bloodRequests.filter(r => r.status === 'Fulfilled').length}`);
        console.log(`  - Cancelled: ${bloodRequests.filter(r => r.status === 'Cancelled').length}`);
        console.log(`\nTotal Donation Camps: ${totalCampsAdded}`);
        console.log(`Total Camp Donors: ${totalCampDonors}`);
        console.log(`Total Hospital Partnerships: ${totalPartnerships}`);
        console.log(`Total Registered Donors in Blood Banks: ${totalRegistrations}`);
        console.log(`\n✅ Seeding completed successfully!`);

        await mongoose.connection.close();
        process.exit(0);
    } catch (error) {
        console.error('Error seeding data:', error);
        process.exit(1);
    }
}

// Execute seeding
seedBloodRequestsAndCamps();
