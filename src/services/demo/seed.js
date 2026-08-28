/**
 * Seed dataset for the in-browser demo adapter.
 *
 * This mirrors `server/prisma/seed.js` — the same marketplace data the real
 * PostgreSQL database is seeded with. It lives on the "server side" of the
 * demo transport layer: UI code never reads this file directly, it always
 * goes through the service layer (src/services/*), exactly like production.
 */

const U = (id, w = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

/* Product photography (Unsplash CDN) */
const IMG = {
  sofaGreen: U("photo-1555041469-a586c61ea9bc"),
  livingWhite: U("photo-1586023492125-27b2c045efd7"),
  sofaBeige: U("photo-1493663284031-b7e3aefcae8e"),
  apartment: U("photo-1522708323590-d24dbb6b0267"),
  armchairWhite: U("photo-1592078615290-033ee584e267"),
  sofaYellow: U("photo-1517705008128-361805f42e86"),
  livingGreen: U("photo-1616486338812-3dadae4b4ace"),
  livingBeige: U("photo-1615873968403-89e068629265"),
  nook: U("photo-1556228453-efd6c1ff04f6"),
  loungeChair: U("photo-1549187774-b4e9b0445b41"),
  bedLinen: U("photo-1505693416388-ac5ce068fe85"),
  bedWhite: U("photo-1505691938895-1758d7feb511"),
  bedHotel: U("photo-1540574163026-643ea20ade25"),
  bedGrey: U("photo-1526040652367-ac003a0475fe"),
  bedWood: U("photo-1616594039964-ae9021a400a0"),
  bedPlush: U("photo-1616627561839-074385245ff6"),
  kitchenWood: U("photo-1556911220-bff31c812dba"),
  kitchenLight: U("photo-1518455027080-f6b9dc549692"),
  kitchenTools: U("photo-1556910103-1c02745aae4d"),
  dining: U("photo-1519710164239-da123dc03ef4"),
  deskOak: U("photo-1524758631624-e2822e304c36"),
  deskSetup: U("photo-1538688525198-9b88f6f53126"),
  workspace: U("photo-1519974719765-e6559eac2575"),
  tableWhite: U("photo-1503602642458-232111445657"),
  officeLoft: U("photo-1497366216548-37526070297c"),
  lampWarm: U("photo-1493894473891-10fc1e5dbd22"),
  shelfLamp: U("photo-1507473885765-e6ed057f782c"),
  candles: U("photo-1513506003901-1e6a229e2d15"),
  shelfBooks: U("photo-1524634126442-357e0eac3c14"),
  minimalRoom: U("photo-1533090481720-856c6e3c1fdc"),
  chairOrange: U("photo-1600210492486-724fe5c67fb0"),
  houseModern: U("photo-1600585154340-be6161a56a0c"),
  interiorA: U("photo-1600607687939-ce8a6c25118c"),
  interiorB: U("photo-1600566753086-00f18fb6b3ea"),
  patio: U("photo-1600596542815-ffad4c1539a9"),
};

/* Brand imagery (generated for HomeSpace) */
export const BRAND_IMAGES = {
  hero: "https://image.qwenlm.ai/generated-images/160524d9-1d30-4793-ba70-1577c6f2a9f8/_result.png",
  living: "https://image.qwenlm.ai/generated-images/7d12dfa3-c142-47a4-8611-e0ff45e7da71/_result.png",
  bedroom: "https://image.qwenlm.ai/generated-images/511ae75b-a194-40db-9c5d-0720c054f069/_result.png",
  kitchen: "https://image.qwenlm.ai/generated-images/2f2109e3-915c-4cd3-ab40-e1cf5ce1cc53/_result.png",
  office: "https://image.qwenlm.ai/generated-images/e07a6256-6c1a-478e-a6b5-b17092230cf6/_result.png",
  outdoor: "https://image.qwenlm.ai/generated-images/c74eed37-f4d2-408a-9014-c92af29c2170/_result.png",
  decor: "https://image.qwenlm.ai/generated-images/08ecf50c-594b-452b-9dbd-4258a356e0cf/_result.png",
};

const day = 86_400_000;
const now = Date.now();

const categories = [
  { id: "cat_living", name: "Living Room", slug: "living-room", image: BRAND_IMAGES.living, createdAt: new Date(now - 220 * day).toISOString() },
  { id: "cat_bedroom", name: "Bedroom", slug: "bedroom", image: BRAND_IMAGES.bedroom, createdAt: new Date(now - 220 * day).toISOString() },
  { id: "cat_kitchen", name: "Kitchen", slug: "kitchen", image: BRAND_IMAGES.kitchen, createdAt: new Date(now - 220 * day).toISOString() },
  { id: "cat_office", name: "Office", slug: "office", image: BRAND_IMAGES.office, createdAt: new Date(now - 220 * day).toISOString() },
  { id: "cat_outdoor", name: "Outdoor", slug: "outdoor", image: BRAND_IMAGES.outdoor, createdAt: new Date(now - 220 * day).toISOString() },
  { id: "cat_decor", name: "Decor", slug: "decor", image: BRAND_IMAGES.decor, createdAt: new Date(now - 220 * day).toISOString() },
];

const sellers = [
  { id: "sel_nordic", userId: "u_seller_nordic", storeName: "Nordic Haus", description: "Scandinavian essentials in light woods and soft textiles.", location: "Brooklyn, NY", createdAt: new Date(now - 210 * day).toISOString() },
  { id: "sel_oak", userId: "u_seller_oak", storeName: "Oak & Ember", description: "Solid-wood furniture built to outlive trends.", location: "Portland, OR", createdAt: new Date(now - 200 * day).toISOString() },
  { id: "sel_casa", userId: "u_seller_casa", storeName: "Casa Moderna", description: "Contemporary silhouettes with warm, livable finishes.", location: "Austin, TX", createdAt: new Date(now - 190 * day).toISOString() },
  { id: "sel_loft", userId: "u_seller_loft", storeName: "Loft Collective", description: "Modular pieces designed for city apartments.", location: "Chicago, IL", createdAt: new Date(now - 180 * day).toISOString() },
  { id: "sel_verde", userId: "u_seller_verde", storeName: "Verde Living", description: "Sustainably sourced furniture and home accents.", location: "Seattle, WA", createdAt: new Date(now - 170 * day).toISOString() },
];

const users = [
  {
    id: "u_admin", name: "Admin User", email: "admin@homespace.com", password: "Admin@1234",
    role: "ADMIN", sellerId: null, createdAt: new Date(now - 230 * day).toISOString(),
  },
  {
    id: "u_seller_nordic", name: "Maja Lindqvist", email: "nordic@homespace.com", password: "Seller@1234",
    role: "SELLER", sellerId: "sel_nordic", createdAt: new Date(now - 210 * day).toISOString(),
  },
  {
    id: "u_seller_oak", name: "Daniel Reyes", email: "oak@homespace.com", password: "Seller@1234",
    role: "SELLER", sellerId: "sel_oak", createdAt: new Date(now - 200 * day).toISOString(),
  },
  {
    id: "u_seller_casa", name: "Camila Duarte", email: "casa@homespace.com", password: "Seller@1234",
    role: "SELLER", sellerId: "sel_casa", createdAt: new Date(now - 190 * day).toISOString(),
  },
  {
    id: "u_seller_loft", name: "Marcus Webb", email: "loft@homespace.com", password: "Seller@1234",
    role: "SELLER", sellerId: "sel_loft", createdAt: new Date(now - 180 * day).toISOString(),
  },
  {
    id: "u_seller_verde", name: "Priya Natarajan", email: "verde@homespace.com", password: "Seller@1234",
    role: "SELLER", sellerId: "sel_verde", createdAt: new Date(now - 170 * day).toISOString(),
  },
  {
    id: "u_customer", name: "Demo Customer", email: "demo@homespace.com", password: "Demo@1234",
    role: "CUSTOMER", sellerId: null, createdAt: new Date(now - 60 * day).toISOString(),
  },
];

let pid = 0;
function P(name, catId, sellerId, price, oldPrice, rating, stock, location, images, featured, daysAgo, description) {
  pid += 1;
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return {
    id: `p_${pid}`,
    name,
    slug,
    description,
    price,
    oldPrice: oldPrice || null,
    rating,
    stock,
    location,
    images,
    featured,
    categoryId: catId,
    sellerId,
    createdAt: new Date(now - daysAgo * day).toISOString(),
    updatedAt: new Date(now - Math.max(1, daysAgo - 2) * day).toISOString(),
  };
}

const products = [
  // ---- Living Room ----
  P("Oslo Bouclé 3-Seat Sofa", "cat_living", "sel_nordic", 1299, 1599, 4.8, 14, "Brooklyn, NY",
    [IMG.sofaGreen, IMG.livingWhite, IMG.nook], true, 34,
    "A cloud-soft bouclé sofa on a solid birch frame. Deep seats, feather-wrapped cushions and a silhouette that anchors the whole room."),
  P("Halden Oak Coffee Table", "cat_living", "sel_oak", 449, null, 4.6, 22, "Portland, OR",
    [IMG.livingWhite, IMG.tableWhite], false, 21,
    "Hand-oiled white oak with soft rounded edges and a lower shelf for magazines and remotes. Assembles in under ten minutes."),
  P("Marlow Accent Armchair", "cat_living", "sel_casa", 589, 699, 4.7, 9, "Austin, TX",
    [IMG.armchairWhite, IMG.chairOrange, IMG.sofaBeige], true, 18,
    "A sculpted accent chair with a kiln-dried hardwood frame and high-resilience foam. The reading-corner upgrade your living room wants."),
  P("Sunset Velvet Loveseat", "cat_living", "sel_casa", 899, null, 4.4, 0, "Miami, FL",
    [IMG.sofaYellow, IMG.livingGreen], false, 55,
    "Sun-washed velvet over a compact two-seat frame — sized for studios and snug corners. Currently restocking."),
  P("Fjord Modular Sectional", "cat_living", "sel_loft", 2199, 2599, 4.9, 6, "Chicago, IL",
    [IMG.livingGreen, IMG.apartment, IMG.livingBeige], true, 12,
    "Five modular pieces that reconfigure as your layout changes. Stain-resistant weave, removable covers, and seats you will sink into."),
  P("Aster Nesting Side Tables", "cat_living", "sel_verde", 259, null, 4.3, 31, "Seattle, WA",
    [IMG.interiorA, IMG.apartment], false, 40,
    "A set of three nesting tables in FSC-certified walnut and powder-coated steel. Tuck them away or scatter them around the sofa."),
  P("Cove Media Console", "cat_living", "sel_oak", 729, null, 4.5, 12, "Denver, CO",
    [IMG.interiorB, IMG.nook], false, 9,
    "A low-slung oak console with cane-front doors and soft-close hinges. Fits TVs up to 70 inches with room for all the hardware."),

  // ---- Bedroom ----
  P("Nora Upholstered Queen Bed", "cat_bedroom", "sel_nordic", 1099, 1299, 4.8, 11, "Brooklyn, NY",
    [IMG.bedLinen, IMG.bedWhite], true, 28,
    "A winged headboard in oatmeal weave over a squeak-free slat system. No box spring needed — just unbox and rest."),
  P("Drift Linen Duvet Set", "cat_bedroom", "sel_verde", 189, null, 4.6, 48, "Seattle, WA",
    [IMG.bedWhite, IMG.bedHotel], false, 15,
    "Stonewashed European flax linen that gets softer every wash. Includes duvet cover and two pillow shams."),
  P("Ellsworth Walnut Dresser", "cat_bedroom", "sel_oak", 949, null, 4.7, 7, "Portland, OR",
    [IMG.bedWood, IMG.bedGrey], false, 25,
    "Six dovetailed drawers in solid American walnut with brass pulls. The kind of dresser that gets handed down."),
  P("Haven Oak Nightstand", "cat_bedroom", "sel_nordic", 329, 389, 4.5, 26, "Brooklyn, NY",
    [IMG.bedGrey, IMG.bedPlush], false, 33,
    "A compact oak nightstand with a felt-lined drawer and an integrated wireless charging pad under the top."),
  P("Cloud Nine Hybrid Mattress", "cat_bedroom", "sel_casa", 899, null, 4.9, 18, "Austin, TX",
    [IMG.bedHotel, IMG.bedLinen], true, 8,
    "Pocketed coils under breathable latex foam — medium-firm support with a cool-sleep surface. 100-night trial included."),
  P("Sloane Velvet Headboard", "cat_bedroom", "sel_loft", 499, null, 4.2, 4, "Chicago, IL",
    [IMG.bedPlush, IMG.minimalRoom], false, 47,
    "A floor-standing velvet headboard with channel stitching. Mounts to any standard queen frame in minutes."),

  // ---- Kitchen ----
  P("Farmhouse Oak Dining Table", "cat_kitchen", "sel_oak", 1149, 1349, 4.8, 8, "Portland, OR",
    [IMG.kitchenWood, IMG.dining], true, 30,
    "Seats six comfortably, eight on holidays. A 40mm solid-oak top on trestle legs, finished with food-safe hardwax oil."),
  P("Bistro Counter Stools — Set of 2", "cat_kitchen", "sel_loft", 349, null, 4.4, 19, "Chicago, IL",
    [IMG.kitchenLight, IMG.kitchenTools], false, 14,
    "Sculpted plywood seats on steel frames with a solid-oak footrest. Counter height, stackable, and wipe-clean."),
  P("Nordic Kitchen Island Cart", "cat_kitchen", "sel_nordic", 679, null, 4.6, 10, "Brooklyn, NY",
    [IMG.kitchenTools, IMG.kitchenWood], false, 22,
    "A birch island with a butcher-block top, two drawers, a spice rack and locking casters. Instant prep space anywhere."),
  P("Terra Ceramic Dinnerware Set", "cat_kitchen", "sel_verde", 129, 159, 4.7, 64, "Seattle, WA",
    [IMG.candles, IMG.kitchenTools], false, 11,
    "A 16-piece stoneware set in a speckled sand glaze. Dishwasher, microwave and oven safe — everyday dishes that feel special."),
  P("Harvest Open Shelving Unit", "cat_kitchen", "sel_verde", 419, null, 4.3, 5, "Denver, CO",
    [IMG.shelfBooks, IMG.kitchenWood], false, 38,
    "Five tiers of oak shelving on a charcoal steel frame. Style it with ceramics, cookbooks and trailing plants."),

  // ---- Office ----
  P("Atlas Standing Desk", "cat_office", "sel_loft", 799, 949, 4.7, 15, "Chicago, IL",
    [IMG.deskOak, IMG.deskSetup], true, 10,
    "Dual-motor sit-stand desk with four memory presets and a 140×70cm laminate top. Lifts 120kg without a wobble."),
  P("Form Ergonomic Task Chair", "cat_office", "sel_casa", 549, null, 4.8, 21, "Austin, TX",
    [IMG.deskSetup, IMG.workspace], true, 19,
    "Breathable mesh back, adjustable lumbar and 4D armrests — tuned for eight-hour days. BIFMA-rated to 150kg."),
  P("Archive Walnut Bookshelf", "cat_office", "sel_oak", 689, null, 4.6, 9, "Portland, OR",
    [IMG.shelfBooks, IMG.tableWhite], false, 26,
    "An open walnut bookcase with adjustable shelves and a ladder-ready profile. Anchors to the wall for family-proof stability."),
  P("Studio Writing Desk", "cat_office", "sel_nordic", 479, 549, 4.5, 17, "Brooklyn, NY",
    [IMG.workspace, IMG.deskOak], false, 16,
    "A slim oak writing desk with a cable tray and one soft-close drawer. Small footprint, serious focus."),
  P("Focus Acoustic Desk Panels", "cat_office", "sel_verde", 149, null, 4.1, 40, "Seattle, WA",
    [IMG.tableWhite, IMG.officeLoft], false, 44,
    "A set of three felt panels that clamp to any desk edge and cut ambient noise. Made from recycled PET bottles."),

  // ---- Outdoor ----
  P("Coast Rattan Lounge Set", "cat_outdoor", "sel_verde", 1399, 1699, 4.7, 7, "Seattle, WA",
    [IMG.patio, IMG.houseModern], true, 13,
    "A four-piece PE-rattan set with quick-dry foam cushions in oatmeal. UV-stable weave that shrugs off summer sun."),
  P("Summit Teak Dining Set", "cat_outdoor", "sel_oak", 1899, null, 4.8, 5, "Portland, OR",
    [IMG.houseModern, IMG.patio], false, 24,
    "Grade-A teak table and six chairs that weather to a silver patina — or oil them yearly to keep the honey tone."),
  P("Breeze Rope Accent Chair", "cat_outdoor", "sel_casa", 429, null, 4.4, 24, "Austin, TX",
    [IMG.chairOrange, IMG.patio], false, 20,
    "Hand-woven olefin rope over an aluminum frame. Light enough to chase the sun around the patio."),
  P("Dune Aluminum Fire Table", "cat_outdoor", "sel_loft", 749, 849, 4.6, 8, "Chicago, IL",
    [IMG.patio, IMG.houseModern], false, 29,
    "A 42-inch smokeless fire table with a hidden propane tank and lava glass. Extends patio season by months."),
  P("Palm Acacia Garden Bench", "cat_outdoor", "sel_verde", 359, null, 4.3, 13, "Denver, CO",
    [IMG.houseModern, IMG.patio], false, 42,
    "A five-foot acacia bench with weather-resistant cushions. The front-porch upgrade that starts conversations."),

  // ---- Decor ----
  P("Lumen Arc Floor Lamp", "cat_decor", "sel_casa", 289, 349, 4.7, 27, "Austin, TX",
    [IMG.lampWarm, IMG.shelfLamp], true, 7,
    "A brushed-brass arc lamp with a linen drum shade and a marble base. Dims from reading-bright to candle-warm."),
  P("Gallery Wall Mirror — Brass", "cat_decor", "sel_loft", 219, null, 4.5, 16, "Chicago, IL",
    [IMG.minimalRoom, IMG.lampWarm], false, 36,
    "A 30-inch round mirror in a slim brass frame. Hangs flush and makes small rooms feel twice as big."),
  P("Ember Ceramic Vase Trio", "cat_decor", "sel_verde", 89, null, 4.6, 52, "Seattle, WA",
    [IMG.candles, IMG.shelfLamp], false, 6,
    "Three hand-thrown stoneware vases in rust, sand and charcoal. Beautiful empty, better with branches."),
  P("Hygge Wool Throw Blanket", "cat_decor", "sel_nordic", 119, 139, 4.8, 73, "Brooklyn, NY",
    [IMG.minimalRoom, IMG.bedGrey], true, 4,
    "A chunky-knit merino throw in undyed oat. The final layer every sofa photograph is missing."),
  P("Botanica Planter Set", "cat_decor", "sel_verde", 99, null, 4.4, 35, "Seattle, WA",
    [IMG.candles, IMG.shelfBooks], false, 17,
    "Three matte ceramic planters with drainage and hidden saucers, sized for a monstera, a pothos and a fern."),
  P("Halo Table Lamp", "cat_decor", "sel_casa", 159, null, 4.2, 3, "Miami, FL",
    [IMG.shelfLamp, IMG.lampWarm], false, 23,
    "A globe table lamp with a dimmable LED core and a travertine base. Warm 2700K light, zero flicker."),
];

export function buildSeed() {
  return {
    users: structuredClone(users),
    sellers: structuredClone(sellers),
    categories: structuredClone(categories),
    products: structuredClone(products),
    favorites: [],
    carts: [],
    orders: [
      {
        id: "ord_seed_1",
        code: "HS-1041",
        userId: "u_customer",
        items: [
          { id: "oi_seed_1", productId: "p_1", sellerId: "sel_nordic", name: "Oslo Bouclé 3-Seat Sofa", price: 1299, image: IMG.sofaGreen, quantity: 1 },
          { id: "oi_seed_2", productId: "p_29", sellerId: "sel_casa", name: "Lumen Arc Floor Lamp", price: 289, image: IMG.lampWarm, quantity: 1 },
        ],
        subtotal: 1588,
        deliveryFee: 0,
        total: 1588,
        fullName: "Demo Customer",
        phone: "+1 555 0134",
        city: "Brooklyn",
        address: "88 Greene Avenue, Apt 4B",
        notes: "Buzz 4B, leave with doorman if out.",
        paymentMethod: "COD",
        status: "SHIPPED",
        paymentStatus: "PENDING",
        createdAt: new Date(now - 6 * day).toISOString(),
        updatedAt: new Date(now - 2 * day).toISOString(),
      },
    ],
    orderSeq: 1042,
  };
}
