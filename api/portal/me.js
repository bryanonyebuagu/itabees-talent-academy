import { db, requireUser } from "../_lib/firebase.js";

export function createMemberDashboardHandler({database=db,verify=requireUser}={}) {
return async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "GET") return response.status(405).json({ error: "Method not allowed." });
  try {
    const user = await verify(request);
    if (!user) return response.status(401).json({ error: "Sign in to view your dashboard." });
    if (!user.email_verified) return response.status(403).json({ error: "Verify your email before opening the dashboard." });
    const snapshot = await database().collection("registrations").where("email", "==", user.email.toLowerCase()).get();
    const registrations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a,b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    const now = Date.now();
    const isCurrent = item => item.paidAt && ["active", "awaiting_admin", "billing_past_due"].includes(item.status) && (!item.paidThroughAt || item.paidThroughAt > now) && (!item.accessEndsAt || Date.parse(item.accessEndsAt) > now);
    const active = registrations.filter(isCurrent);
    const pastPrograms = registrations.filter(item => item.paidAt && !isCurrent(item)).map(item => ({...item, status:item.status === "active" ? "ended" : item.status}));
    return response.status(200).json({ email: user.email, registrations: active, pastPrograms, memberships: registrations.filter(item=>item.duration === "Monthly" && item.paidAt), pendingApproval: registrations.some(item => item.status === "awaiting_admin"), billingPastDue: registrations.some(item => item.status === "billing_past_due") });
  } catch { return response.status(503).json({ error: "Dashboard information is temporarily unavailable." }); }
}

}
export default createMemberDashboardHandler();
