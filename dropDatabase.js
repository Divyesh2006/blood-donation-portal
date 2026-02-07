const mongoose = require('mongoose');

async function dropDatabase() {
    try {
        await mongoose.connect('mongodb://localhost:27017/blood_donation_portal');
        console.log('✅ Connected to MongoDB');
        
        await mongoose.connection.dropDatabase();
        console.log('✅ Database dropped successfully');
        
        await mongoose.connection.close();
        console.log('✅ Connection closed');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

dropDatabase();
