import { useEffect, useMemo, useState } from 'react';
import './landing.css';

const brand = {
  name: 'GlowKind',
  tagline: 'Simple skincare, real results.',
};

const featuredProducts = [
  {
    id: 'cleanser',
    name: 'Gentle Gel Cleanser',
    desc: 'Amino-acid surfactants + glycerin to cleanse without stripping.',
    price: '$18',
    badge: 'Best seller',
  },
  {
    id: 'serum',
    name: 'Brightening Vitamin C Serum',
    desc: 'Stable vitamin C blend for glow and even tone.',
    price: '$32',
    badge: 'New',
  },
  {
    id: 'moisturizer',
    name: 'Barrier Repair Moisturizer',
    desc: 'Ceramides + panthenol for a calmer, dewier finish.',
    price: '$24',
    badge: 'Derm-loved',
  },
];

const testimonials = [
  {
    quote:
      'My skin feels balanced and hydrated all day. The moisturizer is my new staple.',
    name: 'Ava P.',
    meta: 'Combination skin',
  },
  {
    quote:
      'No fragrance, no irritation—just a clean routine that works. The cleanser is so gentle.',
    name: 'Jordan K.',
    meta: 'Sensitive skin',
  },
  {
    quote: 'The vitamin C serum gave me that “rested” glow in about a week.',
    name: 'Mina S.',
    meta: 'Dullness + uneven tone',
  },
];

function IconCheck(props) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        d="M20 7L10 17l-5-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Pill({ children }) {
  return <span className="landingPill">{children}</span>;
}

