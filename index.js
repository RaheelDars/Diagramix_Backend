import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import geminiRoutes from "./routes/gemini.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/gemini", geminiRoutes);

app.get("/", (req, res) => {
  res.json({ message: "DiagraMix AI Backend API is running" });
});

app.use((err, req, res, next) => {
  console.error("Server error:", err);
  res.status(500).json({ message: err.message || "Internal Server Error" });
});

const mongoUri = process.env.MONGODB_URI;
console.log("MONGODB_URI present:", !!mongoUri);

mongoose
  .connect(mongoUri, {
    serverSelectionTimeoutMS: 30000,
    socketTimeoutMS: 45000,
  })
  .then(() => {
    console.log("Successfully connected to MongoDB Cluster.");
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Error connecting to MongoDB cluster:", err.message);
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT} (DB failed)`);
    });
  });
