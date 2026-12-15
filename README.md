# RapidRescue — Emergency Home Services Auto-Dispatch System

A full-stack MERN-style project for emergency plumbing, electrical, AC and appliance service requests. It includes Customer, Technician and Admin roles, JWT authentication, automatic skill-and-distance dispatch, technician availability/location updates, live status updates with Socket.IO, OpenStreetMap display, request history and operational metrics.

## Requirements
- Node.js 18+
- MongoDB local installation or MongoDB Atlas database
- Internet connection for OpenStreetMap tiles and Google Fonts

## Run locally

1. Install Node.js and MongoDB.
2. In the project root, install the root helper:
   ```bash
   npm install
   ```
3. Create `server/.env` by copying `server/.env.example`, then set `MONGODB_URI` and a long random `JWT_SECRET`.
4. Install dependencies:
   ```bash
   npm install --prefix server
   npm install --prefix client
   ```
5. Start backend and frontend from the root:
   ```bash
   npm run dev
   ```
6. Open `http://localhost:5173`. API health check: `http://localhost:5000/api/health`.

## First-time setup / roles
- Register a Customer account from the UI.
- Register a Technician account and select one or more skills.
- A technician must open the Technician desk, allow location access, and save availability as Online.
- To create an Admin, register a normal account first, then promote that user directly in MongoDB:
  ```js
  use emergency_dispatch
  db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "admin" } })
  ```
  Sign out and sign in again so the JWT contains the admin role.

## Test the dispatch workflow
1. Register a technician with the same service skill as the customer request.
2. In the technician desk, capture GPS location and switch Online.
3. Register/sign in as a customer, raise a request in the same service category, enter the address, and capture GPS (or enter latitude/longitude).
4. The server finds available technicians with the matching skill, calculates straight-line distance using the Haversine formula, filters to a 50 km radius and assigns the nearest technician. ETA is an estimate based on a 25 km/h average speed.
5. The technician accepts, travels, starts work and completes the request. Customer history updates in real time.
6. Admin can monitor workforce, active requests, retry unassigned dispatch and view analytics/history.

## Important implementation notes
- The dispatch algorithm is functional and uses current stored technician coordinates, skill match, availability and a configurable 50 km radius. It uses Haversine distance, not a paid road-routing API. ETA is an estimate and does not account for live traffic.
- OpenStreetMap is used for map tiles. The current map view displays the customer request location; live technician position updates are stored and broadcast through Socket.IO, but continuous moving-marker playback and turn-by-turn routing are not implemented in this Phase 1 starter.
- GPS requires browser permission and HTTPS when deployed (localhost is also permitted). If GPS is unavailable, enter valid coordinates manually.
- Socket.IO broadcasts job updates to connected clients. The client refreshes request lists on updates.
- This is a student project/MVP starter, not a production emergency-response service. Do not use it for real emergency dispatch without security review, monitoring, reliable routing/notification infrastructure, privacy controls and operational procedures.

## Deployment
- Deploy `server` as a Node web service (start command `npm start`, root directory `server` if the platform supports monorepos).
- Set `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` and `PORT` (usually supplied by the host).
- Build `client` with `npm run build` and deploy `client/dist` as a static site.
- Set `VITE_SOCKET_URL` to the deployed backend URL if the frontend and backend are on different domains. Configure the backend `CLIENT_URL` to the frontend URL.
- Use MongoDB Atlas network access and a database user with least-privilege permissions. Never commit `.env` files.

## Main pages
Home, Login, Registration, Customer Emergency Request, Customer Service History, Technician Desk, Admin Dashboard, Admin Service History and Profile Management.
