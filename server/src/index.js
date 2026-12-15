import express from "express";
import http from "http";
import cors from "cors";
import morgan from "morgan";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { User, ServiceRequest, TechnicianService } from "./models.js";
import { serviceCatalog } from "./data/serviceCatalog.js";
dotenv.config();
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || "http://localhost:5173", methods: ["GET","POST","PATCH"] } });
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

const tokenFor = u => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
const trackingRoom = requestId => `tracking:${requestId}`;
const safeUser = u => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, skills: u.skills, available: u.available, location: u.location });
async function auth(req,res,next) {
  try {
    const token = (req.headers.authorization || "").replace("Bearer ", "");
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(payload.id);
    if (!req.user) return res.status(401).json({ message: "Account not found" });
    next();
  } catch { res.status(401).json({ message: "Please log in again" }); }
}
const allow = (...roles) => (req,res,next) => roles.includes(req.user.role) ? next() : res.status(403).json({message:"Access denied"});
const distance = (a,b) => {
  const r = Math.PI/180, dLat=(b.lat-a.lat)*r, dLng=(b.lng-a.lng)*r;
  const x=Math.sin(dLat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLng/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
};
const emitRequest = async id => {
  const item = await ServiceRequest.findById(id)
    .populate("customer", "name phone")
    .populate("technician", "name phone location");

  if (item) io.emit("request:update", item);

  return item;
};


async function dispatch(request) {
  console.log("\n========== DISPATCH DEBUG ==========");
  console.log("Customer category:", request.category);
  console.log("Customer location:", request.location);

  if (
    !request.location ||
    !Number.isFinite(request.location.lat) ||
    !Number.isFinite(request.location.lng)
  ) {
    console.log("ERROR: Customer GPS location is missing.");
    return null;
  }

  // Find available technicians with matching skills
  const technicians = await User.find({
    role: "technician",
    available: true,
    skills: request.category,
    "location.lat": { $exists: true },
    "location.lng": { $exists: true }
  });

  console.log("Available technicians:", technicians.length);

  // Calculate distance and rank technicians
  const ranked = technicians
    .filter(technician =>
      technician.location &&
      Number.isFinite(technician.location.lat) &&
      Number.isFinite(technician.location.lng)
    )
    .map(technician => ({
      technician,
      km: distance(request.location, technician.location)
    }))
    .filter(item => item.km <= 50)
    .sort((a, b) => a.km - b.km);

  if (!ranked.length) {
    console.log("NO MATCHING TECHNICIAN FOUND");
    console.log("====================================\n");
    return null;
  }

  const best = ranked[0];
  const eta = Math.max(5, Math.round(best.km / 25 * 60));

  // Assign nearest technician
  request.technician = best.technician._id;
  request.distanceKm = Number(best.km.toFixed(2));
  request.etaMinutes = eta;
  request.status = "Assigned";
  request.assignedAt = new Date();

  // Calculate travel charge
  request.labourCharge = 0;
  request.travelCharge = Math.max(50, Math.ceil(best.km * 10));
  request.platformFee = 0;
  request.partsCharge = 0;
  request.estimatedTotal = 0;
  request.billStatus = "Not generated";

  request.statusLog.push({
    status: "Assigned",
    note: `Nearest available ${request.category} technician assigned (${request.distanceKm} km away)`
  });

  await request.save();

  // Mark technician unavailable while job is assigned
  best.technician.available = false;
  await best.technician.save();

  io.emit("dispatch:new", {
    requestId: request._id,
    technicianId: best.technician._id
  });

  console.log("SUCCESS: Technician assigned:", best.technician.name);
  console.log("Distance:", best.km, "km");
  console.log("ETA:", eta, "minutes");
  console.log("Travel charge:", request.travelCharge);
  console.log("====================================\n");

  return request;
}
app.get("/api/health", (_,res)=>res.json({ok:true,service:"Emergency Home Services Auto-Dispatch API"}));
app.post("/api/auth/register", async (req,res) => {
  try {
    const {name,email,password,phone,role="customer",skills=[]} = req.body;
    if (!name || !email || !password || password.length<8) return res.status(400).json({message:"Name, email and password (8+ characters) are required"});
    if (!["customer","technician"].includes(role)) return res.status(400).json({message:"Invalid public role"});
    if (role==="technician" && !skills.length) return res.status(400).json({message:"Select at least one technician skill"});
    const exists=await User.findOne({email});
    if (exists) return res.status(409).json({message:"Email already registered"});
    const user=await User.create({name,email,phone,password:await bcrypt.hash(password,12),role,skills,available:false});
    res.status(201).json({token:tokenFor(user),user:safeUser(user)});
  } catch(e) { res.status(500).json({message:"Could not create account"}); }
});
app.post("/api/auth/login", async (req,res) => {
  const user=await User.findOne({email:req.body.email});
  if (!user || !await bcrypt.compare(req.body.password||"",user.password)) return res.status(401).json({message:"Incorrect email or password"});
  res.json({token:tokenFor(user),user:safeUser(user)});
});

app.get("/api/auth/me",auth,(req,res)=>res.json({user:safeUser(req.user)}));
app.patch("/api/profile",auth,async(req,res)=>{
  const {name,phone}=req.body;
  if(name) req.user.name=name.trim();
  if(phone!==undefined) req.user.phone=phone;
  await req.user.save(); res.json({user:safeUser(req.user)});
});

app.post("/api/requests", auth, allow("customer"), async (req, res) => {
  try {
    const {
      category,
      description,
      address,
      location,
      priority = "Urgent"
    } = req.body;

    if (
      !category ||
      !description?.trim() ||
      !address?.trim() ||
      !Number.isFinite(location?.lat) ||
      !Number.isFinite(location?.lng)
    ) {
      return res.status(400).json({
        message: "Complete all fields and provide a valid location."
      });
    }

    const request = await ServiceRequest.create({
      customer: req.user._id,
      category,
      description: description.trim(),
      address: address.trim(),
      location,
      priority,
      statusLog: [{
        status: "Searching",
        note: "Emergency request created"
      }]
    });

    await dispatch(request);

    const populated = await emitRequest(request._id);

    res.status(201).json({
      request: populated,
      message: populated.technician
        ? "Technician assigned successfully."
        : "Request created, but no available technician was found."
    });

  } catch (e) {
    console.error("Request creation error:", e);

    res.status(500).json({
      message: "Could not create request."
    });
  }
});

app.get("/api/requests/mine", auth, async (req, res) => {
  const filter = req.user.role === "customer"
    ? { customer: req.user._id }
    : req.user.role === "technician"
    ? { technician: req.user._id }
    : {};

  const rows = await ServiceRequest.find(filter)
    .populate("customer", "name phone")
    .populate("technician", "name phone location")
    .sort({ createdAt: -1 });

  res.json({ requests: rows });
});
app.get("/api/requests/active",auth,allow("admin"),async(req,res)=>{
  const requests=await ServiceRequest.find({status:{$nin:["Completed","Cancelled"]}}).populate("customer","name phone").populate("technician","name phone").sort({createdAt:-1});
  const technicians=await User.find({role:"technician"}).select("-password");
  res.json({requests,technicians:technicians.map(safeUser)});
});

app.patch("/api/requests/:id/status", auth, async (req, res) => {
  try {
    const {
      status,
      note = "",
      serviceId,
      actualHours = 0,
      actualMinutes = 0,
      partsUsed = []
    } = req.body;

    const allowed = [
      "Accepted",
      "On the Way",
      "In Progress",
      "Completed",
      "Cancelled"
    ];

    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const request = await ServiceRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ message: "Request not found" });
    }

    if (
      req.user.role === "technician" &&
      String(request.technician) !== String(req.user._id)
    ) {
      return res.status(403).json({
        message: "This job is not assigned to you"
      });
    }

    if (
      req.user.role === "customer" &&
      String(request.customer) !== String(req.user._id)
    ) {
      return res.status(403).json({ message: "Not your request" });
    }

    if (req.user.role === "customer" && status !== "Cancelled") {
      return res.status(403).json({
        message: "Customers can only cancel requests"
      });
    }

    if (!["customer", "technician"].includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }

    // SELECT TECHNICIAN SERVICE AND LABOUR PRICE
    if (status === "In Progress") {
      if (req.user.role !== "technician") {
        return res.status(403).json({
          message: "Only the technician can start the work"
        });
      }

      if (!serviceId) {
        return res.status(400).json({
          message: "Please select the service performed"
        });
      }

      const selectedService = await TechnicianService.findOne({
        _id: serviceId,
        technician: req.user._id,
        category: request.category,
        isActive: true
      });

      if (!selectedService) {
        return res.status(400).json({
          message: "Selected service is invalid"
        });
      }

      request.serviceName = selectedService.serviceName;
      request.labourCharge = Number(selectedService.labourCharge);
    }

    // GENERATE FINAL INVOICE
    if (status === "Completed") {
      if (req.user.role !== "technician") {
        return res.status(403).json({
          message: "Only the technician can complete the job"
        });
      }

      if (!request.serviceName || request.labourCharge == null) {
        return res.status(400).json({
          message: "Select a service and labour price before completing the job"
        });
      }

      if (!Array.isArray(partsUsed)) {
        return res.status(400).json({
          message: "Invalid parts information"
        });
      }

      if (
        !Number.isFinite(Number(actualHours)) ||
        !Number.isFinite(Number(actualMinutes)) ||
        Number(actualHours) < 0 ||
        Number(actualMinutes) < 0 ||
        Number(actualMinutes) >= 60
      ) {
        return res.status(400).json({
          message: "Enter valid working hours and minutes"
        });
      }

      let partsTotal = 0;

      for (const part of partsUsed) {
        const quantity = Number(part.quantity);
        const unitPrice = Number(part.unitPrice);

        if (
          !part.name?.trim() ||
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          !Number.isFinite(unitPrice) ||
          unitPrice < 0
        ) {
          return res.status(400).json({
            message: "Check the parts details"
          });
        }

        part.total = quantity * unitPrice;
        partsTotal += part.total;
      }

      request.actualHours = Number(actualHours);
      request.actualMinutes = Number(actualMinutes);
      request.partsUsed = partsUsed;

      // Labour price from technician's selected service
      request.labourCharge = Number(request.labourCharge);

      // Travel charge: minimum ₹50 or ₹10 per km
      request.travelCharge = Math.max(
        50,
        Math.ceil(Number(request.distanceKm || 0) * 10)
      );

      request.platformFee = 0;
      request.partsCharge = partsTotal;

      // FINAL TOTAL
      request.finalTotal =
        request.labourCharge +
        request.travelCharge +
        request.platformFee +
        request.partsCharge;

      request.billStatus = "Finalized";
      request.completedAt = new Date();
    }

    request.status = status;

    if (status === "Accepted") {
      request.acceptedAt = new Date();
    }

    if (
      (status === "Completed" || status === "Cancelled") &&
      request.technician
    ) {
      const technician = await User.findById(request.technician);

      if (technician) {
        technician.available = true;
        await technician.save();
      }
    }

    request.statusLog.push({ status, note });

    await request.save();

    res.json({
      request: await emitRequest(request._id)
    });

  } catch (error) {
    console.error("Status update error:", error);

    res.status(500).json({
      message: "Could not update request status"
    });
  }
});
app.patch("/api/technicians/availability",auth,allow("technician"),async(req,res)=>{
  req.user.available=!!req.body.available;
  if(req.body.location && Number.isFinite(req.body.location.lat) && Number.isFinite(req.body.location.lng)) req.user.location=req.body.location;
  await req.user.save(); io.emit("technician:updated",safeUser(req.user)); res.json({user:safeUser(req.user)});
});
app.patch("/api/technicians/location", auth, allow("technician"), async (req, res) => {
  try {
    const { lat, lng } = req.body;

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 || lat > 90 ||
      lng < -180 || lng > 180
    ) {
      return res.status(400).json({ message: "Invalid coordinates" });
    }

    // Find this technician's active job while travelling
    const request = await ServiceRequest.findOne({
      technician: req.user._id,
      status: "On the Way"
    });

    if (!request) {
      return res.status(400).json({
        message: "Live tracking is available when travelling to an assigned job"
      });
    }

    // Save the latest technician location
    req.user.location = { lat, lng };
    await req.user.save();

    // Send location only to customers tracking this particular job
    io.to(trackingRoom(request._id)).emit("technician:location", {
      requestId: request._id,
      technicianId: req.user._id,
      location: { lat, lng },
      updatedAt: new Date()
    });

    res.json({
      message: "Location updated",
      location: req.user.location
    });

  } catch (error) {
    console.error("Location update error:", error);
    res.status(500).json({ message: "Could not update location" });
  }
});
// Get predefined services based on technician skills
app.get("/api/technicians/service-catalog", auth, allow("technician"), (req, res) => {
  const catalog = {};

  req.user.skills.forEach(skill => {
    if (serviceCatalog[skill]) {
      catalog[skill] = serviceCatalog[skill];
    }
  });

  res.json({ catalog });
});


