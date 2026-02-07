const mongoose = require('mongoose');
const BloodBank = require('./models/BloodBank');

mongoose.connect('mongodb://localhost:27017/blood_donation_portal')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    const bloodBanks = await BloodBank.find({});
    
    let totalCamps = 0;
    let campsWithDonors = 0;
    let totalDonors = 0;
    
    console.log('\n=== CAMP DONOR REPORT ===\n');
    
    for (const bb of bloodBanks) {
      for (const camp of bb.donationCamps) {
        totalCamps++;
        const donorCount = camp.donors?.length || 0;
        
        if (donorCount > 0) {
          campsWithDonors++;
          totalDonors += donorCount;
          console.log(`✅ ${camp.campName}`);
          console.log(`   City: ${bb.address.city}`);
          console.log(`   Status: ${camp.status}`);
          console.log(`   Donors: ${donorCount}`);
          console.log(`   Date: ${camp.startDate.toLocaleDateString()}`);
          console.log('');
        }
      }
    }
    
    console.log(`\n=== SUMMARY ===`);
    console.log(`Total Camps: ${totalCamps}`);
    console.log(`Camps with Donors: ${campsWithDonors}`);
    console.log(`Camps with NO Donors: ${totalCamps - campsWithDonors}`);
    console.log(`Total Donors: ${totalDonors}`);
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
