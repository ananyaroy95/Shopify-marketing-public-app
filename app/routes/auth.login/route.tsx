import { redirect } from "react-router";

// Shopify's library redirects here when the shop details are missing, so this
// route must exist. Merchants must never be asked to type their shop domain.
export const loader = () => redirect("/");
