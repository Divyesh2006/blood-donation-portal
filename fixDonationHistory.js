const mongoose = require('mongoose');
const Donor = require('./models/Donor');
const BloodBank = require('./models/BloodBank');

mongoose.connect('mongodb://localhost:27017/blood_donation_portal')
  .then(async () => {
    console.log('Connected to MongoDB\n');
    console.log('=== FIXING DONATION HISTORY FOR CERTIFICATE HOLDERS ===\n');
    
    // Find all donors with certificates but no donation history
    const donors = await Donor.find({ 
      'certificates.0': { $exists: true }
    });
    
    let fixed = 0;
    let alreadyFixed = 0;
    
    for (const donor of donors) {
      let updated = false;
      
      for (const cert of donor.certificates) {
        // Check if this certificate already has a corresponding donation history entry
        const exists = donor.donationHistory.some(h => 
          h.location === cert.campLocation && 
          Math.abs(new Date(h.donationDate) - new Date(cert.campDate)) < 24 * 60 * 60 * 1000
        );
        
        if (!exists) {
          console.log(`Fixing: ${donor.fullName} - ${cert.campName}`);
          
          // Add donation history entry
          donor.donationHistory.push({
            donationDate: cert.campDate,
            location: cert.campLocation,
            bloodBank: cert.issuedBy,
            unitsCollected: cert.unitsCollected || 1,
            remarks: `Donated at ${cert.campName}`
          });
          
          // Update last donation date if this is the most recent
          if (!donor.lastDonationDate || new Date(cert.campDate) > new Date(donor.lastDonationDate)) {
            donor.lastDonationDate = cert.campDate;
          }
          
          updated = true;
          fixed++;
        } else {
          alreadyFixed++;
        }
      }
      
      if (updated) {
        // Ensure totalDonations is at least the number of certificates
        if (donor.totalDonations < donor.certificates.length) {
          donor.totalDonations = donor.certificates.length;
        }
        
        await donor.save();
        console.log(`✅ Updated ${donor.fullName}`);
      }
    }
    
    console.log(`\n=== SUMMARY ===`);
    console.log(`Total donors with certificates: ${donors.length}`);
    console.log(`Donation history entries fixed: ${fixed}`);
    console.log(`Already had history: ${alreadyFixed}`);
    console.log(`\n✅ Migration complete!`);
    
    process.exit(0);
  })
  .catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
