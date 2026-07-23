import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Début du seeding de la base de données...");

  // Nettoyer la base de données
  await prisma.booking.deleteMany();
  await prisma.ticketTier.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();

  // Créer un Organisateur de test
  const hashedOrganizerPassword = await bcrypt.hash("password123", 10);
  const organizer = await prisma.user.create({
    data: {
      email: "organizer@fandriho.com",
      password: hashedOrganizerPassword,
      name: "Toky",
      role: "ORGANIZER",
    },
  });

  // Create an ADMIN user for management
  const adminUser = await prisma.user.create({
    data: {
      email: "admin@fandriho.com",
      password: hashedOrganizerPassword, // reuse same hashed password for demo
      name: "Admin",
      role: "ADMIN",
    },
  });

  // Créer un Client de test
  const hashedCustomerPassword = await bcrypt.hash("password123", 10);
  const customer = await prisma.user.create({
    data: {
      email: "client@fandriho.com",
      password: hashedCustomerPassword,
      name: "Rindra",
      role: "CUSTOMER",
    },
  });

  // Créer des événements de test
  await prisma.event.create({
    data: {
      title: "Concert de Gala - Antananarivo",
      description: "Venez vibrer au rythme des meilleures mélodies malagasy dans un spectacle unique avec orchestre symphonique.",
      date: new Date("2026-07-15T19:00:00Z"),
      location: "Palais des Sports, Antananarivo",
      category: "Concert",
      image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=800&q=80",
      organizerId: organizer.id,
      tiers: {
        create: [
          { name: "Simple", price: 15000, capacity: 2000 },
          { name: "VIP", price: 40000, capacity: 500 },
          { name: "Réservé", price: 75000, capacity: 100 },
        ],
      },
    },
  });

  await prisma.event.create({
    data: {
      title: "Festival de Jazz - Nosy Be",
      description: "Le rendez-vous annuel des amateurs de jazz sous le ciel étoilé de Nosy Be, sur la plage d'Ambatoloaka.",
      date: new Date("2026-08-02T16:00:00Z"),
      location: "Plage d'Ambatoloaka, Nosy Be",
      category: "Festival",
      image: "https://images.unsplash.com/photo-1514525253344-f81f3c74d6d5?auto=format&fit=crop&w=800&q=80",
      organizerId: organizer.id,
      tiers: {
        create: [
          { name: "Standard", price: 30000, capacity: 1500 },
          { name: "VIP Accès Plage", price: 75000, capacity: 300 },
        ],
      },
    },
  });

  await prisma.event.create({
    data: {
      title: "Salon de l'Auto 2026",
      description: "Découvrez les dernières nouveautés automobiles, véhicules électriques et démonstrations exclusives à Madagascar.",
      date: new Date("2026-09-10T09:00:00Z"),
      location: "CCI Ivato, Antananarivo",
      category: "Salon",
      image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80",
      organizerId: organizer.id,
      tiers: {
        create: [
          { name: "Entrée Unique", price: 10000, capacity: 5000 },
        ],
      },
    },
  });

  console.log("Seeding terminé avec succès !");
  console.log("\n--- Comptes créés pour vos tests ---");
  console.log("1. ORGANISATEUR :");
  console.log("   - Email : organizer@fandriho.mg");
  console.log("   - Mot de passe : password123");
  console.log("2. CLIENT :");
  console.log("   - Email : client@fandriho.com");
  console.log("   - Mot de passe : password123");
  console.log("-------------------------------------\n");
}

main()
  .catch((e) => {
    console.error("Erreur lors du seeding :", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
