# QUICK START - MongoDB Atlas Setup (5 minutes)

## Step 1: Create Free MongoDB Atlas Account
1. Go to: https://www.mongodb.com/cloud/atlas/register
2. Sign up with your email or Google account
3. Choose the FREE tier (M0 Sandbox)

## Step 2: Create a Cluster
1. After login, click "Build a Database"
2. Choose "M0 FREE" tier
3. Select a cloud provider (AWS recommended)
4. Choose a region closest to you
5. Keep cluster name as "Cluster0" or choose your own
6. Click "Create Cluster" (takes 3-5 minutes)

## Step 3: Create Database User
1. You'll see "Security Quickstart"
2. Create a username (e.g., `bloodportal`)
3. Create a strong password (save it!)
4. Click "Create User"

## Step 4: Add Your IP Address
1. Under "Where would you like to connect from?"
2. Click "Add My Current IP Address"
3. OR Click "Allow Access from Anywhere" (easier for development)
4. Click "Finish and Close"

## Step 5: Get Connection String
1. Click "Connect" on your cluster
2. Choose "Connect your application"
3. Select "Node.js" and version "5.5 or later"
4. Copy the connection string (looks like):
   ```
   mongodb+srv://bloodportal:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

## Step 6: Update Your .env File
1. Open `d:\blood portal\.env` file
2. Replace `<password>` with your actual password
3. Add database name at the end:

```env
PORT=3000
MONGODB_URI=mongodb+srv://bloodportal:YourPassword123@cluster0.xxxxx.mongodb.net/blood-donation-portal?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
```

## Step 7: Restart Your Server
```powershell
# Stop current server (Ctrl+C in the terminal)
# Then restart:
npm start
```

You should see:
```
✅ MongoDB Connected Successfully
```

## Step 8: Test Registration
Now try registering a donor again - the 500 error should be gone!

## Troubleshooting
- **Still getting errors?** Make sure you replaced `<password>` with your actual password
- **Connection timeout?** Check if your IP is whitelisted in Atlas Network Access
- **Authentication failed?** Verify username and password are correct

## Need Help?
The full setup guide is in START_MONGODB.md
