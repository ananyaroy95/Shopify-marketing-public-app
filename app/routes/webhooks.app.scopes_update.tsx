import type { ActionFunctionArgs } from "react-router";
import { updateSessionScope } from "app/utils/dbSessionStorage.server";
import { verifyWebhookHmac } from "app/utils/verifyWebhookHmac.server";

// Uses our own HMAC check because authenticate.webhook() can also refresh the
// access token, and a failed refresh would fail the webhook.
export const action = async ({ request }: ActionFunctionArgs) => {
  const result = await verifyWebhookHmac(request);
  if (!result.ok) return result.response;

  const shop = request.headers.get("x-shopify-shop-domain");
  const { current } = JSON.parse(result.rawBody);
  if (!shop || !Array.isArray(current)) {
    return new Response("Invalid payload", { status: 400 });
  }

  // On a 500 Shopify sends the webhook again.
  const saved = await updateSessionScope(shop, current.join(","));
  return new Response(null, { status: saved ? 200 : 500 });
};
