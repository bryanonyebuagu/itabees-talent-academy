import { privatePricing } from "../_lib/programPricing.js";
import { db, requireUser } from "../_lib/firebase.js";

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (!["GET","PATCH"].includes(request.method)) return response.status(405).json({ error: "Method not allowed." });
  try {
    const user = await requireUser(request, "admin");
    if (!user) return response.status(403).json({ error: "Administrator access is required." });
    const database = db();
    if (request.method === "PATCH") {
      const { mentorshipMemberRateCents, mentorshipCheckoutConfirmed } = request.body || {};
      if (!Number.isSafeInteger(mentorshipMemberRateCents) || mentorshipMemberRateCents < 200 || mentorshipMemberRateCents > 7500 || typeof mentorshipCheckoutConfirmed !== "boolean") return response.status(400).json({ error: "Enter a mentorship member rate from $2 to $75 and confirm the checkout setting." });
      await database.collection("academySettings").doc("pricing").set({ mentorshipMemberRateCents, mentorshipCheckoutConfirmed, updatedAt:new Date().toISOString(), updatedBy:user.uid }, { merge:true });
      return response.status(200).json({ privatePricing:await privatePricing(database) });
    }
    const [registrations, tickets, assistance, applications] = await Promise.all([database.collection("registrations").orderBy("createdAt", "desc").get(), database.collection("supportTickets").orderBy("updatedAt", "desc").get(), database.collection("financialAssistanceRequests").orderBy("createdAt", "desc").get(), database.collection("programApplications").orderBy("createdAt", "desc").get()]);
    return response.status(200).json({ privatePricing:await privatePricing(database), applicationRequests: applications.docs.map(doc => ({ id: doc.id, ...doc.data() })), registrations: registrations.docs.map(doc => ({ id: doc.id, ...doc.data() })), tickets: tickets.docs.map(doc => ({ id: doc.id, ...doc.data() })), assistanceRequests: assistance.docs.map(doc => ({ id: doc.id, ...doc.data() })) });
  } catch { return response.status(503).json({ error: "Admin information is temporarily unavailable." }); }
}
