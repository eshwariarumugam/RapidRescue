import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  phone: String,
  password: { type: String, required: true },
  role: { type: String, enum: ["customer", "technician", "admin"], default: "customer" },
  skills: [{ type: String }],
  available: { type: Boolean, default: false },
  location: { lat: Number, lng: Number },
  createdAt: { type: Date, default: Date.now }
});
export const User = mongoose.model("User", userSchema);

const requestSchema = new mongoose.Schema({
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  technician: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null
  },

  category: {
    type: String,
    enum: ["Plumbing", "Electrical", "AC Repair", "Appliance Repair"],
    required: true
  },

  // Exact service selected by the customer
  serviceName: {
    type: String,
    default: ""
  },

  description: {
    type: String,
    required: true,
    maxlength: 1000
  },

  address: {
    type: String,
    required: true
  },

  location: {
    lat: Number,
    lng: Number
  },

  priority: {
    type: String,
    enum: ["Normal", "Urgent", "Critical"],
    default: "Urgent"
  },

  status: {
    type: String,
    enum: ["Searching", "Assigned", "Accepted", "On the Way", "In Progress", "Completed", "Cancelled"],
    default: "Searching"
  },

  distanceKm: Number,
  etaMinutes: Number,

  // BILL DETAILS
  labourCharge: {
    type: Number,
    default: 0
  },

  travelCharge: {
    type: Number,
    default: 0
  },

  platformFee: {
    type: Number,
    default: 0
  },

  partsCharge: {
    type: Number,
    default: 0
  },
  actualHours: {
  type: Number,
  default: 0
},

actualMinutes: {
  type: Number,
  default: 0
},

partsUsed: [{
  name: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  unitPrice: {
    type: Number,
    required: true,
    min: 0
  },
  total: {
    type: Number,
    required: true,
    min: 0
  }
}],

  estimatedTotal: {
    type: Number,
    default: 0
  },

  finalTotal: {
    type: Number,
    default: null
  },

  billStatus: {
    type: String,
    enum: ["Not generated", "Estimated", "Finalized"],
    default: "Not generated"
  },

  assignedAt: Date,
  acceptedAt: Date,
  completedAt: Date,

  createdAt: {
    type: Date,
    default: Date.now
  },

  statusLog: [{
    status: String,
    at: {
      type: Date,
      default: Date.now
    },
    note: String
  }]
});
export const ServiceRequest = mongoose.model("ServiceRequest", requestSchema);
const technicianServiceSchema = new mongoose.Schema({
  technician: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  serviceName: {
    type: String,
    required: true,
    trim: true
  },

  category: {
    type: String,
    enum: ["Plumbing", "Electrical", "AC Repair", "Appliance Repair"],
    required: true
  },

  description: {
    type: String,
    default: ""
  },

  labourCharge: {
    type: Number,
    required: true,
    min: 0
  },

  serviceType: {
    type: String,
    enum: ["predefined", "custom"],
    default: "predefined"
  },

  isActive: {
    type: Boolean,
    default: true
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

export const TechnicianService = mongoose.model(
  "TechnicianService",
  technicianServiceSchema
);
