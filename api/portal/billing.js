import { cancelMembership } from "../_lib/cancelMembership.js";
import { sendSupportEmail } from "../_lib/mail.js";
import { billingDate } from "../../src/data/membership.js";
import { createHash } from "node:crypto";
import { db, requireUser } from "../_lib/firebase.js";
import { paymentConfig, stripeClient } from "../_lib/payments.js";

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") return response.status(405).json({ error: "Method not allowed." });
  try {
    const user = await requireUser(request);
    if (!user?.email_verified) return response.status(403).json({ error: "Sign in with a verified email to manage billing." });
    const email = user.email.toLowerCase();
    const { mode } = paymentConfig();
    if (request.body?.action === "cancel") {
      const item=await cancelMembership({database:db(),stripe:stripeClient(),registrationId:String(request.body.registrationId || ""),email});
      let emailSent=false;
      try { await sendSupportEmail({to:email,subject:"ItaBEES membership cancellation confirmed",text:`${item.participantName}'s ${item.programName} membership has been canceled for future billing. The last day of paid access is ${billingDate(Date.parse(item.accessEndsAt))} (Eastern time). No further automatic charges will be made for this membership. Any registration fee refund is handled separately under our training kit policy.`,idempotencyKey:`membership-cancel-${request.body.registrationId}`}); emailSent=true; } catch { /* Cancellation remains valid if email delivery is temporarily unavailable. */ }
      return response.status(200).json({canceled:true,accessEndsAt:item.accessEndsAt,emailSent});
    }
    const emailHash = createHash("sha256").update(email).digest("hex");
    const customer = await db().collection("stripeCustomers").doc(`${mode}-${emailHash}`).get();
    if (!customer.exists) return response.status(404).json({ error: "No monthly billing account was found." });
    const origin = process.env.PUBLIC_SITE_URL;
    const session = await stripeClient().billingPortal.sessions.create({ customer: customer.data().id, flow_data:{type:"payment_method_update"}, return_url: `${origin}/dashboard/my-programmes` });
    return response.status(200).json({ url: session.url });
  } catch (error) {
    return response.status(error.statusCode || 503).json({ error: "Billing management is temporarily unavailable. Contact ItaBEES support for help." });
  }
}
