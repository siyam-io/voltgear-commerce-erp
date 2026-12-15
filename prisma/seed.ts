import { PrismaClient, StockMovementType, OrderStatus, PaymentMethod, PaymentStatus, OrderSource } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_SETTINGS } from "../src/lib/settings";

const prisma = new PrismaClient();

const MODULES = [
  "dashboard",
  "pos",
  "orders",
  "products",
  "categories",
  "flash_sales",
  "coupons",
  "blog",
  "reviews",
  "users",
  "audit_logs",
  "settings",
];

function svgUrl(label: string, sub: string, accent = "ea580c") {
  return `/api/placeholder?title=${encodeURIComponent(label)}&sub=${encodeURIComponent(sub)}&accent=${accent}`;
}

async function main() {
  console.log("Seeding VoltGear database...");

  // 1. Roles & Permissions
  const superAdminRole = await prisma.role.upsert({
    where: { slug: "super-admin" },
    update: { name: "Super Admin", description: "Full unrestricted system access", isSystem: true },
    create: { name: "Super Admin", slug: "super-admin", description: "Full unrestricted system access", isSystem: true },
  });

  const managerRole = await prisma.role.upsert({
    where: { slug: "store-manager" },
    update: { name: "Store Manager", description: "Operations, catalog, orders, and marketing management" },
    create: { name: "Store Manager", slug: "store-manager", description: "Operations, catalog, orders, and marketing management" },
  });

  const cashierRole = await prisma.role.upsert({
    where: { slug: "pos-cashier" },
    update: { name: "POS Cashier", description: "Point of Sale counter operations and order lookup" },
    create: { name: "POS Cashier", slug: "pos-cashier", description: "Point of Sale counter operations and order lookup" },
  });

  const editorRole = await prisma.role.upsert({
    where: { slug: "content-editor" },
    update: { name: "Content Editor", description: "Editorial blog posts and customer review moderation" },
    create: { name: "Content Editor", slug: "content-editor", description: "Editorial blog posts and customer review moderation" },
  });

  for (const mod of MODULES) {
    await prisma.permission.upsert({
      where: { roleId_module: { roleId: superAdminRole.id, module: mod } },
      update: { canRead: true, canCreate: true, canUpdate: true, canDelete: true },
      create: { roleId: superAdminRole.id, module: mod, canRead: true, canCreate: true, canUpdate: true, canDelete: true },
    });

    const managerCanDelete = mod !== "users" && mod !== "settings" && mod !== "audit_logs";
    await prisma.permission.upsert({
      where: { roleId_module: { roleId: managerRole.id, module: mod } },
      update: { canRead: true, canCreate: mod !== "audit_logs", canUpdate: mod !== "audit_logs", canDelete: managerCanDelete },
      create: { roleId: managerRole.id, module: mod, canRead: true, canCreate: mod !== "audit_logs", canUpdate: mod !== "audit_logs", canDelete: managerCanDelete },
    });

    const cashierRead = ["dashboard", "pos", "orders", "products", "categories"].includes(mod);
    const cashierWrite = ["pos", "orders"].includes(mod);
    await prisma.permission.upsert({
      where: { roleId_module: { roleId: cashierRole.id, module: mod } },
      update: { canRead: cashierRead, canCreate: cashierWrite, canUpdate: mod === "pos", canDelete: false },
      create: { roleId: cashierRole.id, module: mod, canRead: cashierRead, canCreate: cashierWrite, canUpdate: mod === "pos", canDelete: false },
    });

    const editorFull = ["blog", "reviews"].includes(mod);
    const editorRead = editorFull || ["dashboard", "products", "categories"].includes(mod);
    await prisma.permission.upsert({
      where: { roleId_module: { roleId: editorRole.id, module: mod } },
      update: { canRead: editorRead, canCreate: editorFull, canUpdate: editorFull, canDelete: editorFull },
      create: { roleId: editorRole.id, module: mod, canRead: editorRead, canCreate: editorFull, canUpdate: editorFull, canDelete: editorFull },
    });
  }

  // 2. Users
  const adminHash = await bcrypt.hash("Admin@12345", 10);
  const staffHash = await bcrypt.hash("Staff@12345", 10);
  const custHash = await bcrypt.hash("Customer@123", 10);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@voltgear.com" },
    update: { name: "Tariqul Hasan", roleId: superAdminRole.id, isAdmin: true, status: "ACTIVE" },
    create: {
      name: "Tariqul Hasan",
      email: "admin@voltgear.com",
      phone: "+8801711004820",
      passwordHash: adminHash,
      roleId: superAdminRole.id,
      isAdmin: true,
      status: "ACTIVE",
      address: "Multiplan Center, New Elephant Road",
      city: "Dhaka",
    },
  });

  await prisma.user.upsert({
    where: { email: "manager@voltgear.com" },
    update: { roleId: managerRole.id, isAdmin: true },
    create: {
      name: "Nadia Rahman",
      email: "manager@voltgear.com",
      phone: "+8801711004821",
      passwordHash: staffHash,
      roleId: managerRole.id,
      isAdmin: true,
      status: "ACTIVE",
      city: "Dhaka",
    },
  });

  await prisma.user.upsert({
    where: { email: "cashier@voltgear.com" },
    update: { roleId: cashierRole.id, isAdmin: true },
    create: {
      name: "Farhan Karim",
      email: "cashier@voltgear.com",
      phone: "+8801711004822",
      passwordHash: staffHash,
      roleId: cashierRole.id,
      isAdmin: true,
      status: "ACTIVE",
      city: "Dhaka",
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: "rafiq@example.com" },
    update: {},
    create: {
      name: "Rafiqul Islam",
      email: "rafiq@example.com",
      phone: "+8801819223344",
      passwordHash: custHash,
      isAdmin: false,
      status: "ACTIVE",
      address: "House 14, Road 7, Dhanmondi",
      city: "Dhaka",
    },
  });

  // 3. Site Settings
  for (const [group, data] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.siteSetting.upsert({
      where: { group },
      update: {},
      create: { group, data: data as object },
    });
  }

  // 4. Shipping Methods
  const existingShipping = await prisma.shippingMethod.count();
  let insideDhakaId: string | null = null;
  if (existingShipping === 0) {
    const insideDhaka = await prisma.shippingMethod.create({
      data: {
        name: "Inside Dhaka Standard",
        zone: "Dhaka Metro",
        baseFee: 70,
        freeThreshold: 5000,
        estimatedDays: "1-2 Business Days",
        sortOrder: 1,
      },
    });
    insideDhakaId = insideDhaka.id;
    await prisma.shippingMethod.createMany({
      data: [
        {
          name: "Outside Dhaka Courier",
          zone: "Nationwide",
          baseFee: 130,
          freeThreshold: 7000,
          estimatedDays: "2-4 Business Days",
          sortOrder: 2,
        },
        {
          name: "Dhaka Same-Day Express",
          zone: "Dhaka Metro",
          baseFee: 180,
          freeThreshold: null,
          estimatedDays: "Same Day (Orders before 2 PM)",
          sortOrder: 3,
        },
      ],
    });
  } else {
    const first = await prisma.shippingMethod.findFirst();
    insideDhakaId = first?.id ?? null;
  }

  // 5. Social Links
  const existingSocials = await prisma.socialLink.count();
  if (existingSocials === 0) {
    await prisma.socialLink.createMany({
      data: [
        { platform: "Facebook", url: "https://facebook.com/voltgearbd", sortOrder: 1 },
        { platform: "Instagram", url: "https://instagram.com/voltgearbd", sortOrder: 2 },
        { platform: "YouTube", url: "https://youtube.com/@voltgearbd", sortOrder: 3 },
        { platform: "X", url: "https://x.com/voltgearbd", sortOrder: 4 },
      ],
    });
  }

  // 6. Notification Templates
  const templates = [
    {
      channel: "EMAIL" as const,
      key: "email_order_placed",
      name: "Order Confirmation Email",
      subject: "Order {{orderNumber}} Confirmed - VoltGear",
      body: "Hello {{customerName}}, thank you for your order {{orderNumber}}. Total payable: {{grandTotal}}. We will notify you once dispatched.",
    },
    {
      channel: "EMAIL" as const,
      key: "email_status_updated",
      name: "Order Status Update Email",
      subject: "Order {{orderNumber}} is now {{status}}",
      body: "Hello {{customerName}}, your order {{orderNumber}} status has been updated to {{status}}. Courier: {{courierName}} Tracking: {{trackingCode}}.",
    },
    {
      channel: "EMAIL" as const,
      key: "email_welcome",
      name: "Welcome Customer Email",
      subject: "Welcome to VoltGear",
      body: "Hello {{customerName}}, your VoltGear account is ready. Track orders and warranty claims from your account dashboard.",
    },
    {
      channel: "SMS" as const,
      key: "sms_order_placed",
      name: "Order Placed SMS",
      subject: null,
      body: "VoltGear: Order {{orderNumber}} received. Total: {{grandTotal}}. Track anytime at voltgear.com/track-order.",
    },
    {
      channel: "SMS" as const,
      key: "sms_status_updated",
      name: "Order Shipped SMS",
      subject: null,
      body: "VoltGear: Order {{orderNumber}} is now {{status}}. Tracking: {{trackingCode}}.",
    },
  ];
  for (const tpl of templates) {
    await prisma.notificationTemplate.upsert({
      where: { key: tpl.key },
      update: {},
      create: tpl,
    });
  }

  // 7. Brands
  const brandNames = ["Anker", "Baseus", "Ugreen", "Oraimo", "Xiaomi", "Apple", "Samsung"];
  const brandMap = new Map<string, string>();
  for (const name of brandNames) {
    const slug = name.toLowerCase();
    const b = await prisma.brand.upsert({
      where: { slug },
      update: {},
      create: { name, slug, description: `Official ${name} mobile power and electrical accessories.` },
    });
    brandMap.set(name, b.id);
  }

  // 8. Categories (Parent + Child)
  const catChargers = await prisma.category.upsert({
    where: { slug: "fast-chargers" },
    update: {},
    create: {
      name: "Fast Chargers",
      slug: "fast-chargers",
      description: "GaN wall chargers, multi-port PD adapters, and car chargers.",
      image: svgUrl("Fast Chargers", "GaN PD 3.1 Wall Adapters"),
      sortOrder: 1,
      seoTitle: "GaN Fast Chargers | VoltGear",
      seoDescription: "Shop certified USB-C PD and GaN chargers from Anker, Ugreen, and Baseus.",
    },
  });

  const catPowerBanks = await prisma.category.upsert({
    where: { slug: "power-banks" },
    update: {},
    create: {
      name: "Power Banks",
      slug: "power-banks",
      description: "High-capacity laptop power banks and MagSafe wireless packs.",
      image: svgUrl("Power Banks", "10,000mAh - 27,650mAh"),
      sortOrder: 2,
    },
  });

  const catCables = await prisma.category.upsert({
    where: { slug: "cables-adapters" },
    update: {},
    create: {
      name: "Cables & Adapters",
      slug: "cables-adapters",
      description: "100W/240W E-Marker braided USB-C cables, Lightning cables, and hubs.",
      image: svgUrl("Cables & Adapters", "240W Braided USB-C & Hubs"),
      sortOrder: 3,
    },
  });

  const catAudio = await prisma.category.upsert({
    where: { slug: "audio-earbuds" },
    update: {},
    create: {
      name: "Audio & Earbuds",
      slug: "audio-earbuds",
      description: "Active noise cancelling wireless earbuds and studio earphones.",
      image: svgUrl("Audio & Earbuds", "ANC True Wireless Audio"),
      sortOrder: 4,
    },
  });

  const catHubs = await prisma.category.upsert({
    where: { slug: "hubs-docks" },
    update: {},
    create: {
      name: "USB-C Hubs & Docks",
      slug: "hubs-docks",
      description: "Aluminum multi-port hubs with 4K HDMI, Gigabit Ethernet, and 100W PD pass-through.",
      image: svgUrl("USB-C Hubs", "4K60 HDMI & 100W PD"),
      sortOrder: 5,
    },
  });

  const catPowerStrips = await prisma.category.upsert({
    where: { slug: "surge-protectors" },
    update: {},
    create: {
      name: "Surge Protectors",
      slug: "surge-protectors",
      description: "Desktop GaN charging stations and surge-protected AC power strips.",
      image: svgUrl("Surge Protectors", "Desktop GaN Stations"),
      sortOrder: 6,
    },
  });

  // Child category example
  await prisma.category.upsert({
    where: { slug: "gan-wall-chargers" },
    update: {},
    create: {
      name: "GaN Wall Chargers",
      slug: "gan-wall-chargers",
      description: "Compact Gallium Nitride wall adapters from 30W to 140W.",
      parentId: catChargers.id,
      sortOrder: 1,
    },
  });

  // 9. Products & Variants
  const productSeeds = [
    {
      title: "Anker Nano II 65W GaN II 3-Port Fast Charger",
      slug: "anker-nano-ii-65w-gan-charger",
      brand: "Anker",
      categoryId: catChargers.id,
      shortDescription: "Compact 3-port GaN II wall adapter capable of charging a MacBook Air, phone, and earbuds simultaneously.",
      description: "Engineered with Anker GaN II technology for a 20% higher operating frequency and stacked internal architecture. Delivers up to 65W through a single USB-C port or intelligent 40W + 12W + 12W distribution across all three ports with ActiveShield 2.0 temperature monitoring.",
      warrantyPeriod: "18 Months Official Replacement Warranty",
      warrantyPolicy: "Covers power IC failure, port malfunction, and thermal protection faults. Physical damage excluded.",
      basePrice: 3650,
      compareAtPrice: 4200,
      costPrice: 2750,
      featured: true,
      tags: ["GaN", "65W", "USB-C", "PD 3.0", "PPS"],
      specs: [
        { key: "Output Wattage", value: "65W Max (PD 3.0 / PPS)" },
        { key: "Port Configuration", value: "2x USB-C + 1x USB-A" },
        { key: "Input Voltage", value: "100-240V ~ 1.8A 50-60Hz" },
        { key: "Dimensions", value: "38.2 x 29.1 x 66.1 mm" },
        { key: "Compatibility", value: "MacBook Air/Pro, iPhone 15/16, Galaxy S24/S25, iPad Pro" },
      ],
      images: [svgUrl("Anker Nano II 65W", "3-Port GaN II Charger", "0f172a")],
      variants: [
        { name: "Matte Black / UK 3-Pin / 65W", color: "Matte Black", connectorType: "USB-C + USB-A", capacity: "65W", sku: "ANK-N2-65-BLK", barcode: "848061099011", price: 3650, compareAtPrice: 4200, costPrice: 2750, stock: 28, lowStockThreshold: 6 },
        { name: "Arctic White / UK 3-Pin / 65W", color: "Arctic White", connectorType: "USB-C + USB-A", capacity: "65W", sku: "ANK-N2-65-WHT", barcode: "848061099012", price: 3750, compareAtPrice: 4200, costPrice: 2800, stock: 4, lowStockThreshold: 6 },
      ],
    },
    {
      title: "Baseus Crystal Shine 100W Braided USB-C to USB-C Cable",
      slug: "baseus-crystal-shine-100w-usb-c-cable",
      brand: "Baseus",
      categoryId: catCables.id,
      shortDescription: "High-density braided 100W PD charging cable with integrated E-Marker smart chip and aluminum alloy housings.",
      description: "Built with 8-strand thickened tinned copper cores for stable 20V/5A 100W fast charging and 480Mbps data transfer. Features an E-Marker chip that negotiates exact current with laptops, tablets, and flagship smartphones.",
      warrantyPeriod: "6 Months Replacement Warranty",
      warrantyPolicy: "Covers charging drop-outs and connector defects under normal use.",
      basePrice: 690,
      compareAtPrice: 890,
      costPrice: 420,
      featured: true,
      tags: ["100W", "USB-C", "E-Marker", "Braided"],
      specs: [
        { key: "Max Power Output", value: "100W (20V / 5A)" },
        { key: "Connector Type", value: "USB-C to USB-C" },
        { key: "Data Transfer Rate", value: "480 Mbps (USB 2.0)" },
        { key: "Jacket Material", value: "High-Density Braided Nylon" },
        { key: "Chipset", value: "E-Marker Smart Recognition IC" },
      ],
      images: [svgUrl("Baseus 100W Cable", "Braided USB-C E-Marker", "ea580c")],
      variants: [
        { name: "Cluster Black / USB-C / 1.2m", color: "Cluster Black", connectorType: "USB-C to USB-C", capacity: "1.2m / 100W", sku: "BAS-CS-100-BLK-12", barcode: "693217260101", price: 690, compareAtPrice: 890, costPrice: 420, stock: 64, lowStockThreshold: 12 },
        { name: "Cluster Black / USB-C / 2.0m", color: "Cluster Black", connectorType: "USB-C to USB-C", capacity: "2.0m / 100W", sku: "BAS-CS-100-BLK-20", barcode: "693217260102", price: 850, compareAtPrice: 1050, costPrice: 510, stock: 42, lowStockThreshold: 10 },
        { name: "Deep Blue / USB-C / 2.0m", color: "Deep Blue", connectorType: "USB-C to USB-C", capacity: "2.0m / 100W", sku: "BAS-CS-100-BLU-20", barcode: "693217260103", price: 850, compareAtPrice: 1050, costPrice: 510, stock: 3, lowStockThreshold: 8 },
      ],
    },
    {
      title: "Ugreen Nexode Magnetic 10000mAh Qi2 MagSafe Power Bank",
      slug: "ugreen-nexode-magnetic-10000mah-power-bank",
      brand: "Ugreen",
      categoryId: catPowerBanks.id,
      shortDescription: "Snap-on 15W Qi2 magnetic wireless power bank with foldable aluminum stand and 30W bidirectional USB-C.",
      description: "Features strong 10N N52H neodymium magnets for secure alignment with iPhone 12-16 series. Supports 15W wireless fast charging and 30W wired PD fast charging with a soft silicone skin that protects phone glass.",
      warrantyPeriod: "12 Months Replacement Warranty",
      warrantyPolicy: "Covers battery cell degradation below 80% within warranty period and coil faults.",
      basePrice: 4150,
      compareAtPrice: 4800,
      costPrice: 3100,
      featured: true,
      tags: ["MagSafe", "Qi2", "10000mAh", "30W PD"],
      specs: [
        { key: "Battery Capacity", value: "10,000mAh (37Wh Airline Safe)" },
        { key: "Wireless Output", value: "15W Qi2 / 7.5W MagSafe" },
        { key: "Wired USB-C Output", value: "30W PD 3.0 Bidirectional" },
        { key: "Weight", value: "220g" },
        { key: "Compatibility", value: "iPhone 12/13/14/15/16 Series & Qi Devices" },
      ],
      images: [svgUrl("Ugreen Qi2 10000mAh", "MagSafe + 30W USB-C", "1d4ed8")],
      variants: [
        { name: "Space Gray / USB-C + Qi2 / 10000mAh", color: "Space Gray", connectorType: "MagSafe + USB-C", capacity: "10000mAh", sku: "UGR-MAG-10K-GRY", barcode: "694187622301", price: 4150, compareAtPrice: 4800, costPrice: 3100, stock: 19, lowStockThreshold: 5 },
        { name: "Titanium Silver / USB-C + Qi2 / 10000mAh", color: "Titanium Silver", connectorType: "MagSafe + USB-C", capacity: "10000mAh", sku: "UGR-MAG-10K-SLV", barcode: "694187622302", price: 4250, compareAtPrice: 4800, costPrice: 3150, stock: 11, lowStockThreshold: 5 },
      ],
    },
    {
      title: "Oraimo FreePods 4 Active Noise Cancelling Earbuds",
      slug: "oraimo-freepods-4-anc-earbuds",
      brand: "Oraimo",
      categoryId: catAudio.id,
      shortDescription: "30dB Hybrid ANC true wireless earbuds with 4-mic ENC call clarity and 35.5 hours total battery runtime.",
      description: "Tuned with HavyBass acoustic chamber and customizable EQ through the Oraimo Sound App. Sliding protective case design with USB-C AniFast charge delivering 170 minutes of playback from a 10-minute charge.",
      warrantyPeriod: "12 Months Official Warranty",
      warrantyPolicy: "Covers driver failure, charging case PCB issues, and Bluetooth pairing faults.",
      basePrice: 2850,
      compareAtPrice: 3400,
      costPrice: 2050,
      featured: true,
      tags: ["ANC", "Bluetooth 5.2", "TWS", "USB-C"],
      specs: [
        { key: "Noise Cancellation", value: "30dB Active Noise Cancellation" },
        { key: "Bluetooth Version", value: "Bluetooth 5.2 (Low Latency Game Mode)" },
        { key: "Battery Life", value: "8.5h Earbuds + 27h Case (35.5h Total)" },
        { key: "Water Resistance", value: "IPX5 Sweat & Splash Proof" },
        { key: "Charging Port", value: "USB-C Fast Charge" },
      ],
      images: [svgUrl("Oraimo FreePods 4", "30dB ANC Wireless Audio", "15803d")],
      variants: [
        { name: "Obsidian Black / USB-C / Standard", color: "Obsidian Black", connectorType: "USB-C", capacity: "35.5h Battery", sku: "ORA-FP4-BLK", barcode: "489518079101", price: 2850, compareAtPrice: 3400, costPrice: 2050, stock: 34, lowStockThreshold: 6 },
        { name: "Mist White / USB-C / Standard", color: "Mist White", connectorType: "USB-C", capacity: "35.5h Battery", sku: "ORA-FP4-WHT", barcode: "489518079102", price: 2850, compareAtPrice: 3400, costPrice: 2050, stock: 16, lowStockThreshold: 6 },
      ],
    },
    {
      title: "Anker 737 PowerCore 24K 140W Digital Display Power Bank",
      slug: "anker-737-powercore-24k-140w",
      brand: "Anker",
      categoryId: catPowerBanks.id,
      shortDescription: "Flagship 24,000mAh PD 3.1 bidirectional 140W laptop power bank with live OLED wattage telemetry screen.",
      description: "Equipped with Power Delivery 3.1 to deliver 140W single-port output for MacBook Pro 16-inch and high-wattage handheld gaming PCs. Real-time smart digital display shows input/output wattage, battery temperature, and estimated recharge time.",
      warrantyPeriod: "18 Months Official Replacement Warranty",
      warrantyPolicy: "Full unit replacement for cell or telemetry controller failure.",
      basePrice: 12900,
      compareAtPrice: 14500,
      costPrice: 10200,
      featured: true,
      tags: ["140W", "PD 3.1", "24000mAh", "Laptop"],
      specs: [
        { key: "Capacity", value: "24,000mAh / 86.4Wh (TSA Compliant)" },
        { key: "Max Output", value: "140W Bidirectional PD 3.1" },
        { key: "Ports", value: "2x USB-C + 1x USB-A" },
        { key: "Display", value: "Smart Color Wattage & Health Telemetry" },
        { key: "Recharge Time", value: "52 minutes (0-100% at 140W)" },
      ],
      images: [svgUrl("Anker 737 24K", "140W PD 3.1 PowerCore", "111827")],
      variants: [
        { name: "Graphite Black / 2x USB-C + USB-A / 24000mAh", color: "Graphite Black", connectorType: "USB-C PD 3.1", capacity: "24000mAh / 140W", sku: "ANK-737-24K-BLK", barcode: "194644098721", price: 12900, compareAtPrice: 14500, costPrice: 10200, stock: 9, lowStockThreshold: 3 },
      ],
    },
    {
      title: "Ugreen Revodok Pro 209 9-in-1 USB-C Hub (4K60 HDMI + 100W PD)",
      slug: "ugreen-revodok-pro-9-in-1-usb-c-hub",
      brand: "Ugreen",
      categoryId: catHubs.id,
      shortDescription: "CNC aluminum 9-in-1 workstation hub featuring 4K@60Hz HDMI, 1Gbps Ethernet, 10Gbps USB-C, and 100W PD pass-through.",
      description: "Designed for MacBook Pro, iPad Pro, and Windows Ultrabooks. Expands a single USB-C port into high-speed data, wired Gigabit LAN, dual SD/TF UHS-I card readers, and crisp 4K 60Hz external display output.",
      warrantyPeriod: "12 Months Replacement Warranty",
      warrantyPolicy: "Covers HDMI signal failure, Ethernet chipset malfunction, and PD pass-through faults.",
      basePrice: 3950,
      compareAtPrice: 4500,
      costPrice: 2950,
      featured: false,
      tags: ["USB-C Hub", "4K60", "100W PD", "Ethernet"],
      specs: [
        { key: "Video Output", value: "HDMI 2.0 up to 4K @ 60Hz" },
        { key: "Power Delivery", value: "100W USB-C Pass-Through (85W Host)" },
        { key: "Data Ports", value: "2x USB-A 3.2 (10Gbps) + 1x USB-C Data" },
        { key: "Networking", value: "RJ45 Gigabit Ethernet (1000Mbps)" },
        { key: "Chassis", value: "Bead-Blasted Anodized Aluminum" },
      ],
      images: [svgUrl("Ugreen 9-in-1 Hub", "4K60 HDMI + 100W PD", "334155")],
      variants: [
        { name: "Space Gray / USB-C Host / 9-in-1", color: "Space Gray", connectorType: "USB-C", capacity: "9-in-1 100W", sku: "UGR-HUB-9IN1-GRY", barcode: "694187629001", price: 3950, compareAtPrice: 4500, costPrice: 2950, stock: 15, lowStockThreshold: 4 },
      ],
    },
    {
      title: "Baseus PowerCombo 65W GaN Desktop Surge Protector Strip",
      slug: "baseus-powercombo-65w-gan-power-strip",
      brand: "Baseus",
      categoryId: catPowerStrips.id,
      shortDescription: "All-in-one 65W GaN desktop charging station combining 2 AC outlets, 2 USB-C PD ports, and 2 USB-A ports.",
      description: "Eliminates bulky brick clutter on engineering and creator desks. Features 1200J surge protection, real-time digital overload cutoff, child-safe AC shutters, and a 1.5m heavy-duty grounded cord.",
      warrantyPeriod: "12 Months Replacement Warranty",
      warrantyPolicy: "Covers internal GaN module and surge switch failure.",
      basePrice: 4450,
      compareAtPrice: 5100,
      costPrice: 3350,
      featured: true,
      tags: ["Power Strip", "65W GaN", "Surge Protector"],
      specs: [
        { key: "AC Rating", value: "2500W Max (250V / 10A)" },
        { key: "USB-C Output", value: "65W Max PD 3.0 / PPS" },
        { key: "Outlets", value: "2x Universal AC + 2x USB-C + 2x USB-A" },
        { key: "Cable Length", value: "1.5 Meter Heavy-Duty Copper" },
        { key: "Safety", value: "1200J Surge + Active Overload Relay" },
      ],
      images: [svgUrl("Baseus 65W Strip", "Desktop GaN PowerCombo", "b45309")],
      variants: [
        { name: "Matte Black / UK Plug / 65W", color: "Matte Black", connectorType: "AC + USB-C", capacity: "65W / 2500W", sku: "BAS-PC65-BLK", barcode: "693217268801", price: 4450, compareAtPrice: 5100, costPrice: 3350, stock: 2, lowStockThreshold: 5 },
        { name: "Ceramic White / UK Plug / 65W", color: "Ceramic White", connectorType: "AC + USB-C", capacity: "65W / 2500W", sku: "BAS-PC65-WHT", barcode: "693217268802", price: 4450, compareAtPrice: 5100, costPrice: 3350, stock: 12, lowStockThreshold: 5 },
      ],
    },
    {
      title: "Samsung 45W Super Fast Charging 2.0 Travel Adapter",
      slug: "samsung-45w-super-fast-charging-adapter",
      brand: "Samsung",
      categoryId: catChargers.id,
      shortDescription: "Official 45W USB-C PPS travel adapter bundled with a 5A 1.8m USB-C to USB-C cable.",
      description: "Engineered specifically for Galaxy S23/S24/S25 Ultra and Galaxy Tab S series to unlock Super Fast Charging 2.0 (0 to 65% in 30 minutes). Low standby power consumption (<5mW).",
      warrantyPeriod: "6 Months Official Warranty",
      warrantyPolicy: "Covers adapter power output failure.",
      basePrice: 2950,
      compareAtPrice: 3500,
      costPrice: 2250,
      featured: false,
      tags: ["45W", "PPS", "Samsung", "USB-C"],
      specs: [
        { key: "Output Wattage", value: "45W Max (PDO / PPS 3.3-21V)" },
        { key: "Port", value: "1x USB-C" },
        { key: "Included Cable", value: "1.8m 5A USB-C to USB-C" },
        { key: "Compatibility", value: "Galaxy S22/S23/S24/S25 Ultra, Tab S9/S10" },
      ],
      images: [svgUrl("Samsung 45W PD", "Super Fast Charger 2.0", "0f172a")],
      variants: [
        { name: "Black / UK 3-Pin / 45W + Cable", color: "Black", connectorType: "USB-C", capacity: "45W", sku: "SAM-45W-BLK", barcode: "880609429001", price: 2950, compareAtPrice: 3500, costPrice: 2250, stock: 22, lowStockThreshold: 5 },
      ],
    },
  ];

  const createdProducts: Array<{ id: string; slug: string; firstVariantId: string; title: string; price: number }> = [];

  for (const p of productSeeds) {
    const existing = await prisma.product.findUnique({
      where: { slug: p.slug },
      include: { variants: true },
    });

    if (existing) {
      createdProducts.push({
        id: existing.id,
        slug: existing.slug,
        firstVariantId: existing.variants[0]?.id ?? "",
        title: existing.title,
        price: existing.basePrice,
      });
      continue;
    }

    const created = await prisma.product.create({
      data: {
        title: p.title,
        slug: p.slug,
        brandId: brandMap.get(p.brand) ?? null,
        categoryId: p.categoryId,
        shortDescription: p.shortDescription,
        description: p.description,
        warrantyPeriod: p.warrantyPeriod,
        warrantyPolicy: p.warrantyPolicy,
        basePrice: p.basePrice,
        compareAtPrice: p.compareAtPrice,
        costPrice: p.costPrice,
        featured: p.featured,
        tags: p.tags,
        specs: p.specs,
        images: p.images,
        variants: {
          create: p.variants.map((v) => ({
            name: v.name,
            color: v.color,
            connectorType: v.connectorType,
            capacity: v.capacity,
            sku: v.sku,
            barcode: v.barcode,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            costPrice: v.costPrice,
            image: p.images[0],
            stock: v.stock,
            lowStockThreshold: v.lowStockThreshold,
          })),
        },
      },
      include: { variants: true },
    });

    for (const v of created.variants) {
      await prisma.stockLedger.create({
        data: {
          variantId: v.id,
          productId: created.id,
          type: StockMovementType.STOCK_IN,
          quantityChange: v.stock,
          previousStock: 0,
          newStock: v.stock,
          reason: "Initial inventory opening stock",
          referenceId: "INIT-SEED",
          actorId: adminUser.id,
          actorName: adminUser.name,
        },
      });
    }

    createdProducts.push({
      id: created.id,
      slug: created.slug,
      firstVariantId: created.variants[0]?.id ?? "",
      title: created.title,
      price: created.basePrice,
    });
  }

  // 10. Active Flash Sale
  const flashEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const flashStart = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const flashSale = await prisma.flashSale.upsert({
    where: { slug: "power-upgrade-flash-sale" },
    update: { endAt: flashEnd, isActive: true },
    create: {
      title: "Power Hardware Flash Drop",
      slug: "power-upgrade-flash-sale",
      description: "Limited-allocation factory direct pricing on GaN chargers, 100W cables, and ANC audio.",
      bannerImage: svgUrl("Flash Drop", "Up to 25% Off GaN Hardware", "ea580c"),
      startAt: flashStart,
      endAt: flashEnd,
      isActive: true,
    },
  });

  const flashTargets = createdProducts.slice(0, 4);
  for (const fp of flashTargets) {
    await prisma.flashSaleItem.upsert({
      where: { flashSaleId_productId: { flashSaleId: flashSale.id, productId: fp.id } },
      update: {},
      create: {
        flashSaleId: flashSale.id,
        productId: fp.id,
        variantId: fp.firstVariantId || null,
        flashPrice: Math.round(fp.price * 0.85),
        stockCap: 25,
        soldCount: Math.floor(Math.random() * 8) + 3,
      },
    });
  }

  // 11. Coupons
  await prisma.coupon.upsert({
    where: { code: "VOLT10" },
    update: {},
    create: {
      code: "VOLT10",
      description: "10% off orders above 1,500 BDT (up to 500 BDT discount)",
      type: "PERCENTAGE",
      value: 10,
      minSpend: 1500,
      maxDiscount: 500,
      usageLimit: 500,
      perUserLimit: 3,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "FLAT250" },
    update: {},
    create: {
      code: "FLAT250",
      description: "Flat 250 BDT off orders above 2,500 BDT",
      type: "FIXED",
      value: 250,
      minSpend: 2500,
      usageLimit: 200,
      perUserLimit: 2,
      isActive: true,
    },
  });

  // 12. Blog Posts
  const blogSeeds = [
    {
      title: "GaN vs Silicon Chargers: Thermal Efficiency and Wattage Density Explained",
      slug: "gan-vs-silicon-chargers-explained",
      category: "Charging Tech",
      coverImage: svgUrl("GaN Architecture", "Thermal & Power Engineering", "0f172a"),
      excerpt: "Why Gallium Nitride semiconductors cut wall-adapter volume in half while running significantly cooler under 65W to 140W loads.",
      content: "Gallium Nitride (GaN) is a wide-bandgap semiconductor material that conducts electrons at substantially higher switching frequencies than traditional silicon MOSFETs.\n\nBecause GaN transistors switch faster with lower switching losses, transformer coils and capacitors inside a 65W or 140W charger can be miniaturized without sacrificing thermal headroom.\n\nWhen selecting a multi-port GaN charger, always verify Programmable Power Supply (PPS) support if you use Samsung flagship devices, and USB PD 3.1 Extended Power Range (EPR) for 140W laptop workloads.",
      tags: ["GaN", "USB-PD", "Engineering"],
      authorName: "Tariqul Hasan",
      authorId: adminUser.id,
      isPublished: true,
      publishedAt: new Date(Date.now() - 4 * 86400000),
    },
    {
      title: "Understanding USB-C E-Marker Chips: Why Your 100W Charger Stops at 60W",
      slug: "usb-c-emarker-chips-100w-guide",
      category: "Cables & Standards",
      coverImage: svgUrl("E-Marker Guide", "5A 100W / 240W USB-C Spec", "ea580c"),
      excerpt: "Standard USB-C cables cap out at 3A (60W). Learn how embedded E-Marker ICs unlock safe 5A power delivery up to 240W.",
      content: "USB Power Delivery limits unchipped Type-C cables to 3 Amps (60W at 20V) as a hardware safety guardrail.\n\nTo safely carry 5 Amps for 100W (20V/5A) or 240W (48V/5A EPR), the cable connector must house an electronic marker chip (E-Marker) that communicates wire gauge, current rating, and data lane capability to both the charger and laptop during handshake.\n\nAlways inspect the connector spec before pairing a cable with a 65W+ GaN brick.",
      tags: ["USB-C", "E-Marker", "100W"],
      authorName: "Nadia Rahman",
      authorId: adminUser.id,
      isPublished: true,
      publishedAt: new Date(Date.now() - 9 * 86400000),
    },
    {
      title: "Airline Power Bank Limits: Calculating Watt-Hours (Wh) Before You Fly",
      slug: "airline-power-bank-watt-hour-limits",
      category: "Buying Guide",
      coverImage: svgUrl("Travel Power", "IATA 100Wh Compliance", "1d4ed8"),
      excerpt: "How to convert mAh to Watt-Hours and why 24,000mAh to 27,000mAh is the maximum legal carry-on ceiling.",
      content: "Civil aviation authorities regulate lithium-ion power banks by Watt-Hours (Wh), not milliamp-hours (mAh). The universal carry-on threshold without airline pre-approval is 100Wh.\n\nFormula: Wh = (mAh x Nominal Voltage 3.7V) / 1000.\n\nA 24,000mAh pack like the Anker 737 equals 88.8Wh, making it fully compliant for cabin baggage worldwide. Never pack lithium power banks in checked luggage.",
      tags: ["Power Bank", "Travel", "Safety"],
      authorName: "Tariqul Hasan",
      authorId: adminUser.id,
      isPublished: true,
      publishedAt: new Date(Date.now() - 14 * 86400000),
    },
  ];

  for (const post of blogSeeds) {
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: {},
      create: post,
    });
  }

  // 13. Reviews
  const existingReviews = await prisma.review.count();
  if (existingReviews === 0 && createdProducts.length >= 4) {
    await prisma.review.createMany({
      data: [
        {
          productId: createdProducts[0].id,
          userId: customerUser.id,
          reviewerName: "Rafiqul Islam",
          reviewerEmail: "rafiq@example.com",
          rating: 5,
          title: "Runs cool even charging MacBook Air and iPhone together",
          comment: "Measured 61W sustained draw with a USB-C power meter. Zero coil whine and very tight grip in UK 3-pin wall sockets.",
          status: "APPROVED",
          adminReply: "Thank you for the detailed telemetry feedback. Your 18-month warranty is registered with your invoice.",
          adminRepliedAt: new Date(),
        },
        {
          productId: createdProducts[0].id,
          reviewerName: "Sajid Mahmud",
          rating: 4,
          title: "Compact build, slightly heavy on loose sockets",
          comment: "Charging speed is rock solid. Just make sure your wall outlet is not loose since the charger is dense.",
          status: "APPROVED",
        },
        {
          productId: createdProducts[1].id,
          reviewerName: "Tanvir Ahmed",
          rating: 5,
          title: "True 100W E-Marker cable",
          comment: "Tested with a 100W Lenovo ThinkPad charger and it negotiates 20V/4.8A cleanly. Braiding feels durable.",
          status: "APPROVED",
        },
        {
          productId: createdProducts[2].id,
          reviewerName: "Mahfuz Chowdhury",
          rating: 5,
          title: "Strong magnetic hold and practical kickstand",
          comment: "Snaps firmly onto an iPhone 15 Pro with a MagSafe case. Wired 30W port tops up quickly when in a hurry.",
          status: "APPROVED",
        },
        {
          productId: createdProducts[3].id,
          reviewerName: "Nusrat Jahan",
          rating: 4,
          title: "Solid ANC for commuting in Dhaka traffic",
          comment: "Cuts out bus engine hum noticeably well for this price bracket. Battery easily lasts my entire work week.",
          status: "PENDING",
        },
      ],
    });
  }

  // 14. Sample Historical Orders (for Dashboard 14-day chart & Recent Orders)
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0 && createdProducts.length >= 4) {
    const sampleDaysAgo = [10, 8, 6, 4, 2, 1, 0];
    const statuses: OrderStatus[] = [
      OrderStatus.DELIVERED,
      OrderStatus.DELIVERED,
      OrderStatus.DELIVERED,
      OrderStatus.SHIPPED,
      OrderStatus.PROCESSING,
      OrderStatus.CONFIRMED,
      OrderStatus.PENDING,
    ];

    for (let i = 0; i < sampleDaysAgo.length; i++) {
      const p = createdProducts[i % createdProducts.length];
      const variant = await prisma.productVariant.findUnique({ where: { id: p.firstVariantId } });
      if (!variant) continue;

      const qty = (i % 2) + 1;
      const subtotal = variant.price * qty;
      const isPos = i % 3 === 0;
      const shippingFee = isPos ? 0 : 70;
      const createdAt = new Date(Date.now() - sampleDaysAgo[i] * 86400000);
      const orderNum = `${isPos ? "POS" : "VG"}-26120${i + 1}-${10400 + i * 73}`;

      await prisma.order.create({
        data: {
          orderNumber: orderNum,
          source: isPos ? OrderSource.POS : OrderSource.STOREFRONT,
          customerId: i % 2 === 0 ? customerUser.id : null,
          customerName: i % 2 === 0 ? "Rafiqul Islam" : `Customer ${i + 1}`,
          customerEmail: i % 2 === 0 ? "rafiq@example.com" : null,
          customerPhone: i % 2 === 0 ? "+8801819223344" : `+880171200010${i}`,
          shippingAddress: isPos ? "Multiplan Center Counter" : "House 14, Road 7, Dhanmondi, Dhaka",
          shippingCity: "Dhaka",
          shippingMethodId: isPos ? null : insideDhakaId,
          shippingMethodName: isPos ? "In-Store Counter Pickup" : "Inside Dhaka Standard",
          shippingFee,
          subtotal,
          discountTotal: 0,
          taxTotal: 0,
          grandTotal: subtotal + shippingFee,
          status: isPos ? OrderStatus.DELIVERED : statuses[i],
          paymentMethod: isPos ? PaymentMethod.CASH : i % 2 === 0 ? PaymentMethod.SSLCOMMERZ : PaymentMethod.COD,
          paymentStatus: isPos || i < 4 ? PaymentStatus.PAID : PaymentStatus.UNPAID,
          courierName: !isPos && i >= 2 && i <= 4 ? "Steadfast Courier" : null,
          trackingCode: !isPos && i >= 2 && i <= 4 ? `SF-BD-8891${i}` : null,
          cashierId: isPos ? adminUser.id : null,
          createdAt,
          items: {
            create: {
              productId: p.id,
              variantId: variant.id,
              productTitle: p.title,
              variantName: variant.name,
              sku: variant.sku,
              image: variant.image,
              unitPrice: variant.price,
              quantity: qty,
              discount: 0,
              lineTotal: subtotal,
            },
          },
          statusHistory: {
            create: {
              toStatus: isPos ? OrderStatus.DELIVERED : statuses[i],
              note: isPos ? "POS counter sale completed" : "Order recorded",
              actorName: adminUser.name,
              createdAt,
            },
          },
        },
      });
    }
  }

  // 15. Initial Audit Log
  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        actorName: adminUser.name,
        actorEmail: adminUser.email,
        action: "CREATE",
        module: "system",
        entityId: "seed-v1",
        summary: "Initialized VoltGear catalog, RBAC roles, and BDT currency configuration",
        afterJson: { currency: "BDT", products: createdProducts.length, roles: 4 },
      },
    });
  }

  console.log("Seed completed successfully. Admin: admin@voltgear.com / Admin@12345");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
