# ⚡ RapidRescue — Emergency Home Services Auto-Dispatch System

RapidRescue is a full-stack MERN application designed to connect customers with nearby home service technicians. Customers can submit emergency plumbing, electrical, AC repair, and appliance repair requests. The system automatically identifies and assigns the nearest available technician based on service category, skills, availability, and GPS location.

## ✨ Key Features

- Separate Customer and Technician experiences.
- Secure authentication using JWT and bcrypt.
- Automatic technician assignment based on skills and distance.
- GPS-based customer and technician locations.
- Technician availability management.
- Real-time request and status updates using Socket.IO.
- Service management with technician-defined labour charges.
- Job progress tracking.
- Automatic final invoice generation.
- Customer service history.
- Interactive maps using Leaflet and OpenStreetMap.

## 🛠️ Technologies Used

| Area | Technologies |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Real-time communication | Socket.IO |
| Maps | Leaflet, OpenStreetMap |
| Location | Browser Geolocation API, OpenStreetMap Nominatim |
| Version Control | Git, GitHub |

## 📁 Project Structure

```text
RapidRescue/
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── data/
│   │   │   └── serviceCatalog.js
│   │   ├── index.js
│   │   └── models.js
│   ├── .env
│   ├── .env.example
│   └── package.json
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Requirements

Before running the application, make sure you have:

- Node.js 18 or later.
- npm.
- A MongoDB Atlas account or local MongoDB installation.
- Git.
- An internet connection for map tiles and location services.

## 🚀 Installation and Local Setup

### 1. Clone the Repository

```bash
git clone https://github.com/eshwariarumugam/RapidRescue.git
```

### 2. Open the Project

```bash
cd RapidRescue
```

### 3. Install Root Dependencies

```bash
npm install
```

### 4. Install Backend Dependencies

```bash
npm install --prefix server
```

### 5. Install Frontend Dependencies

```bash
npm install --prefix client
```

### 6. Configure Environment Variables

Create a `.env` file inside the `server` folder.

Use `server/.env.example` as a reference and configure:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret_key
CLIENT_URL=http://localhost:5173
```

Replace the MongoDB connection string and JWT secret with your own values.

**Important:** Never upload your actual `.env` file, database password, or secret key to GitHub.

### 7. Start the Application

From the project root, run:

```bash
npm run dev
```

This starts both the backend and frontend.

### 8. Open the Application

Frontend:

```text
http://localhost:5173
```

Backend health check:

```text
http://localhost:5000/api/health
```

## 👥 User Roles and Features

### 1. Customer

Customers can:

- Register and log in.
- Select a home service category.
- Describe their service problem.
- Detect their GPS location.
- Provide a service address.
- Submit service requests.
- Receive automatic technician assignments.
- View request status and service progress.
- View completed services and final invoices in service history.

### 2. Technician

Technicians can:

- Register and log in.
- Select their service skills.
- Set their availability to Online or Offline.
- Detect and update their GPS location.
- Add and manage services.
- Set fixed labour charges for their services.
- Receive automatically assigned customer requests.
- Accept assigned jobs.
- Update job progress.
- Record actual working hours and minutes.
- Add parts used during the repair.
- Complete jobs and generate final invoices.

## ⚡ Automatic Technician Dispatch

RapidRescue uses an automatic dispatch algorithm to find a suitable technician for each customer request.

The dispatch process considers:

1. Technician availability.
2. Matching service category and technician skills.
3. Valid technician GPS coordinates.
4. Distance between the customer and technician.

### Dispatch Process

1. The customer selects a service category and describes the problem.
2. The customer provides their service location.
3. The system searches for available technicians with matching skills.
4. It calculates the distance between the customer and each eligible technician using the Haversine formula.
5. Technicians outside the 50 km service radius are excluded.
6. The nearest suitable technician is automatically assigned.
7. The technician receives the request and can accept the job.

### Distance and ETA Calculation

- Maximum dispatch radius: 50 km.
- Distance calculation: Haversine formula.
- Estimated average speed: 25 km/h.
- ETA is calculated using the estimated distance and average speed.

**Note:** Distance represents straight-line distance, not actual road distance. ETA is an estimate and does not account for live traffic.

## 💰 Billing and Invoice Generation

RapidRescue generates the final invoice when the technician completes a job.

The final bill includes:

| Charge | Calculation |
|---|---|
| Labour Charge | Fixed price of the selected service |
| Travel Charge | ₹10 per km, minimum ₹50 |
| Parts Charge | Quantity × Unit Price |
| Platform Fee | ₹0 |

### Final Bill Formula

```text
Final Bill = Labour Charge + Travel Charge + Parts Charge + Platform Fee
```

### Important Billing Rules

- Technicians configure fixed labour charges for their services.
- The selected service's fixed labour charge is used in the final invoice.
- Actual working hours and minutes are recorded for transparency.
- Actual working time does not change the fixed labour charge.
- Parts charges are calculated using quantity and unit price.
- The finalized invoice is available in the customer's service history.

## 🔐 Demo Login Credentials

The following demo accounts are provided for application evaluation.

### Demo Customer

```text
Email: demo.customer@example.com
Password: Customer@123
```

### Demo Technician

```text
Email: demo.technician@example.com
Password: Technician@123
```

**Before testing automatic dispatch:**

1. Log in using the Demo Technician account.
2. Allow browser location access.
3. Detect and save the technician's GPS location.
4. Switch availability to Online.
5. Log in using the Demo Customer account.
6. Submit a request in the matching service category.

The demo technician is initially Offline. They must be switched Online before testing automatic assignment.

Normal customer and technician registration is also supported.

## 🌐 Deployment

RapidRescue is designed to use separate hosting services for its frontend, backend, and database.

| Component | Hosting Service |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

### Backend Environment Variables

Configure the following variables in the backend hosting platform:

- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL`

### Frontend Environment Variables

Configure the deployed backend URLs for:

- `VITE_API_URL`
- `VITE_SOCKET_URL`

Make sure the frontend API and Socket.IO URLs point to the deployed backend.

GPS access requires HTTPS when deployed.

## ⚠️ Important Notes and Limitations

- Browser permission is required for GPS location access.
- OpenStreetMap provides the map tiles.
- OpenStreetMap Nominatim is used for reverse geocoding.
- Automatic dispatch uses technician skills, availability, and stored GPS coordinates.
- Distance is calculated using the Haversine formula.
- ETA is an estimate, not a live traffic prediction.
- RapidRescue is a student project and MVP, not a production emergency-response service.

## 📄 Project Purpose

RapidRescue demonstrates how a location-based home service platform can automate technician assignment, manage service requests, track job progress, and generate transparent final invoices through a full-stack web application.

---

**Developed as a full-stack internship project.**
