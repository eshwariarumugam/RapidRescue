# RapidRescue — Emergency Home Services Auto-Dispatch System

RapidRescue is a full-stack MERN application that connects customers with nearby home service technicians for emergency plumbing, electrical, AC repair and appliance repair.

The application supports Customer, Technician and Admin roles, JWT authentication, automatic technician dispatch based on skills and distance, technician availability, GPS location, Socket.IO updates, service history, invoice generation and administrative analytics.

## Technologies Used

- Frontend: React, Vite, CSS
- Backend: Node.js, Express.js
- Database: MongoDB Atlas, Mongoose
- Authentication: JWT and bcrypt
- Real-time communication: Socket.IO
- Maps: Leaflet and OpenStreetMap
- Location: Browser Geolocation API and OpenStreetMap Nominatim

## Requirements

- Node.js 18 or later
- MongoDB Atlas account or local MongoDB installation
- Git
- Internet connection

## Run Locally

1. Clone the repository.
2. Open the project folder in VS Code.
3. Install root dependencies:

   `npm install`

4. Create a `.env` file inside the `server` folder using `server/.env.example` as a reference.
5. Configure the environment variables:

   - `PORT`
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `CLIENT_URL`

6. Install backend dependencies:

   `npm install --prefix server`

7. Install frontend dependencies:

   `npm install --prefix client`

8. Start both applications:

   `npm run dev`

9. Open the application:

   `http://localhost:5173`

Backend health check:

   `http://localhost:5000/api/health`

## User Roles

### 1. Customer
- Register and log in.
- Select a service category.
- Describe the home service problem.
- Detect GPS location and provide the service address.
- Submit service requests.
- View technician assignment and request status.
- Track service progress.
- View completed services and final invoices.

### 2. Technician
- Register and log in.
- Select service skills.
- Set availability and share GPS location.
- Add services and their fixed labour charges.
- Receive automatically assigned requests.
- Accept assigned jobs.
- Update job progress.
- Record actual working time and parts used.
- Complete jobs and generate final invoices.

### 3. Admin
- Monitor customers and technicians.
- View service requests.
- Monitor workforce availability.
- Retry dispatch for unassigned requests.
- View service history and revenue analytics.

## Automatic Dispatch System

RapidRescue automatically assigns requests using:

1. Technician availability.
2. Matching service category and technician skills.
3. Valid technician GPS coordinates.
4. Distance between customer and technician.

The system uses the Haversine formula to calculate straight-line distance, filters technicians within a 50 km radius and selects the nearest suitable technician.

Estimated travel time is calculated using an assumed average speed of 25 km/h. It is an estimate, not a live traffic prediction.

## Billing System

The final invoice is generated when the technician completes the job.

The calculation includes:

- Labour charge: Fixed price of the selected service configured by the technician.
- Travel charge: ₹10 per kilometre, with a minimum charge of ₹50.
- Parts charge: Quantity multiplied by unit price for each part used.
- Platform fee: ₹0.

**Final Bill = Labour Charge + Travel Charge + Parts Charge + Platform Fee**

Actual working hours and minutes are recorded in the invoice for transparency. They do not change the fixed labour charge.

Customers can view finalized invoices in their service history.

## Demo Login Credentials

Use these accounts for application evaluation.

**Demo Customer**

- Email: `demo.customer@example.com`
- Password: `Customer@123`

**Demo Technician**

- Email: `demo.technician@example.com`
- Password: `Technician@123`

The demo technician must enable location access and switch their availability to Online before testing automatic dispatch.

Normal customer and technician registration is also supported.

## Deployment

The application uses separate hosting for the frontend and backend.

- Database: MongoDB Atlas
- Backend: Render Web Service
- Frontend: Vercel

Configure the backend environment variables:

- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL`
- `PORT`

Configure the frontend API and Socket.IO URLs to point to the deployed backend.

Never commit `.env` files, database passwords or secret keys to GitHub.

## Important Notes

- GPS access requires browser permission and HTTPS when deployed.
- Automatic dispatch uses stored GPS coordinates and skill matching.
- Distance is calculated using the Haversine formula, not road distance.
- ETA is an estimate and does not account for live traffic.
- OpenStreetMap provides map tiles.
- RapidRescue is a student project and MVP, not a production emergency-response service.

## Main Pages

- Home
- Login and Registration
- Customer Emergency Request
- Customer Service History
- Technician Dashboard
- Technician Availability
- Technician Services
- Assigned Jobs
- Admin Dashboard
- Admin Service History
- Profile Management
