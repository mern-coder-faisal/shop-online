// Bangladesh courier integrations.
// Credentials live in Setting key "couriers" (JSON), managed from
// Admin → Settings → Courier. Only configured couriers can be used.

const COURIERS = {
  steadfast: {
    name: 'Steadfast',
    tagline: 'Most popular BD courier — fraud check, booking, tracking',
    fields: [
      { key: 'apiKey', label: 'API Key', secret: true },
      { key: 'secretKey', label: 'Secret Key', secret: true },
    ],
    fraudCheck: true,
    slip: true,
  },
  // Steadfast rebranded to Packzy — same API, new portal domain.
  pathao: {
    name: 'Pathao Courier',
    tagline: 'Pathao\'s own courier network',
    fields: [
      { key: 'clientId', label: 'Client ID', secret: true },
      { key: 'clientSecret', label: 'Client Secret', secret: true },
      { key: 'username', label: 'Username (email)', secret: false },
      { key: 'password', label: 'Password', secret: true },
      { key: 'storeId', label: 'Store ID', secret: false },
    ],
    fraudCheck: false,
    slip: true,
  },
  redx: {
    name: 'RedX',
    tagline: 'RedX on-demand & scheduled delivery',
    fields: [
      { key: 'apiKey', label: 'API Key / Access Token', secret: true },
      { key: 'merchantId', label: 'Merchant ID', secret: false },
    ],
    fraudCheck: false,
    slip: true,
  },
  sundarban: {
    name: 'Sundarban Courier',
    tagline: 'Largest coverage outside Dhaka',
    fields: [
      { key: 'username', label: 'Merchant Username', secret: false },
      { key: 'password', label: 'Merchant Password', secret: true },
      { key: 'apiEndpoint', label: 'API Endpoint (optional)', secret: false, placeholder: 'https://api.sundarbancourier.com' },
    ],
    fraudCheck: false,
    slip: false,
  },
  ecourier: {
    name: 'eCourier',
    tagline: 'eCourier parcel service',
    fields: [
      { key: 'username', label: 'Merchant Username', secret: false },
      { key: 'password', label: 'Merchant Password', secret: true },
      { key: 'apiEndpoint', label: 'API Endpoint (optional)', secret: false, placeholder: 'https://api.ecourier.com.bd' },
    ],
    fraudCheck: false,
    slip: false,
  },
  pandago: {
    name: 'PandaGo',
    tagline: 'PandaGo logistics',
    fields: [
      { key: 'apiKey', label: 'API Key', secret: true },
      { key: 'merchantId', label: 'Merchant ID', secret: false },
    ],
    fraudCheck: false,
    slip: false,
  },
  paperfly: {
    name: 'Paperfly',
    tagline: 'Paperfly courier service',
    fields: [
      { key: 'username', label: 'Merchant Username', secret: false },
      { key: 'password', label: 'Merchant Password', secret: true },
      { key: 'apiEndpoint', label: 'API Endpoint (optional)', secret: false, placeholder: 'https://api.paperfly.com.bd' },
    ],
    fraudCheck: false,
    slip: false,
  },
  ifast: {
    name: 'iFast Courier',
    tagline: 'iFast express courier',
    fields: [
      { key: 'username', label: 'Merchant Username', secret: false },
      { key: 'password', label: 'Merchant Password', secret: true },
      { key: 'apiEndpoint', label: 'API Endpoint (optional)', secret: false, placeholder: 'https://api.ifast.com.bd' },
    ],
    fraudCheck: false,
    slip: false,
  },
};

const BD_PHONE = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('880')) return d.slice(3);
  if (d.startsWith('0')) return d;
  if (d.length === 10) return '0' + d;
  return d;
};

const orderAddress = (o) => [o.shippingAddress?.address, o.shippingAddress?.area, o.shippingAddress?.city]
  .filter(Boolean).join(', ');

const orderItems = (o) => (o.items || []).map((i) => i.name).join(', ').slice(0, 250) || 'General items';

