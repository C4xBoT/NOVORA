import { PrismaClient, MerchantKind, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const demoPassword = process.env.DEMO_PASSWORD ?? "novora-demo-2026";

async function main() {
  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const demoUsers = [
    { email: "customer@novora.local", name: "Alex Customer", role: Role.CUSTOMER },
    { email: "merchant@novora.local", name: "Sam Merchant", role: Role.MERCHANT },
    { email: "admin@novora.local", name: "Jordan Admin", role: Role.ADMIN },
    { email: "driver@novora.local", name: "Taylor Driver", role: Role.DRIVER },
    { email: "grocer@novora.local", name: "Morgan Grocer", role: Role.MERCHANT },
  ];

  const users = await Promise.all(
    demoUsers.map((user) =>
      prisma.user.upsert({
        where: { email: user.email },
        update: { name: user.name, passwordHash, role: user.role },
        create: { ...user, passwordHash },
      }),
    ),
  );
  const byEmail = new Map(users.map((user) => [user.email, user]));

  const foodOwner = byEmail.get("merchant@novora.local")!;
  const groceryOwner = byEmail.get("grocer@novora.local")!;
  const foodShop = await prisma.merchant.upsert({
    where: { slug: "cedar-kitchen" },
    update: { ownerId: foodOwner.id },
    create: {
      ownerId: foodOwner.id,
      name: "Cedar Kitchen",
      slug: "cedar-kitchen",
      description: "Comfort food, made fresh to order.",
      kind: MerchantKind.FOOD,
      address: "18 Cedar Street",
      deliveryFee: 299,
    },
  });
  const groceryShop = await prisma.merchant.upsert({
    where: { slug: "daily-market" },
    update: { ownerId: groceryOwner.id },
    create: {
      ownerId: groceryOwner.id,
      name: "Daily Market",
      slug: "daily-market",
      description: "Everyday groceries and pantry essentials.",
      kind: MerchantKind.GROCERY,
      address: "42 Market Road",
      deliveryFee: 199,
    },
  });

  const demoProducts = [
    { merchantId: foodShop.id, name: "Roasted chicken bowl", description: "Herb rice, greens, and lemon dressing.", priceCents: 1295, stock: 25 },
    { merchantId: foodShop.id, name: "Crispy halloumi wrap", description: "Warm flatbread with crunchy vegetables.", priceCents: 995, stock: 18 },
    { merchantId: foodShop.id, name: "Tomato lentil soup", description: "Slow-simmered with fresh herbs.", priceCents: 725, stock: 20 },
    { merchantId: groceryShop.id, name: "Seasonal fruit box", description: "A hand-picked mix of fresh fruit.", priceCents: 1495, stock: 12 },
    { merchantId: groceryShop.id, name: "Farm eggs", description: "Free-range, one dozen.", priceCents: 595, stock: 30 },
    { merchantId: groceryShop.id, name: "Sourdough loaf", description: "Baked fresh each morning.", priceCents: 675, stock: 16 },
  ];

  await Promise.all(
    demoProducts.map((product) =>
      prisma.product.upsert({
        where: {
          merchantId_name: {
            merchantId: product.merchantId,
            name: product.name,
          },
        },
        update: {
          description: product.description,
          priceCents: product.priceCents,
        },
        create: product,
      }),
    ),
  );

  const customer = byEmail.get("customer@novora.local")!;
  await prisma.address.upsert({
    where: { id: "demo-customer-address" },
    update: {},
    create: {
      id: "demo-customer-address",
      customerId: customer.id,
      label: "Home",
      line1: "12 Olive Lane",
      city: "Novora City",
      postalCode: "10001",
      isDefault: true,
    },
  });

  console.log(`Seeded demo accounts. Password: ${demoPassword}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
