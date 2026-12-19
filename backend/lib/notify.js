// Agent alerts. WhatsApp delivery uses the Meta WhatsApp Cloud API and only
// activates when WHATSAPP_TOKEN + WHATSAPP_PHONE_ID are configured; until then
// the alert is logged server-side (the admin dashboard badge still notifies).
const AGENT_WHATSAPP = process.env.AGENT_WHATSAPP || '8801890393486'; // 01XXXXXXXXX → 8801XXXXXXXXX

async function sendWhatsApp({ name, phone, query }) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_ID;
  if (!token || !phoneId) {
    console.log('[notify] WhatsApp not configured — alert:', `New agent request — ${name} (${phone})`);
    return false;
  }
  // Business-initiated messages must use an approved template; the template
  // should accept three body params: customer name, phone, initial query.
  const template = process.env.WHATSAPP_TEMPLATE || 'new_agent_request';
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: AGENT_WHATSAPP,
      type: 'template',
      template: {
        name: template,
        language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: String(name || '') },
              { type: 'text', text: String(phone || '') },
              { type: 'text', text: String(query || '-').slice(0, 200) },
            ],
          },
        ],
      },
    }),
  });
  if (!res.ok) {
    console.error('[notify] WhatsApp send failed:', res.status, (await res.text()).slice(0, 300));
    return false;
  }
  return true;
}

// Fire-and-forget agent alert; never throws into the request path.
async function notifyAgent(payload) {
  try {
    await sendWhatsApp(payload);
  } catch (err) {
    console.error('[notify] alert failed:', err.message);
  }
}

module.exports = { notifyAgent, AGENT_WHATSAPP };