// ---------- Steadfast ----------
const steadfast = {
  async token(c) { return null; }, // api-key + secret headers, no token
  headers(c) { return { 'Api-Key': c.apiKey, 'Secret-Key': c.secretKey, 'Content-Type': 'application/json' }; },
  base: 'https://portal.packzy.com/api/v1',

  async fraudCheck(c, o) {
    const phone = BD_PHONE(o.shippingAddress?.phone);
    // Try the score endpoint first, fall back to the plain fraud_check route
    let res = await fetch(`${this.base}/fraud_check/score/${phone}`, { headers: this.headers(c) });
    if (!res.ok) res = await fetch(`${this.base}/fraud_check/${phone}`, { headers: this.headers(c) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || `Steadfast error ${res.status}`);
    const d = data?.data || data || {};
    const ratio = Number(d.delivery_ratio ?? d.deliveryRatio ?? 0);
    const cancel = Number(d.cancellation_ratio ?? d.cancellationRatio ?? 0);
    const risk = cancel > 30 || ratio < 50 ? 'high' : cancel > 15 || ratio < 75 ? 'medium' : 'low';
    return {
      provider: 'steadfast',
      risk,
      deliveryRatio: ratio,
      cancellationRatio: cancel,
      volumeBand: d.volume_band || d.volumeBand || '',
      deliveredCount: d.delivered_count ?? d.deliveredCount ?? null,
      cancelledCount: d.cancelled_count ?? d.cancelledCount ?? null,
      raw: d,
    };
  },

  async createShipment(c, o) {
    const res = await fetch(`${this.base}/create_order`, {
      method: 'POST',
      headers: this.headers(c),
      body: JSON.stringify({
        invoice: o.orderId,
        recipient_name: (o.shippingAddress?.name || 'Customer').slice(0, 100),
        recipient_phone: BD_PHONE(o.shippingAddress?.phone),
        recipient_address: orderAddress(o).slice(0, 490) || 'N/A',
        cod_amount: o.paymentMethod === 'cod' ? Math.round(o.total) : 0,
        alternative_phone: BD_PHONE(o.user?.phone),
        item_description: orderItems(o),
        total_lot: (o.items || []).reduce((s, i) => s + (i.qty || 1), 0) || 1,
        note: `Order ${o.orderId}`,
      }),
    });
    const data = await res.json().catch(() => ({}));
    const cons = data?.consignment || data?.data?.consignment || data?.data || data;
    if (!res.ok || cons?.consignment_id == null) {
      throw new Error(data?.message || data?.error || `Steadfast booking failed (${res.status})`);
    }
    return {
      provider: 'steadfast',
      consignmentId: String(cons.consignment_id),
      trackingCode: cons.tracking_code || '',
      trackingLink: cons.tracking_link || `https://steadfast.com.bd/track/${cons.tracking_code || cons.consignment_id}`,
      invoice: o.orderId,
      status: cons.status || 'booked',
      raw: cons,
    };
  },

  async slip(c, o) {
    // Steadfast prints the parcel invoice/label from the merchant panel API
    const invoice = o.courier?.invoice || o.orderId;
    const res = await fetch(`${this.base}/invoice/${invoice}`, { headers: this.headers(c) });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      const type = res.headers.get('content-type') || 'application/pdf';
      return { url: `data:${type};base64,${buf.toString('base64')}`, name: `courier-slip-${invoice}` };
    }
    return { url: o.courier?.trackingLink || '', name: `tracking-${invoice}` };
  },
};

