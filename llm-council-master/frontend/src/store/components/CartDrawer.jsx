import { formatMoney } from '../utils';

export default function CartDrawer({
  open,
  product,
  cartQty,
  totals,
  onClose,
  onSetQty,
  onCheckout,
}) {
  return (
    <div className={`cartOverlay ${open ? 'open' : ''}`} aria-hidden={!open}>
      <button className="cartBackdrop" onClick={onClose} aria-label="Close cart" />
      <aside
        className="cartDrawer"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
      >
        <div className="cartHeader">
          <div>
            <div className="cartTitle">Cart</div>
            <div className="cartSub">{cartQty > 0 ? `${cartQty} item(s)` : 'Empty'}</div>
          </div>
          <button className="iconBtn" onClick={onClose} aria-label="Close">
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {cartQty === 0 ? (
          <div className="cartEmpty">
            <div className="cartEmptyTitle">Your cart is waiting.</div>
            <div className="muted">
              Add the serum to check out. We keep things simple: one product, one routine upgrade.
            </div>
          </div>
        ) : (
          <>
            <div className="cartItems">
              <div className="cartItem">
                <div className="thumb" aria-hidden="true">
                  <img src="/skincare/bottle.svg" alt="" />
                </div>
                <div className="cartItemInfo">
                  <div className="cartItemName">{product.name}</div>
                  <div className="cartItemMeta">{product.variantLabel}</div>
                  <div className="cartItemPrice">{formatMoney(product.priceCents)}</div>
                </div>
                <div className="qty">
                  <button
                    className="qtyBtn"
                    onClick={() => onSetQty(Math.max(1, cartQty - 1))}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <div className="qtyNum" aria-label={`Quantity ${cartQty}`}>
                    {cartQty}
                  </div>
                  <button
                    className="qtyBtn"
                    onClick={() => onSetQty(cartQty + 1)}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div className="cartTotals">
              <div className="row">
                <span>Subtotal</span>
                <span>{formatMoney(totals.subtotalCents)}</span>
              </div>
              <div className="row">
                <span>Shipping</span>
                <span>{totals.shippingCents === 0 ? 'Free' : formatMoney(totals.shippingCents)}</span>
              </div>
              <div className="row">
                <span>Estimated tax</span>
                <span>{formatMoney(totals.taxCents)}</span>
              </div>
              <div className="row total">
                <span>Total</span>
                <span>{formatMoney(totals.totalCents)}</span>
              </div>
              <div className="fineprint muted">
                Taxes and shipping are estimates. No payment is processed in this demo checkout.
              </div>
              <button className="primaryBtn" onClick={onCheckout}>
                Checkout
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