// Get technician's own services
app.get("/api/technicians/services", auth, allow("technician"), async (req, res) => {
  const services = await TechnicianService.find({
    technician: req.user._id
  }).sort({ createdAt: -1 });

  res.json({ services });
});

// CUSTOMER: VIEW AVAILABLE SERVICES AND PRICES
app.get("/api/services/available", auth, allow("customer"), async (req, res) => {
  try {
    const services = await TechnicianService.find({
      isActive: true
    }).populate("technician", "name available skills location");

    const grouped = {};

    services.forEach(service => {
      const technician = service.technician;

      // Only show services from available technicians
      // who have a valid GPS location
      if (
        !technician ||
        !technician.available ||
        !technician.skills.includes(service.category) ||
        !technician.location ||
        !Number.isFinite(technician.location.lat) ||
        !Number.isFinite(technician.location.lng)
      ) {
        return;
      }

      const key = `${service.category}-${service.serviceName}`;

      if (!grouped[key]) {
        grouped[key] = {
          category: service.category,
          serviceName: service.serviceName,
          startingPrice: service.labourCharge,
          highestPrice: service.labourCharge,
          providerCount: 1
        };
      } else {
        grouped[key].startingPrice = Math.min(
          grouped[key].startingPrice,
          service.labourCharge
        );

        grouped[key].highestPrice = Math.max(
          grouped[key].highestPrice,
          service.labourCharge
        );

        grouped[key].providerCount++;
      }
    });

    res.json({
      services: Object.values(grouped)
    });

  } catch (error) {
    console.error("Available services error:", error);

    res.status(500).json({
      message: "Could not load available services."
    });
  }
});

