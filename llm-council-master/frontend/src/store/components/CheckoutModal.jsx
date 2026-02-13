import { useEffect, useMemo, useState } from 'react';
import { formatMoney, makeOrderId } from '../utils';

function TextField({ label, value, onChange, autoComplete, placeholder, type = 'text', required }) {
  return (
    <label className="field">
      <span className="label">
        {label}
        {required ? <span className="req">*</span> : null}
      </span>
      <input
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        type={type}
        required={required}
      />
    </label>
  );
}

export default function CheckoutModal({
  open,
  product,
  cartQty,
  totals,
  onClose,
  onComplete,
}) {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zip, setZip] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) setSubmitted(false);
  }, [open]);

  const valid = useMemo(() => {
    const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());
    return (
      cartQty > 0 &&
      emailOk &&
      firstName.trim().length > 0 &&
      lastName.trim().length > 0 &&
      address1.trim().length > 0 &&
      city.trim().length > 0 &&
      state.trim().length >= 2 &&
      zip.trim().length >= 5
    );
  }, [email, firstName, lastName, address1, city, state, zip, cartQty]);

  if (!open) return null;

  const placeOrder = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (!valid) return;

    onComplete({
      id: makeOrderId(),
      email: email.trim(),
      name: `${firstName.trim()} ${lastName.trim()}`,
      totalCents: totals.totalCents,
      note: note.trim() || null,
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <div className="checkoutOverlay">
      <button className="checkoutBackdrop" onClick={onClose} aria-label="Close checkout" />
      <section className="checkoutModal" role="dialog" aria-modal="true" aria-label="Checkout">
        <header className="checkoutHeader">
          <div>
            <div className="checkoutTitle">Checkout</div>
            <div className="muted">Demo order flow (no payments).</div>
          </div>
          <button className="iconBtn" onClick={onClose} aria-label="Close">
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="checkoutGrid">
          <form className="checkoutForm" onSubmit={placeOrder}>
            <div className="sectionTitle">Contact</div>
            <TextField
              label="Email"
              value={email}
              onChange={setEmail}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />

            <div className="sectionTitle">Shipping</div>
            <div className="twoCol">
              <TextField
                label="First name"
                value={firstName}
                onChange={setFirstName}
                autoComplete="given-name"
                placeholder="Avery"
                required
              />
              <TextField
                label="Last name"
                value={lastName}
                onChange={setLastName}
                autoComplete="family-name"
                placeholder="Ng"
                required
              />
            </div>
            <TextField
              label="Address"
              value={address1}
              onChange={setAddress1}
              autoComplete="address-line1"
              placeholder="123 Market St"
              required
            />
            <TextField
              label="Apt, suite, etc."
              value={address2}
              onChange={setAddress2}
              autoComplete="address-line2"
              placeholder="Optional"
              required={false}
            />
            <div className="threeCol">
              <TextField
                label="City"
                value={city}
                onChange={setCity}
                autoComplete="address-level2"
                placeholder="San Francisco"
                required
              />
              <TextField
                label="State"
                value={state}
                onChange={setState}
                autoComplete="address-level1"
                placeholder="CA"
                required
              />
              <TextField
                label="ZIP"
                value={zip}
                onChange={setZip}
                autoComplete="postal-code"
                placeholder="94103"
                required
              />
            </div>

            <label className="field">
              <span className="label">Order note</span>
              <textarea
                className="textarea"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Any delivery notes?"
                rows={3}
              />
            </label>

            {submitted && !valid ? (
              <div className="formError" role="alert">
                Please complete all required fields with a valid email.
              </div>
            ) : null}

            <button className="primaryBtn" type="submit" disabled={cartQty === 0}>
              Place order
            </button>
            <div className="fineprint muted">
              By placing your order, you agree this is a demo. No charge will occur.
            </div>
          </form>

          <aside className="orderSummary" aria-label="Order summary">
            <div className="summaryTop">
              <div className="summaryTitle">Summary</div>
              <div className="muted">
                {product.name} · {product.variantLabel}
              </div>
            </div>

            <div className="summaryLine">
              <span>
                Item × {cartQty}
              </span>
              <span>{formatMoney(product.priceCents * cartQty)}</span>
            </div>
            <div className="summaryLine">
              <span>Shipping</span>
              <span>{totals.shippingCents === 0 ? 'Free' : formatMoney(totals.shippingCents)}</span>
            </div>
            <div className="summaryLine">
              <span>Estimated tax</span>
              <span>{formatMoney(totals.taxCents)}</span>
            </div>
            <div className="summaryLine total">
              <span>Total</span>
              <span>{formatMoney(totals.totalCents)}</span>
            </div>

            <div className="pillRow">
              <span className="pill">30-day returns</span>
              <span className="pill">Ships in 24h</span>
              <span className="pill">Fragrance-free</span>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

