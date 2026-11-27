import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link, Route, Switch, useLocation, useRoute } from "wouter";
import { ArrowUpRight, BatteryCharging, Cable, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Filter, Gamepad2, Headphones, Heart, Mail, MessageCircle, Minus, Plus, PlugZap, Search, ShieldCheck, ShoppingBag, Smartphone, SmartphoneCharging, Truck, X } from "lucide-react";
import { Toaster } from "sonner";
import { Layout, ProductCard, SectionIntro, EmptyState, BrandLogo } from "@/components/StoreChrome";
import { StoreProvider, useStore } from "@/contexts/StoreContext";
import { categories, districts, formatPrice, products } from "@/data/products";
import { config } from "@/config/config";
import { trpc } from "@/lib/trpc";
import PaymentMethods from "@/components/checkout/PaymentMethods";
import BankDetails from "@/components/checkout/BankDetails";
import PaymentSlip from "@/components/checkout/PaymentSlip";
import { PaymentInformation, SocialLinks } from "@/components/PaymentSocial";
import Admin from "@/pages/Admin";

const heroImage = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=88";
const editorialImage = "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=1200&q=88";

const categoryIcons = {
  Cases: Smartphone,
  Chargers: PlugZap,
  Cables: Cable,
  "Screen Protectors": ShieldCheck,
  "Power Banks": BatteryCharging,
  "Wireless Chargers": SmartphoneCharging,
};
const getSwatchColor = (color) => {
  const name = color.toLowerCase();
  if (/paper|white|cream|stone|sand|silver|beige/.test(name)) return "#ded7cb";
  if (/red|coral|orange/.test(name)) return "#df6557";
  if (/blue|navy/.test(name)) return "#54799a";
  if (/green|sage/.test(name)) return "#71876e";
  return "#252a26";
};

function Home() {
  const { products: catalogProducts, categories: storeCategories } = useStore();
  const featured = catalogProducts.slice(0, 8), newArrivals = catalogProducts.filter((p) => p.badge === "New").slice(0, 8);
  return <Layout><section className="hero home-hero-section"><div className="container hero-grid home-hero"><div className="hero-copy home-hero-copy"><small className="eyebrow">NEXORA / Everyday tech</small><h1>Built for people who <i>rely on their tech.</i></h1><p>Find the right accessories with clear choices and a shopping experience you can trust.</p><div className="hero-note"><span className="signal-dot"></span><span>Islandwide delivery · Cash on delivery</span></div></div><div className="hero-visual home-hero-visual"><img src={heroImage} alt="Premium headphones from the NEXORA tech collection"/><div className="hero-stamp"><strong>01</strong><span>Everyday<br/>essentials</span></div><Link className="hero-image-link" href="/shop">Shop collection <ArrowUpRight size={16}/></Link></div></div></section>
    <section className="home-assurance"><div className="container"><div className="home-assurance-head"><div><small className="eyebrow">NEXORA / Quality first</small><h2>Authentic tech for everyday life.</h2></div><div><p>Reliable devices and accessories from trusted brands, with a smoother way to shop.</p><Link className="button button-dark" href="/about">Know more <ArrowUpRight size={16}/></Link></div></div><div className="home-assurance-grid"><div className="home-assurance-cards"><article className="home-assurance-card"><span><ShieldCheck size={18}/></span><h3>Secure checkout</h3><p>Safe and encrypted transactions.</p></article><article className="home-assurance-card"><span><Truck size={18}/></span><h3>Reliable delivery</h3><p>Trackable delivery across Sri Lanka.</p></article><article className="home-assurance-card"><span><Headphones size={18}/></span><h3>Customer support</h3><p>Real help when you need it.</p></article><div className="home-assurance-photo"><img src={editorialImage} alt="A curated selection of everyday headphones"/><span>Everyday audio / NEXORA</span></div></div><div className="home-assurance-product"><img src={heroImage} alt="Featured wireless headphones"/><span>Made for your everyday</span></div></div></div></section>
    <section className="section-block category-section home-category-section"><div className="container"><SectionIntro eyebrow="Find your fit" title="Shop by category" copy="The everyday essentials, all in one place." action="View all products"/><div className="category-grid">{storeCategories.slice(0, 6).map((c, i) => { const Icon = categoryIcons[c] || Smartphone; return <Link className="category-tile" href={`/shop?category=${encodeURIComponent(c)}`} key={c}><span className="category-index">0{i + 1}</span><div className="category-art"><Icon strokeWidth={1.35}/></div><strong>{c}</strong><ArrowUpRight size={18}/></Link>; })}</div></div></section>
    <section className="section-block section-tint home-featured-section"><div className="container"><SectionIntro eyebrow="Customer favourites" title="The good stuff, first." copy="A considered selection of everyday tech essentials." action="Shop all products"/><div className="product-grid">{featured.map((p) => <ProductCard key={p.id} product={p}/>)}</div></div></section>
    <section className="promo-section"><div className="container promo-grid"><div className="promo-visual"><img src={editorialImage} alt="NEXORA everyday tech kit"/><span className="promo-label">SIGNAL / 30</span></div><div className="promo-copy"><small className="eyebrow">Limited signal</small><h2>Up to <em>30%</em><br/>off selected gear.</h2><p>Useful upgrades, better prices. Islandwide delivery and cash on delivery included.</p><Link className="button button-dark" href="/offers">See the offers <ArrowUpRight size={17}/></Link></div></div></section>
    <section className="section-block"><div className="container"><SectionIntro eyebrow="03 / New arrivals" title="Fresh from the bench." copy="The latest NEXORA drops, chosen for better materials, better fit, and less friction." action="See new arrivals" href="/new-arrivals"/><div className="product-grid">{newArrivals.map((p) => <ProductCard key={p.id} product={p}/>)}</div></div></section>
    <Newsletter/>
  </Layout>;
}
function Newsletter() { return <section className="newsletter"><div className="container newsletter-inner"><div><small className="eyebrow">NEXORA / Signal notes</small><h2>The useful stuff, occasionally.</h2><p>New drops, considered offers, and the odd setup tip. No noise.</p></div><form onSubmit={(e) => { e.preventDefault(); e.currentTarget.reset(); }}><input type="email" required placeholder="Your email address" aria-label="Your email address"/><button className="button button-orange">Subscribe <ArrowUpRight size={17}/></button></form></div></section>; }

