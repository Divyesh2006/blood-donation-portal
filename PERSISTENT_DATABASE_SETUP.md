# Persistent Database Setup for Blood Portal

## Problem
Currently using in-memory database - data is lost when server restarts.

## Solution Options

### Option 1: Install MongoDB Locally (Recommended for Development)

#### Step 1: Install MongoDB
Choose one method:

**Method A - Using winget (Windows Package Manager):**
```powershell
winget install MongoDB.Server
```

**Method B - Manual Download:**
1. Visit: https://www.mongodb.com/try/download/community
2. Download MongoDB Community Server (Windows)
3. Run installer with default settings
4. MongoDB will be installed to: `C:\Program Files\MongoDB\Server\7.0\bin\`

#### Step 2: Start MongoDB
Run the batch file:
```
start-mongodb.bat
```

This will:
- Create a `mongodb-data` folder in your project
- Start MongoDB on port 27017
- Store all data persistently in the `mongodb-data` folder

#### Step 3: Start Your Application
In a new terminal:
```
npm start
```

Your data will now persist across server restarts!

---

### Option 2: MongoDB Atlas (Cloud - Free Tier)

MongoDB Atlas is a free cloud database that's always running.

#### Step 1: Create Account
1. Visit: https://www.mongodb.com/cloud/atlas/register
2. Sign up for free account

#### Step 2: Create Cluster
1. Choose FREE tier (M0)
2. Select region closest to you
3. Click "Create Cluster"
4. Wait 3-5 minutes for cluster creation

#### Step 3: Create Database User
1. Go to "Database Access"
2. Click "Add New Database User"
3. Create username and password (save these!)
4. Grant "Atlas Admin" role

#### Step 4: Whitelist IP
1. Go to "Network Access"
2. Click "Add IP Address"
3. Click "Allow Access from Anywhere" (0.0.0.0/0)
4. Confirm

#### Step 5: Get Connection String
1. Go to "Database"
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Copy the connection string
5. Replace `<password>` with your actual password

Example:
```
mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/blood_donation_portal
```

#### Step 6: Update .env File
Open `.env` and update:
```
MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/blood_donation_portal
```

#### Step 7: Start Application
```
npm start
```

You should see: "✅ MongoDB Connected Successfully"

---

## Current Status

Your application is currently using **in-memory database**.

To switch to persistent storage:
1. Install MongoDB using Option 1 OR set up Atlas using Option 2
2. Restart your server
3. Data will now persist!

---

## Verifying Persistent Storage

After setup, you'll see this message on server start:
```
✅ MongoDB Connected Successfully
📍 Database: blood_donation_portal
💾 Data will persist across server restarts
```

Register users, restart the server, and login again - your data should still be there!
