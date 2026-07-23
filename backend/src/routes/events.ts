import { Router } from "express";
import prisma from "../prisma.js";
import { checkJwt, requireRole } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// 1. OBTENIR TOUS LES ÉVÉNEMENTS (Public)
router.get("/", async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      include: {
        tiers: true,
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { date: "asc" },
    });
    res.json(events);
  } catch (error) {
    console.error("Erreur lors de la récupération des événements :", error);
    res.status(500).json({ message: "Impossible de charger les événements." });
  }
});

// 2. OBTENIR UN ÉVÉNEMENT SPÉCIFIQUE (Public)
router.get("/:id", async (req, res) => {
  try {
    const id = req.params.id as string;
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        tiers: true,
        organizer: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!event) {
      return res.status(404).json({ message: "Événement non trouvé." });
    }

    res.json(event);
  } catch (error) {
    console.error("Erreur lors de la récupération de l'événement :", error);
    res.status(500).json({ message: "Impossible de charger l'événement." });
  }
});

// 3. CRÉER UN ÉVÉNEMENT (Organisateurs & Admins uniquement)
router.post("/", checkJwt, requireRole(["ORGANIZER", "ADMIN"]), async (req: AuthRequest, res) => {
  try {
    const { title, description, date, location, categoryId, image, tiers } = req.body;

    if (!title || !description || !date || !location || !categoryId) {
      return res.status(400).json({ message: "Veuillez remplir tous les champs obligatoires." });
    }

    if (!tiers || !Array.isArray(tiers) || tiers.length === 0) {
      return res.status(400).json({ message: "Un événement doit avoir au moins une catégorie de billet." });
    }

    const event = await prisma.event.create({
      data: {
        title,
        description,
        date: new Date(date),
        location,
        categoryId,
        image: image || null,
        organizerId: req.user!.id,
        tiers: {
          create: tiers.map((tier: any) => ({
            name: tier.name,
            price: parseFloat(tier.price),
            capacity: parseInt(tier.capacity),
          })),
        },
      },
      include: {
        tiers: true,
      },
    });

    res.status(201).json(event);
  } catch (error) {
    console.error("Erreur lors de la création de l'événement :", error);
    res.status(500).json({ message: "Impossible de créer l'événement." });
  }
});

// 4. METTRE À JOUR UN ÉVÉNEMENT (Créateur ou Admin)
router.put("/:id", checkJwt, requireRole(["ORGANIZER", "ADMIN"]), async (req: AuthRequest, res) => {
  try {
    const id = req.params.id as string;
    const { title, description, date, location, categoryId, image, tiers } = req.body;

    const existingEvent = await prisma.event.findUnique({
      where: { id },
    });

    if (!existingEvent) {
      return res.status(404).json({ message: "Événement non trouvé." });
    }

    // Sécurité : Vérifier le propriétaire
    if (existingEvent.organizerId !== req.user!.id && req.user!.role !== "ADMIN") {
      return res.status(403).json({ message: "Vous n'êtes pas autorisé à modifier cet événement." });
    }

    // Mise à jour de l'événement
    const updatedEvent = await prisma.event.update({
      where: { id },
      data: {
        title: title !== undefined ? title : existingEvent.title,
        description: description !== undefined ? description : existingEvent.description,
        date: date !== undefined ? new Date(date) : existingEvent.date,
        location: location !== undefined ? location : existingEvent.location,
        categoryId: categoryId !== undefined ? categoryId : existingEvent.categoryId,
        image: image !== undefined ? image : existingEvent.image,
      },
      include: {
        tiers: true,
      },
    });

    // Mise à jour ou création des tiers de billets
    if (tiers && Array.isArray(tiers)) {
      for (const tier of tiers) {
        if (tier.id) {
          // Mise à jour d'un tier existant
          await prisma.ticketTier.update({
            where: { id: tier.id },
            data: {
              name: tier.name,
              price: parseFloat(tier.price),
              capacity: parseInt(tier.capacity),
            },
          });
        } else {
          // Création d'un nouveau tier
          await prisma.ticketTier.create({
            data: {
              name: tier.name,
              price: parseFloat(tier.price),
              capacity: parseInt(tier.capacity),
              eventId: id,
            },
          });
        }
      }
    }

    // Recharger l'événement mis à jour pour le renvoyer
    const finalEvent = await prisma.event.findUnique({
      where: { id },
      include: { tiers: true },
    });

    res.json(finalEvent);
  } catch (error) {
    console.error("Erreur lors de la modification de l'événement :", error);
    res.status(500).json({ message: "Impossible de modifier l'événement." });
  }
});

