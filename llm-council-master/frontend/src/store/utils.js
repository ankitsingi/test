export function formatMoney(cents) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format((cents || 0) / 100);
}

export function clampInt(n, min, max) {
  const x = Math.trunc(Number.isFinite(n) ? n : 0);
  return Math.min(max, Math.max(min, x));
}

export function calcTotals({ priceCents, qty }) {
  const subtotalCents = Math.max(0, priceCents * qty);
  const shippingCents = subtotalCents >= 5000 ? 0 : qty > 0 ? 695 : 0;
  const taxCents = Math.round((subtotalCents + shippingCents) * 0.0875);
  const totalCents = subtotalCents + shippingCents + taxCents;
  return { subtotalCents, shippingCents, taxCents, totalCents };
}

export function makeOrderId() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = 'SS-';
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

