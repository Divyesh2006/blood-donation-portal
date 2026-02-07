const mongoose = require('mongoose');
const Donor = require('./models/Donor');

mongoose.connect('mongodb://localhost:27017/blood_donation_portal')
  .then(async () => {
    console.log('Connected to MongoDB\n');
    
    // Find donors with certificates
    const donorsWithCerts = await Donor.find({ 'certificates.0': { $exists: true } })
      .select('fullName email certificates donationHistory lastDonationDate totalDonations')
      .limit(5);
    
    console.log(`Found ${donorsWithCerts.length} donors with certificates\n`);
    
    for (const donor of donorsWithCerts) {
      console.log(`\n=== ${donor.fullName} (${donor.email}) ===`);
      console.log(`Certificates: ${donor.certificates?.length || 0}`);
      console.log(`Donation History: ${donor.donationHistory?.length || 0}`);
      console.log(`Last Donation: ${donor.lastDonationDate || 'None'}`);
      console.log(`Total Donations: ${donor.totalDonations || 0}`);
      
      if (donor.certificates?.length > 0 && donor.donationHistory?.length === 0) {
        console.log('⚠️  HAS CERTIFICATE BUT NO DONATION HISTORY!');
      }
    }
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
