# MongoDB Setup Instructions

## Problem
The application cannot connect to MongoDB because MongoDB is not running on your system.

## Solutions

### Option 1: Start MongoDB Service (If already installed)
Open PowerShell as Administrator and run:
```powershell
net start MongoDB
```

OR

```powershell
Start-Service MongoDB
```

### Option 2: Start MongoDB Manually
If MongoDB is installed but not as a service, navigate to your MongoDB installation folder and run:
```powershell
cd "C:\Program Files\MongoDB\Server\7.0\bin"  # Adjust version number
.\mongod.exe
```

### Option 3: Install MongoDB (If not installed)

1. **Download MongoDB Community Server:**
   - Visit: https://www.mongodb.com/try/download/community
   - Download the Windows MSI installer
   - Run the installer and follow the setup wizard
   - Check "Install MongoDB as a Service" during installation

2. **After installation, start the service:**
   ```powershell
   net start MongoDB
   ```

### Option 4: Use MongoDB Atlas (Cloud Database - No Local Install Required)

If you don't want to install MongoDB locally, you can use MongoDB Atlas (free tier):

1. **Create a free account at:** https://www.mongodb.com/cloud/atlas/register

2. **Create a free cluster** (M0 Sandbox - Free forever)

3. **Get your connection string:**
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/`)

4. **Update your `.env` file:**
   Open `d:\blood portal\.env` and replace the MONGODB_URI with your Atlas connection string:
   ```
   MONGODB_URI=mongodb+srv://your-username:your-password@your-cluster.mongodb.net/blood-donation-portal
   ```

5. **Whitelist your IP address:**
   - In Atlas dashboard, go to "Network Access"
   - Click "Add IP Address"
   - Click "Allow Access from Anywhere" (for development)

6. **Create a database user:**
   - Go to "Database Access"
   - Add a new database user with password
   - Use these credentials in your connection string

## Verify MongoDB is Running

After starting MongoDB, verify it's running:
```powershell
# Check if MongoDB service is running
Get-Service MongoDB

# OR try connecting with mongo shell
mongosh
```

## Restart Your Application

After MongoDB is running, restart your Node.js server:
```powershell
cd "d:\blood portal"
npm start
```

You should see: `✅ MongoDB Connected Successfully`

## Quick Test

Once MongoDB is running and the server restarts successfully, try registering a donor again. The 500 error should be resolved.
