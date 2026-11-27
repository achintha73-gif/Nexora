const artworkPalettes = [
  { surface: "#edf3e9", light: "#dce8d5", accent: "#6d8d62", dark: "#242a26" },
  { surface: "#f2eee8", light: "#e5dace", accent: "#b28b68", dark: "#292725" },
  { surface: "#eaf0f0", light: "#d5e2e0", accent: "#688c87", dark: "#22292a" },
  { surface: "#f0edf5", light: "#e1d9ed", accent: "#8a79a8", dark: "#27252b" },
  { surface: "#f4efe8", light: "#eadfcf", accent: "#b48a51", dark: "#282722" },
];

function createProductArtwork(category, index) {
  const palette = artworkPalettes[index % artworkPalettes.length];
  let product;

  if (category === "Cases") {
    product = `<rect x="216" y="106" width="208" height="418" rx="43" fill="${palette.dark}"/><rect x="231" y="121" width="178" height="388" rx="34" fill="${palette.accent}"/><rect x="247" y="138" width="104" height="110" rx="26" fill="${palette.dark}"/><circle cx="276" cy="169" r="13" fill="#cbd3c4"/><circle cx="319" cy="169" r="13" fill="#cbd3c4"/><circle cx="276" cy="212" r="13" fill="#cbd3c4"/><path d="M253 278h134" stroke="#fff" stroke-opacity=".22" stroke-width="2"/>`;
  } else if (category === "Chargers") {
    product = `<g transform="rotate(-9 320 320)"><rect x="224" y="177" width="192" height="260" rx="48" fill="${palette.dark}"/><rect x="253" y="206" width="134" height="168" rx="34" fill="${palette.accent}"/><rect x="291" y="377" width="58" height="22" rx="8" fill="#151917"/><path d="M274 177v-48m92 48v-48" stroke="#bdc4b8" stroke-width="16" stroke-linecap="round"/><circle cx="320" cy="293" r="29" fill="#fff" fill-opacity=".72"/></g>`;
  } else if (category === "Cables") {
    product = `<path d="M184 355c-46-40-35-137 31-156 74-21 118 46 90 102-23 45-107 53-112 119-5 60 81 92 147 51 35-22 60-57 71-91" fill="none" stroke="${palette.dark}" stroke-width="27" stroke-linecap="round"/><path d="M184 355c-46-40-35-137 31-156 74-21 118 46 90 102-23 45-107 53-112 119-5 60 81 92 147 51 35-22 60-57 71-91" fill="none" stroke="${palette.accent}" stroke-width="8" stroke-linecap="round"/><rect x="148" y="179" width="52" height="40" rx="10" transform="rotate(-22 148 179)" fill="${palette.dark}"/><rect x="386" y="368" width="72" height="37" rx="11" transform="rotate(22 386 368)" fill="${palette.dark}"/><rect x="420" y="379" width="21" height="15" rx="4" transform="rotate(22 420 379)" fill="#d9ded6"/>`;
  } else if (category === "Screen Protectors") {
    product = `<rect x="221" y="93" width="198" height="442" rx="38" fill="${palette.dark}"/><rect x="235" y="108" width="170" height="412" rx="29" fill="${palette.light}" fill-opacity=".72" stroke="#fff" stroke-width="8"/><path d="M256 139h122v335H256z" fill="#fff" fill-opacity=".3"/><path d="M280 166l92 190" stroke="#fff" stroke-opacity=".82" stroke-width="13" stroke-linecap="round"/><circle cx="320" cy="494" r="7" fill="#fff" fill-opacity=".8"/>`;
  } else if (category === "Power Banks") {
    product = `<g transform="rotate(-8 320 320)"><rect x="145" y="220" width="350" height="204" rx="58" fill="${palette.dark}"/><rect x="162" y="237" width="316" height="170" rx="48" fill="${palette.accent}"/><rect x="292" y="251" width="56" height="9" rx="4" fill="#fff" fill-opacity=".7"/><circle cx="320" cy="325" r="46" fill="${palette.dark}" fill-opacity=".26"/><path d="M303 326h34m-17-17v34" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>`;
  } else if (category === "Wireless Chargers") {
    product = `<ellipse cx="320" cy="416" rx="176" ry="48" fill="${palette.dark}" fill-opacity=".14"/><path d="M222 408V245c0-23 19-42 42-42h112c23 0 42 19 42 42v163" fill="${palette.dark}"/><rect x="241" y="220" width="158" height="196" rx="38" fill="${palette.accent}"/><rect x="257" y="238" width="126" height="160" rx="30" fill="${palette.light}"/><circle cx="320" cy="318" r="40" fill="none" stroke="#fff" stroke-width="8" stroke-opacity=".85"/><path d="M304 318h32m-16-16v32" stroke="${palette.accent}" stroke-width="7" stroke-linecap="round"/>`;
  } else if (category === "Earbuds") {
    product = `<rect x="180" y="306" width="280" height="174" rx="62" fill="${palette.dark}"/><rect x="197" y="322" width="246" height="140" rx="51" fill="${palette.accent}"/><path d="M249 214c0-34 25-59 58-59s58 25 58 59v84h-38v-71a20 20 0 0 0-40 0v71h-38z" fill="${palette.dark}"/><path d="M331 232c0-31 23-54 53-54s53 23 53 54v66h-36v-55a17 17 0 0 0-34 0v55h-36z" fill="${palette.dark}"/><rect x="286" y="385" width="68" height="8" rx="4" fill="#fff" fill-opacity=".78"/>`;
  } else if (category === "Car Accessories") {
    product = `<rect x="244" y="106" width="152" height="284" rx="32" fill="${palette.dark}"/><rect x="258" y="121" width="124" height="254" rx="23" fill="${palette.accent}"/><rect x="278" y="146" width="84" height="166" rx="14" fill="${palette.light}"/><path d="M319 389v49m-73 0h146m-73-1-38 70m38-70 38 70" fill="none" stroke="${palette.dark}" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else {
    product = `<rect x="239" y="90" width="162" height="308" rx="34" fill="${palette.dark}"/><rect x="253" y="106" width="134" height="277" rx="24" fill="${palette.light}"/><path d="M213 424h214l-35 42H248z" fill="${palette.dark}"/><path d="M268 423l48-85h26l32 85" fill="${palette.accent}"/><path d="M290 443h60" stroke="#fff" stroke-opacity=".8" stroke-width="8" stroke-linecap="round"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><defs><linearGradient id="surface" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${palette.surface}"/><stop offset="1" stop-color="${palette.light}"/></linearGradient><filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="20" stdDeviation="18" flood-color="#172016" flood-opacity=".18"/></filter></defs><rect width="640" height="640" fill="url(#surface)"/><circle cx="520" cy="120" r="92" fill="#fff" fill-opacity=".34"/><circle cx="104" cy="518" r="118" fill="#fff" fill-opacity=".24"/><path d="M0 470c122-54 207-29 316 21s201 54 324-18v167H0z" fill="#fff" fill-opacity=".24"/><g filter="url(#shadow)">${product}</g><text x="42" y="574" fill="${palette.dark}" fill-opacity=".65" font-family="Arial,sans-serif" font-size="16" font-weight="700" letter-spacing="3">NEXORA / EVERYDAY TECH</text><text x="42" y="608" fill="${palette.dark}" fill-opacity=".42" font-family="Arial,sans-serif" font-size="12" letter-spacing="2">${String(index + 1).padStart(2, "0")}  ·  CURATED ESSENTIALS</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const base = [
  ["Magnetic Shield Case", "Cases", 2490, 2990, "Matte black case with MagSafe-ready ring and military-grade corner protection.", "Best Seller"],
  ["Clear Impact Case", "Cases", 1890, 2290, "Crystal-clear shockproof case with raised camera and screen edges.", "Popular"],
  ["Soft Touch Silicone Case", "Cases", 2190, 2490, "A soft-touch finish, precise fit, and a comfortable everyday grip.", ""],
  ["Leather Folio Case", "Cases", 3290, 3990, "Slim folio protection with card storage and a refined leather texture.", "New"],
  ["Camera Guard Case", "Cases", 2290, 2590, "Slim protection with a raised camera island and reinforced frame.", ""],
  ["20W Fast Charger", "Chargers", 2990, 3490, "Compact USB-C Power Delivery charger for everyday fast charging.", "Best Seller"],
  ["33W Turbo Charger", "Chargers", 4490, 4990, "High-output fast charger for phones, earbuds, and small devices.", "Popular"],
  ["65W GaN Pro Charger", "Chargers", 7490, 8490, "Pocket-sized GaN power for laptops, tablets, and phones.", "New"],
  ["Dual Port Travel Charger", "Chargers", 3890, 4490, "Charge two devices at once with USB-C and USB-A outputs.", ""],
  ["USB-C Fast Cable", "Cables", 1490, 1790, "Durable 1.2m braided cable with reinforced connectors.", "Best Seller"],
  ["Lightning Fast Cable", "Cables", 1690, 1990, "Tangle-resistant cable for reliable everyday charging.", ""],
  ["Braided Type-C Cable", "Cables", 1290, 1590, "Flexible nylon-braided cable built for daily carry.", "Popular"],
  ["USB-C to USB-C 100W", "Cables", 2490, 2990, "High-wattage braided cable for modern fast-charge setups.", "New"],
  ["Tempered Glass Pro", "Screen Protectors", 1290, 1490, "9H tempered glass with edge-to-edge clarity and easy install.", "Best Seller"],
  ["Privacy Glass", "Screen Protectors", 1790, 2190, "Two-way privacy filter with smooth touch response.", ""],
  ["Camera Lens Protector", "Screen Protectors", 990, 1290, "Precision-fit lens protection with crystal clarity.", ""],
  ["10,000mAh Pocket Power", "Power Banks", 4990, 5490, "Slim high-density battery for dependable daily backup.", "Popular"],
  ["20,000mAh Travel Power", "Power Banks", 6990, 7990, "Long-haul capacity with dual-device charging.", "Best Seller"],
  ["Magnetic Mini Power Bank", "Power Banks", 5990, 6790, "A compact magnetic battery for cable-free top-ups.", "New"],
  ["Wireless Charging Pad", "Wireless Chargers", 3490, 3990, "Minimal 15W charging pad with anti-slip finish.", ""],
  ["Magnetic Charging Stand", "Wireless Chargers", 6490, 7490, "Portrait or landscape charging stand for your desk.", "Popular"],
  ["3-in-1 Travel Charger", "Wireless Chargers", 8990, 9990, "Charge phone, watch, and earbuds in one compact foldable dock.", "New"],
  ["TWS Air Buds", "Earbuds", 6490, 7490, "Pocket earbuds with clear calls and a comfortable fit.", "Best Seller"],
  ["Noise Cut Earbuds", "Earbuds", 8990, 9990, "Everyday active noise reduction with a warm, balanced sound.", "Popular"],
  ["Sport Bluetooth Earphones", "Earbuds", 4290, 4990, "Secure-fit wireless audio for walks, commutes, and workouts.", ""],
  ["Magnetic Car Mount", "Car Accessories", 2990, 3490, "Low-profile magnetic mount with one-hand docking.", "Best Seller"],
  ["Dashboard Phone Holder", "Car Accessories", 3490, 3990, "Adjustable dashboard mount with a secure silicone grip.", ""],
  ["Vent Clip Mount", "Car Accessories", 2490, 2990, "Compact vent-mounted holder for navigation and calls.", ""],
  ["Adjustable Desk Stand", "Phone Stands", 2290, 2690, "Weighted aluminium stand for calls, content, and charging.", "Popular"],
  ["Foldable Pocket Stand", "Phone Stands", 1590, 1990, "A slim fold-flat stand for desks and travel.", "New"],
  ["Creator Tripod Stand", "Phone Stands", 5490, 6490, "Flexible mini tripod for tabletop content and video calls.", ""],
].map(([name, category, price, oldPrice, description, badge], index) => ({
  id: index + 1,
  name,
  category,
  price,
  oldPrice,
  description,
  badge,
  rating: Number((4.6 + (index % 4) * 0.1).toFixed(1)),
  reviews: 18 + ((index * 17) % 86),
  stock: index % 9 === 0 ? 6 : 18 + (index % 14),
  image: createProductArtwork(category, index),
  colors: category === "Cases" ? ["Carbon", "Stone", "Signal"] : ["Carbon", "Paper"],
  specs: ["Premium materials", "1 year quality promise", "Islandwide delivery"],
}));

export const products = base;
export const categories = ["Cases", "Chargers", "Cables", "Screen Protectors", "Power Banks", "Wireless Chargers", "Earbuds", "Car Accessories", "Phone Stands"];
export const districts = ["Colombo", "Gampaha", "Kandy", "Kurunegala", "Galle", "Matara", "Jaffna", "Anuradhapura", "Badulla", "Ratnapura", "Kegalle", "Matale", "Puttalam", "Kalutara", "Hambantota", "Batticaloa", "Trincomalee", "Ampara", "Polonnaruwa", "Nuwara Eliya", "Monaragala", "Vavuniya", "Mannar", "Mullaitivu", "Kilinochchi"];
export const formatPrice = (value) => `Rs. ${value.toLocaleString("en-LK")}`;
