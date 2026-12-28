import prisma from "./prisma.server";
import type { PermissionKey } from "./consent";

export type PermissionData = {
  permissions: Record<PermissionKey, boolean>;
  termsAccepted: boolean;
  termsVersion: string;
};

export async function savePermissions(shop: string, payload: PermissionData) {
  const shopRecord = await prisma.shop.findUnique({
    where: { shopDomain: shop },
    select: { id: true },
  });

  if (!shopRecord) {
    throw new Error(`Shop not found: ${shop}`);
  }

  const consent = {
    orders: payload.permissions.orders,
    customers: payload.permissions.customers,
    analytics: payload.permissions.analytics,
    // No longer asked for: the app does not request these data types.
    products: false,
    marketing: false,
    finance: false,
    termsAccepted: payload.termsAccepted,
    consentedAt: new Date(),
    termsVersion: payload.termsVersion,
  };

  await prisma.permission.upsert({
    where: { shopId: shopRecord.id },
    create: { shopId: shopRecord.id, ...consent },
    update: consent,
  });
}

export async function getPermissions(shop: string) {
  const shopRecord = await prisma.shop.findUnique({
    where: { shopDomain: shop },
    select: { id: true },
  });

  if (!shopRecord) return null;

  const permission = await prisma.permission.findUnique({
    where: { shopId: shopRecord.id },
  });

  if (!permission) return null;

  return {
    permissions: {
      orders: permission.orders,
      customers: permission.customers,
      analytics: permission.analytics,
    },
    termsAccepted: permission.termsAccepted,
    greetingShown: permission.greetingShown,
    updatedAt: permission.updatedAt.toISOString(),
  };
}

export async function markGreetingShown(shop: string) {
  const shopRecord = await prisma.shop.findUnique({
    where: { shopDomain: shop },
    select: { id: true },
  });

  if (!shopRecord) return;

  await prisma.permission.update({
    where: { shopId: shopRecord.id },
    data: { greetingShown: true },
  });
}

export async function deletePermissions(shop: string): Promise<boolean> {
  const shopRecord = await prisma.shop.findUnique({
    where: { shopDomain: shop },
    select: { id: true },
  });

  if (!shopRecord) return false;

  const result = await prisma.permission.deleteMany({
    where: { shopId: shopRecord.id },
  });

  return result.count > 0;
}
