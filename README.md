# Blood Donation Portal

A comprehensive online blood donation management system with real-time features, connecting donors, hospitals, blood banks, and administrators.

## Features

### For Donors
- Easy registration and profile management
- Real-time availability toggle
- Emergency availability status
- View matching blood requests
- Donation history tracking
- Statistics and achievements

### For Hospitals
- Create urgent blood requests
- View available donors in real-time
- Track request status
- Partner with blood banks
- Comprehensive reporting

### For Blood Banks
- Inventory management
- Handle blood requests from hospitals
- Donor registration and management
- Organize donation camps
- Real-time inventory alerts

### For Admins
- System-wide dashboard
- User verification and management
- Monitor all blood requests
- Generate reports
- Broadcast notifications

## Technology Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Real-time**: Socket.IO
- **Authentication**: JWT
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **UI/UX**: Modern responsive design with animations

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)

### Steps

1. **Install Dependencies**
```powershell
npm install
```

2. **Configure Environment Variables**
   
   Edit the `.env` file and update the following:
   - `MONGODB_URI`: Your MongoDB connection string (default: mongodb://localhost:27017/blood_donation_portal)
   - `JWT_SECRET`: A secure secret key for JWT tokens
   - `PORT`: Server port (default: 3000)

3. **Start MongoDB**
   
   Make sure MongoDB is running on your system:
```powershell
# If MongoDB is installed as a service, it should be running automatically
# Otherwise, start it manually:
mongod
```

4. **Start the Application**
```powershell
npm start
```

   For development with auto-reload:
```powershell
npm run dev
```

5. **Access the Application**
   
   Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

## Default Admin Account

To create an admin account, you can use the registration page or create one directly through MongoDB:

```javascript
// Use MongoDB Compass or mongosh to insert:
db.admins.insertOne({
  email: "admin@bloodconnect.com",
  password: "$2a$10$...", // Hash using bcrypt
  fullName: "System Administrator",
  phone: "1234567890",
  userType: "admin",
  role: "Super Admin",
  permissions: {
    manageDonors: true,
    manageHospitals: true,
    manageBloodBanks: true,
    manageRequests: true,
    viewReports: true,
    verifyAccounts: true,
    sendNotifications: true,
    manageAdmins: true
  },
  isActive: true,
  activityLog: [],
  createdAt: new Date(),
  updatedAt: new Date()
})
```

## Project Structure

```
blood-portal/
├── models/               # Database models
│   ├── Donor.js
│   ├── Hospital.js
│   ├── BloodBank.js
│   ├── Admin.js
│   └── BloodRequest.js
├── routes/              # API routes
│   ├── authRoutes.js
│   ├── donorRoutes.js
│   ├── hospitalRoutes.js
│   ├── bloodBankRoutes.js
│   ├── adminRoutes.js
│   └── requestRoutes.js
├── middleware/          # Custom middleware
│   └── auth.js
├── public/              # Frontend files
│   ├── css/
│   │   ├── style.css
│   │   └── dashboard.css
│   ├── js/
│   │   ├── register.js
│   │   ├── donor-dashboard.js
│   │   └── hospital-dashboard.js
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── donor-dashboard.html
│   ├── hospital-dashboard.html
│   ├── bloodbank-dashboard.html
│   └── admin-dashboard.html
├── server.js            # Main server file
├── package.json
└── .env                 # Environment variables
```

## API Endpoints

### Authentication
- POST `/api/auth/register` - Register new user
- POST `/api/auth/login` - Login user

### Donors
- GET `/api/donors/profile` - Get donor profile
- PUT `/api/donors/profile` - Update donor profile
- PUT `/api/donors/availability` - Toggle availability
- GET `/api/donors/requests` - Get matching blood requests
- GET `/api/donors/available` - Get available donors

### Hospitals
- GET `/api/hospitals/profile` - Get hospital profile
- POST `/api/hospitals/blood-request` - Create blood request
- GET `/api/hospitals/blood-requests` - Get all requests
- GET `/api/hospitals/available-donors` - Get available donors
- GET `/api/hospitals/blood-banks` - Get nearby blood banks

### Blood Banks
- GET `/api/bloodbanks/profile` - Get blood bank profile
- GET `/api/bloodbanks/inventory` - Get inventory
- PUT `/api/bloodbanks/inventory` - Update inventory
- GET `/api/bloodbanks/requests` - Get blood requests
- POST `/api/bloodbanks/respond-request` - Respond to request

### Admin
- GET `/api/admin/dashboard` - Get admin dashboard stats
- GET `/api/admin/donors` - Get all donors
- GET `/api/admin/hospitals` - Get all hospitals
- GET `/api/admin/bloodbanks` - Get all blood banks
- PUT `/api/admin/verify/:userType/:id` - Verify user account
- POST `/api/admin/broadcast` - Send broadcast notification

## Real-time Features

The application uses Socket.IO for real-time updates:

- **Donor Availability Changes**: Instantly notifies hospitals and blood banks
- **New Blood Requests**: Alerts matching donors immediately
- **Inventory Updates**: Real-time blood bank inventory tracking
- **Request Status Changes**: Live updates on request fulfillment
- **Notifications**: Push notifications for urgent situations

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Input validation and sanitization
- Secure HTTP headers
- CORS configuration

## Development

### Running in Development Mode
```powershell
npm run dev
```

This uses nodemon for automatic server restart on file changes.

### Database Management

You can use MongoDB Compass or mongosh to manage your database:
- Connection String: `mongodb://localhost:27017/blood_donation_portal`

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check the connection string in `.env`
- Verify MongoDB is accessible on port 27017

### Port Already in Use
- Change the PORT in `.env` file
- Or kill the process using the port

### Module Not Found
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then run `npm install`

## Future Enhancements

- Email and SMS notifications
- Mobile app (React Native)
- Payment gateway for blood bank services
- AI-based donor matching
- Geolocation-based search
- Blood donation camps management
- Medical report upload and verification

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the ISC License.

## Support

For support and queries:
- Email: support@bloodconnect.com
- Phone: 1800-123-4567

## Acknowledgments

- Icons: Font Awesome
- Fonts: Google Fonts (Poppins)
- Inspiration: e-Raktkosh

---

**Made with ❤️ to save lives**
