import { Link, useLocation } from "wouter";
import { Heart, Menu, Search, ShoppingBag, UserRound, X, ArrowUp, ArrowUpRight, Instagram, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useStore } from "@/contexts/StoreContext";
import { formatPrice } from "@/data/products";
import { paymentConfig } from "@/config/paymentConfig";
import { SocialLinks } from "@/components/PaymentSocial";

export function BrandLogo({ className = "", compact = false }) {
  return <span className={`brand-logo ${compact ? "brand-logo-compact" : ""} ${className}`.trim()}>
    <span className="brand-logo-symbol">e</span>
    <span className="brand-logo-name">NEXORA</span>
  </span>;
}

export function Header() {
  const [open, setOpen] = useState(false); const [search, setSearch] = useState(""); const [location, navigate] = useLocation();
  const { cart, wishlist } = useStore();
  const submit = (e) => {
    e.preventDefault();
    const query = search.trim();
    navigate(query ? `/shop?search=${encodeURIComponent(query)}` : "/shop");
    window.dispatchEvent(new Event("nexora:catalog-search"));
    setSearch("");
  };
  const links = [["Shop", "/shop"], ["New arrivals", "/new-arrivals"], ["Offers", "/offers"], ["About", "/about"], ["Contact", "/contact"]];
  return <>
    <header className="site-header"><div className="container header-inner">
      <button className="mobile-menu-btn icon-button" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X size={21}/> : <Menu size={21}/>}</button>
      <Link href="/" className="brand"><BrandLogo /></Link>
      <nav className="desktop-nav">{links.map(([label, href]) => <Link key={href} href={href} className={location === href ? "active" : ""}>{label}</Link>)}</nav>
      <form className="header-search" onSubmit={submit}>
        <button className="header-search-submit" type="submit" aria-label="Search products">
          <Search size={16}/>
        </button>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the catalogue" aria-label="Search products" enterKeyHint="search"/>
      </form>
      <div className="header-actions"><Link href="/account" className="icon-button account-icon" aria-label="Account"><UserRound size={19}/></Link><Link href="/wishlist" className="icon-button count-wrap" aria-label="Wishlist"><Heart size={19}/>{wishlist.length > 0 && <b>{wishlist.length}</b>}</Link><Link href="/cart" className="icon-button count-wrap" aria-label="Cart"><ShoppingBag size={19}/>{cart.length > 0 && <b>{cart.reduce((s, i) => s + i.quantity, 0)}</b>}</Link></div>
    </div>{open && <div className="mobile-nav">{links.concat([["Account", "/account"], ["Wishlist", "/wishlist"]]).map(([label, href]) => <Link onClick={() => setOpen(false)} key={href} href={href}>{label}<ArrowUpRight size={15}/></Link>)}</div>}</header>
  </>;
}

export function Footer() {
  return <footer className="site-footer">
    <div className="container footer-grid">
      <div className="footer-brand">
        <Link href="/" className="brand brand-light"><BrandLogo /></Link>
        <p>Phone accessories for the way you move. Curated in Sri Lanka, delivered islandwide.</p>
        <a className="footer-whatsapp" href={`https://wa.me/${paymentConfig.whatsappNumber}`} target="_blank" rel="noreferrer"><MessageCircle size={16}/> Chat on WhatsApp</a>
        <small className="footer-label footer-social-label">Follow NEXORA</small>
        <SocialLinks compact />
        <div className="footer-payment">
          <small className="footer-label">Bank transfer</small>
          <p>{paymentConfig.bankDetails[0].bankName} · {paymentConfig.bankDetails[0].accountNumber}</p>
          <p>{paymentConfig.bankDetails[1].bankName} · {paymentConfig.bankDetails[1].accountNumber}</p>
          <Link href="/contact" className="footer-payment-link">View payment details <ArrowUpRight size={14}/></Link>
        </div>
      </div>
      <div>
        <small className="footer-label">Explore</small>
        <Link href="/shop">Shop all</Link>
        <Link href="/new-arrivals">New arrivals</Link>
        <Link href="/offers">Offers</Link>
        <Link href="/about">Our story</Link>
      </div>
      <div>
        <small className="footer-label">Customer care</small>
        <Link href="/account">My account</Link>
        <Link href="/wishlist">Wishlist</Link>
        <Link href="/contact">Contact us</Link>
        <a href="mailto:hello@nexora.lk">hello@nexora.lk</a>
      </div>
      <div className="footer-news">
        <small className="footer-label">Signal notes</small>
        <p>New drops, useful offers, zero noise.</p>
        <form onSubmit={(e) => { e.preventDefault(); e.currentTarget.reset(); }}>
          <input aria-label="Email for newsletter" placeholder="Your email address" type="email" required/>
          <button aria-label="Subscribe"><ArrowUpRight size={17}/></button>
        </form>
      </div>
    </div>
    <div className="container footer-bottom">
      <span>© 2026 NEXORA. All Rights Reserved.</span>
      <span>Built for better everyday carry.</span>
    </div>
  </footer>;
}

function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let previousY = window.scrollY;
    const handleScroll = () => {
      const currentY = window.scrollY;
      setVisible(currentY > 300 && currentY < previousY);
      previousY = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return <button
    type="button"
    className={`back-to-top ${visible ? "visible" : ""}`}
    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    aria-label="Back to top"
    tabIndex={visible ? 0 : -1}
  >
    <ArrowUp size={20}/>
  </button>;
}

export function ProductCard({ product, compact = false }) { const { addToCart, wishlist, toggleWishlist } = useStore(); const saved = wishlist.some((item) => item.id === product.id); return <article className={`product-card ${compact ? "compact" : ""}`}><div className="product-image-wrap"><Link href={`/product/${product.id}`} className="product-image"><img src={product.image} alt={product.name} loading="lazy"/></Link>{product.badge && <span className={`product-badge ${product.badge === "New" ? "badge-new" : ""}`}>{product.badge}</span>}<button className={`wishlist-btn ${saved ? "saved" : ""}`} onClick={() => toggleWishlist(product)} aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}><Heart size={17} fill={saved ? "currentColor" : "none"}/></button></div><div className="product-meta"><small>{product.category} / {String(product.id).padStart(3, "0")}</small><Link href={`/product/${product.id}`} className="product-name">{product.name}</Link><div className="product-bottom"><div><strong>{formatPrice(product.price)}</strong>{product.oldPrice > product.price && <del>{formatPrice(product.oldPrice)}</del>}</div><button className="add-mini" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to cart`}><ShoppingBag size={17}/></button></div><div className="rating"><span>★★★★★</span> {product.rating} <em>({product.reviews})</em></div></div></article>; }

export function SectionIntro({ eyebrow, title, copy, action, href = "/shop" }) { return <div className="section-intro"><div><small className="eyebrow">{eyebrow}</small><h2>{title}</h2></div><div className="intro-side"><p>{copy}</p>{action && <Link href={href} className="text-link">{action}<ArrowUpRight size={16}/></Link>}</div></div>; }
export function Layout({ children }) { return <><div className="app-shell"><Header/><main>{children}</main><Footer/></div><BackToTopButton/></>; }
export function EmptyState({ icon: Icon = ShoppingBag, title, copy, action = "Shop now", href = "/shop" }) { return <div className="empty-state"><div className="empty-icon"><Icon size={25}/></div><h2>{title}</h2><p>{copy}</p><Link href={href} className="button button-dark">{action}<ArrowUpRight size={16}/></Link></div>; }
