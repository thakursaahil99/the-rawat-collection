import type { RailGarment } from "@/components/ui/product-rail-gallery";

export const site = {
  name: "The Rawat Collection",
  short: "RAWAT",
  tagline: "Everyday clothes, made to last.",
  /** Who designed and built the site. Shown in the footer, on Spotlight and Runway, and in the page metadata. */
  creator: "Sahil Thakur",
  freeShippingOver: 2999,
  shippingFee: 149,
};

export type CategorySlug = "t-shirts" | "shirts" | "hoodies" | "knitwear" | "jackets" | "coats" | "jeans" | "dresses" | "kids" | "accessories";

/** Categories are managed in the admin, so a slug can be any string; the seed below uses these. */
export type Category = { slug: string; title: string; blurb: string; image: string; tone: string };

/** Starting catalogue. The live catalogue lives in data/store.json (see lib/db.ts) once the admin saves. */
export const categories: (Category & { slug: CategorySlug })[] = [
  { slug: "t-shirts", title: "T-Shirts", blurb: "Heavy cotton, clean cuts", image: "/products/tee-marl.png", tone: "#e4e8ec" },
  { slug: "shirts", title: "Shirts", blurb: "Camp collars and check overshirts", image: "/products/shirt-white.png", tone: "#e8e5dd" },
  { slug: "hoodies", title: "Hoodies & Sweats", blurb: "Soft fleece, roomy hoods", image: "/products/hoodie-white.png", tone: "#dde3df" },
  { slug: "knitwear", title: "Knitwear", blurb: "Chunky knits for cool days", image: "/products/knit-chunky.png", tone: "#ece5da" },
  { slug: "jackets", title: "Jackets", blurb: "Bombers and denim", image: "/products/jacket-bomber.png", tone: "#efe3d9" },
  { slug: "coats", title: "Coats & Blazers", blurb: "Tailoring and trench coats", image: "/products/coat-trench.png", tone: "#e7e2da" },
  { slug: "jeans", title: "Jeans", blurb: "Straight and relaxed denim", image: "/products/jeans-straight.png", tone: "#dfe4ea" },
  { slug: "dresses", title: "Dresses", blurb: "Easy linen for warm days", image: "/products/dress-linen.png", tone: "#e6e8e2" },
  { slug: "kids", title: "Kids", blurb: "Mini favourites, ages 2 to 12", image: "/products/knit-chunky.png", tone: "#f0e6dc" },
  { slug: "accessories", title: "Accessories", blurb: "Caps, beanies, bags and sneakers", image: "/products/backpack-woven.png", tone: "#ebe4dc" },
];

/** A colour of a product. `tint` dyes the white or light base photo by multiplying this colour over it. */
export type Colorway = { name: string; swatch: string; tint?: string };

export type Product = {
  slug: string;
  name: string;
  category: string;
  price: number;
  compareAt?: number;
  image: string;
  /** Percentage from the top where dyeing starts, so the hanger keeps its own colour. */
  tintFrom: number;
  colors: Colorway[];
  sizes: string[];
  description: string;
  details: string[];
  badge?: "New" | "Bestseller" | "Sale";
  rating: number;
  reviews: number;
  addedAt: number;
  /** Hidden products stay in the admin but are left out of the shop. */
  hidden?: boolean;
  /** Units in stock per size. Leave out to sell without tracking stock. */
  stock?: Record<string, number>;
};

const TOPS = ["XS", "S", "M", "L", "XL", "XXL"];
const WAISTS = ["28", "30", "32", "34", "36", "38"];
const ONE_SIZE = ["One size"];
const KIDS = ["2-3Y", "4-5Y", "6-7Y", "8-9Y", "10-12Y"];