function Shop({ mode = "all" }) {
  const { products: catalogProducts, categories: storeCategories } = useStore();
  const params = new URLSearchParams(window.location.search);
  const initialSearch = params.get("search") || "";
  const initialCategory = params.get("category") || "";
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState("featured");
  const [filterOpen, setFilterOpen] = useState(false);
  useEffect(() => {
    const syncSearchFromUrl = () => {
      const currentParams = new URLSearchParams(window.location.search);
      setSearch(currentParams.get("search") || "");
      setCategory(currentParams.get("category") || "");
    };
    window.addEventListener("nexora:catalog-search", syncSearchFromUrl);
    window.addEventListener("popstate", syncSearchFromUrl);
    return () => {
      window.removeEventListener("nexora:catalog-search", syncSearchFromUrl);
      window.removeEventListener("popstate", syncSearchFromUrl);
    };
  }, []);
  const countForCategory = (name) => name
    ? catalogProducts.filter((product) => product.category === name).length
    : catalogProducts.length;
  const visible = useMemo(() => {
    let list = catalogProducts.filter((product) =>
      (!search || `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(search.toLowerCase()))
      && (!category || product.category === category)
      && (mode !== "new" || product.badge === "New")
      && (mode !== "offers" || product.oldPrice > product.price));
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [catalogProducts, search, category, sort, mode]);

  return <Layout>
    <section className="page-head">
      <div className="container page-head-inner">
        <div>
          <small className="eyebrow">Catalogue / {mode === "new" ? "New arrivals" : mode === "offers" ? "Offers" : "Shop all"}</small>
          <h1>{mode === "new" ? "Fresh from the bench." : mode === "offers" ? "Useful upgrades, better prices." : "Find your everyday kit."}</h1>
        </div>
        <p>{visible.length} pieces, catalogued for a better carry.</p>
      </div>
    </section>
    <section className="shop-section">
      <div className="container">
        <div className="shop-toolbar">
          <form className="shop-search" onSubmit={(event) => event.preventDefault()}>
            <Search size={17}/>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products, categories..."/>
          </form>
          <button className="filter-toggle" aria-expanded={filterOpen} onClick={() => setFilterOpen(!filterOpen)}>
            <Filter size={16}/> Filters
          </button>
          <label className="sort-select">
            Sort by
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="featured">Featured</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="rating">Highest rated</option>
            </select>
            <ChevronDown size={15}/>
          </label>
        </div>
        <nav className="category-tabs" aria-label="Browse product categories">
          {[["", "All products"], ...storeCategories.map((name) => [name, name])].map(([value, label]) => (
            <button
              type="button"
              key={value || "all"}
              className={category === value ? "category-tab selected" : "category-tab"}
              aria-pressed={category === value}
              onClick={() => setCategory(value)}
            >
              {label}<span>{countForCategory(value)}</span>
            </button>
          ))}
        </nav>
        <div className={`shop-layout ${filterOpen ? "filters-open" : ""}`}>
          <aside className="filter-panel">
            <div className="filter-heading">
              <strong>Filter the edit</strong>
              <button onClick={() => setFilterOpen(false)} aria-label="Close filters"><X size={17}/></button>
            </div>
            <small>Category</small>
            <button className={!category ? "filter-option selected" : "filter-option"} onClick={() => setCategory("")}>All products <span>{catalogProducts.length}</span></button>
            {storeCategories.map((name) => (
              <button key={name} className={category === name ? "filter-option selected" : "filter-option"} onClick={() => setCategory(name)}>
                {name}<span>{countForCategory(name)}</span>
              </button>
            ))}
            <div className="filter-rule"/>
            <small>Availability</small>
            <p className="filter-note">Every item shown is currently available for islandwide delivery.</p>
          </aside>
          <div className="shop-results">
            {visible.length
              ? <div className="product-grid">{visible.map((product) => <ProductCard key={product.id} product={product}/>)}</div>
              : <EmptyState icon={Search} title="No products found" copy="Try another search or browse the full catalogue."/>}
          </div>
        </div>
      </div>
    </section>
  </Layout>;
}

function ProductPage() {
  const [, params] = useRoute("/product/:id");
  const { products: catalogProducts, addToCart, wishlist, toggleWishlist } = useStore();
  const product = catalogProducts.find((item) => item.id === Number(params?.id)) || catalogProducts[0];
  const [qty, setQty] = useState(1);
  const [colorSelection, setColorSelection] = useState({ productId: null, color: "" });
  const [purchaseBarVisible, setPurchaseBarVisible] = useState(true);
  const saved = wishlist.some((item) => item.id === product.id);
  const availableStock = Math.min(20, Number.isFinite(Number(product.stock)) ? Number(product.stock) : 999);
  const selectedColor = colorSelection.productId === product.id && product.colors?.includes(colorSelection.color)
    ? colorSelection.color
    : product.colors?.[0] || "";

  useEffect(() => {
    const footer = document.querySelector(".site-footer");
    if (!footer) return;

    const observer = new IntersectionObserver(([entry]) => {
      setPurchaseBarVisible(!entry.isIntersecting);
    });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  return <>
    <Layout>
      <section className="detail-section product-detail-page">
        <div className="container detail-grid">
          <div className="gallery">
            <div className="gallery-main">
              <img src={product.image} alt={product.name}/>
              {product.badge && <span className="detail-image-badge">{product.badge}</span>}
              <button
                type="button"
                className={`icon-button detail-image-heart ${saved ? "saved" : ""}`}
                onClick={() => toggleWishlist(product)}
                aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
              >
                <Heart size={20} fill={saved ? "currentColor" : "none"}/>
              </button>
            </div>
            <div className="detail-points">
              <span><ShieldCheck size={16}/> Secure checkout</span>
              <span><Truck size={16}/> Islandwide delivery</span>
              <span><Check size={16}/> Quality promise</span>
            </div>
          </div>
          <div className="detail-copy">
            <small className="eyebrow">{product.category} / {String(product.id).padStart(3, "0")}</small>
            <h1>{product.name}</h1>
            <div className="detail-rating">
              <span aria-label={`${product.rating} out of 5 stars`}>★★★★★</span>
              <strong>{product.rating}</strong>
              <a href="#product-specifications">({product.reviews} reviews)</a>
            </div>
            <div className="detail-price">
              <strong>{formatPrice(product.price)}</strong>
              {product.oldPrice > product.price && <>
                <del>{formatPrice(product.oldPrice)}</del>
                <span>{Math.round((1 - product.price / product.oldPrice) * 100)}% off</span>
              </>}
            </div>
            <p className="detail-description">{product.description}</p>
            {product.colors?.length > 0 && <div className="variant-block">
              <small>Color · {selectedColor}</small>
              <div className="swatches">
                {product.colors.map((color) => (
                  <button
                    type="button"
                    className={`swatch ${selectedColor === color ? "selected" : ""}`}
                    key={color}
                    style={{ "--swatch": getSwatchColor(color) }}
                    aria-label={`Choose ${color} color`}
                    aria-pressed={selectedColor === color}
                    onClick={() => setColorSelection({ productId: product.id, color })}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>}
            <div className="detail-quantity-row">
              <span>Quantity</span>
              <div className="quantity" aria-label="Choose quantity">
                <button type="button" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={15}/></button>
                <span aria-live="polite">{qty}</span>
                <button type="button" aria-label="Increase quantity" onClick={() => setQty(Math.min(availableStock, qty + 1))}><Plus size={15}/></button>
              </div>
            </div>
            <div className="buy-row">
              <button className="button button-orange buy-button" onClick={() => addToCart(product, qty, selectedColor)}>Add to cart <ShoppingBag size={17}/></button>
            </div>
            <div className="stock-line"><span className="signal-dot"></span> In stock · ships across Sri Lanka</div>
          </div>
        </div>
      </section>
      <section className="detail-lower">
        <div className="container detail-lower-grid">
          <div>
            <small className="eyebrow">Product notes</small>
            <h2>Made to live with you.</h2>
            <p>{product.description} NEXORA selects accessories that earn their place in a pocket, a bag, or a desk setup. If it doesn’t make the day easier, it doesn’t make the edit.</p>
          </div>
          <div id="product-specifications">
            <small className="eyebrow">Specifications</small>
            {product.specs.map((spec) => <div className="spec-row" key={spec}><span>{spec}</span><Check size={16}/></div>)}
            <div className="spec-row"><span>Delivery</span><strong>Islandwide</strong></div>
            <div className="spec-row"><span>Payment</span><strong>Cash on delivery</strong></div>
          </div>
        </div>
      </section>
    </Layout>
    <div className={`mobile-product-bar ${purchaseBarVisible ? "" : "is-hidden"}`} aria-hidden={!purchaseBarVisible}>
      <div><small>{qty} {qty === 1 ? "item" : "items"}</small><strong>{formatPrice(product.price * qty)}</strong></div>
      <button className="button button-orange" tabIndex={purchaseBarVisible ? 0 : -1} onClick={() => addToCart(product, qty, selectedColor)}>Add to bag <ShoppingBag size={17}/></button>
    </div>
  </>;
}

function Cart() { const { cart, totals, updateQuantity, removeFromCart, clearCart } = useStore(); if (!cart.length) return <Layout><div className="container"><EmptyState title="Your cart is empty" copy="Start shopping and discover your latest everyday upgrade."/></div></Layout>; return <Layout><section className="page-head compact-head"><div className="container page-head-inner"><div><small className="eyebrow">Your selection</small><h1>Ready when you are.</h1></div><p>{cart.reduce((s, i) => s + i.quantity, 0)} items in your bag.</p></div></section><section className="cart-section"><div className="container cart-grid"><div className="cart-list"><div className="cart-list-head"><span>Item</span><span>Total</span></div>{cart.map((item) => { const lineKey = `${item.id}::${item.color || ""}`; return <div className="cart-item" key={lineKey}><img src={item.image} alt=""/><div><small>{item.category}</small><Link href={`/product/${item.id}`}><strong>{item.name}</strong></Link>{item.color && <small className="cart-item-color">Color: {item.color}</small>}<button className="remove-link" onClick={() => removeFromCart(lineKey)}>Remove</button></div><div className="cart-qty"><button aria-label={`Decrease ${item.name} quantity`} onClick={() => updateQuantity(lineKey, item.quantity - 1)}><Minus size={14}/></button><span>{item.quantity}</span><button aria-label={`Increase ${item.name} quantity`} onClick={() => updateQuantity(lineKey, item.quantity + 1)}><Plus size={14}/></button></div><strong>{formatPrice(item.price * item.quantity)}</strong></div>; })}<button className="clear-link" onClick={clearCart}>Clear cart</button></div><OrderSummary totals={totals}/></div></section></Layout>; }
function Wishlist() { const { wishlist } = useStore(); if (!wishlist.length) return <Layout><div className="container"><EmptyState icon={Heart} title="Your wishlist is empty" copy="No saved products yet. Keep the good stuff close." /></div></Layout>; return <Layout><section className="page-head compact-head"><div className="container page-head-inner"><div><small className="eyebrow">Saved for later</small><h1>Your considered picks.</h1></div><p>{wishlist.length} saved items.</p></div></section><section className="section-block"><div className="container"><div className="product-grid">{wishlist.map((p) => <ProductCard key={p.id} product={p} />)}</div></div></section></Layout>; }
function OrderSummary({ totals, checkout = false, onCheckout, paymentMethod = "cod" }) {
  const paymentLabel = paymentMethod === "bank"
    ? "Bank Transfer"
    : paymentMethod === "card"
      ? "Card via PayHere"
      : "Cash on Delivery";
  const checkoutLabel = paymentMethod === "card" ? "Continue to PayHere" : "Place order via WhatsApp";
  return <aside className="order-summary"><small className="eyebrow">Summary</small><h2>Order total</h2><div><span>Subtotal</span><strong>{formatPrice(totals.subtotal)}</strong></div><div><span>Delivery</span><strong>{formatPrice(totals.delivery)}</strong></div>{checkout && <div className="summary-payment"><span>Payment</span><strong>{paymentLabel}</strong></div>}<div className="summary-total"><span>Total</span><strong>{formatPrice(totals.total)}</strong></div>{checkout ? <button className="button button-orange full-button" onClick={onCheckout}>{checkoutLabel} <ArrowUpRight size={17}/></button> : <Link className="button button-orange full-button" href="/checkout">Continue to checkout <ArrowUpRight size={17}/></Link>}<small className="summary-note">Secure checkout · {paymentLabel.toLowerCase()} · islandwide delivery</small></aside>;
}

function submitPayHereCheckout(checkout) {
  if (!checkout?.actionUrl || !checkout?.fields) throw new Error("PayHere checkout details are missing. Please try again.");
  const gatewayForm = document.createElement("form");
  gatewayForm.method = "post";
  gatewayForm.action = checkout.actionUrl;
  for (const [name, value] of Object.entries(checkout.fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = value;
    gatewayForm.appendChild(input);
  }
  document.body.appendChild(gatewayForm);
  gatewayForm.submit();
}

const courierOptions = [
  { id: "sl_post", name: "SL Post", fee: 350, description: "Cash on delivery available" },
  { id: "domex", name: "DOMEX", fee: 425, description: "Cash on delivery available" },
];

function Checkout() {
  const { cart, totals, createOrder, persistence } = useStore();
  const [, navigate] = useLocation();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", address: "", city: "", district: "Colombo", postal: "", notes: "", paymentMethod: "cod", shippingProvider: "sl_post", paymentSlipName: "" });
  const [paymentSlip, setPaymentSlip] = useState(null);
  const [error, setError] = useState("");
  const deliveryFee = form.paymentMethod === "cod" && form.shippingProvider === "domex" ? 425 : 350;
  const checkoutTotals = { ...totals, delivery: cart.length ? deliveryFee : 0, total: totals.subtotal + (cart.length ? deliveryFee : 0) };
  if (!cart.length) return <Layout><div className="container"><EmptyState title="Your cart is empty" copy="Add a product before checking out." /></div></Layout>;
  const update = (e) => setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
  const handleSlip = (file) => { setPaymentSlip(file); setForm((current) => ({ ...current, paymentSlipName: file?.name || "" })); };
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.fullName || !form.email || !form.phone || !form.address || !form.city) { setError("Please fill in the required delivery details."); return; }
    if (form.paymentMethod === "bank" && !paymentSlip) { setError("Please add your payment slip or choose another payment method."); return; }
    try {
      const order = await createOrder(form, paymentSlip);
      const paymentLabel = form.paymentMethod === "bank" ? "Bank Transfer" : form.paymentMethod === "card" ? "Card via PayHere" : "Cash on Delivery";
      const courier = courierOptions.find((option) => option.id === form.shippingProvider);
      const deliveryLabel = form.paymentMethod === "cod" && courier ? `${courier.name} (COD)` : "Standard delivery";
      const lines = ["NEXORA ORDER", "", `Order: ${order.id}`, `Customer: ${form.fullName}`, `Phone: ${form.phone}`, `Email: ${form.email}`, "", "Delivery Address:", `${form.address},`, `${form.city}, ${form.district}${form.postal ? ` ${form.postal}` : ""}`, "", "Order Items:", ...cart.map((item) => `${item.name}${item.color ? ` — Color: ${item.color}` : ""} × ${item.quantity} — ${formatPrice(item.price * item.quantity)}`), "", `Subtotal: ${formatPrice(totals.subtotal)}`, `Delivery: ${deliveryLabel} — ${formatPrice(order.shipping)}`, `TOTAL: ${formatPrice(order.total)}`, "", `Payment Method: ${paymentLabel}`, `Payment Slip: ${form.paymentMethod === "bank" ? "Uploaded for review" : "Not applicable"}`, "", "Additional Notes:", form.notes || "—", "", "Please confirm my order.", "Thank you."].join("\n");
      localStorage.setItem("nexora-last-order", JSON.stringify({ order, form, message: lines }));
      if (form.paymentMethod === "card") {
        submitPayHereCheckout(order.payhere);
        return;
      }
      navigate(`/order-confirmation?order=${order.id}`);
    } catch (submissionError) {
      setError(submissionError?.message || "We could not save your order. Please try again.");
    }
  };
  return (
    <Layout>
      <section className="page-head compact-head">
        <div className="container page-head-inner">
          <div><small className="eyebrow">Checkout / secure ordering</small><h1>Let’s get it to you.</h1></div>
          <p>Delivery across Sri Lanka.</p>
        </div>
      </section>
      <section className="checkout-section">
        <div className="container checkout-grid">
          <form className="checkout-form" onSubmit={submit}>
            <div className="form-section">
              <small className="eyebrow">01 / Delivery details</small>
              <div className="form-grid">
                <Field label="Full name *" name="fullName" value={form.fullName} onChange={update}/>
                <Field label="Email *" name="email" type="email" value={form.email} onChange={update}/>
                <Field label="Phone *" name="phone" value={form.phone} onChange={update} placeholder="077 123 4567"/>
                <Field label="City *" name="city" value={form.city} onChange={update}/>
                <Field label="Address *" name="address" value={form.address} onChange={update} wide/>
                <label className="form-field">
                  <span>District</span>
                  <select name="district" value={form.district} onChange={update}>{districts.map((district) => <option key={district}>{district}</option>)}</select>
                </label>
                <Field label="Postal code" name="postal" value={form.postal} onChange={update}/>
                <Field label="Additional notes" name="notes" value={form.notes} onChange={update} wide placeholder="Please call before delivery..."/>
              </div>
            </div>
            <div className="form-section payment-block">
              <div className="payment-section-heading">
                <div><small className="eyebrow">02 / Payment method</small><h2>Choose how you’ll pay</h2></div>
                <span className="payment-secure">Secure checkout</span>
              </div>
              <PaymentMethods
                value={form.paymentMethod}
                onChange={(paymentMethod) => {
                  setError("");
                  setForm((current) => ({ ...current, paymentMethod }));
                }}
              />
              {form.paymentMethod === "cod" && (
                <div className="shipping-method-block">
                  <div><small className="eyebrow">03 / Delivery service</small><h3>Choose your courier</h3></div>
                  <div className="shipping-method-grid" role="group" aria-label="Cash on delivery courier">
                    {courierOptions.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        className={`shipping-method-card ${form.shippingProvider === option.id ? "selected" : ""}`}
                        aria-pressed={form.shippingProvider === option.id}
                        onClick={() => setForm((current) => ({ ...current, shippingProvider: option.id }))}
                      >
                        <span className="shipping-method-icon"><Truck size={19}/></span>
                        <span className="shipping-method-copy"><strong>{option.name}</strong><small>{option.description}</small></span>
                        <strong className="shipping-method-fee">Rs. {option.fee}</strong>
                      </button>
                    ))}
                  </div>
                  <div className="cod-note">
                    <strong>Cash on Delivery</strong>
                    <span>Pay the order total when your courier delivers it. Delivery charge is included in the total.</span>
                  </div>
                </div>
              )}
              {form.paymentMethod === "bank" && <div className="payment-followup"><BankDetails/><PaymentSlip file={paymentSlip} onChange={handleSlip}/></div>}
              {form.paymentMethod === "card" && (
                <div className="payment-followup">
                  <div className="cod-note">
                    <strong>Secure card payment with PayHere</strong>
                    <span>You’ll be redirected to PayHere to pay. NEXORA does not collect or store your card details.</span>
                  </div>
                </div>
              )}
              {error && <p className="form-error">{error}</p>}
            </div>
            <button disabled={persistence.savingOrder} className="button button-orange full-button mobile-submit">
              {persistence.savingOrder ? "Saving order…" : form.paymentMethod === "card" ? "Continue to PayHere" : "Place order via WhatsApp"} <ArrowUpRight size={17}/>
            </button>
          </form>
          <OrderSummary
            totals={checkoutTotals}
            paymentMethod={form.paymentMethod}
            checkout
            onCheckout={() => document.querySelector(".checkout-form").requestSubmit()}
          />
        </div>
      </section>
    </Layout>
  );
}
function Field({ label, name, type = "text", value, onChange, placeholder, wide = false }) { return <label className={`form-field ${wide ? "wide" : ""}`}><span>{label}</span>{name === "message" ? <textarea name={name} value={value} onChange={onChange} placeholder={placeholder} rows={4}/> : <input name={name} type={type} value={value} onChange={onChange} placeholder={placeholder}/>}</label>; }
function Auth({ register = false }) {
  const { login, register: createAccount } = useStore();
  const [, navigate] = useLocation();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (register) {
      if (!form.fullName || !form.email || !form.phone || !form.password) return setError("Please complete all required fields.");
      if (form.password !== form.confirm) return setError("Passwords do not match.");
      createAccount(form);
      navigate("/account");
      return;
    }

    if (!form.email.trim() || !form.password) return setError("Enter your email and password.");

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/local-admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email: form.email, password: form.password }),
      });

      if (response.status === 204) {
        const result = login(form.email, form.password);
        if (!result.ok) setError(result.error);
        else navigate("/account");
        return;
      }

      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      window.location.assign("/admin");
    } catch (signInError) {
      setError(signInError instanceof Error ? signInError.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return <Layout><section className="auth-section"><div className="auth-aside"><small className="eyebrow">NEXORA / member access</small><h1>{register ? "Make room for better gear." : "Good gear, close at hand."}</h1><p>Save your picks, check your orders, and make your next setup easier.</p></div><div className="auth-card"><div className="auth-logo"><BrandLogo className="auth-logo-image" compact /></div><small className="eyebrow">{register ? "Create account" : "Sign in"}</small><h2>{register ? "Start your NEXORA account." : "Welcome back."}</h2><form onSubmit={submit}>{register && <Field label="Full name" name="fullName" value={form.fullName} onChange={update}/>}<Field label="Email" name="email" type="email" value={form.email} onChange={update}/>{register && <Field label="Phone number" name="phone" value={form.phone} onChange={update}/>}<Field label="Password" name="password" type="password" value={form.password} onChange={update}/>{register && <Field label="Confirm password" name="confirm" type="password" value={form.confirm} onChange={update}/>} {error && <p className="form-error" role="alert">{error}</p>}<button className="button button-orange full-button" disabled={submitting}>{register ? "Create account" : submitting ? "Signing in..." : "Sign in"} <ArrowUpRight size={17}/></button></form><p className="auth-switch">{register ? "Already have an account? " : "New to NEXORA? "}<Link href={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link></p></div></section></Layout>;
}

function Account() {
  const { user, logout, orders, wishlist } = useStore();
  const signOut = async () => {
    if (await logout()) window.location.replace("/");
  };
  if (!user) return <Auth />;

  return <Layout>
    <section className="page-head compact-head">
      <div className="container page-head-inner">
        <div>
          <small className="eyebrow">NEXORA / account</small>
          <h1>Hi, {user.fullName}.</h1>
        </div>
        <button className="text-link" onClick={signOut}>Sign out <ArrowUpRight size={16}/></button>
      </div>
    </section>
    <section className="account-section">
      <div className="container account-grid">
        <aside className="account-nav">
          <div className="account-avatar">{user.fullName.slice(0, 1).toUpperCase()}</div>
          <strong>{user.fullName}</strong>
          <small>{user.email}</small>
          <Link className="active" href="/account">Overview</Link>
          <Link href="/account/orders">Orders <span>{orders.length}</span></Link>
          <Link href="/wishlist">Wishlist <span>{wishlist.length}</span></Link>
        </aside>
        <div className="account-content">
          <div className="account-welcome">
            <small className="eyebrow">Your dashboard</small>
            <h2>Everything in one place.</h2>
            <p>Keep track of your latest orders and saved essentials.</p>
          </div>
          <div className="account-cards">
            <div><small>Orders</small><strong>{orders.length}</strong><span>View your order history →</span></div>
            <div><small>Wishlist</small><strong>{wishlist.length}</strong><span>Saved for later →</span></div>
          </div>
          <div className="orders-preview">
            <div className="section-intro">
              <div><small className="eyebrow">Recent orders</small><h2>Latest activity.</h2></div>
              <Link href="/account/orders" className="text-link">View all <ArrowUpRight size={16}/></Link>
            </div>
            {orders.length
              ? orders.slice(0, 3).map((order) => <div className="order-row" key={order.id}><strong>{order.id}</strong><span>{order.date}</span><span>{formatPrice(order.total)}</span><b>{order.status}</b></div>)
              : <p className="muted-copy">Your first order will appear here.</p>}
          </div>
        </div>
      </div>
    </section>
  </Layout>;
}
function Orders() { const { user, orders } = useStore(); if (!user) return <Auth/>; return <Layout><section className="page-head compact-head"><div className="container page-head-inner"><div><small className="eyebrow">Account / orders</small><h1>Your order history.</h1></div></div></section><section className="account-section"><div className="container"><div className="orders-table">{orders.length ? orders.map((o) => <div className="order-row" key={o.id}><strong>{o.id}</strong><span>{o.date}</span><span>{o.items.length} items</span><span>{formatPrice(o.total)}</span><b>{o.status}</b></div>) : <EmptyState title="No orders yet" copy="Your confirmed orders will appear here."/>}</div></div></section></Layout>; }

function Confirmation() {
  const last = JSON.parse(localStorage.getItem("nexora-last-order") || "null");
  const isCardPayment = last?.form?.paymentMethod === "card";
  const paymentStatusQuery = trpc.orders.paymentStatus.useQuery(
    { orderNumber: last?.order?.id || "", uploadToken: last?.order?.uploadToken || "" },
    {
      enabled: Boolean(isCardPayment && last?.order?.uploadToken),
      refetchInterval: (query) => query.state.data?.paymentStatus === "pending" ? 3000 : false,
    },
  );
  const paymentStatus = paymentStatusQuery.data?.paymentStatus || last?.order?.paymentStatus || "pending";
  const cancelled = new URLSearchParams(window.location.search).get("payment") === "cancelled";
  const paymentFailed = isCardPayment && (paymentStatus === "rejected" || cancelled);
  const paymentConfirmed = isCardPayment && paymentStatus === "paid";
  const message = last?.message || "NEXORA order details";
  const title = isCardPayment
    ? paymentConfirmed ? "Card payment confirmed." : paymentFailed ? "Card payment wasn’t completed." : "Confirming your card payment."
    : "Your order is prepared.";
  const copy = isCardPayment
    ? paymentConfirmed
      ? "PayHere confirmed your payment. Your order is now ready for processing."
      : paymentFailed
        ? "Your order is saved, but payment did not complete. You can try the secure PayHere checkout again."
        : "We’re waiting for PayHere to confirm your payment. This page will update when the notification arrives."
    : "Everything is set. Continue to WhatsApp to confirm your NEXORA delivery.";
  return <Layout><section className="confirmation"><div className="confirmation-card"><div className="confirmation-check"><Check size={28}/></div><small className="eyebrow">{isCardPayment ? paymentConfirmed ? "Payment confirmed" : paymentFailed ? "Payment not completed" : "Payment status" : "Order ready"}</small><h1>{title}</h1><p>{copy}</p>{paymentStatusQuery.error && isCardPayment && <p className="form-error">We couldn’t refresh the payment status. Contact NEXORA with your order number.</p>}{last?.order && <div className="confirmation-total"><span>{last.order.id} · total</span><strong>{formatPrice(last.order.total)}</strong></div>}{isCardPayment ? paymentFailed && last?.order?.payhere && <button className="button button-orange full-button" onClick={() => submitPayHereCheckout(last.order.payhere)}>Try card payment again <ArrowUpRight size={17}/></button> : <a className="button button-orange full-button" href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Continue to WhatsApp <ArrowUpRight size={17}/></a>}<Link className="text-link center-link" href="/shop">Continue shopping <ArrowUpRight size={16}/></Link></div></section></Layout>;
}

function InfoPage({ type }) {
  const content = {
    about: {
      eyebrow: "NEXORA / our story",
      title: "Accessories that earn their place.",
      body: "NEXORA started with a simple observation: the things we carry every day should feel as considered as the devices they protect. We curate phone accessories with a focus on useful design, dependable materials, and a finish that feels good to live with.",
      blocks: [
        ["Quality over noise", "A smaller edit of better basics, chosen for real daily use."],
        ["Built for Sri Lanka", "Islandwide delivery and cash on delivery keep good gear within reach."],
        ["Keep it moving", "From the morning commute to the last call of the day, NEXORA is made to keep up."],
      ],
    },
    contact: {
      eyebrow: "NEXORA / contact",
      title: "A real person is one message away.",
      body: "Have a question about fit, compatibility, or delivery? Send us a note and we’ll help you choose the right setup.",
      blocks: [],
    },
  }[type];
  const contactMethods = [
    { title: "WhatsApp", detail: "071 169 7666", action: "Chat with us", href: "https://wa.me/94711697666", icon: MessageCircle },
    { title: "Email", detail: "hello@nexora.lk", action: "Send an email", href: "mailto:hello@nexora.lk", icon: Mail },
    { title: "Hours", detail: "Mon–Sat / 9am–6pm", action: "Customer support", icon: Clock3 },
  ];

  return <Layout>
    <section className={`info-hero ${type === "contact" ? "contact-hero" : "about-hero"}`}>
      <div className="container info-grid">
        <div>
          <small className="eyebrow">{content.eyebrow}</small>
          <h1>{content.title}</h1>
        </div>
        <div>
          <p>{content.body}</p>
          {type === "contact" && <a className="button button-orange" href="https://wa.me/94711697666" target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowUpRight size={17}/></a>}
          {type === "about" && <Link className="button about-hero-button" href="/shop">Explore the collection <ArrowUpRight size={17}/></Link>}
        </div>
      </div>
    </section>
    {type === "about" && <>
      <section className="info-blocks about-values">
        <div className="container">
          <div className="about-values-heading">
            <small className="eyebrow">NEXORA / what matters</small>
            <h2>Good gear, chosen with purpose.</h2>
          </div>
          <div className="info-block-grid">
            {content.blocks.map(([title, copy], index) => <article className="about-value-card" key={title}><span>0{index + 1}</span><h3>{title}</h3><p>{copy}</p></article>)}
          </div>
        </div>
      </section>
      <Newsletter/>
    </>}
    {type === "contact" && <>
      <section className="contact-methods">
        <div className="container contact-method-grid">
          {contactMethods.map(({ title, detail, action, href, icon: Icon }) => {
            const content = <><span className="contact-method-icon"><Icon size={19}/></span><span className="contact-method-copy"><small>{action}</small><strong>{title}</strong><span>{detail}</span></span>{href && <ArrowUpRight className="contact-method-arrow" size={18}/>}</>;
            return href
              ? <a className="contact-method-card" href={href} key={title} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined}>{content}</a>
              : <article className="contact-method-card" key={title}>{content}</article>;
          })}
        </div>
      </section>
      <section className="contact-form-section">
        <div className="container contact-form-grid">
          <div className="contact-form-intro">
            <small className="eyebrow">Send a note / 01</small>
            <h2>What can we help with?</h2>
            <p>Product fit, compatibility, delivery — tell us what you need help with.</p>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); event.currentTarget.reset(); }}>
            <Field label="Your name" name="name" placeholder="Enter your name"/>
            <Field label="Your email" name="email" type="email" placeholder="you@example.com"/>
            <Field label="Message" name="message" placeholder="How can we help?" wide/>
            <button className="button button-dark">Send message <ArrowUpRight size={17}/></button>
          </form>
        </div>
      </section>
      <PaymentInformation/>
      <section className="contact-social-section">
        <div className="container contact-social-inner">
          <div><small className="eyebrow">Follow NEXORA</small><h2>Stay close to the edit.</h2></div>
          <SocialLinks/>
        </div>
      </section>
    </>}
  </Layout>;
}

function ScrollToTop() {
  const [location] = useLocation();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location]);

  return null;
}

function App() { return <StoreProvider><ScrollToTop/><Toaster position="bottom-right"/><Switch><Route path="/" component={Home}/><Route path="/shop"><Shop/></Route><Route path="/new-arrivals"><Shop mode="new"/></Route><Route path="/offers"><Shop mode="offers"/></Route><Route path="/product/:id"><ProductPage/></Route><Route path="/cart"><Cart/></Route><Route path="/wishlist"><Wishlist/></Route><Route path="/checkout"><Checkout/></Route><Route path="/login"><Auth/></Route><Route path="/register"><Auth register/></Route><Route path="/account/orders"><Orders/></Route><Route path="/account"><Account/></Route><Route path="/order-confirmation"><Confirmation/></Route><Route path="/about"><InfoPage type="about"/></Route><Route path="/contact"><InfoPage type="contact"/></Route><Route path="/admin"><Admin/></Route><Route><Shop/></Route></Switch></StoreProvider>; }
export default App;
