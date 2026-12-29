import { Link, data, redirect, useActionData, useNavigation } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "app/shopify.server";
import { getPermissions } from "app/utils/dbPermissionStorage.server";
import FeedbackCrudForm from "app/Component/FeedbackCrudForm";
import { createFeedback, readFeedbackInput, validateFeedback } from "app/utils/feedback.server";
import type { FeedbackInput, FeedbackErrors } from "app/utils/feedback.server";
import { sendFeedbackEmail } from "app/utils/email.server";
import { sendStoreOwnerFeedbackEmail } from "app/utils/email.server";
import { getStoreOwnerEmail } from "app/utils/storeOwnerEmail.server";
import { runInBackground, takeEmailQuota } from "app/utils/emailQuota.server";

async function authorize(request: Request) {
  const auth = await authenticate.admin(request);
  const permissions = await getPermissions(auth.session.shop);
  if (permissions?.termsAccepted !== true) throw redirect("/app");
  return auth;
}

export async function loader({ request }: LoaderFunctionArgs) {
  await authorize(request);
  return null;
}

export async function action({ request }: ActionFunctionArgs) {
  const { session, admin } = await authorize(request);
  const input = readFeedbackInput(await request.formData());
  const errors = validateFeedback(input);
  if (Object.keys(errors).length) return data({ errors, values: input }, { status: 400 });
  try {
    await createFeedback(session.shop, input);
    // Create only: notify App Owner (same as previous onboarding feedback email).
    const fields = {
      companyName: input.companyName,
      brandName: input.brandName,
      websiteUrl: input.websiteUrl,
      discoverySource: input.howDidYouHear,
      associationStatus: input.associatedWithAdbuffs,
      experienceRating: input.experienceRating,
      feedback: input.feedback,
    };
    if (await takeEmailQuota(session.shop, 2)) {
      runInBackground("Feedback emails", async () => {
        await sendFeedbackEmail(session.shop, fields);
        const storeOwnerEmail = await getStoreOwnerEmail(admin, "Feedback submission");
        await sendStoreOwnerFeedbackEmail(session.shop, storeOwnerEmail, fields);
      });
    }
    return redirect("/app/feedback?message=created");
  } catch (error) {
    console.error("Failed to create feedback:", error);
    return data({ errors: { feedback: "Unable to add feedback right now." }, values: input }, { status: 500 });
  }
}

type ActionData = { errors?: FeedbackErrors; values?: FeedbackInput };

export default function NewFeedback() {
  const result = useActionData<ActionData>();
  const navigation = useNavigation();
  return <main className="custom-page"><section className="custom-panel feedback-panel"><Link className="wizard-back" to="/app/feedback">← Back to Feedback</Link><p className="custom-eyebrow">Adbuffs Onboard</p><h1 className="custom-title">Add Feedback</h1><p className="custom-intro">Capture feedback for this Shopify store.</p><FeedbackCrudForm mode="create" values={result?.values} errors={result?.errors} submitting={navigation.state !== "idle"} /></section></main>;
}
