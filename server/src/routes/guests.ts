import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { GuestModel } from '../models/Guest';
import { sendEmailNotification } from '../services/emailService';
import { validateGuest, asyncHandler } from '../middleware/validation';

const router = Router();

// GET /api/guests
router.get(
  '/',
  asyncHandler(async (_req: Request, res: Response) => {
    const guests = await GuestModel.find().sort({ createdAt: -1 });
    res.json(guests);
  })
);

// POST /api/guests
router.post(
  '/',
  validateGuest,
  asyncHandler(async (req: Request, res: Response) => {
    const { name, email, attending, numberOfGuests, dietaryRestrictions, message } = req.body;

    const existingGuest = await GuestModel.findOne({ email: email.toLowerCase() });
    if (existingGuest) {
      res.status(409).json({ message: 'This email has already submitted a response' });
      return;
    }

    const newGuest = new GuestModel({
      id: crypto.randomUUID(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      attending,
      numberOfGuests,
      dietaryRestrictions: dietaryRestrictions?.trim() || null,
      message: message?.trim() || null,
      submittedAt: new Date().toISOString(),
    });

    await newGuest.save();
    console.log('✅ Guest saved to MongoDB:', newGuest.name);

    // Send notification email
    try {
      await sendEmailNotification(newGuest.toObject());
      console.log('📧 Email notification sent for:', newGuest.name);
    } catch (err) {
      console.error('❌ Failed to send notification email:', err);
    }

    res.status(201).json(newGuest);
  })
);

// DELETE /api/guests/:id
router.delete(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const result = await GuestModel.findOneAndDelete({ id });

    if (!result) {
      res.status(404).json({ message: 'Guest not found' });
      return;
    }

    res.json({ message: 'Guest deleted successfully' });
  })
);

// POST /api/guests/notify
router.post(
  '/notify',
  asyncHandler(async (req: Request, res: Response) => {
    await sendEmailNotification(req.body);
    res.json({ message: 'Email notification sent' });
  })
);

export default router;