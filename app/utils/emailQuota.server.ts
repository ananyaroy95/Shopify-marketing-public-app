import prisma from "./prisma.server";

const DEFAULT_EMAILS_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

function emailsPerHour() {
  const raw = Number(process.env.EMAILS_PER_SHOP_PER_HOUR);
  if (!Number.isInteger(raw) || raw < 1) return DEFAULT_EMAILS_PER_HOUR;
  return raw;
}

// Reserves `count` outgoing emails against this shop's hourly cap.
// The UPDATE is a single statement, so parallel requests cannot pass the limit.
export async function takeEmailQuota(shop: string, count: number) {
  const limit = emailsPerHour();
  if (count < 1 || count > limit) {
    console.warn(`Skipped ${count} emails for ${shop}: request exceeds hourly cap of ${limit}.`);
    return false;
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() - HOUR_MS);

  await prisma.emailQuota.createMany({
    data: [{ shop, windowStart: now, sent: 0 }],
    skipDuplicates: true,
  });

  const updated = await prisma.$executeRaw`
    UPDATE emailQuota
    SET sent = IF(windowStart <= ${cutoff}, ${count}, sent + ${count}),
        windowStart = IF(windowStart <= ${cutoff}, ${now}, windowStart)
    WHERE shop = ${shop}
      AND (windowStart <= ${cutoff} OR sent + ${count} <= ${limit})`;

  if (updated === 0) {
    console.warn(`Skipped ${count} emails for ${shop}: hourly cap of ${limit} reached.`);
    return false;
  }

  return true;
}

export function runInBackground(label: string, task: () => Promise<void>) {
  void task().catch((error) => {
    console.error(`${label} failed:`, error);
  });
}

export async function deleteEmailQuota(shop: string) {
  await prisma.emailQuota.deleteMany({ where: { shop } });
}
