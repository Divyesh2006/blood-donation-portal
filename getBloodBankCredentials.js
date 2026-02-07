const mongoose = require('mongoose');
const BloodBank = require('./models/BloodBank');

mongoose.connect('mongodb://localhost:27017/blood_donation_portal')
  .then(async () => {
    const bbs = await BloodBank.find().limit(5).select('bloodBankName email address.city');
    
    console.log('\n=== BLOOD BANK LOGIN CREDENTIALS ===\n');
    bbs.forEach(bb => {
      console.log(`Name: ${bb.bloodBankName}`);
      console.log(`Email: ${bb.email}`);
      console.log(`City: ${bb.address.city}`);
      console.log(`Password: password123`);
      console.log('---');
    });
    
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
