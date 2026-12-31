// Vercel Serverless Function: Hardened Contact & Lead Dispatcher
const contactHits = new Map();

function allowContactIp(ip) {
  const now = Date.now(), rec = contactHits.get(ip);
  if (!rec || now - rec.t > 600000) {
    contactHits.set(ip, { c: 1, t: now });
    if (contactHits.size > 500) contactHits.clear();
    return true;
  }
  if (rec.c >= 5) return false;
  rec.c += 1;
  return true;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function allowedOrigin(origin) {
  if (!origin || origin === 'https://dev-7-patel-portfolio.vercel.app') return 'https://dev-7-patel-portfolio.vercel.app';
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return origin;
  return 'https://dev-7-patel-portfolio.vercel.app';
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin(req.headers.origin));
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'anon';
  if (!allowContactIp(ip)) {
    return res.status(429).json({ error: 'Too many requests. Try again shortly.' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { name, email, role, message, company_site } = body;

    if (String(company_site || '').trim()) {
      return res.status(200).json({ success: true, delivered: false });
    }

    const cleanName = String(name || 'Anonymous Recruiter').slice(0, 100).trim();
    const cleanEmail = String(email || '').slice(0, 120).trim();
    const cleanRole = String(role || 'General Inquiry').slice(0, 100).trim();
    const cleanMessage = String(message || '').slice(0, 2000).trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanMessage.length < 3) {
      return res.status(400).json({ error: 'Valid email and message are required' });
    }

    const timestamp = new Date().toISOString();
    let sentTelegram = false;
    let sentEmail = false;

    // 1. Optional Telegram Real-time Push Notification (Set TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID in Vercel)
    if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
      try {
        const safeText = `New Lead on Dev Patel Portfolio\nFrom: ${cleanName}\nEmail: ${cleanEmail}\nRole: ${cleanRole}\nMessage: ${cleanMessage}\nTime: ${timestamp}`;
        const tgRes = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: process.env.TELEGRAM_CHAT_ID,
            text: safeText
          })
        });
        sentTelegram = tgRes.ok;
      } catch (tgErr) {
        console.error('Telegram notification error:', tgErr);
      }
    }

    // 2. Optional Resend Email Dispatcher (Set RESEND_API_KEY in Vercel)
    if (process.env.RESEND_API_KEY) {
      try {
        const emailHtml = `<h3>New Lead Received</h3><p><strong>Name:</strong> ${escapeHtml(cleanName)}</p><p><strong>Email:</strong> ${escapeHtml(cleanEmail)}</p><p><strong>Role:</strong> ${escapeHtml(cleanRole)}</p><p><strong>Message:</strong><br>${escapeHtml(cleanMessage).replace(/\n/g, '<br>')}</p><p><small>Delivered at ${escapeHtml(timestamp)}</small></p>`;
        const emailRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from: 'Portfolio Lead <onboarding@resend.dev>',
            to: ['devpatel846211@gmail.com'],
            subject: `New Portfolio Lead: ${cleanName} (${cleanRole})`,
            html: emailHtml
          })
        });
        sentEmail = emailRes.ok;
      } catch (emailErr) {
        console.error('Resend email error:', emailErr);
      }
    }

    const delivered = sentTelegram || sentEmail;
    return res.status(200).json({
      success: true,
      delivered,
      configured: Boolean(process.env.TELEGRAM_BOT_TOKEN || process.env.RESEND_API_KEY),
      timestamp
    });
  } catch (err) {
    console.error('Contact handler error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