export const products: Product[] = [
  {
    slug: "essential-tee", name: "Essential Tee", category: "t-shirts", price: 1299, image: "/products/tee-white.png", tintFrom: 11,
    colors: [{ name: "Off White", swatch: "#f4f2ee" }, { name: "Jet Black", swatch: "#2a2a2a", tint: "#2e2e2e" }, { name: "Navy", swatch: "#2f3d5c", tint: "#34446a" }, { name: "Sage", swatch: "#9db092", tint: "#a3b598" }, { name: "Clay", swatch: "#c2714f", tint: "#c97a58" }],
    sizes: TOPS, badge: "Bestseller", rating: 4.8, reviews: 412, addedAt: 3,
    description: "A heavyweight cotton tee with a clean crew neck. The one you will reach for every morning.",
    details: ["240 gsm combed cotton jersey", "Regular fit, true to size", "Ribbed crew neck that keeps its shape", "Machine wash cold"],
  },
  {
    slug: "oversized-studio-tee", name: "Oversized Studio Tee", category: "t-shirts", price: 1499, image: "/products/tee-studio.png", tintFrom: 0,
    colors: [{ name: "White", swatch: "#f6f6f6" }, { name: "Sand", swatch: "#d9c7a7", tint: "#dccaa9" }, { name: "Charcoal", swatch: "#4b4b4b", tint: "#545454" }, { name: "Sky", swatch: "#a8c3dc", tint: "#abc6df" }],
    sizes: TOPS, badge: "New", rating: 4.7, reviews: 96, addedAt: 11,
    description: "A roomy, dropped-shoulder tee in mid-weight cotton with a relaxed drape.",
    details: ["220 gsm cotton", "Oversized fit, size down for regular", "Dropped shoulders", "Pre-shrunk"],
  },
  {
    slug: "marl-blue-tee", name: "Marl Blue Tee", category: "t-shirts", price: 999, compareAt: 1499, image: "/products/tee-marl.png", tintFrom: 0,
    colors: [{ name: "Marl Blue", swatch: "#8fa6c2" }],
    sizes: TOPS, badge: "Sale", rating: 4.5, reviews: 58, addedAt: 1,
    description: "Soft slub jersey in a washed blue marl, finished with rolled sleeves.",
    details: ["Slub cotton jersey", "Regular fit", "Rolled sleeve hems", "Garment washed for softness"],
  },
  {
    slug: "cloud-hoodie", name: "Cloud Hoodie", category: "hoodies", price: 2799, image: "/products/hoodie-white.png", tintFrom: 8,
    colors: [{ name: "Cloud White", swatch: "#f3f3f3" }, { name: "Heather Grey", swatch: "#b9b9b9", tint: "#bcbcbc" }, { name: "Jet Black", swatch: "#2b2b2b", tint: "#303030" }],
    sizes: TOPS, badge: "Bestseller", rating: 4.9, reviews: 538, addedAt: 4,
    description: "Brushed fleece with a double-layer hood and a deep kangaroo pocket.",
    details: ["360 gsm brushed cotton fleece", "Double-layer hood with flat cords", "Kangaroo pocket", "Ribbed cuffs and hem"],
  },
  {
    slug: "varsity-hoodie", name: "Varsity Hoodie", category: "hoodies", price: 2999, image: "/products/hoodie-white.png", tintFrom: 8,
    colors: [{ name: "Forest", swatch: "#3e5a45", tint: "#456450" }, { name: "Burgundy", swatch: "#6d2c37", tint: "#7a3340" }, { name: "Royal", swatch: "#2d4a8a", tint: "#34539a" }, { name: "Mustard", swatch: "#c99a3b", tint: "#d1a345" }],
    sizes: TOPS, badge: "New", rating: 4.7, reviews: 121, addedAt: 12,
    description: "Our heavyweight hoodie in rich, collegiate colours made for layering.",
    details: ["400 gsm cotton fleece", "Relaxed fit", "Double-needle stitching", "Machine wash cold"],
  },
  {
    slug: "everyday-hoodie", name: "Everyday Hoodie", category: "hoodies", price: 1999, compareAt: 2799, image: "/products/hoodie-white.png", tintFrom: 8,
    colors: [{ name: "Sand", swatch: "#d6c3a5", tint: "#dac7a8" }, { name: "Lilac", swatch: "#b9a7c9", tint: "#bdaacd" }],
    sizes: TOPS, badge: "Sale", rating: 4.6, reviews: 203, addedAt: 2,
    description: "A mid-weight hoodie for every season, now in soft end-of-season shades.",
    details: ["320 gsm cotton fleece", "Regular fit", "Kangaroo pocket", "Ribbed cuffs"],
  },
  {
    slug: "chunky-rib-knit", name: "Chunky Rib Knit", category: "knitwear", price: 3499, image: "/products/knit-chunky.png", tintFrom: 15,
    colors: [{ name: "Oatmeal", swatch: "#cbb89b" }, { name: "Moss", swatch: "#7f8a5e", tint: "#a3ad80" }, { name: "Cocoa", swatch: "#7b5a46", tint: "#a2806a" }],
    sizes: ["S", "M", "L", "XL"], badge: "Bestseller", rating: 4.8, reviews: 187, addedAt: 6,
    description: "A cosy rib-knit jumper in a chunky gauge, cut roomy with turned-back cuffs.",
    details: ["Wool-cotton blend", "Relaxed fit", "Chunky rib stitch", "Hand wash or dry clean"],
  },
  {
    slug: "fisherman-knit", name: "Fisherman Knit", category: "knitwear", price: 3799, image: "/products/knit-chunky.png", tintFrom: 15,
    colors: [{ name: "Navy", swatch: "#3b4a6b", tint: "#5d6c8f" }, { name: "Charcoal", swatch: "#5a5a5a", tint: "#7c7c7c" }, { name: "Rust", swatch: "#b4643f", tint: "#d48a63" }],
    sizes: ["S", "M", "L", "XL"], badge: "New", rating: 4.6, reviews: 64, addedAt: 10,
    description: "A heritage-inspired knit in deep, weatherproof colours.",
    details: ["Lambswool blend", "Regular fit", "Rib trims", "Hand wash"],
  },
  {
    slug: "rust-bomber", name: "Rust Bomber Jacket", category: "jackets", price: 4499, image: "/products/jacket-bomber.png", tintFrom: 0,
    colors: [{ name: "Burnt Rust", swatch: "#b0674a" }],
    sizes: ["S", "M", "L", "XL"], badge: "Bestseller", rating: 4.7, reviews: 142, addedAt: 7,
    description: "A lightweight satin bomber in burnt rust with a sleeve zip pocket.",
    details: ["Water-resistant satin shell", "Ribbed collar, cuffs and hem", "Sleeve utility pocket", "Lined"],
  },
  {
    slug: "vintage-denim-jacket", name: "Vintage Denim Jacket", category: "jackets", price: 3999, image: "/products/jacket-denim.png", tintFrom: 0,
    colors: [{ name: "Light Wash", swatch: "#9fb6cf" }, { name: "Mid Wash", swatch: "#5f7fa8", tint: "#8aa4c8" }, { name: "Dark Wash", swatch: "#34486b", tint: "#5c769c" }],
    sizes: ["S", "M", "L", "XL"], rating: 4.6, reviews: 98, addedAt: 5,
    description: "Light-wash denim with a warm sherpa collar and classic chest pockets.",
    details: ["12 oz cotton denim", "Detachable-look sherpa collar", "Two button chest pockets", "Regular fit"],
  },
  {
    slug: "midnight-blazer", name: "Midnight Blazer", category: "coats", price: 6999, image: "/products/blazer-black.png", tintFrom: 0,
    colors: [{ name: "Midnight", swatch: "#1f1f22" }],
    sizes: ["36", "38", "40", "42", "44"], rating: 4.8, reviews: 76, addedAt: 8,
    description: "A sharp single-breasted blazer in wool-blend suiting for evenings out.",
    details: ["Wool-blend suiting", "Notch lapel", "Half lined", "Dry clean only"],
  },
  {
    slug: "belted-trench", name: "Belted Trench Coat", category: "coats", price: 7499, image: "/products/coat-trench.png", tintFrom: 4,
    colors: [{ name: "Camel", swatch: "#b8945f" }, { name: "Olive", swatch: "#6f7046", tint: "#a7a77a" }, { name: "Stone", swatch: "#a49a8a", tint: "#d4ccbd" }],
    sizes: ["XS", "S", "M", "L", "XL"], badge: "New", rating: 4.9, reviews: 51, addedAt: 13,
    description: "A relaxed trench with a tie belt and storm flaps, made for changeable weather.",
    details: ["Water-repellent cotton gabardine", "Tie belt", "Storm flaps", "Relaxed fit"],
  },
  {
    slug: "rose-box-tee", name: "Rose Box Tee", category: "t-shirts", price: 1399, image: "/products/tee-pink.png", tintFrom: 7,
    colors: [{ name: "Rose", swatch: "#d98b8b" }, { name: "Clay", swatch: "#b8573f", tint: "#d98a6a" }, { name: "Plum", swatch: "#6e2f45", tint: "#8a5a7a" }],
    sizes: TOPS, badge: "New", rating: 4.7, reviews: 34, addedAt: 14,
    description: "A boxy, dropped-shoulder tee in heavy cotton with an extra-long body.",
    details: ["260 gsm cotton jersey", "Boxy oversized fit", "Dropped shoulders", "Pre-shrunk"],
  },
  {
    slug: "camp-collar-shirt", name: "Camp Collar Shirt", category: "shirts", price: 2299, image: "/products/shirt-white.png", tintFrom: 12,
    colors: [{ name: "White", swatch: "#f2f1ee" }, { name: "Sky", swatch: "#a9c4de", tint: "#a9c4de" }, { name: "Sage", swatch: "#a9b99c", tint: "#a9b99c" }, { name: "Sand", swatch: "#d8c6a5", tint: "#d8c6a5" }, { name: "Black", swatch: "#2e2e2e", tint: "#3a3a3a" }],
    sizes: TOPS, badge: "New", rating: 4.8, reviews: 88, addedAt: 18,
    description: "A short-sleeve shirt with an open camp collar and a single chest pocket.",
    details: ["Crisp cotton poplin", "Relaxed fit", "Open camp collar", "Straight hem to wear untucked"],
  },
  {
    slug: "linen-resort-shirt", name: "Linen Resort Shirt", category: "shirts", price: 2599, compareAt: 3299, image: "/products/shirt-white.png", tintFrom: 12,
    colors: [{ name: "Natural", swatch: "#e8dcc4", tint: "#e8dcc4" }, { name: "Terracotta", swatch: "#c7826a", tint: "#c7826a" }, { name: "Olive", swatch: "#8f9670", tint: "#8f9670" }],
    sizes: TOPS, badge: "Sale", rating: 4.6, reviews: 57, addedAt: 9,
    description: "Breezy washed linen for hot afternoons, cut loose through the body.",
    details: ["100% washed linen", "Relaxed fit", "Coconut-shell buttons", "Machine wash cold"],
  },
  {
    slug: "check-overshirt", name: "Check Overshirt", category: "shirts", price: 3299, image: "/products/overshirt-check.png", tintFrom: 0,
    colors: [{ name: "Red Check", swatch: "#c53a3a" }],
    sizes: ["S", "M", "L", "XL"], badge: "New", rating: 4.8, reviews: 72, addedAt: 19,
    description: "A brushed wool-blend overshirt in a bold check, with two flap chest pockets.",
    details: ["Brushed wool-blend flannel", "Oversized fit", "Snap-button front and flap pockets", "Dry clean or hand wash"],
  },
  {
    slug: "straight-leg-jeans", name: "Straight Leg Jeans", category: "jeans", price: 3299, image: "/products/jeans-straight.png", tintFrom: 21,
    colors: [{ name: "Vintage Indigo", swatch: "#3d5a72" }, { name: "Raw Indigo", swatch: "#26355c", tint: "#6f86b8" }, { name: "Washed Black", swatch: "#2b2d30", tint: "#4a4a4a" }],
    sizes: WAISTS, badge: "Bestseller", rating: 4.8, reviews: 264, addedAt: 20,
    description: "Classic five-pocket jeans with a mid rise and a straight leg from hip to hem.",
    details: ["13 oz rigid cotton denim", "Mid rise, straight leg", "Button fly", "Wash inside out, cold"],
  },
  {
    slug: "relaxed-fit-jeans", name: "Relaxed Fit Jeans", category: "jeans", price: 2999, compareAt: 3699, image: "/products/jeans-straight.png", tintFrom: 21,
    colors: [{ name: "Deep Indigo", swatch: "#2c3a5e", tint: "#5c6f9e" }, { name: "Charcoal", swatch: "#3a3b3d", tint: "#6b6b6b" }],
    sizes: WAISTS, badge: "Sale", rating: 4.6, reviews: 119, addedAt: 15,
    description: "Roomier through the seat and thigh with a gentle taper, for all-day comfort.",
    details: ["12 oz comfort-stretch denim", "Relaxed fit, slight taper", "Zip fly", "Wash inside out, cold"],
  },
  {
    slug: "woven-backpack", name: "Woven Leather Backpack", category: "accessories", price: 4999, image: "/products/backpack-woven.png", tintFrom: 0,
    colors: [{ name: "Black", swatch: "#1f1f1f" }],
    sizes: ONE_SIZE, badge: "New", rating: 4.9, reviews: 41, addedAt: 21,
    description: "A drawstring backpack in hand-woven leather with a buckled flap and a top grab loop.",
    details: ["Woven vegan leather", "Drawstring opening under a flap", "Adjustable shoulder straps", "Fits a 13-inch laptop"],
  },
  {
    slug: "washed-cotton-cap", name: "Washed Cotton Cap", category: "accessories", price: 999, image: "/products/cap-washed.png", tintFrom: 0,
    colors: [{ name: "Burnt Orange", swatch: "#e0673f" }, { name: "Brick", swatch: "#9c4a3a", tint: "#b36b5c" }, { name: "Chocolate", swatch: "#5e3b2e", tint: "#7a5a4a" }],
    sizes: ONE_SIZE, badge: "Bestseller", rating: 4.7, reviews: 156, addedAt: 16,
    description: "A soft six-panel cap in garment-washed cotton, with a small embroidered coffee cup.",
    details: ["Garment-washed cotton twill", "Curved peak", "Adjustable strap with buckle", "Embroidered detail"],
  },
  {
    slug: "chunky-knit-beanie", name: "Chunky Knit Beanie", category: "accessories", price: 1199, image: "/products/beanie-knit.png", tintFrom: 15,
    colors: [{ name: "Heather Grey", swatch: "#8a8a8a" }, { name: "Mustard", swatch: "#c9962f", tint: "#e0b04a" }, { name: "Forest", swatch: "#4f7354", tint: "#6f9a72" }, { name: "Rust", swatch: "#b5603a", tint: "#d4805a" }, { name: "Navy", swatch: "#3d4f7a", tint: "#6a7ca8" }],
    sizes: ONE_SIZE, badge: "New", rating: 4.8, reviews: 63, addedAt: 22,
    description: "A hand-finished beanie in a chunky textured knit, with a hanging loop at the crown.",
    details: ["Wool-alpaca blend", "Chunky textured stitch", "Ribbed turn-up", "Hand wash cold"],
  },
  {
    slug: "everyday-runner", name: "Everyday Runner Sneakers", category: "accessories", price: 4499, image: "/products/sneakers-runner.png", tintFrom: 0,
    colors: [{ name: "Graphite", swatch: "#3a3d40" }],
    sizes: ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"], badge: "New", rating: 4.6, reviews: 92, addedAt: 17,
    description: "Lightweight mesh runners with a cushioned foam sole, made for long days on your feet.",
    details: ["Breathable knit mesh upper", "Cushioned foam midsole", "Grippy rubber outsole", "Wipe clean"],
  },
  {
    slug: "pique-polo", name: "Piqué Polo", category: "t-shirts", price: 1799, image: "/products/polo-white.png", tintFrom: 7,
    colors: [{ name: "White", swatch: "#f4f4f2" }, { name: "Navy", swatch: "#2f3d5c", tint: "#34446a" }, { name: "Bottle Green", swatch: "#2f5a44", tint: "#3f6b52" }, { name: "Burgundy", swatch: "#6d2c37", tint: "#7a3340" }, { name: "Sky", swatch: "#a9c4de", tint: "#a9c4de" }],
    sizes: TOPS, badge: "New", rating: 4.7, reviews: 77, addedAt: 25,
    description: "A classic two-button polo in breathable cotton piqué, finished with a ribbed collar and cuffs.",
    details: ["220 gsm cotton piqué", "Regular fit", "Two-button placket", "Ribbed collar and cuffs"],
  },
  {
    slug: "everyday-polo", name: "Everyday Polo", category: "t-shirts", price: 1299, compareAt: 1799, image: "/products/polo-white.png", tintFrom: 7,
    colors: [{ name: "Sand", swatch: "#d8c6a5", tint: "#d8c6a5" }, { name: "Charcoal", swatch: "#4b4b4b", tint: "#545454" }, { name: "Coral", swatch: "#e58c75", tint: "#e58c75" }],
    sizes: TOPS, badge: "Sale", rating: 4.5, reviews: 61, addedAt: 0,
    description: "Our piqué polo in end-of-season colours, soft enough for every day.",
    details: ["Cotton piqué", "Regular fit", "Two-button placket", "Machine wash cold"],
  },
  {
    slug: "brushed-crew-sweater", name: "Brushed Crew Sweater", category: "knitwear", price: 3299, image: "/products/knit-brown.png", tintFrom: 14,
    colors: [{ name: "Chestnut", swatch: "#7a4a33" }, { name: "Espresso", swatch: "#4a3128", tint: "#8a7468" }],
    sizes: ["S", "M", "L", "XL"], badge: "New", rating: 4.7, reviews: 48, addedAt: 26,
    description: "A soft, brushed knit with a relaxed body and long, slouchy sleeves.",
    details: ["Brushed wool-alpaca blend", "Relaxed fit", "Ribbed neck, cuffs and hem", "Hand wash cold"],
  },
  {
    slug: "nordic-yoke-cardigan", name: "Nordic Yoke Cardigan", category: "knitwear", price: 4499, image: "/products/cardigan-nordic.png", tintFrom: 0,
    colors: [{ name: "Berry Heather", swatch: "#6e3a3c" }],
    sizes: ["S", "M", "L", "XL"], badge: "New", rating: 4.9, reviews: 39, addedAt: 27,
    description: "A hand-finished cardigan with a patterned yoke in cream, buttoned all the way down.",
    details: ["Pure wool", "Regular fit", "Fair Isle-style yoke", "Hand wash cold"],
  },
  {
    slug: "crochet-poncho", name: "Crochet Poncho", category: "knitwear", price: 2999, image: "/products/poncho-crochet.png", tintFrom: 13,
    colors: [{ name: "Ecru", swatch: "#efe6d2" }, { name: "Sage", swatch: "#a9b99c", tint: "#b8c4a6" }, { name: "Blush", swatch: "#e2b3a6", tint: "#e7c3b8" }, { name: "Sand", swatch: "#d2b48c", tint: "#d9c19c" }],
    sizes: ONE_SIZE, badge: "New", rating: 4.6, reviews: 27, addedAt: 28,
    description: "An open-stitch crochet poncho with a V neck and a swinging fringed hem.",
    details: ["Cotton crochet", "One size, relaxed drape", "Fringed hem", "Hand wash cold"],
  },
  {
    slug: "linen-maxi-dress", name: "Linen Maxi Dress", category: "dresses", price: 3999, image: "/products/dress-linen.png", tintFrom: 6,
    colors: [{ name: "Natural Grey", swatch: "#b9bdb4" }, { name: "Sage", swatch: "#8fa486", tint: "#a9b99c" }, { name: "Terracotta", swatch: "#b8654c", tint: "#c7826a" }, { name: "Black", swatch: "#2e2e2e", tint: "#3a3a3a" }],
    sizes: ["XS", "S", "M", "L", "XL"], badge: "New", rating: 4.8, reviews: 54, addedAt: 29,
    description: "A sleeveless, ankle-length dress in washed linen that skims the body and moves with you.",
    details: ["100% washed linen", "Relaxed column fit", "High round neck", "Machine wash cold"],
  },
  {
    slug: "column-dress", name: "Sleeveless Column Dress", category: "dresses", price: 3499, compareAt: 4299, image: "/products/dress-linen.png", tintFrom: 6,
    colors: [{ name: "Navy", swatch: "#3b4a6b", tint: "#5d6c8f" }, { name: "Rose", swatch: "#c98a8a", tint: "#d9a0a0" }],
    sizes: ["XS", "S", "M", "L", "XL"], badge: "Sale", rating: 4.6, reviews: 33, addedAt: 0,
    description: "Our linen maxi dress in deeper end-of-season colours.",
    details: ["Linen-cotton blend", "Relaxed column fit", "High round neck", "Machine wash cold"],
  },
  {
    slug: "kids-chunky-jumper", name: "Kids Chunky Jumper", category: "kids", price: 1999, image: "/products/knit-chunky.png", tintFrom: 15,
    colors: [{ name: "Rose", swatch: "#b98a7c", tint: "#e3b3ad" }, { name: "Oat", swatch: "#cbb89b" }, { name: "Sky", swatch: "#8c9cab", tint: "#b6cbe0" }, { name: "Sage", swatch: "#9a9c80", tint: "#b8c4a6" }],
    sizes: KIDS, badge: "New", rating: 4.9, reviews: 44, addedAt: 30,
    description: "A cosy chunky-knit jumper for little ones, with roomy sleeves to turn back.",
    details: ["Soft cotton-wool blend", "Relaxed fit with room to grow", "Ribbed neck, cuffs and hem", "Machine wash cold, gentle"],
  },
  {
    slug: "kids-essential-tee", name: "Kids Essential Tee", category: "kids", price: 699, image: "/products/tee-white.png", tintFrom: 11,
    colors: [{ name: "White", swatch: "#f4f2ee" }, { name: "Sunshine", swatch: "#f0c84a", tint: "#f2d36b" }, { name: "Sky", swatch: "#a9c4de", tint: "#a9c4de" }, { name: "Tomato", swatch: "#d9534f", tint: "#e0675f" }],
    sizes: KIDS, rating: 4.7, reviews: 132, addedAt: 0,
    description: "Our everyday tee cut for kids, in soft cotton that holds up to play.",
    details: ["Soft combed cotton", "Regular fit", "Ribbed crew neck", "Machine wash cold"],
  },
  {
    slug: "kids-cloud-hoodie", name: "Kids Cloud Hoodie", category: "kids", price: 1499, image: "/products/hoodie-white.png", tintFrom: 8,
    colors: [{ name: "Cloud White", swatch: "#f3f3f3" }, { name: "Lilac", swatch: "#b9a7c9", tint: "#bdaacd" }, { name: "Mint", swatch: "#a9d4bc", tint: "#b6dcc6" }, { name: "Navy", swatch: "#2f3d5c", tint: "#34446a" }],
    sizes: KIDS, badge: "Bestseller", rating: 4.8, reviews: 210, addedAt: 0,
    description: "A mini version of our best-selling hoodie, with a lined hood and a kangaroo pocket.",
    details: ["Brushed cotton fleece", "Relaxed fit", "Kangaroo pocket", "Machine wash cold"],
  },
  {
    slug: "cosy-heart-socks", name: "Cosy Heart Socks", category: "accessories", price: 499, image: "/products/socks-heart.png", tintFrom: 15,
    colors: [{ name: "Grey Marl", swatch: "#b5b5b5" }, { name: "Blush", swatch: "#e2a9a3", tint: "#e7b9b5" }, { name: "Sage", swatch: "#a9b99c", tint: "#b8c4a6" }, { name: "Oat", swatch: "#d2bf9f", tint: "#d9c8ad" }],
    sizes: ["UK 3-6", "UK 7-11"], badge: "New", rating: 4.8, reviews: 98, addedAt: 24,
    description: "Fluffy lounge socks with a scatter of hearts, for slow mornings at home.",
    details: ["Soft chenille yarn", "Cushioned sole", "Non-slip feel", "Machine wash cold"],
  },
];

