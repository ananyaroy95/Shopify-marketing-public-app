import { Prisma } from "@prisma/client";
import prisma from "./prisma.server";

export async function hasProcessedWebhook(id: string) {
  const existing = await prisma.processedWebhook.findUnique({
    where: { id },
    select: { id: true },
  });

  return Boolean(existing);
}

export async function markWebhookProcessed(id: string) {
  try {
    await prisma.processedWebhook.create({ data: { id } });
    return true;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return false;
    }
    throw error;
  }
}