// Add a predefined or custom service
app.post("/api/technicians/services", auth, allow("technician"), async (req, res) => {
  try {
    const { serviceName, category, description = "", labourCharge, serviceType = "predefined" } = req.body;

    if (!serviceName?.trim() || !category || !Number.isFinite(labourCharge) || labourCharge < 0) {
      return res.status(400).json({ message: "Enter a valid service name and labour price" });
    }

    if (!req.user.skills.includes(category)) {
      return res.status(403).json({ message: "You are not registered for this category" });
    }

    if (!["predefined", "custom"].includes(serviceType)) {
      return res.status(400).json({ message: "Invalid service type" });
    }

    if (serviceType === "predefined" && !serviceCatalog[category]?.includes(serviceName.trim())) {
      return res.status(400).json({ message: "Invalid predefined service" });
    }

    const escapedName = serviceName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const exists = await TechnicianService.findOne({
      technician: req.user._id,
      category,
      serviceName: { $regex: `^${escapedName}$`, $options: "i" }
    });

    if (exists) {
      return res.status(409).json({ message: "You have already added this service" });
    }

    const service = await TechnicianService.create({
      technician: req.user._id,
      serviceName: serviceName.trim(),
      category,
      description,
      labourCharge,
      serviceType
    });

    res.status(201).json({ service, message: "Service added successfully" });

  } catch (error) {
    res.status(500).json({ message: "Could not add service" });
  }
});