// 5. SUPPRIMER UN ÉVÉNEMENT (Créateur ou Admin)
router.delete("/:id", checkJwt, requireRole(["ORGANIZER", "ADMIN"]), async (req: AuthRequest, res) => {
  try {
    const id = req.params.id as string;

    const existingEvent = await prisma.event.findUnique({
      where: { id },
    });

    if (!existingEvent) {
      return res.status(404).json({ message: "Événement non trouvé." });
    }

    if (existingEvent.organizerId !== req.user!.id && req.user!.role !== "ADMIN") {
      return res.status(403).json({ message: "Vous n'êtes pas autorisé à supprimer cet événement." });
    }

    // Supprimer d'abord les réservations, puis les tiers de billets (Prisma cascade ou suppression manuelle)
    await prisma.booking.deleteMany({
      where: { eventId: id },
    });

    await prisma.ticketTier.deleteMany({
      where: { eventId: id },
    });

    await prisma.event.delete({
      where: { id },
    });

    res.json({ message: "Événement supprimé avec succès." });
  } catch (error) {
    console.error("Erreur lors de la suppression de l'événement :", error);
    res.status(500).json({ message: "Impossible de supprimer l'événement." });
  }
});

// 6. EFFECTUER UNE RÉSERVATION (Connecté)
router.post("/bookings/create", checkJwt, async (req: AuthRequest, res) => {
  try {
    const { eventId, tierId, quantity, phone } = req.body;

    if (!eventId || !tierId || !quantity || quantity <= 0) {
      return res.status(400).json({ message: "Données de réservation invalides." });
    }

    // Vérifier l'événement et la catégorie
    const tier = await prisma.ticketTier.findUnique({
      where: { id: tierId },
    });

    if (!tier || tier.eventId !== eventId) {
      return res.status(404).json({ message: "Catégorie de billet introuvable pour cet événement." });
    }

    // Vérifier la capacité
    if (tier.capacity < quantity) {
      return res.status(400).json({ message: `Désolé, il ne reste que ${tier.capacity} place(s) disponible(s).` });
    }

    // Calculer le montant
    const totalAmount = tier.price * quantity;

    // Décrémenter la capacité disponible
    await prisma.ticketTier.update({
      where: { id: tierId },
      data: {
        capacity: tier.capacity - quantity,
      },
    });

    // Générer un QR Code simulé (ID unique + timestamp)
    const qrCodeMock = `FANDRIHO-${req.user!.id.slice(0, 8)}-${tierId.slice(0, 8)}-${Date.now()}`;

    // Créer la réservation
    const booking = await prisma.booking.create({
      data: {
        userId: req.user!.id,
        eventId,
        tierId,
        quantity,
        totalAmount,
        paymentStatus: "CONFIRMED", // Dans ce flux de test, on confirme directement
        qrCode: qrCodeMock,
        phone: phone || null,
      },
      include: {
        event: true,
        tier: true,
      },
    });

    res.status(201).json({
      message: "Réservation effectuée avec succès !",
      booking,
    });
  } catch (error) {
    console.error("Erreur lors de la réservation :", error);
    res.status(500).json({ message: "Impossible de valider la réservation." });
  }
});

// 7. OBTENIR LES RÉSERVATIONS D'UN ÉVÉNEMENT / CONTACTS (Organisateur ou Admin uniquement)
// Renvoie la liste des personnes (contacts) qui ont réservé pour un événement spécifique
router.get("/:id/bookings", checkJwt, requireRole(["ORGANIZER", "ADMIN"]), async (req: AuthRequest, res) => {
  try {
    const id = req.params.id as string;

    const event = await prisma.event.findUnique({
      where: { id },
    });

    if (!event) {
      return res.status(404).json({ message: "Événement non trouvé." });
    }

    // Sécurité : L'organisateur doit posséder l'événement
    if (event.organizerId !== req.user!.id && req.user!.role !== "ADMIN") {
      return res.status(403).json({ message: "Vous n'avez pas accès aux réservations de cet événement." });
    }

    // Récupérer toutes les réservations avec les informations de contact utilisateur
    const bookings = await prisma.booking.findMany({
      where: { eventId: id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        tier: {
          select: {
            name: true,
            price: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(bookings);
  } catch (error) {
    console.error("Erreur lors de la récupération des réservations :", error);
    res.status(500).json({ message: "Impossible de charger les réservations." });
  }
});

// 8. OBTENIR MES RÉSERVATIONS (Client connecté)
router.get("/my/bookings", checkJwt, async (req: AuthRequest, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user!.id },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            date: true,
            location: true,
            image: true,
          },
        },
        tier: {
          select: {
            name: true,
            price: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(bookings);
  } catch (error) {
    console.error("Erreur lors de la récupération de vos réservations :", error);
    res.status(500).json({ message: "Impossible de charger vos réservations." });
  }
});

export default router;
