import mongoose from 'mongoose';

const guestSchema = new mongoose.Schema(
  {
    id: { type: String, unique: true, required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    attending: { type: String, enum: ['yes', 'no', 'maybe'], required: true },
    numberOfGuests: { type: Number, required: true, min: 1, max: 20 },
    dietaryRestrictions: { type: String, default: null, maxlength: 500 },
    message: { type: String, default: null, maxlength: 1000 },
    submittedAt: { type: String, required: true },
  },
  { timestamps: true }
);

guestSchema.index({ createdAt: -1 });
export const GuestModel = mongoose.model('Guest', guestSchema);