import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import geminiRoutes from "./routes/gemini.js";

// Load env variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) return callback(null, true);
    // Allow all vercel.app domains automatically
    if (origin.endsWith(".vercel.app")) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    console.warn(`CORS blocked origin: ${origin}`);
    callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
}));
app.use(express.json());

// Logger middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/gemini", geminiRoutes);

// Base route
app.get("/", (req, res) => {
  res.json({ message: "DiagraMix AI Backend API is running" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server error:", err);
  res.status(500).json({ message: err.message || "Internal Server Error" });
});

// Connect to MongoDB
const mongoUri = process.env.MONGODB_URI;

const hasPlaceholder = !mongoUri || mongoUri.includes("<username>") || mongoUri.includes("<password>");

if (hasPlaceholder) {
  console.warn("WARNING: MongoDB URI is not configured or still contains placeholders.");
  console.warn("Please update the MONGODB_URI in server/.env with your database credentials.");
  
  // Start server directly so frontend can run, even if database operations fail initially
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT} (Database connection not configured)`);
  });
} else {
  mongoose
    .connect(mongoUri)
    .then(() => {
      console.log("Successfully connected to MongoDB Cluster.");
      app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error("Error connecting to MongoDB cluster:", err.message);
      console.log("Starting server in fallback/disconnected mode on port:", PORT);
      app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT} (Database connection failed)`);
      });
    });
}