// Edit a technician's service
app.patch("/api/technicians/services/:id", auth, allow("technician"), async (req, res) => {
  const service = await TechnicianService.findOne({
    _id: req.params.id,
    technician: req.user._id
  });

  if (!service) {
    return res.status(404).json({ message: "Service not found" });
  }

  const { labourCharge, description, isActive } = req.body;

  if (labourCharge !== undefined) {
    if (!Number.isFinite(labourCharge) || labourCharge < 0) {
      return res.status(400).json({ message: "Invalid labour price" });
    }
    service.labourCharge = labourCharge;
  }

  if (description !== undefined) service.description = description;
  if (isActive !== undefined) service.isActive = !!isActive;

  await service.save();

  res.json({ service, message: "Service updated successfully" });
});


// Remove a technician's service
app.delete("/api/technicians/services/:id", auth, allow("technician"), async (req, res) => {
  const service = await TechnicianService.findOneAndDelete({
    _id: req.params.id,
    technician: req.user._id
  });

  if (!service) {
    return res.status(404).json({ message: "Service not found" });
  }

  res.json({ message: "Service removed successfully" });
});
app.post("/api/requests/:id/redispatch",auth,allow("admin"),async(req,res)=>{
  const request=await ServiceRequest.findById(req.params.id);
  if(!request) return res.status(404).json({message:"Request not found"});
  if(request.technician){const old=await User.findById(request.technician);if(old){old.available=true;await old.save();}}
  request.technician=null; request.status="Searching"; request.statusLog.push({status:"Searching",note:"Admin requested reassignment"}); await request.save();
  const assigned=await dispatch(request); res.json({request:await emitRequest(request._id),message:assigned?"Reassigned successfully":"No matching technician found"});
});
app.get("/api/admin/analytics",auth,allow("admin"),async(req,res)=>{
  const [total,completed,active,techs,done]=await Promise.all([
    ServiceRequest.countDocuments(),ServiceRequest.countDocuments({status:"Completed"}),
    ServiceRequest.countDocuments({status:{$nin:["Completed","Cancelled"]}}),User.countDocuments({role:"technician"}),
    ServiceRequest.find({completedAt:{$ne:null},assignedAt:{$ne:null}})
  ]);
  const avg=done.length?Math.round(done.reduce((s,r)=>s+(r.completedAt-r.assignedAt)/60000,0)/done.length):0;
  res.json({total,completed,active,technicians:techs,completionRate:total?Math.round(completed/total*100):0,avgServiceMinutes:avg});
});
app.get("/api/admin/history",auth,allow("admin"),async(req,res)=>{
  const requests=await ServiceRequest.find().populate("customer","name").populate("technician","name").sort({createdAt:-1}).limit(200);
  res.json({requests});
});
io.on("connection", socket => {
  socket.emit("connected", { ok: true });

  // Customer subscribes to their own booking's tracking room
  socket.on("request:track", async ({ requestId, token } = {}) => {
    try {
      if (!requestId || !token) return;

      const payload = jwt.verify(token, process.env.JWT_SECRET);

      const request = await ServiceRequest.findById(requestId);

      if (!request) return;

      const isCustomer =
        payload.role === "customer" &&
        String(request.customer) === String(payload.id);

      const isTechnician =
        payload.role === "technician" &&
        String(request.technician) === String(payload.id);

      if (!isCustomer && !isTechnician) return;

      socket.join(trackingRoom(requestId));

      // Send the latest saved technician location immediately
      if (request.technician) {
        const technician = await User.findById(request.technician);

        if (technician?.location) {
          socket.emit("technician:location", {
            requestId,
            technicianId: technician._id,
            location: technician.location,
            updatedAt: new Date()
          });
        }
      }

    } catch (error) {
      console.log("Tracking subscription rejected");
    }
  });
});
// CREATE DEMO CUSTOMER AND TECHNICIAN ACCOUNTS
async function seedDemoAccounts() {
  // Demo Customer
  let customer = await User.findOne({
    email: "demo.customer@example.com"
  });

  if (!customer) {
    customer = await User.create({
      name: "Demo Customer",
      email: "demo.customer@example.com",
      phone: "9000000001",
      password: await bcrypt.hash("Customer@123", 12),
      role: "customer"
    });

    console.log("Demo Customer account created");
  }

  // Demo Technician
  let technician = await User.findOne({
    email: "demo.technician@example.com"
  });

  if (!technician) {
    technician = await User.create({
      name: "Demo Technician",
      email: "demo.technician@example.com",
      phone: "9000000002",
      password: await bcrypt.hash("Technician@123", 12),
      role: "technician",
      skills: ["Plumbing"],
      available: false
    });

    console.log("Demo Technician account created");
  }

  // Add a sample service for the demo technician
  const existingService = await TechnicianService.findOne({
    technician: technician._id,
    serviceName: "General Plumbing Repair"
  });

  if (!existingService) {
    await TechnicianService.create({
      technician: technician._id,
      serviceName: "General Plumbing Repair",
      category: "Plumbing",
      description: "General plumbing repair and maintenance",
      labourCharge: 500,
      serviceType: "custom",
      isActive: true
    });

    console.log("Demo Technician service created");
  }
}

const port = process.env.PORT || 5000;

mongoose.connect(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/emergency_dispatch"
)
.then(async () => {
  await seedDemoAccounts();

  server.listen(port, () => {
    console.log(`API + Socket.IO running on ${port}`);
  });
})
.catch(err => {
  console.error("MongoDB connection failed:", err.message);
  process.exit(1);
});