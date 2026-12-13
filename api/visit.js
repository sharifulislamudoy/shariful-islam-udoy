/* global process */
// Vercel serverless function: visitor counter + Gmail notification.
//
// POST /api/visit  -> counts one visit, emails a notification, returns { count }
// GET  /api/visit  -> returns { count } without counting
//
// Environment variables (set them in Vercel → Project → Settings → Environment Variables):
//   MONGODB_URI         MongoDB Atlas connection string (required)
//   MONGODB_DB          database name (optional, default "portfolio")
//   GMAIL_USER          Gmail address that sends the notification (optional)
//   GMAIL_APP_PASSWORD  16-character Google App Password for GMAIL_USER (optional)
//   NOTIFY_EMAIL        where to send the notification (optional, default GMAIL_USER)
import { MongoClient } from 'mongodb';
import nodemailer from 'nodemailer';

let clientPromise;
function getDb() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
  // Reused across warm invocations so we don't open a new connection per visit.
  clientPromise ??= new MongoClient(process.env.MONGODB_URI).connect();
  return clientPromise.then((c) => c.db(process.env.MONGODB_DB || 'portfolio'));
}

let transporter;
function getMailer() {
  const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) return null;
  transporter ??= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
  });
  return transporter;
}

async function notify(count) {
  const mailer = getMailer();
  if (!mailer) return;
  const time = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' });
  await mailer.sendMail({
    from: `"Portfolio" <${process.env.GMAIL_USER}>`,
    to: process.env.NOTIFY_EMAIL || process.env.GMAIL_USER,
    subject: 'Someone is visiting your website 👀',
    text: `Someone just opened your portfolio home page.\n\nTime: ${time} (Dhaka)\nTotal visits: ${count}`,
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const counters = (await getDb()).collection('counters');

    if (req.method === 'GET') {
      const doc = await counters.findOne({ _id: 'visits' });
      return res.status(200).json({ count: doc?.count ?? 0 });
    }

    if (req.method === 'POST') {
      const doc = await counters.findOneAndUpdate(
        { _id: 'visits' },
        { $inc: { count: 1 } },
        { upsert: true, returnDocument: 'after' }
      );
      const count = doc?.count ?? doc?.value?.count ?? 0;
      // A mail failure must not break the counter.
      await notify(count).catch((e) => console.error('notify failed:', e.message));
      return res.status(200).json({ count });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error('visit api error:', e.message);
    return res.status(500).json({ error: 'Counter unavailable' });
  }
}