export default function LandingPage({ onShopNow }) {
  const shopNow = typeof onShopNow === 'function' ? onShopNow : () => {
    window.location.hash = '#store';
  };
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const canSubmit = useMemo(() => email.trim().length > 3, [email]);

  useEffect(() => {
    document.title = `${brand.name} — Skincare`;
  }, []);

  useEffect(() => {
    const scrollFromHash = () => {
      const h = window.location.hash || '';
      const hl = h.toLowerCase();
      if (hl === '#landing') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (!hl.startsWith('#landing/')) return;
      const section = h.slice('#landing/'.length).trim();
      if (!section) return;
      const el = document.getElementById(section);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    scrollFromHash();
    window.addEventListener('hashchange', scrollFromHash);
    return () => window.removeEventListener('hashchange', scrollFromHash);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubscribed(true);
  };

  return (
    <div className="landing" aria-label={`${brand.name} landing page`}>
      <div className="landingBg" aria-hidden="true" />

      <header className="landingHeader">
        <div className="landingContainer landingHeaderInner">
          <a href="#landing" className="landingLogo" aria-label={brand.name}>
            <span className="landingLogoMark" aria-hidden="true" />
            <span className="landingLogoWord">{brand.name}</span>
          </a>

          <nav className="landingNav" aria-label="Landing">
            <a className="landingNavLink" href="#landing/featured">
              Featured
            </a>
            <a className="landingNavLink" href="#landing/benefits">
              Benefits
            </a>
            <a className="landingNavLink" href="#landing/reviews">
              Reviews
            </a>
            <a className="landingNavLink" href="#landing/newsletter">
              Newsletter
            </a>
          </nav>

          <button className="landingPrimaryBtn" onClick={shopNow}>
            Shop
          </button>
        </div>
      </header>

      <main className="landingMain">
        <section className="landingHero" id="top">
          <div className="landingContainer landingHeroGrid">
            <div className="landingHeroCopy">
              <div className="landingKicker">Fragrance-free. Barrier-first.</div>
              <h1 className="landingH1">
                {brand.tagline} <span className="landingAccent">Glow, minus the drama.</span>
              </h1>
              <p className="landingLead">
                A minimal routine designed for sensitive, acne-prone, and “I just want it to
                work” skin.
              </p>

              <div className="landingCtas">
                <button className="landingPrimaryBtn landingBig" onClick={shopNow}>
                  Shop the routine
                </button>
                <a className="landingGhostBtn landingBig" href="#landing/featured">
                  See best sellers
                </a>
              </div>

              <div className="landingTrust">
                <Pill>30-day returns</Pill>
                <Pill>Free shipping $40+</Pill>
                <Pill>Derm-tested ingredients</Pill>
              </div>
            </div>

            <div className="landingHeroMedia" aria-hidden="true">
              <div className="landingBottleCard">
                <div className="landingBottleGlow" />
                <img className="landingBottle" src="/skincare/bottle.svg" alt="" />
                <div className="landingBottleMeta">
                  <div className="landingBottleTitle">Barrier Repair</div>
                  <div className="landingBottleSub">Ceramides • Panthenol • Squalane</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="landingSection" id="featured">
          <div className="landingContainer">
            <div className="landingSectionHead">
              <h2 className="landingH2">Featured products</h2>
              <p className="landingMuted">Build a routine in minutes—mix, match, glow.</p>
            </div>

            <div className="landingGrid3" role="list" aria-label="Featured products">
              {featuredProducts.map((p) => (
                <article key={p.id} className="landingCard" role="listitem">
                  <div className="landingCardTop">
                    <div className="landingBadge">{p.badge}</div>
                    <div className="landingThumb" aria-hidden="true">
                      <img src="/skincare/bottle.svg" alt="" />
                    </div>
                  </div>
                  <div className="landingCardBody">
                    <div className="landingCardTitle">{p.name}</div>
                    <div className="landingCardDesc">{p.desc}</div>
                    <div className="landingCardRow">
                      <div className="landingPrice">{p.price}</div>
                      <button className="landingMiniBtn" onClick={shopNow}>
                        Shop
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landingSection landingSplit" id="benefits">
          <div className="landingContainer landingSplitGrid">
            <div>
              <h2 className="landingH2">Why skin loves it</h2>
              <p className="landingMuted">
                Every formula is built to support your barrier, keep routines simple, and
                play well with actives.
              </p>

              <ul className="landingList" aria-label="Benefits list">
                <li className="landingListItem">
                  <IconCheck className="landingCheck" />
                  <span>Fragrance-free and sensitive-skin friendly.</span>
                </li>
                <li className="landingListItem">
                  <IconCheck className="landingCheck" />
                  <span>Hydration-first textures that layer without pilling.</span>
                </li>
                <li className="landingListItem">
                  <IconCheck className="landingCheck" />
                  <span>Ingredient transparency (what it is, why it’s there).</span>
                </li>
                <li className="landingListItem">
                  <IconCheck className="landingCheck" />
                  <span>Made for AM/PM routines in under 3 minutes.</span>
                </li>
              </ul>
            </div>

            <div className="landingHighlightCard">
              <div className="landingHighlightKicker">Routine builder</div>
              <div className="landingHighlightTitle">Start with 3 steps</div>
              <div className="landingSteps" aria-label="Routine steps">
                <div className="landingStep">
                  <div className="landingStepNum">1</div>
                  <div>
                    <div className="landingStepTitle">Cleanse</div>
                    <div className="landingMuted">Gentle gel to reset without stripping.</div>
                  </div>
                </div>
                <div className="landingStep">
                  <div className="landingStepNum">2</div>
                  <div>
                    <div className="landingStepTitle">Treat</div>
                    <div className="landingMuted">Vitamin C for brightening + glow.</div>
                  </div>
                </div>
                <div className="landingStep">
                  <div className="landingStepNum">3</div>
                  <div>
                    <div className="landingStepTitle">Moisturize</div>
                    <div className="landingMuted">Ceramides to support the barrier.</div>
                  </div>
                </div>
              </div>

              <button className="landingPrimaryBtn landingWide" onClick={shopNow}>
                Shop the 3-step routine
              </button>
            </div>
          </div>
        </section>

        <section className="landingSection" id="reviews">
          <div className="landingContainer">
            <div className="landingSectionHead">
              <h2 className="landingH2">Loved by real routines</h2>
              <p className="landingMuted">Short, honest reviews from different skin types.</p>
            </div>

            <div className="landingGrid3" role="list" aria-label="Testimonials">
              {testimonials.map((t) => (
                <figure key={t.name} className="landingQuote" role="listitem">
                  <blockquote className="landingQuoteText">“{t.quote}”</blockquote>
                  <figcaption className="landingQuoteMeta">
                    <span className="landingQuoteName">{t.name}</span>
                    <span className="landingDot" aria-hidden="true">
                      ·
                    </span>
                    <span className="landingMuted">{t.meta}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section className="landingSection landingNewsletter" id="newsletter">
          <div className="landingContainer landingNewsletterInner">
            <div>
              <h2 className="landingH2">Get skincare tips, not spam</h2>
              <p className="landingMuted">
                Monthly routine guides, ingredient explainers, and early access to drops.
              </p>
            </div>

            <form className="landingForm" onSubmit={submit} aria-label="Newsletter signup">
              <label className="srOnly" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setSubscribed(false);
                }}
              />
              <button className="landingPrimaryBtn" disabled={!canSubmit} type="submit">
                {subscribed ? 'Subscribed' : 'Sign up'}
              </button>
            </form>

            <div className="landingFinePrint">
              {subscribed ? (
                <span>
                  Thanks—check your inbox for a confirmation message (demo only).
                </span>
              ) : (
                <span>By signing up, you agree to receive emails from {brand.name}.</span>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="landingFooter">
        <div className="landingContainer landingFooterInner">
          <div className="landingFooterBrand">
            <div className="landingFooterName">{brand.name}</div>
            <div className="landingMuted">Skincare made simple.</div>
          </div>

          <div className="landingFooterLinks" aria-label="Footer">
            <a href="#landing/featured">Shop</a>
            <a href="#landing/benefits">Ingredients</a>
            <a href="#landing/newsletter">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