// ---------- Pathao Courier ----------
const pathao = {
  base: 'https://api-hermes.pathao.com',
  async token(c) {
    if (c._token && c._tokenExp > Date.now()) return c._token;
    const res = await fetch(`${this.base}/aladdin/api/v1/issue-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        client_id: c.clientId,
        client_secret: c.clientSecret,
        username: c.username,
        password: c.password,
        grant_type: 'password',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.access_token) throw new Error(data?.message || 'Pathao login failed — check credentials');
    c._token = data.access_token;
    c._tokenExp = Date.now() + (Number(data.expires_in) || 3600) * 1000 - 60000;
    return c._token;
  },
  async headers(c) {
    return { Authorization: `Bearer ${await this.token(c)}`, 'Content-Type': 'application/json', Accept: 'application/json' };
  },

  async createShipment(c, o) {
    const a = o.shippingAddress || {};
    const qty = (o.items || []).reduce((s, i) => s + (i.qty || 1), 0) || 1;
    const res = await fetch(`${this.base}/aladdin/api/v1/orders`, {
      method: 'POST',
      headers: await this.headers(c),
      body: JSON.stringify({
        store_id: Number(c.storeId),
        merchant_order_id: o.orderId,
        recipient_name: (a.name || 'Customer').slice(0, 100),
        recipient_phone: BD_PHONE(a.phone),
        recipient_address: orderAddress(o).slice(0, 220) || 'N/A',
        delivery_type: 48,
        item_type: 2,
        item_quantity: qty,
        item_weight: Math.min(10, Math.max(0.5, qty * 0.5)),
        amount_to_collect: o.paymentMethod === 'cod' ? Math.round(o.total) : 0,
        item_description: orderItems(o),
        special_instruction: `Order ${o.orderId}`,
      }),
    });
    const data = await res.json().catch(() => ({}));
    const d = data?.data || data;
    if (!res.ok || !d?.consignment_id) {
      throw new Error(data?.message || data?.error || `Pathao booking failed (${res.status})`);
    }
    return {
      provider: 'pathao',
      consignmentId: String(d.consignment_id),
      trackingCode: d.consignment_id,
      trackingLink: d.tracking_link || `https://pathao.com/tracking/${d.consignment_id}`,
      invoice: o.orderId,
      status: d.order_status || 'booked',
      raw: d,
    };
  },

  async slip(c, o) {
    // Pathao shows the invoice inside its merchant panel; hand back the tracking link
    return { url: o.courier?.trackingLink || '', name: `pathao-${o.orderId}` };
  },
};

const ADAPTERS = { steadfast, pathao };

function getConfig() {
  // filled by routes — see getCourierConfig/saveCourierConfig
  return global.__courierConfigCache || {};
}

async function getCourierConfig() {
  const Setting = require('../models/Setting');
  const doc = await Setting.findOne({ key: 'couriers' }).lean();
  let cfg = {};
  try { cfg = doc?.value ? JSON.parse(doc.value) : {}; } catch { cfg = {}; }
  return cfg;
}

async function saveCourierConfig(cfg) {
  const Setting = require('../models/Setting');
  await Setting.findOneAndUpdate({ key: 'couriers' }, { value: JSON.stringify(cfg), $setOnInsert: { key: 'couriers' } }, { upsert: true });
  global.__courierConfigCache = null;
}

const isConfigured = (provider, creds) => {
  const def = COURIERS[provider];
  if (!def) return false;
  return def.fields.every((f) => creds?.[f.key]);
};

async function fraudCheck(provider, order) {
  const def = COURIERS[provider];
  const adapter = ADAPTERS[provider];
  const creds = (await getCourierConfig())?.[provider] || {};
  if (!def || !adapter?.fraudCheck) throw new Error(`${def?.name || provider} does not support fraud check`);
  if (!isConfigured(provider, creds)) throw new Error(`${def.name} is not configured — add API credentials in Admin → Settings → Courier`);
  return adapter.fraudCheck(creds, order);
}

async function createShipment(provider, order) {
  const def = COURIERS[provider];
  const adapter = ADAPTERS[provider];
  const creds = (await getCourierConfig())?.[provider] || {};
  if (!def || !adapter) throw new Error(`${def?.name || provider} booking is not supported yet — use Steadfast or Pathao`);
  if (!isConfigured(provider, creds)) throw new Error(`${def.name} is not configured — add API credentials in Admin → Settings → Courier`);
  return adapter.createShipment(creds, order);
}

async function getSlip(provider, order) {
  const def = COURIERS[provider];
  const adapter = ADAPTERS[provider];
  const creds = (await getCourierConfig())?.[provider] || {};
  if (!def || !adapter) throw new Error('Slip is not available for this courier');
  if (!isConfigured(provider, creds)) throw new Error(`${def.name} is not configured`);
  return adapter.slip(creds, order);
}

module.exports = { COURIERS, getCourierConfig, saveCourierConfig, isConfigured, fraudCheck, createShipment, getSlip, BD_PHONE };
