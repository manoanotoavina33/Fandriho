import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import eventRoutes from "./routes/events.js";
import seedRoutes from "./routes/seed.js";
import categoryRoutes from "./routes/categories.js";
import profileRoutes from "./routes/profile.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(express.static('public'));
app.use(cors());
app.use(express.json());

// Routes de base
app.get("/", (req, res) => {
  res.send("Fandriho API is running");
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Enregistrement des routeurs
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", seedRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