const price = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatPrice = (value: number) => price.format(value);

export const getProduct = (slug: string) => products.find((product) => product.slug === slug);
export const getCategory = (slug: string) => categories.find((category) => category.slug === slug);

/** Collections are listing pages: every category, plus New, Sale and Bestsellers. */
export const collections = [
  ...categories.map((category) => ({ slug: category.slug as string, title: category.title, blurb: category.blurb })),
  { slug: "new", title: "New Arrivals", blurb: "The latest drops, fresh on the rail" },
  { slug: "sale", title: "Sale", blurb: "End-of-season prices on favourites" },
  { slug: "bestsellers", title: "Bestsellers", blurb: "The pieces everyone keeps coming back for" },
];

export function productsIn(collection: string) {
  if (collection === "new") return [...products].sort((a, b) => b.addedAt - a.addedAt).slice(0, 6);
  if (collection === "sale") return products.filter((product) => product.compareAt);
  if (collection === "bestsellers") return products.filter((product) => product.badge === "Bestseller");
  return products.filter((product) => product.category === collection);
}

/** Pieces for the hanging rail hero: one per category, undyed. */
export const featured: RailGarment[] = ["essential-tee", "check-overshirt", "chunky-rib-knit", "cloud-hoodie", "rust-bomber", "straight-leg-jeans", "belted-trench"].map((slug) => {
  const product = getProduct(slug)!;
  return {
    id: product.slug,
    name: product.name,
    image: product.image,
    tag: formatPrice(product.price),
    description: product.description,
    details: product.details,
  };
});
