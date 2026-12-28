import type { Config } from "@react-router/dev/config";

function hostFrom(value: string | undefined) {
  if (!value || value === "0.0.0.0") return undefined;

  try {
    const url = value.includes("://") ? value : `https://${value}`;
    const host = new URL(url).host;
    if (!host || host === "0.0.0.0" || host.startsWith("localhost")) {
      return undefined;
    }
    return host;
  } catch {
    return undefined;
  }
}

const allowedActionOrigins = [
  ...new Set(
    [process.env.APP_URL, process.env.HOST, process.env.SHOPIFY_APP_URL]
      .map(hostFrom)
      .filter((host): host is string => Boolean(host)),
  ),
];

export default {
  allowedActionOrigins,
} satisfies Config;