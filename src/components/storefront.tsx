"use client";

import { useMemo, useState } from "react";
import { placeOrderAction } from "@/app/actions/orders";
import { formatMoney } from "@/lib/format";

type StorefrontProduct = {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  stock: number;
};

type StorefrontMerchant = {
  id: string;
  name: string;
  slug: string;
  description: string;
  kind: "FOOD" | "GROCERY";
  address: string;
  deliveryFee: number;
  products: StorefrontProduct[];
};

type StorefrontAddress = { id: string; label: string; line1: string; city: string };
type CartItem = StorefrontProduct & { quantity: number; merchantId: string };

export function Storefront({
  merchants,
  addresses,
  signedIn,
}: {
  merchants: StorefrontMerchant[];
  addresses: StorefrontAddress[];
  signedIn: boolean;
}) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"ALL" | "FOOD" | "GROCERY">("ALL");
  const selectedMerchant = merchants.find((merchant) => merchant.id === cart[0]?.merchantId);
  const visibleMerchants = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return merchants
      .filter((merchant) => category === "ALL" || merchant.kind === category)
      .map((merchant) => ({
        ...merchant,
        products: merchant.products.filter((product) =>
          !normalizedQuery
          || `${product.name} ${product.description} ${merchant.name} ${merchant.description}`
            .toLowerCase()
            .includes(normalizedQuery),
        ),
      }))
      .filter((merchant) =>
        (!normalizedQuery || merchant.name.toLowerCase().includes(normalizedQuery) || merchant.products.length > 0),
      );
  }, [category, merchants, query]);
  const productCount = merchants.reduce((count, merchant) => count + merchant.products.length, 0);
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceCents * item.quantity, 0),
    [cart],
  );

  function addToCart(merchant: StorefrontMerchant, product: StorefrontProduct) {
    if (cart.length > 0 && cart[0].merchantId !== merchant.id) {
      setMessage("Your cart is from another shop. Clear it to start a new order.");
      return;
    }
    setMessage("");
    setCart((items) => {
      const current = items.find((item) => item.id === product.id);
      if (current && current.quantity >= product.stock) {
        setMessage("You have reached the available stock for this item.");
        return items;
      }
      if (current) {
        return items.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...items, { ...product, quantity: 1, merchantId: merchant.id }];
    });
  }

  function changeQuantity(productId: string, quantity: number) {
    setCart((items) =>
      quantity < 1
        ? items.filter((item) => item.id !== productId)
        : items.map((item) => (item.id === productId ? { ...item, quantity } : item)),
    );
  }

  return (
    <div className="store-layout">
      <div className="store-content">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">A little closer to home</p>
            <h1>Good things grow<br />around the corner.</h1>
            <p>Meet the neighborhood shops making your everyday a little more delicious.</p>
            <a className="button button-light" href="#shops">Explore the neighborhood <span aria-hidden="true">↗</span></a>
            <div className="hero-promise"><span aria-hidden="true">✦</span> Thoughtfully local. Happily delivered.</div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="hero-sun" />
            <span className="hero-bag"><span>✿</span><small>GOOD<br />THINGS</small></span>
            <span className="hero-leaf">✳</span>
            <span className="hero-orbit" />
          </div>
        </section>

        <section className="shops-section" id="shops">
          <div className="section-heading">
            <div>
              <p className="eyebrow">The neighborhood edit</p>
              <h2>Find your kind of good</h2>
            </div>
            <span className="muted">{merchants.length} independent shops <span aria-hidden="true">·</span> {productCount} fresh finds</span>
          </div>
          <div className="shop-tools">
            <label className="shop-search">
              <span className="search-icon" aria-hidden="true">⌕</span>
              <span className="sr-only">Search shops and products</span>
              <input
                type="search"
                placeholder="Search shops, snacks, fresh finds..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")}>×</button>}
            </label>
            <div className="category-filters" aria-label="Filter shops by category">
              {([
                ["ALL", "Everything"],
                ["FOOD", "Ready to eat"],
                ["GROCERY", "Fresh market"],
              ] as const).map(([value, label]) => (
                <button
                  className={category === value ? "category-filter is-active" : "category-filter"}
                  type="button"
                  aria-pressed={category === value}
                  key={value}
                  onClick={() => setCategory(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="merchant-list">
            {visibleMerchants.map((merchant, index) => (
              <article className={`merchant-card merchant-card-${index % 3}`} key={merchant.id}>
                <div className="merchant-art" aria-hidden="true">
                  <span className="merchant-art-orbit" />
                  <span className="merchant-art-symbol">{merchant.kind === "FOOD" ? "✳" : "✿"}</span>
                  <small>{merchant.kind === "FOOD" ? "MADE FRESH" : "PICKED DAILY"}</small>
                  <span className="merchant-art-caption">{merchant.kind === "FOOD" ? "A good meal\nstarts here." : "Fresh from\nour neighbors."}</span>
                </div>
                <div className="merchant-info">
                  <div className="merchant-title-line">
                    <div>
                      <span className="tag">{merchant.kind === "FOOD" ? "Neighborhood kitchen" : "Fresh market"}</span>
                      <h3>{merchant.name}</h3>
                    </div>
                    <span className="rating"><span aria-hidden="true">★</span> Local favorite</span>
                  </div>
                  <p>{merchant.description}</p>
                  <div className="merchant-meta">
                    <span><span aria-hidden="true">⌖</span> {merchant.address}</span>
                    <span>{formatMoney(merchant.deliveryFee)} delivery</span>
                  </div>
                  <div className="product-list">
                    {merchant.products.map((product) => (
                      <div className="product-row" key={product.id}>
                        <div className="product-symbol" aria-hidden="true"><span>{product.name.slice(0, 1)}</span></div>
                        <div className="product-copy">
                          <strong>{product.name}</strong>
                          <small>{product.description}</small>
                          <span>{formatMoney(product.priceCents)} <small>· Ready today</small></span>
                        </div>
                        <button
                          className="add-button"
                          type="button"
                          aria-label={`Add ${product.name} to cart`}
                          title="Add to basket"
                          disabled={cart.length > 0 && cart[0].merchantId !== merchant.id}
                          onClick={() => addToCart(merchant, product)}
                        >
                          <span aria-hidden="true">+</span>
                        </button>
                      </div>
                    ))}
                    {merchant.products.length === 0 && (
                      <p className="no-products">No matching products here. Try another search.</p>
                    )}
                  </div>
                </div>
              </article>
            ))}
            {visibleMerchants.length === 0 && (
              <div className="empty-state">
                <div className="empty-basket" aria-hidden="true">⌕</div>
                <h3>{merchants.length === 0 ? "More local shops are on the way" : "Nothing on the shelf just yet"}</h3>
                <p>{merchants.length === 0 ? "Check back soon for fresh finds." : "Try another search or browse everything."}</p>
                {merchants.length > 0 && (
                  <button className="button button-outline" type="button" onClick={() => { setQuery(""); setCategory("ALL"); }}>
                    Show everything
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      <aside className="cart-panel">
        <div className="cart-heading">
          <div><p className="eyebrow">Your order</p><h2>Cart <span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span></h2></div>
          {cart.length > 0 && <button className="text-button" type="button" onClick={() => setCart([])}>Clear</button>}
        </div>
        {message && <p className="notice notice-error">{message}</p>}
        {cart.length === 0 ? (
          <div className="cart-empty">
            <div className="empty-basket" aria-hidden="true">⌑</div>
            <strong>Your cart is waiting</strong>
            <p>Add something delicious from a local shop to get started.</p>
          </div>
        ) : (
          <>
            <p className="cart-shop">{selectedMerchant?.name}</p>
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item.id}>
                  <div><strong>{item.name}</strong><small>{formatMoney(item.priceCents)}</small></div>
                  <div className="quantity-control">
                    <button type="button" aria-label={`Remove one ${item.name}`} onClick={() => changeQuantity(item.id, item.quantity - 1)}>−</button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Add one ${item.name}`}
                      disabled={item.quantity >= item.stock}
                      onClick={() => changeQuantity(item.id, item.quantity + 1)}
                    >+</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="cart-totals">
              <div><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
              <div><span>Delivery</span><strong>{formatMoney(selectedMerchant?.deliveryFee ?? 0)}</strong></div>
              <div className="total-line"><span>Total · pay by cash</span><strong>{formatMoney(subtotal + (selectedMerchant?.deliveryFee ?? 0))}</strong></div>
            </div>
            {signedIn ? (
              addresses.length > 0 ? (
                <form action={placeOrderAction} className="checkout-form">
                  <input type="hidden" name="cart" value={JSON.stringify(cart.map(({ id, quantity }) => ({ productId: id, quantity })))} />
                  <label htmlFor="addressId">Deliver to</label>
                  <select id="addressId" name="addressId" required defaultValue={addresses[0].id}>
                    {addresses.map((address) => (
                      <option key={address.id} value={address.id}>{address.label}: {address.line1}, {address.city}</option>
                    ))}
                  </select>
                  <button className="button button-dark button-wide" type="submit">Place cash-on-delivery order</button>
                </form>
              ) : (
                <p className="notice">Add a delivery address by creating an account.</p>
              )
            ) : (
              <a className="button button-dark button-wide" href="/login">Sign in to checkout</a>
            )}
            <p className="cart-footnote">No online charge. Pay the driver when your order arrives.</p>
          </>
        )}
      </aside>
    </div>
  );
}
