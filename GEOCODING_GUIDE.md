# Geocoding & Distance Calculation Guide

## Overview
The Blood Portal now includes accurate location-based features using OpenStreetMap's Nominatim geocoding service and real-time distance calculations.

## Features Added

### 1. Accurate Donor Location Mapping
- Donors are now displayed on an interactive map at their actual city locations (e.g., Erode, Tamil Nadu)
- No more random/approximate coordinates
- Color-coded markers by blood group:
  - **Red**: A+, A-
  - **Blue**: B+, B-
  - **Purple**: AB+, AB-
  - **Green**: O+, O-

### 2. Real Distance Calculation
- Uses the Haversine formula to calculate actual distances between hospitals and donors
- Distance shown in kilometers (km) with one decimal precision
- Distances displayed in both:
  - **List View**: Shows distance on each donor card
  - **Map View**: Shows distance in marker popups

### 3. Automatic Location Detection
- **Client-Side Geocoding**: When donors are loaded, their addresses are automatically converted to coordinates
- **Server-Side Geocoding**: Admins and users can geocode their profiles via API endpoints
- Coordinates are cached in the database to avoid repeated API calls

### 4. Hospital Location Setup
In the Hospital Profile section:
- View current location status (coordinates available or not)
- Click **"Update Map Location"** button to geocode hospital address
- Once geocoded, the map will show accurate distances to all donors

## How to Use

### For Hospitals

1. **Set Up Your Location**:
   - Go to **Profile** section
   - Check the "Location Status" field
   - If it shows "⚠ Map coordinates not set", click **"Update Map Location"** button
   - Wait for confirmation: "Location updated successfully!"

2. **View Donors on Map**:
   - Go to **Available Donors** section
   - Click **"Map View"** button
   - See all donors plotted at their actual city locations
   - Click any marker to see donor details and distance

3. **View Donors in List**:
   - List view now shows distance from your hospital
   - Donors are automatically sorted by distance (closest first)

### For Admins

Use the API endpoints to bulk-geocode users:

```javascript
// Geocode a specific donor
POST /api/donors/geocode/:donorId
Headers: { Authorization: Bearer <admin_token> }

// Geocode a specific hospital
POST /api/hospitals/geocode/:hospitalId
Headers: { Authorization: Bearer <admin_token> }
```

### For Donors

- Your location is automatically geocoded when hospitals view you on the map
- No manual action needed
- Location coordinates are stored for future use

## API Endpoints

### Geocode Donor Location
```
POST /api/donors/geocode/:donorId?
Authorization: Bearer <token>
```
- If no `donorId` provided, geocodes the authenticated donor
- Admins can provide `donorId` to geocode other donors

### Geocode Hospital Location
```
POST /api/hospitals/geocode/:hospitalId?
Authorization: Bearer <token>
```
- If no `hospitalId` provided, geocodes the authenticated hospital
- Admins can provide `hospitalId` to geocode other hospitals

## Technical Details

### Geocoding Service
- **Provider**: OpenStreetMap Nominatim (Free, no API key required)
- **Endpoint**: `https://nominatim.openstreetmap.org/search`
- **Rate Limit**: 1 request per second (automatically handled)
- **Format**: Returns latitude/longitude as decimal degrees

### Distance Calculation
- **Formula**: Haversine formula for great-circle distance
- **Accuracy**: Accounts for Earth's curvature
- **Precision**: Returns distance in kilometers with 1 decimal place

```javascript
// Formula
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}
```

### Data Model Updates

**Donor Model** (models/Donor.js):
```javascript
address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    latitude: Number,    // NEW
    longitude: Number    // NEW
}
```

**Hospital Model** (models/Hospital.js):
```javascript
address: {
    street: String,
    city: String,
    state: String,
    pincode: String,
    latitude: Number,    // NEW
    longitude: Number    // NEW
}
```

## Benefits

1. **Accurate Matching**: Hospitals can find the closest donors
2. **Emergency Response**: In urgent cases, identify nearby donors instantly
3. **Resource Optimization**: Reduce travel time for donors
4. **Better Planning**: Hospitals can plan based on donor proximity
5. **User Experience**: Visual map interface is more intuitive

## Troubleshooting

### "Could not geocode address"
- Check that city and state are correctly entered
- Ensure the location exists in OpenStreetMap
- Try a more specific address (e.g., "Erode, Tamil Nadu, India" instead of just "Erode")

### Map shows no markers
- Ensure donors have valid addresses (city and state)
- Click "Update Map Location" in hospital profile first
- Check browser console for errors

### Distances seem incorrect
- Verify hospital location is geocoded (Profile > Location Status)
- Ensure donor addresses are accurate
- Distance is "as the crow flies" (straight line), not driving distance

### Rate limiting errors
- Nominatim allows 1 request per second
- If many users geocode simultaneously, some may need to retry
- Consider implementing a queue system for production

## Future Enhancements

Potential improvements:
- ✅ Cache geocoding results in database
- ✅ Automatic geocoding on registration
- 🔄 Bulk geocoding utility for existing users
- 🔄 Driving distance (using OSRM or similar)
- 🔄 Route planning integration
- 🔄 Geofencing for emergency notifications
- 🔄 Heatmap view of donor density

## Notes

- Geocoding is done on-demand to avoid unnecessary API calls
- Coordinates are stored permanently once geocoded
- In-memory database mode will lose coordinates on server restart
- For production, use MongoDB Atlas or local MongoDB for persistence
