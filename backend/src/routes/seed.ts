import { Router } from "express";
import { checkJwt, requireRole } from "../middleware/auth.js";
import { exec } from "child_process";

const router = Router();

// POST /api/admin/seed – admin‑only endpoint to run the Prisma seed script
router.post("/seed", checkJwt, requireRole(["ADMIN"]), async (req, res) => {
  try {
    exec("npm run db:seed", (error, stdout, stderr) => {
      if (error) {
        console.error("Seed error:", error);
        return res.status(500).json({ message: "Seed failed", error: error.message, details: stderr });
      }
      console.log("Seed output:\n", stdout);
      res.json({ message: "Database seed completed", output: stdout });
    });
  } catch (err) {
    console.error("Unexpected error in seed route:", err);
    res.status(500).json({ message: "Unexpected error", error: err instanceof Error ? err.message : String(err) });
  }
});

export default router;
