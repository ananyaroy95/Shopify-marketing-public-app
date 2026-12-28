import type { LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";

import styles from "./styles.module.css";

const APP_STORE_URL = "https://apps.shopify.com/adbuffs-onboard";

export const meta = () => [{ title: "Adbuffs Onboard" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  return null;
};

export default function LandingPage() {
  return (
    <main className={styles.index}>
      <div className={styles.content}>
        <h1 className={styles.heading}>Adbuffs Onboard</h1>
        <p className={styles.text}>
          Connect your Shopify store with Adbuffs. See today&apos;s orders and
          customers, calculate your ROI and share feedback in one place.
        </p>
        <a className={styles.button} href={APP_STORE_URL} target="_blank" rel="noreferrer">
          View on Shopify App Store
        </a>
      </div>
    </main>
  );
}
