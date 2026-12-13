/**
 * Shared Help & Support content.
 *
 * Kept outside `app/` because every file in `app/` becomes a route. The help
 * hub uses the FAQ list for search, and every help screen uses the same
 * company details so the app never shows placeholder contact information.
 */

export const SUPPORT = {
  legalName: "Fyxo Spaces Private Limited",
  address:
    "716, 7th Floor, Spectrum Central, 100 Feet Road, Indiranagar, Bengaluru 560038",
  city: "Bengaluru",
  state: "Karnataka",
  supportEmail: "support@fyxo.ai",
  grievanceName: "Grievance Officer",
  grievanceEmail: "support@fyxo.ai",
  website: "https://restartmatrimony.com",
  lastUpdated: "30 September 2026",
} as const;

export const FAQ_CATEGORIES = [
  "Getting started",
  "Profile & privacy",
  "Verification",
  "Premium",
  "Safety",
] as const;

export type FaqCategory = (typeof FAQ_CATEGORIES)[number];

export type FaqItem = {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "who-can-join",
    category: "Getting started",
    question: "Who can join Restart Matrimony?",
    answer:
      "Anyone looking to marry again: divorced, widowed or separated men and women, and single parents. It is also open to people marrying for the first time who want a partner comfortable with a previous chapter.",
  },
  {
    id: "profile-for-family",
    category: "Getting started",
    question: "Can I create a profile for my son or daughter?",
    answer:
      "Yes. When you start, Matchmaker AI asks who the profile is for. Parents, siblings and cousins can set it up, and the person the profile is about is confirmed through KYC.",
  },
  {
    id: "matchmaker-ai-profile",
    category: "Getting started",
    question: "Does Matchmaker AI write my profile for me?",
    answer:
      "Matchmaker AI asks one gentle question at a time and turns your answers into profile text. You can edit or remove anything it writes before your profile goes live.",
  },
  {
    id: "previous-marriage",
    category: "Profile & privacy",
    question: "Do I have to share why my last marriage ended?",
    answer:
      "No. Relationship background, children, health and community questions all include \u201CPrefer not to say\u201D. You decide how much appears on your profile.",
  },
  {
    id: "hide-or-delete",
    category: "Profile & privacy",
    question: "Can I hide my profile or delete my account?",
    answer:
      "Yes. You can hide your profile or delete your account from account settings at any time. When you delete your account, your profile is removed from the app and your data is deleted or anonymised, except records we must keep by law.",
  },
  {
    id: "verification-documents",
    category: "Verification",
    question: "What do I need for verification?",
    answer:
      "A short guided face scan, a government photo ID such as Aadhaar or a driving licence, and proof of address. Your documents and face scan are never shown to other members.",
  },
  {
    id: "verification-time",
    category: "Verification",
    question: "How long does verification take?",
    answer:
      "Once you submit your face scan and ID, the review usually finishes within 24 hours. If something does not match, you can re-verify from the app.",
  },
  {
    id: "talk-without-number",
    category: "Safety",
    question: "Can I talk to a match without sharing my number?",
    answer:
      "Yes. Messages, voice notes, voice calls and video calls all happen inside the app, so your phone number and email stay private.",
  },
  {
    id: "report-or-block",
    category: "Safety",
    question: "How do I report or block someone?",
    answer:
      "Open their profile or chat and choose Report or Block. Our team reviews every report. If someone threatens you or asks for money, stop the conversation and contact support.",
  },
  {
    id: "premium-cost",
    category: "Premium",
    question: "What does Premium cost?",
    answer:
      "Restart Matrimony Premium is \u20B9150.99 per month. Restart Matrimony Free costs nothing and includes Matchmaker AI, verification, daily matches and chat requests.",
  },
  {
    id: "cancel-premium",
    category: "Premium",
    question: "How do I cancel Premium?",
    answer:
      "Premium renews automatically. You can cancel any time in account settings. Refunds are covered by our Refund Policy.",
  },
  {
    id: "payment-methods",
    category: "Premium",
    question: "Which payment methods can I use?",
    answer:
      "UPI, Google Pay, Apple Pay, Visa, Mastercard and American Express.",
  },
];

/** Case-insensitive FAQ search used by the help hub and the FAQ screen. */
export function searchFaqs(query: string): FaqItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return FAQ_ITEMS;

  return FAQ_ITEMS.filter((item) =>
    `${item.question} ${item.answer} ${item.category}`
      .toLowerCase()
      .includes(needle),
  );
}
