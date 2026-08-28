/**
 * HomeSpace seed — realistic marketplace data.
 *
 *   npm run db:seed        (from homespace/server)
 *
 * Credentials come from environment variables (see .env.example):
 *   SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD / SEED_SELLER_PASSWORD
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const U = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
const IMG = {
  sofaGreen: U("photo-1555041469-a586c61ea9bc"), livingWhite: U("photo-1586023492125-27b2c045efd7"),
  sofaBeige: U("photo-1493663284031-b7e3aefcae8e"), apartment: U("photo-1522708323590-d24dbb6b0267"),
  armchairWhite: U("photo-1592078615290-033ee584e267"), sofaYellow: U("photo-1517705008128-361805f42e86"),
  livingGreen: U("photo-1616486338812-3dadae4b4ace"), livingBeige: U("photo-1615873968403-89e068629265"),
  nook: U("photo-1556228453-efd6c1ff04f6"), bedLinen: U("photo-1505693416388-ac5ce068fe85"),
  bedWhite: U("photo-1505691938895-1758d7feb511"), bedHotel: U("photo-1540574163026-643ea20ade25"),
  bedGrey: U("photo-1526040652367-ac003a0475fe"), bedWood: U("photo-1616594039964-ae9021a400a0"),
  bedPlush: U("photo-1616627561839-074385245ff6"), kitchenWood: U("photo-1556911220-bff31c812dba"),
  kitchenLight: U("photo-1518455027080-f6b9dc549692"), kitchenTools: U("photo-1556910103-1c02745aae4d"),
  dining: U("photo-1519710164239-da123dc03ef4"), deskOak: U("photo-1524758631624-e2822e304c36"),
  deskSetup: U("photo-1538688525198-9b88f6f53126"), workspace: U("photo-1519974719765-e6559eac2575"),
  tableWhite: U("photo-1503602642458-232111445657"), officeLoft: U("photo-1497366216548-37526070297c"),
  lampWarm: U("photo-1493894473891-10fc1e5dbd22"), shelfLamp: U("photo-1507473885765-e6ed057f782c"),
  candles: U("photo-1513506003901-1e6a229e2d15"), shelfBooks: U("photo-1524634126442-357e0eac3c14"),
  minimalRoom: U("photo-1533090481720-856c6e3c1fdc"), chairOrange: U("photo-1600210492486-724fe5c67fb0"),
  houseModern: U("photo-1600585154340-be6161a56a0c"), interiorA: U("photo-1600607687939-ce8a6c25118c"),
  interiorB: U("photo-1600566753086-00f18fb6b3ea"), patio: U("photo-1600596542815-ffad4c1539a9"),
};
const BRAND = {
  living: "https://image.qwenlm.ai/generated-images/7d12dfa3-c142-47a4-8611-e0ff45e7da71/_result.png",
  bedroom: "https://image.qwenlm.ai/generated-images/511ae75b-a194-40db-9c5d-0720c054f069/_result.png",
  kitchen: "https://image.qwenlm.ai/generated-images/2f2109e3-915c-4cd3-ab40-e1cf5ce1cc53/_result.png",
  office: "https://image.qwenlm.ai/generated-images/e07a6256-6c1a-478e-a6b5-b17092230cf6/_result.png",
  outdoor: "https://image.qwenlm.ai/generated-images/c74eed37-f4d2-408a-9014-c92af29c2170/_result.png",
  decor: "https://image.qwenlm.ai/generated-images/08ecf50c-594b-452b-9dbd-4258a356e0cf/_result.png",
};

const CATEGORIES = [
  { name: "Living Room", slug: "living-room", image: BRAND.living },
  { name: "Bedroom", slug: "bedroom", image: BRAND.bedroom },
  { name: "Kitchen", slug: "kitchen", image: BRAND.kitchen },
  { name: "Office", slug: "office", image: BRAND.office },
  { name: "Outdoor", slug: "outdoor", image: BRAND.outdoor },
  { name: "Decor", slug: "decor", image: BRAND.decor },
];

const SELLERS = [
  { store: "Nordic Haus", email: "nordic@homespace.com", owner: "Maja Lindqvist", location: "Brooklyn, NY", blurb: "Scandinavian essentials in light woods and soft textiles." },
  { store: "Oak & Ember", email: "oak@homespace.com", owner: "Daniel Reyes", location: "Portland, OR", blurb: "Solid-wood furniture built to outlive trends." },
  { store: "Casa Moderna", email: "casa@homespace.com", owner: "Camila Duarte", location: "Austin, TX", blurb: "Contemporary silhouettes with warm, livable finishes." },
  { store: "Loft Collective", email: "loft@homespace.com", owner: "Marcus Webb", location: "Chicago, IL", blurb: "Modular pieces designed for city apartments." },
  { store: "Verde Living", email: "verde@homespace.com", owner: "Priya Natarajan", location: "Seattle, WA", blurb: "Sustainably sourced furniture and home accents." },
];

// [name, categorySlug, sellerIdx, price, oldPrice, rating, stock, location, images, featured, daysAgo, description]
const PRODUCTS = [
  ["Oslo Bouclé 3-Seat Sofa", "living-room", 0, 1299, 1599, 4.8, 14, "Brooklyn, NY", [IMG.sofaGreen, IMG.livingWhite, IMG.nook], true, 34, "A cloud-soft bouclé sofa on a solid birch frame. Deep seats, feather-wrapped cushions and a silhouette that anchors the whole room."],
  ["Halden Oak Coffee Table", "living-room", 1, 449, null, 4.6, 22, "Portland, OR", [IMG.livingWhite, IMG.tableWhite], false, 21, "Hand-oiled white oak with soft rounded edges and a lower shelf for magazines and remotes."],
  ["Marlow Accent Armchair", "living-room", 2, 589, 699, 4.7, 9, "Austin, TX", [IMG.armchairWhite, IMG.chairOrange, IMG.sofaBeige], true, 18, "A sculpted accent chair with a kiln-dried hardwood frame and high-resilience foam."],
  ["Sunset Velvet Loveseat", "living-room", 2, 899, null, 4.4, 0, "Miami, FL", [IMG.sofaYellow, IMG.livingGreen], false, 55, "Sun-washed velvet over a compact two-seat frame — sized for studios and snug corners."],
  ["Fjord Modular Sectional", "living-room", 3, 2199, 2599, 4.9, 6, "Chicago, IL", [IMG.livingGreen, IMG.apartment, IMG.livingBeige], true, 12, "Five modular pieces that reconfigure as your layout changes. Stain-resistant weave, removable covers."],
  ["Aster Nesting Side Tables", "living-room", 4, 259, null, 4.3, 31, "Seattle, WA", [IMG.interiorA, IMG.apartment], false, 40, "A set of three nesting tables in FSC-certified walnut and powder-coated steel."],
  ["Cove Media Console", "living-room", 1, 729, null, 4.5, 12, "Denver, CO", [IMG.interiorB, IMG.nook], false, 9, "A low-slung oak console with cane-front doors and soft-close hinges. Fits TVs up to 70 inches."],
  ["Nora Upholstered Queen Bed", "bedroom", 0, 1099, 1299, 4.8, 11, "Brooklyn, NY", [IMG.bedLinen, IMG.bedWhite], true, 28, "A winged headboard in oatmeal weave over a squeak-free slat system. No box spring needed."],
  ["Drift Linen Duvet Set", "bedroom", 4, 189, null, 4.6, 48, "Seattle, WA", [IMG.bedWhite, IMG.bedHotel], false, 15, "Stonewashed European flax linen that gets softer every wash. Includes duvet cover and two shams."],
  ["Ellsworth Walnut Dresser", "bedroom", 1, 949, null, 4.7, 7, "Portland, OR", [IMG.bedWood, IMG.bedGrey], false, 25, "Six dovetailed drawers in solid American walnut with brass pulls."],
  ["Haven Oak Nightstand", "bedroom", 0, 329, 389, 4.5, 26, "Brooklyn, NY", [IMG.bedGrey, IMG.bedPlush], false, 33, "A compact oak nightstand with a felt-lined drawer and integrated wireless charging."],
  ["Cloud Nine Hybrid Mattress", "bedroom", 2, 899, null, 4.9, 18, "Austin, TX", [IMG.bedHotel, IMG.bedLinen], true, 8, "Pocketed coils under breathable latex foam — medium-firm support with a cool-sleep surface."],
  ["Sloane Velvet Headboard", "bedroom", 3, 499, null, 4.2, 4, "Chicago, IL", [IMG.bedPlush, IMG.minimalRoom], false, 47, "A floor-standing velvet headboard with channel stitching. Mounts to any standard queen frame."],
  ["Farmhouse Oak Dining Table", "kitchen", 1, 1149, 1349, 4.8, 8, "Portland, OR", [IMG.kitchenWood, IMG.dining], true, 30, "Seats six comfortably, eight on holidays. A 40mm solid-oak top on trestle legs."],
  ["Bistro Counter Stools — Set of 2", "kitchen", 3, 349, null, 4.4, 19, "Chicago, IL", [IMG.kitchenLight, IMG.kitchenTools], false, 14, "Sculpted plywood seats on steel frames with a solid-oak footrest. Counter height, stackable."],
  ["Nordic Kitchen Island Cart", "kitchen", 0, 679, null, 4.6, 10, "Brooklyn, NY", [IMG.kitchenTools, IMG.kitchenWood], false, 22, "A birch island with a butcher-block top, two drawers, a spice rack and locking casters."],
  ["Terra Ceramic Dinnerware Set", "kitchen", 4, 129, 159, 4.7, 64, "Seattle, WA", [IMG.candles, IMG.kitchenTools], false, 11, "A 16-piece stoneware set in a speckled sand glaze. Dishwasher, microwave and oven safe."],
  ["Harvest Open Shelving Unit", "kitchen", 4, 419, null, 4.3, 5, "Denver, CO", [IMG.shelfBooks, IMG.kitchenWood], false, 38, "Five tiers of oak shelving on a charcoal steel frame."],
  ["Atlas Standing Desk", "office", 3, 799, 949, 4.7, 15, "Chicago, IL", [IMG.deskOak, IMG.deskSetup], true, 10, "Dual-motor sit-stand desk with four memory presets and a 140×70cm laminate top."],
  ["Form Ergonomic Task Chair", "office", 2, 549, null, 4.8, 21, "Austin, TX", [IMG.deskSetup, IMG.workspace], true, 19, "Breathable mesh back, adjustable lumbar and 4D armrests — tuned for eight-hour days."],
  ["Archive Walnut Bookshelf", "office", 1, 689, null, 4.6, 9, "Portland, OR", [IMG.shelfBooks, IMG.tableWhite], false, 26, "An open walnut bookcase with adjustable shelves and a ladder-ready profile."],
  ["Studio Writing Desk", "office", 0, 479, 549, 4.5, 17, "Brooklyn, NY", [IMG.workspace, IMG.deskOak], false, 16, "A slim oak writing desk with a cable tray and one soft-close drawer."],
  ["Focus Acoustic Desk Panels", "office", 4, 149, null, 4.1, 40, "Seattle, WA", [IMG.tableWhite, IMG.officeLoft], false, 44, "A set of three felt panels that clamp to any desk edge and cut ambient noise."],
  ["Coast Rattan Lounge Set", "outdoor", 4, 1399, 1699, 4.7, 7, "Seattle, WA", [IMG.patio, IMG.houseModern], true, 13, "A four-piece PE-rattan set with quick-dry foam cushions in oatmeal. UV-stable weave."],
  ["Summit Teak Dining Set", "outdoor", 1, 1899, null, 4.8, 5, "Portland, OR", [IMG.houseModern, IMG.patio], false, 24, "Grade-A teak table and six chairs that weather to a silver patina."],
  ["Breeze Rope Accent Chair", "outdoor", 2, 429, null, 4.4, 24, "Austin, TX", [IMG.chairOrange, IMG.patio], false, 20, "Hand-woven olefin rope over an aluminum frame. Light enough to chase the sun."],
  ["Dune Aluminum Fire Table", "outdoor", 3, 749, 849, 4.6, 8, "Chicago, IL", [IMG.patio, IMG.houseModern], false, 29, "A 42-inch smokeless fire table with a hidden propane tank and lava glass."],
  ["Palm Acacia Garden Bench", "outdoor", 4, 359, null, 4.3, 13, "Denver, CO", [IMG.houseModern, IMG.patio], false, 42, "A five-foot acacia bench with weather-resistant cushions."],
  ["Lumen Arc Floor Lamp", "decor", 2, 289, 349, 4.7, 27, "Austin, TX", [IMG.lampWarm, IMG.shelfLamp], true, 7, "A brushed-brass arc lamp with a linen drum shade and a marble base. Dims to candle-warm."],
  ["Gallery Wall Mirror — Brass", "decor", 3, 219, null, 4.5, 16, "Chicago, IL", [IMG.minimalRoom, IMG.lampWarm], false, 36, "A 30-inch round mirror in a slim brass frame. Makes small rooms feel twice as big."],
  ["Ember Ceramic Vase Trio", "decor", 4, 89, null, 4.6, 52, "Seattle, WA", [IMG.candles, IMG.shelfLamp], false, 6, "Three hand-thrown stoneware vases in rust, sand and charcoal."],
  ["Hygge Wool Throw Blanket", "decor", 0, 119, 139, 4.8, 73, "Brooklyn, NY", [IMG.minimalRoom, IMG.bedGrey], true, 4, "A chunky-knit merino throw in undyed oat. The final layer every sofa is missing."],
  ["Botanica Planter Set", "decor", 4, 99, null, 4.4, 35, "Seattle, WA", [IMG.candles, IMG.shelfBooks], false, 17, "Three matte ceramic planters with drainage and hidden saucers."],
  ["Halo Table Lamp", "decor", 2, 159, null, 4.2, 3, "Miami, FL", [IMG.shelfLamp, IMG.lampWarm], false, 23, "A globe table lamp with a dimmable LED core and a travertine base. Warm 2700K light."],
];

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const day = 86_400_000;

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@homespace.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const sellerPassword = process.env.SEED_SELLER_PASSWORD;
  if (!adminPassword || !sellerPassword) {
    console.warn("⚠️  SEED_ADMIN_PASSWORD / SEED_SELLER_PASSWORD not set — refusing to seed insecure credentials.");
    console.warn("   Set them in server/.env (see .env.example) and re-run `npm run db:seed`.");
    process.exit(1);
  }

  console.log("🌱 Seeding HomeSpace…");

  // 1. Admin
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Admin User",
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      role: "ADMIN",
    },
  });
  console.log(`   ✔ admin (${adminEmail})`);

  // 2. Categories
  const catBySlug = {};
  for (const c of CATEGORIES) {
    catBySlug[c.slug] = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, image: c.image },
      create: c,
    });
  }
  console.log(`   ✔ ${CATEGORIES.length} categories`);

  // 3. Sellers + their users
  const sellerIds = [];
  for (const s of SELLERS) {
    const passwordHash = await bcrypt.hash(sellerPassword, 12);
    let user = await prisma.user.findUnique({ where: { email: s.email } });
    if (!user) {
      user = await prisma.user.create({ data: { name: s.owner, email: s.email, passwordHash, role: "SELLER" } });
    }
    const seller = await prisma.seller.upsert({
      where: { storeName: s.store },
      update: { description: s.blurb, location: s.location, userId: user.id },
      create: { userId: user.id, storeName: s.store, description: s.blurb, location: s.location },
    });
    sellerIds.push(seller.id);
  }
  console.log(`   ✔ ${SELLERS.length} sellers`);

  // 4. Products (replace catalog on re-seed)
  await prisma.product.deleteMany();
  let i = 0;
  for (const [name, catSlug, sellerIdx, price, oldPrice, rating, stock, location, images, featured, daysAgo, description] of PRODUCTS) {
    i += 1;
    await prisma.product.create({
      data: {
        name,
        slug: `${slugify(name)}-${i}`,
        description,
        price,
        oldPrice,
        discount: oldPrice && oldPrice > price ? Math.round((1 - price / oldPrice) * 100) : 0,
        rating,
        stock,
        location,
        images,
        featured,
        categoryId: catBySlug[catSlug].id,
        sellerId: sellerIds[sellerIdx],
        createdAt: new Date(Date.now() - daysAgo * day),
      },
    });
  }
  console.log(`   ✔ ${PRODUCTS.length} products`);
  console.log("\n✅ Seed complete. Start the API with `npm run dev` (server workspace).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
