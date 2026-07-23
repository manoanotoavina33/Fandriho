import { Router } from "express";
import prisma from "../prisma.js";
import { checkJwt, requireRole } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// GET all categories (public)
router.get("/", async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: { events: { select: { id: true, title: true } } },
    });
    res.json(categories);
  } catch (e) {
    console.error("❌ Error loading categories:", e);
    res.status(500).json({ message: "Impossible de charger les catégories." });
  }
});

// CREATE category (ADMIN only)
router.post(
  "/",
  checkJwt,
  requireRole(["ADMIN"]),
  async (req: AuthRequest, res) => {
    try {
      const { name } = req.body;
      if (!name) {
        return res.status(400).json({ message: "Le nom de la catégorie est requis." });
      }
      const category = await prisma.category.create({ data: { name } });
      res.status(201).json(category);
    } catch (e) {
      console.error("❌ Error creating category:", e);
      res.status(500).json({ message: "Impossible de créer la catégorie." });
    }
  }
);

// UPDATE category (ADMIN only)
router.put(
  "/:id",
  checkJwt,
  requireRole(["ADMIN"]),
  async (req: AuthRequest, res) => {
    try {
      const id = req.params.id;
      const { name } = req.body;
      const updated = await prisma.category.update({ where: { id }, data: { name } });
      res.json(updated);
    } catch (e) {
      console.error("❌ Error updating category:", e);
      res.status(500).json({ message: "Impossible de mettre à jour la catégorie." });
    }
  }
);

// DELETE category (ADMIN only)
router.delete(
  "/:id",
  checkJwt,
  requireRole(["ADMIN"]),
  async (req: AuthRequest, res) => {
    try {
      const id = req.params.id;
      await prisma.category.delete({ where: { id } });
      res.json({ message: "Catégorie supprimée." });
    } catch (e) {
      console.error("❌ Error deleting category:", e);
      res.status(500).json({ message: "Impossible de supprimer la catégorie." });
    }
  }
);

export default router;
