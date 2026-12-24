// This script is used to clear the owner data from the shop
//  to run this script, use the following command: node scripts/clear-shop-owner-pii.mjs | node scripts/clear-shop-owner-pii.mjs --apply

import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

const ownerFields = [
  "ownerName",
  "ownerEmail",
  "phone",
  "address1",
  "city",
  "province",
  "country",
  "zip",
];

const ownerDataPresent = {
  OR: ownerFields.map((field) => ({
    AND: [{ [field]: { not: null } }, { [field]: { not: "" } }],
  })),
};

function filledOwnerFields(shop) {
  return ownerFields.filter((field) => {
    const value = shop[field];
    return value != null && value !== "";
  });
}

async function findShopsWithOwnerData() {
  return prisma.shop.findMany({
    where: ownerDataPresent,
    select: {
      shopDomain: true,
      ownerName: true,
      ownerEmail: true,
      phone: true,
      address1: true,
      city: true,
      province: true,
      country: true,
      zip: true,
    },
    orderBy: { shopDomain: "asc" },
  });
}

async function main() {
  const shops = await findShopsWithOwnerData();

  console.log(apply ? "H4 owner PII cleanup" : "H4 owner PII dry run");
  console.log(`Shops with owner data: ${shops.length}`);

  for (const shop of shops) {
    console.log(`${shop.shopDomain}: ${filledOwnerFields(shop).join(", ")}`);
  }

  if (!apply) {
    console.log("No changes made. Re-run with --apply to clear these fields.");
    return;
  }

  await prisma.shop.updateMany({
    data: {
      ownerName: null,
      ownerEmail: null,
      phone: null,
      address1: null,
      city: null,
      province: null,
      country: null,
      zip: null,
    },
  });

  const remaining = await prisma.shop.count({ where: ownerDataPresent });
  console.log(`Shops with owner data after: ${remaining}`);

  if (remaining !== 0) {
    console.error("H4 cleanup incomplete: owner data is still present.");
    process.exitCode = 1;
  }
}

main()
  .catch(() => {
    console.error("H4 cleanup failed.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
