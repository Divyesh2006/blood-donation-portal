const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');
const path = require('path');
const http = require('http');
const socketIO = require('socket.io');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/authRoutes');
const donorRoutes = require('./routes/donorRoutes');
const hospitalRoutes = require('./routes/hospitalRoutes');
const bloodBankRoutes = require('./routes/bloodBankRoutes');
const adminRoutes = require('./routes/adminRoutes');
const requestRoutes = require('./routes/requestRoutes');
const chatRoutes = require('./routes/chatRoutes');

// Initialize Express app
const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection with fallback to in-memory database
async function connectDB() {
  try {
    // Try to connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('✅ MongoDB Connected Successfully');
    console.log(`📍 Database: ${mongoose.connection.name}`);
    console.log('💾 Data will persist across server restarts');
    
    // Seed massive Tamil Nadu data on first connection
    const Donor = require('./models/Donor');
    const donorCount = await Donor.countDocuments();
    if (donorCount === 0) {
      console.log('\n📦 Database is empty, seeding massive Tamil Nadu dataset...');
      const seedMassiveData = require('./seedMassiveData');
      await seedMassiveData();
    }
  } catch (err) {
    console.log('⚠️ Local MongoDB not available, starting in-memory database for testing...');
    console.log('⏳ This may take a minute on first run (downloading MongoDB binaries)...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create({
        instance: {
          port: 27018,
        },
        binary: {
          downloadDir: './mongodb-binaries',
        }
      });
      const uri = mongod.getUri();
      await mongoose.connect(uri);
      console.log('✅ In-Memory MongoDB Started Successfully (Testing Mode)');
      console.log('⚠️  WARNING: Data will be LOST when server restarts!');
      console.log('');
      console.log('📝 To persist data permanently:');
      console.log('   1. Install MongoDB: See PERSISTENT_DATABASE_SETUP.md');
      console.log('   2. Or use MongoDB Atlas (free cloud database)');
      console.log('   3. Then restart the server');
      console.log('');
      
    } catch (memErr) {
      console.error('❌ Database Connection Error:', memErr.message);
      console.log('\n� QUICK FIX OPTIONS:');
      console.log('1. Use MongoDB Atlas (Free Cloud Database):');
      console.log('   - See QUICK_START_ATLAS.md for 5-minute setup');
      console.log('2. Install MongoDB locally:');
      console.log('   - Download from: https://www.mongodb.com/try/download/community');
      console.log('\n⚠️ Server is running but database is NOT connected!');
      console.log('   Registration and login will NOT work until database is connected.\n');
    }
  }
}

connectDB();

// Socket.IO Connection
io.on('connection', (socket) => {
  console.log('🔌 New client connected:', socket.id);

  socket.on('join-dashboard', (userType) => {
    socket.join(userType);
    console.log(`User joined ${userType} dashboard`);
  });

  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// Make io accessible to routes
app.set('io', io);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/bloodbanks', bloodBankRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/chat', chatRoutes);

// Serve HTML pages
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/donor-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'donor-dashboard.html'));
});

app.get('/hospital-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'hospital-dashboard.html'));
});

app.get('/bloodbank-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'bloodbank-dashboard.html'));
});

app.get('/admin-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Access the application at: http://localhost:${PORT}`);
});

module.exports = { app, io };
