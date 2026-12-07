// Published ItaBEES pricing. The server determines the Stripe mode and sibling price.
export const CHECKOUT_PROGRAMS = [
  { id: "recreational-one-day", name: "Recreational Group Training", description: "Group training · 1 day per week", amountCents: 6900, family: "recreational", daysPerWeek: 1, duration: "Monthly", siblingDiscountCents: 1000 },
  { id: "recreational-two-days", name: "Recreational Group Training", description: "Group training · 2 days per week", amountCents: 9900, family: "recreational", daysPerWeek: 2, duration: "Monthly", siblingDiscountCents: 1000 },
  { id: "elite-one-day", name: "Elite Group Training", description: "Group training · 1 day per week", amountCents: 8900, family: "elite", daysPerWeek: 1, duration: "Monthly", siblingDiscountCents: 1000 },
  { id: "elite-two-days", name: "Elite Group Training", description: "Group training · 2 days per week", amountCents: 11900, family: "elite", daysPerWeek: 2, duration: "Monthly", siblingDiscountCents: 1000 },
  { id: "recreational-single-session", name: "Recreational Group Training", description: "Single group training session · non-members", amountCents: 2500, family: "recreational", duration: "Per session", billingMode: "single-session" },
  { id: "elite-single-session", name: "Elite Group Training", description: "Single group training session · non-members", amountCents: 3500, family: "elite", duration: "Per session", billingMode: "single-session" },
  { id: "private-training-member", name: "One-on-One Soccer Training", description: "60-minute private session · active members", amountCents: 6000, duration: "Per session" },
  { id: "private-training-nonmember", name: "One-on-One Soccer Training", description: "60-minute private session · non-members", amountCents: 7500, duration: "Per session" },
  { id: "player-mentorship", name: "Private Player Mentorship", description: "30-minute session with a current or former professional soccer player", amountCents: 7500, duration: "Per session" },
];

export const PRICE_ON_REQUEST = [
  { name: "Soccer Clinics & Camps", description: "Scheduled events", price: "Pricing posted with each event" },
  { name: "International Soccer & Cultural Experiences", description: "Scheduled trips", price: "Pricing announced when trip details are confirmed" },
];

export const formatCheckoutAmount = cents => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export function resolveGroupProgram(programId, frequency) {
  const base = CHECKOUT_PROGRAMS.find(program => program.id === programId && program.duration === "Monthly");
  if (!base || !["1", "2"].includes(String(frequency))) throw new Error("Choose how many days per week you would like to train.");
  return CHECKOUT_PROGRAMS.find(program => program.family === base.family && program.daysPerWeek === Number(frequency));
}
