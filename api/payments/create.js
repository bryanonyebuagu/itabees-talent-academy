import { assertNoLiveTestPayment } from '../_lib/testMemberships.js';
import { prepareGroupCheckout } from "../_lib/membershipBilling.js";
import { createHash, randomUUID } from "node:crypto";
import { CHECKOUT_PROGRAMS } from "../../src/data/checkoutPrograms.js";
import { paymentConfig, respondError, stripeClient } from "../_lib/payments.js";
import { auth, db, requireUser } from "../_lib/firebase.js";
import { privatePricing, programQuote, verifyPlayerMembership } from "../_lib/programPricing.js";
import { formTypeForProgram } from "../../src/data/applicationForms.js";
import { applicationAnswers } from "../_lib/application.js";

const ACADEMY_NAME = "ItaBEES Talent Academy";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (value, max = 120) => String(value || "").trim().slice(0, max);
async function findExistingAccount(email) {
  try { return await auth().getUserByEmail(email); } catch (error) {
    if (error.code === 'auth/user-not-found') return null;
    return null;
  }
}
export function createPaymentHandler({ databaseProvider = db, configProvider = paymentConfig, stripeProvider = stripeClient, userProvider = requireUser, pricingProvider = privatePricing, nowProvider = Date.now, accountProvider = findExistingAccount } = {}) { return async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method === "GET" && request.query?.action === "pricing") {
    try { return response.status(200).json(await pricingProvider(databaseProvider())); } catch (error) { console.error("Program pricing connection failed", error.code || error.name, error.message); return response.status(503).json({ error: "Program pricing is temporarily unavailable." }); }
  }
  if (request.method !== "POST") return response.status(405).json({ error: "Method not allowed." });
  try {
    const { publishableKey, mode } = configProvider();
    const stripe = stripeProvider();
    const input = request.body || {};
    if (input.applicationType === "financial-assistance") return response.status(400).json({ error: "Submit financial assistance through the assistance application form. Payment is not required." });
    const database = databaseProvider();
    if(mode === "live") await assertNoLiveTestPayment({database,user:await userProvider(request),email:input.email});
    if (input.resumeToken) {
      if (!/^[0-9a-f-]{36}$/.test(input.resumeToken)) return response.status(400).json({ error: "Invalid registration link." });
      const draftRef = database.collection("registrationDrafts").doc(createHash("sha256").update(input.resumeToken).digest("hex"));
      const draft = (await draftRef.get()).data();
      if (!draft || draft.expiresAt.toMillis() < Date.now()) return response.status(410).json({ error: "This registration link has expired. Start a new registration or contact ItaBEES if you already paid." });
      const { record, registration } = draft;
      if(mode === "live") await assertNoLiveTestPayment({database,email:record.email});
      const program = CHECKOUT_PROGRAMS.find(item => item.id === record.programId);
      if (["private-training","mentorship"].includes(formTypeForProgram(program))) {
        if (!["Yes","No"].includes(registration.application?.currentMember)) return response.status(410).json({ error: "Please complete the updated private program application before paying." });
        const pricing = await pricingProvider(database);
        if (program.id === "player-mentorship" && !pricing.mentorshipCheckoutConfirmed) return response.status(409).json({ error: "Mentorship checkout is awaiting academy pricing confirmation." });
        if (registration.application.currentMember === "Yes") await verifyPlayerMembership({ request, database, stripe, registration, userProvider });
      }
      if (program.duration === "Monthly") {
        if (!record.billingConsentAt) return response.status(400).json({error:"Authorize the monthly billing terms before continuing."});
        return response.status(200).json(await prepareGroupCheckout({database,stripe,record,registration,program,mode,resumeToken:input.resumeToken,now:nowProvider()}));
      }
      const amountCents = draft.checkoutAmountCents ?? record.amountCents;
      if (draft.checkoutAmountCents === undefined) await draftRef.update({ checkoutAmountCents: amountCents });
      record.amountCents = amountCents;
      let intent, clientSecret;
      {
        intent = await stripe.paymentIntents.create({ amount: amountCents, currency: record.currency, automatic_payment_methods: { enabled: true }, receipt_email: record.email, description: `${ACADEMY_NAME} · ${record.title}`, metadata: { reference: record.reference, kind: record.kind, programId: record.programId } }, { idempotencyKey: record.reference });
        clientSecret = intent.client_secret;
      }
      await database.runTransaction(async transaction => {
        const paymentRef = database.collection("payments").doc(intent.id);
        if ((await transaction.get(paymentRef)).exists) return;
        transaction.create(paymentRef, { ...record, intentId: intent.id });
        transaction.create(database.collection("registrations").doc(intent.id), { ...registration, programId: record.programId, programName: record.title, duration: record.duration, frequency: record.frequency || "", sessionLabel: record.sessionLabel || "", standardAmountCents: record.standardAmountCents || amountCents, memberDiscountCents: record.memberDiscountCents || 0, amountCents, reference: record.reference, subscriptionId: record.subscriptionId || null, status: "payment_pending", createdAt: record.createdAt });
      });
      return response.status(200).json({ clientSecret, publishableKey, mode, intentId: intent.id, accessToken: record.accessToken, reference: record.reference, amountCents, recurring: Boolean(record.subscriptionId), standardAmountCents: record.standardAmountCents || amountCents, memberDiscountCents: record.memberDiscountCents || 0, membershipVerified: record.membershipVerified || false, sessionLabel: record.sessionLabel || "", programId: record.programId, paid: intent.status === "succeeded" || intent.status === "processing" });
    }
    const kind = input.kind === "donation" ? "donation" : input.kind === "program" ? "program" : null;
    const email = clean(input.email, 254).toLowerCase();
    const name = clean(input.guardianFirstName && input.guardianLastName ? `${input.guardianFirstName} ${input.guardianLastName}` : input.name);
    if (!kind || !name || !emailPattern.test(email)) return response.status(400).json({ error: "Enter a name and valid email address." });
    let amountCents, title, programId = "", duration = "", registration = null, quote = null;
    if (kind === "program") {
      let program = CHECKOUT_PROGRAMS.find(item => item.id === input.programId);
      if (!program) return response.status(400).json({ error: "Choose a valid program." });
      try {
        const type = formTypeForProgram(program);
        if (input.applicationType !== type) throw new Error("Complete the application form for your selected program.");
        registration = applicationAnswers(input, type);
        if (registration.application.financialAssistance === "Yes") throw new Error("Submit your financial assistance application before paying. No payment is required for review.");
        quote = await programQuote({ programId:program.id, input, registration, database, stripe, request, userProvider, pricingProvider });
        program = quote.program;
        if (program.duration === "Monthly" && input.billingConsent !== true) throw new Error("Authorize the recurring billing and refund terms before continuing.");
        registration.application.membershipVerified = quote.membershipVerified;
        registration.application.memberDiscountCents = quote.memberDiscountCents;
      } catch (error) { return response.status(error.statusCode || 400).json({ error: error.message }); }
      amountCents = quote.amountCents;
      title = program.name;
      programId = program.id;
      duration = program.duration;
    } else {
      // Require exact cents and apply an independent server-side range check.
      const amount = Number(input.amountCents);
      if (!Number.isSafeInteger(amount) || amount < 200 || amount > 100000000) return response.status(400).json({ error: "Enter a donation between $2 and $1,000,000." });
      amountCents = amount;
      title = "ItaBEES Talent Academy donation";
    }
    const existingAccount = kind === "program" ? await userProvider(request).catch(() => null) : null;
    const registeredAccount = kind === "program" ? await accountProvider(email) : null;
    const reference = randomUUID();
    const accessToken = randomUUID();
    const record = { ...(duration === "Monthly" ? {billingConsentAt:new Date(nowProvider()).toISOString(),billingTermsVersion:"2026-12-07"} : {}), reference, accessToken, existingUser: Boolean(registeredAccount || (existingAccount?.email_verified && existingAccount.email?.toLowerCase() === email)), kind, title, programId, duration, standardAmountCents:quote?.standardAmountCents || amountCents, memberDiscountCents:quote?.memberDiscountCents || 0, membershipVerified:quote?.membershipVerified || false, sessionLabel:quote?.sessionLabel || "", frequency: quote?.program.duration === "Monthly" ? quote.sessionLabel : "", amountCents, currency: "usd", email, name, participantName: kind === "program" ? registration.participantName : "", guardianName: kind === "program" ? registration.guardianName : "", age: kind === "program" ? registration.age : null, phone: clean(input.phone, 30), anonymous: kind === "donation" && input.anonymous === true, status: "pending", createdAt: new Date().toISOString() };
    if (kind === "program") {
      const token = randomUUID();
      record.setupToken = randomUUID();
      const draftRef = database.collection("registrationDrafts").doc(createHash("sha256").update(token).digest("hex"));
      const deliveryRef = database.collection("registrationEmailLimits").doc(createHash("sha256").update(email).digest("hex"));
      const allowed = await database.runTransaction(async transaction => {
        const now = Date.now();
        const lastDelivery = (await transaction.get(deliveryRef)).data();
        if (lastDelivery && lastDelivery.expiresAt.toMillis() > now) return false;
        transaction.set(deliveryRef, { expiresAt: new Date(now + 60_000) });
        transaction.create(draftRef, { record, registration, expiresAt: new Date(now + 23 * 60 * 60 * 1000) });
        return true;
      });
      if (!allowed) return response.status(429).json({ error: "Please wait a minute before starting another registration." });
      // Prepare checkout immediately; retain draft tokens for safe retries and older email links.
      return handler({ headers: request.headers || {}, body: { resumeToken: token }, method: "POST" }, response);
    }
    const intent = await stripe.paymentIntents.create({ amount: amountCents, currency: "usd", automatic_payment_methods: { enabled: true }, receipt_email: email, description: title.includes(ACADEMY_NAME) ? title : `${ACADEMY_NAME} · ${title}`, metadata: { reference, kind, programId } }, { idempotencyKey: reference });
    record.intentId = intent.id;
    await database.collection("payments").doc(intent.id).set(record);
    return response.status(200).json({ clientSecret: intent.client_secret, publishableKey, mode, intentId: intent.id, accessToken, reference, amountCents, title });
  } catch (error) { return error.statusCode ? response.status(error.statusCode).json({error:error.message}) : respondError(response, error); }
}; }
export default createPaymentHandler();
