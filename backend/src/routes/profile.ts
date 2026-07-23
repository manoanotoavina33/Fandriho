import { Router } from "express";
import prisma from "../prisma.js";
import bcrypt from "bcryptjs";
import { checkJwt } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// GET current user profile
router.get("/me", checkJwt, async (req: AuthRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, name: true, email: true, role: true, createdAt: true, updatedAt: true },
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    console.error("Error fetching profile:", error);
    res.status(500).json({ message: "Unable to fetch profile" });
  }
});

// UPDATE current user profile (name, password)
router.put("/me", checkJwt, async (req: AuthRequest, res) => {
  try {
    const { name, password } = req.body;
    const data: any = {};
    if (name) data.name = name;
    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      data.password = hashed;
    }
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data,
      select: { id: true, name: true, email: true, role: true, createdAt: true, updatedAt: true },
    });
    res.json(updated);
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ message: "Unable to update profile" });
  }
});

export default router;
