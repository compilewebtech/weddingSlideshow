import { Request, Response, NextFunction } from 'express';

export const validateGuest = (req: Request, res: Response, next: NextFunction) => {
  const { name, email, attending, numberOfGuests } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ message: 'Name is required' });
  }
  if (name.length > 100) {
    return res.status(400).json({ message: 'Name must be under 100 characters' });
  }
  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Valid email is required' });
  }
  if (!attending || !['yes', 'no', 'maybe'].includes(attending)) {
    return res.status(400).json({ message: 'Attending must be yes, no, or maybe' });
  }
  if (!numberOfGuests || typeof numberOfGuests !== 'number' || numberOfGuests < 1 || numberOfGuests > 20) {
    return res.status(400).json({ message: 'Number of guests must be between 1 and 20' });
  }
  if (req.body.dietaryRestrictions && req.body.dietaryRestrictions.length > 500) {
    return res.status(400).json({ message: 'Dietary restrictions too long' });
  }
  if (req.body.message && req.body.message.length > 1000) {
    return res.status(400).json({ message: 'Message too long' });
  }

  next();
};

export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};