import { Router } from "express";
import prisma from "../prisma.js";
import { checkJwt } from "../middleware/auth.js";
import type { AuthRequest } from "../middleware/auth.js";

const router = Router();

// Allowed mobile money operators
const ALLOWED_OPERATORS = ["MVola", "OrangeMoney", "AirtelMoney"] as const;

type Operator = typeof ALLOWED_OPERATORS[number];

/**
 * Simulated payment verification.
 * In a real implementation this would call the operator's API.
 */
async function verifyPayment(
  operator: Operator,
  phone: string,
  amount: number,
  reference: string,
): Promise<boolean> {
  // TODO: integrate real API calls for MVola, OrangeMoney, AirtelMoney
  console.log(
    `Verifying payment via ${operator} for ${phone}, amount ${amount}, ref ${reference}`,
  );
  // Simulate async verification delay
  await new Promise((res) => setTimeout(res, 500));
  // For now always succeed
  return true;
}

// POST /api/payments/confirm
router.post("/confirm", checkJwt, async (req: AuthRequest, res) => {
  try {
    const { bookingId, operator, phone } = req.body as {
      bookingId: string;
      operator: string;
      phone: string;
    };

    if (!bookingId || !operator || !phone) {
      return res
        .status(400)
        .json({ message: "bookingId, operator and phone are required" });
    }

    if (!ALLOWED_OPERATORS.includes(operator as Operator)) {
      return res.status(400).json({ message: "Unsupported mobile money operator" });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Verify payment (simulated)
    const verified = await verifyPayment(
      operator as Operator,
      phone,
      Number(booking.totalAmount),
      booking.id,
    );

    if (!verified) {
      return res.status(402).json({ message: "Payment verification failed" });
    }

    // Update booking status to CONFIRMED (already set in creation, but enforce)
    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: { paymentStatus: "CONFIRMED" },
    });

    return res.json({ message: "Payment confirmed", booking: updated });
  } catch (error) {
    console.error("Payment confirmation error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
