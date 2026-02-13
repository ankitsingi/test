import { useEffect, useMemo, useState } from 'react';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import { product, reviews, storeBrand } from './storeData';
import { calcTotals, clampInt, formatMoney } from './utils';
import { useLocalStorage } from './useLocalStorage';
import { useRevealOnScroll } from './useRevealOnScroll';
import './store.css';

const CART_KEY = 'skincare_cart_v1';

function Stars({ value }) {
  const full = Math.floor(value);
  const half = value - full >= 0.5;
  const total = 5;
  const out = [];
  for (let i = 0; i < total; i++) {
    const filled = i < full;
    const h = i === full && half;
    out.push(
      <span key={i} className={`star ${filled ? 'filled' : ''} ${h ? 'half' : ''}`}>
        ★
      </span>,
    );
  }
  return <span className="stars" aria-label={`${value} out of 5 stars`}>{out}</span>;
}

function Stat({ k, v }) {
  return (
    <div className="stat" data-reveal>
      <div className="statV">{v}</div>
      <div className="statK muted">{k}</div>
    </div>
  );
}

export default function StoreApp() {
  const [cart, setCart] = useLocalStorage(CART_KEY, { qty: 0 });
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [order, setOrder] = useState(null);

  useRevealOnScroll('.store');

  const cartQty = useMemo(() => clampInt(cart?.qty ?? 0, 0, 99), [cart]);
  const totals = useMemo(
    () => calcTotals({ priceCents: product.priceCents, qty: cartQty }),
    [cartQty],
  );

  useEffect(() => {
    document.title = `Skincare Store - ${storeBrand.name}`;
  }, []);

  useEffect(() => {
    const scrollFromHash = () => {
      const h = window.location.hash || '';
      const hl = h.toLowerCase();
      if (hl === '#store') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (!hl.startsWith('#store/')) return;
      const section = h.slice('#store/'.length).trim();
      if (!section) return;
      const el = document.getElementById(section);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // Run once on mount and also on subsequent hash changes.
    scrollFromHash();
    window.addEventListener('hashchange', scrollFromHash);
    return () => window.removeEventListener('hashchange', scrollFromHash);
  }, []);

  const setQty = (nextQty) => {
    const q = clampInt(nextQty, 0, 99);
    setCart({ qty: q });
  };

  const addToCart = () => {
    const next = clampInt(cartQty + 1, 1, 99);
    setQty(next);
    setCartOpen(true);
  };

  const startCheckout = () => {
    if (cartQty === 0) {
      setCart({ qty: 1 });
    }
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  const completeOrder = (o) => {
    setOrder(o);
    setCheckoutOpen(false);
    setCart({ qty: 0 });
  };

  return (
    <div className="store">
      <div className="storeBg" aria-hidden="true" />

      <header className="storeHeader">
        <div className="container headerInner">
          <div className="logo" aria-label={storeBrand.name}>
            <span className="logoMark" aria-hidden="true" />
            <span className="logoWord">{storeBrand.name}</span>
          </div>

          <nav className="nav" aria-label="Store">
            <a href="#store/top" className="navLink">
              Shop
            </a>
            <a href="#store/ingredients" className="navLink">
              Ingredients
            </a>
            <a href="#store/reviews" className="navLink">
              Reviews
            </a>
            <a href="#store/faq" className="navLink">
              FAQ
            </a>
          </nav>

          <button className="cartBtn" onClick={() => setCartOpen(true)} aria-label="Open cart">
            <span className="cartBtnLabel">Cart</span>
            <span className="cartCount" aria-label={`${cartQty} items`}>
              {cartQty}
            </span>
          </button>
        </div>
      </header>

      <main className="storeMain">
        <section className="hero" id="top">
          <div className="container heroGrid">
            <div className="heroCopy">
              <div className="kicker" data-reveal>
                Fragrance-free barrier support
              </div>
              <h1 className="h1" data-reveal>
                {product.name}
                <span className="h1Accent"> for calmer, dewier skin.</span>
              </h1>
              <p className="lead" data-reveal>
                {product.shortBlurb}
              </p>

              <div className="priceRow" data-reveal>
                <div className="price">
                  <span className="now">{formatMoney(product.priceCents)}</span>
                  <span className="was">{formatMoney(product.compareAtCents)}</span>
                </div>
                <div className="rating">
                  <Stars value={product.rating} />
                  <span className="muted">
                    {product.rating} · {product.reviewCount.toLocaleString()} reviews
                  </span>
                </div>
              </div>

              <div className="ctaRow" data-reveal>
                <button className="primaryBtn big" onClick={addToCart}>
                  Add to cart
                </button>
                <button className="ghostBtn big" onClick={() => startCheckout()}>
                  Buy now
                </button>
              </div>

              <div className="trustRow" data-reveal>
                <span className="pill">30-day returns</span>
                <span className="pill">Ships in 24h</span>
                <span className="pill">No added fragrance</span>
              </div>
            </div>

            <div className="heroMedia" data-reveal>
              <div className="productCard">
                <div className="productImgWrap" aria-hidden="true">
                  <img src="/skincare/bottle.svg" alt="" className="productImg" />
                </div>
                <div className="productMeta">
                  <div className="productName">{product.name}</div>
                  <div className="muted">{product.variantLabel}</div>
                </div>
                <div className="productBullets">
                  {product.highlights.slice(0, 3).map((h) => (
                    <div key={h} className="bullet">
                      <span className="dot" aria-hidden="true" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="strip">
          <div className="container stripGrid">
            <Stat k="Feels" v="Weightless" />
            <Stat k="Finish" v="Dewy" />
            <Stat k="Skin types" v="All" />
            <Stat k="Routine" v="AM/PM" />
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="sectionHead" data-reveal>
              <h2 className="h2">Why you will reach for it daily</h2>
              <p className="muted">
                Three essentials: comfort, hydration, and a routine that stays simple.
              </p>
            </div>

            <div className="cards">
              <article className="card" data-reveal>
                <div className="cardIcon" aria-hidden="true">
                  ◐
                </div>
                <h3 className="h3">Barrier-first comfort</h3>
                <p className="muted">
                  Designed to feel calming even when your skin is moody: after weather changes,
                  travel, or over-exfoliation.
                </p>
              </article>
              <article className="card" data-reveal style={{ transitionDelay: '70ms' }}>
                <div className="cardIcon" aria-hidden="true">
                  ✶
                </div>
                <h3 className="h3">Hydration that sinks in</h3>
                <p className="muted">
                  A multi-weight hydration blend gives a bounce without stickiness or shine.
                </p>
              </article>
              <article className="card" data-reveal style={{ transitionDelay: '140ms' }}>
                <div className="cardIcon" aria-hidden="true">
                  ◇
                </div>
                <h3 className="h3">Layers like a dream</h3>
                <p className="muted">
                  No pilling under sunscreen. No heaviness under makeup. Just a soft, healthy glow.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section className="section split" id="ingredients">
          <div className="container splitGrid">
            <div className="splitCopy" data-reveal>
              <h2 className="h2">Ingredient callouts</h2>
              <p className="muted">
                Not a 30-step routine. Just the building blocks your skin recognizes.
              </p>
              <div className="callouts">
                {product.ingredientCallouts.map((c) => (
                  <div key={c.name} className="callout">
                    <div className="calloutName">{c.name}</div>
                    <div className="muted">{c.note}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="splitPanel" data-reveal>
              <div className="panelTop">
                <div className="panelTitle">How to use</div>
                <div className="muted">1 minute, twice a day.</div>
              </div>
              <ol className="steps">
                {product.howToUse.map((s) => (
                  <li key={s} className="step">
                    {s}
                  </li>
                ))}
              </ol>
              <div className="panelCTA">
                <button className="primaryBtn" onClick={addToCart}>
                  Add to cart
                </button>
                <button className="ghostBtn" onClick={() => setCartOpen(true)}>
                  View cart
                </button>
              </div>
              <div className="fineprint muted">
                Always patch test and discontinue use if irritation occurs.
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="reviews">
          <div className="container">
            <div className="sectionHead" data-reveal>
              <h2 className="h2">Real routines, real results</h2>
              <p className="muted">
                We keep reviews short, specific, and verified.
              </p>
            </div>

            <div className="reviewGrid">
              {reviews.map((r, idx) => (
                <article
                  key={r.name + r.title}
                  className="review"
                  data-reveal
                  style={{ transitionDelay: `${idx * 60}ms` }}
                >
                  <div className="reviewTop">
                    <div className="reviewName">{r.name}</div>
                    <div className="badge">{r.badge}</div>
                  </div>
                  <Stars value={r.stars} />
                  <div className="reviewTitle">{r.title}</div>
                  <p className="muted">{r.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section faq" id="faq">
          <div className="container">
            <div className="sectionHead" data-reveal>
              <h2 className="h2">FAQ</h2>
              <p className="muted">Quick answers before you commit.</p>
            </div>

            <div className="faqGrid">
              {product.faq.map((f, idx) => (
                <details
                  key={f.q}
                  className="faqItem"
                  data-reveal
                  style={{ transitionDelay: `${idx * 40}ms` }}
                >
                  <summary className="faqQ">{f.q}</summary>
                  <div className="faqA muted">{f.a}</div>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="ctaBand">
          <div className="container ctaBandInner" data-reveal>
            <div>
              <div className="ctaBandTitle">A calmer baseline, starting tonight.</div>
              <div className="muted">Free shipping over {formatMoney(5000)}.</div>
            </div>
            <div className="ctaBandBtns">
              <button className="primaryBtn big" onClick={addToCart}>
                Add to cart
              </button>
              <button className="ghostBtn big" onClick={() => setCartOpen(true)}>
                Open cart
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="storeFooter">
        <div className="container footerInner">
          <div className="footerBrand">
            <div className="logo mini" aria-label={storeBrand.name}>
              <span className="logoMark" aria-hidden="true" />
              <span className="logoWord">{storeBrand.name}</span>
            </div>
            <div className="muted">
              Demo ecommerce storefront. Built with React + Vite.
            </div>
          </div>
          <div className="footerLinks">
            <a className="navLink" href="#store/top">
              Shop
            </a>
            <a className="navLink" href="#store/ingredients">
              Ingredients
            </a>
            <a className="navLink" href="#store/reviews">
              Reviews
            </a>
            <button className="linkBtn" onClick={() => setCheckoutOpen(true)} disabled={cartQty === 0}>
              Checkout
            </button>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        product={product}
        cartQty={cartQty}
        totals={totals}
        onClose={() => setCartOpen(false)}
        onSetQty={setQty}
        onCheckout={startCheckout}
      />

      <CheckoutModal
        open={checkoutOpen}
        product={product}
        cartQty={cartQty}
        totals={totals}
        onClose={() => setCheckoutOpen(false)}
        onComplete={completeOrder}
      />

      {order ? (
        <div className="toast" role="status" aria-live="polite">
          <div className="toastCard">
            <div className="toastTitle">Order placed</div>
            <div className="muted">
              {order.id} · {formatMoney(order.totalCents)} · Confirmation sent to {order.email}
            </div>
            <button className="ghostBtn" onClick={() => setOrder(null)}>
              Dismiss
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
