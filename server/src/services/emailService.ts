import nodemailer from 'nodemailer';

interface GuestData {
  id: string;
  name: string;
  email: string;
  attending: string;
  numberOfGuests: number;
  dietaryRestrictions?: string | null | undefined;
  message?: string | null | undefined;
  submittedAt: string;
}

const createTransporter = () => {
  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });
};

export const sendEmailNotification = async (guest: GuestData): Promise<void> => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    console.warn('⚠️ Email credentials not configured, skipping notification');
    return;
  }

  const coupleEmail = process.env.COUPLE_EMAIL;
  if (!coupleEmail) {
    console.warn('⚠️ COUPLE_EMAIL not set, skipping notification');
    return;
  }

  const attendingText =
    guest.attending === 'yes' ? '✅ Will attend'
    : guest.attending === 'no' ? '❌ Cannot attend'
    : '❓ Maybe';

  const htmlContent = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #d4a574;">New RSVP Submission</h2>
      <table style="width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 8px; font-weight: bold;">Name:</td><td>${guest.name}</td></tr>
        <tr><td style="padding: 8px; font-weight: bold;">Email:</td><td>${guest.email}</td></tr>
        <tr><td style="padding: 8px; font-weight: bold;">Status:</td><td>${attendingText}</td></tr>
        <tr><td style="padding: 8px; font-weight: bold;">Guests:</td><td>${guest.numberOfGuests}</td></tr>
        <tr><td style="padding: 8px; font-weight: bold;">Dietary:</td><td>${guest.dietaryRestrictions || 'None'}</td></tr>
        <tr><td style="padding: 8px; font-weight: bold;">Message:</td><td>${guest.message || 'No message'}</td></tr>
        <tr><td style="padding: 8px; font-weight: bold;">Submitted:</td><td>${new Date(guest.submittedAt).toLocaleString()}</td></tr>
      </table>
    </div>
  `;

  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"Wedding RSVP" <${process.env.EMAIL_USER}>`,
    to: coupleEmail,
    subject: `New RSVP from ${guest.name} — ${attendingText}`,
    html: htmlContent,
  });

  console.log(`📧 Email sent for guest: ${guest.name}`);
};