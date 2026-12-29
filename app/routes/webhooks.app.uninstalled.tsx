import { deletePermissions } from "app/utils/dbPermissionStorage.server";
import { markShopUninstalled } from "app/utils/dbShopStorage.server";
import { findSessionIdsByShop, deleteSessions } from "app/utils/dbSessionStorage.server";
import { sendAppUninstalledEmail } from "app/utils/email.server";
import { hasProcessedWebhook, markWebhookProcessed } from "app/utils/processedWebhook.server";
import { verifyWebhookHmac } from "app/utils/verifyWebhookHmac.server";
import { runInBackground, takeEmailQuota } from "app/utils/emailQuota.server";

export async function action({ request }: { request: Request }) {
  const result = await verifyWebhookHmac(request);
  if (!result.ok) return result.response;

  const payload = JSON.parse(result.rawBody);
  const shop = payload.myshopify_domain;
  const webhookId = request.headers.get("x-shopify-webhook-id")?.trim() || "";

  if (!shop) {
    return new Response("No shop domain", { status: 400 });
  }

  if (webhookId && (await hasProcessedWebhook(webhookId))) {
    return new Response("OK", { status: 200 });
  }

  // Reset onboarding on uninstall so a reinstall goes through the full
  // checklist → greeting flow again, rather than jumping straight to the
  // "already set up" view from a prior install.
  await deleteSessions(await findSessionIdsByShop(shop));
  await deletePermissions(shop);
  await markShopUninstalled(shop);

  if (webhookId) {
    const claimed = await markWebhookProcessed(webhookId);
    if (!claimed) {
      return new Response("OK", { status: 200 });
    }
  }

  if (await takeEmailQuota(shop, 1)) {
    runInBackground("Uninstall email", async () => {
      await sendAppUninstalledEmail(shop);
    });
  }

  return new Response("OK", { status: 200 });
}
