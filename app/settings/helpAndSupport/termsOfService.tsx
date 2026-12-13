import {
  DocIntro,
  DocSections,
  type DocSection,
} from "@/components/help/LegalDocument";
import { SettingsScreen } from "@/components/sidebar/screens";
import { SUPPORT } from "@/content/help";

const TERMS_INTRO =
  "These are the rules for using Restart Matrimony: who can join, how members are expected to behave, and what we are and are not responsible for.";

const TERMS_SECTIONS: DocSection[] = [
  {
    title: "1. Agreeing to these terms",
    blocks: [
      {
        type: "p",
        text: `Restart Matrimony is operated by ${SUPPORT.legalName} (\u201Cwe\u201D, \u201Cus\u201D). By creating an account or using the app or website, you agree to these terms, our Privacy Policy and our Refund Policy. If you do not agree, please do not use the service.`,
      },
    ],
  },
  {
    title: "2. Who can join",
    blocks: [
      {
        type: "bullets",
        items: [
          "You must be at least 18 and of legal age to marry under the law that applies to you. In India that is 18 for women and 21 for men.",
          "Restart Matrimony is for people seeking marriage. It is not a dating or casual relationship service.",
          "You must state your marital status truthfully, including whether a divorce or separation is complete or still in progress.",
          "You must not be barred from using the service by any law, court order or an earlier ban by us.",
        ],
      },
    ],
  },
  {
    title: "3. Your account",
    blocks: [
      {
        type: "bullets",
        items: [
          "One person, one account. Keep your login details private.",
          "The information and photos on your profile must be accurate, current and your own.",
          "You are responsible for activity on your account. Tell us at once if you think someone else has used it.",
        ],
      },
    ],
  },
  {
    title: "4. Creating a profile for a family member",
    blocks: [
      {
        type: "p",
        text: "Parents, siblings and cousins may create and manage a profile for a relative. If you do, you confirm that the person knows about the profile, has agreed to it, and meets the requirements in section 2. The person the profile is about must complete verification themselves, and may take over or delete the profile at any time.",
      },
    ],
  },
  {
    title: "5. Verification",
    blocks: [
      {
        type: "p",
        text: "A profile is shown as verified after face, ID and address checks. You agree to submit genuine documents that belong to the person on the profile. Verification confirms identity. It does not confirm a member's character, marital history, income, health or intentions.",
      },
    ],
  },
  {
    title: "6. Matchmaker AI and matches",
    blocks: [
      {
        type: "p",
        text: "Matchmaker AI builds your profile from your answers and suggests other profiles. Suggestions are generated automatically and may not always be accurate. We do not guarantee that you will receive matches, that a match will respond, or that any match will lead to marriage.",
      },
    ],
  },
  {
    title: "7. How members must behave",
    blocks: [
      { type: "p", text: "You agree not to:" },
      {
        type: "bullets",
        items: [
          "Give false information, impersonate anyone, or use photos of another person.",
          "Harass, threaten, abuse or discriminate against another member.",
          "Ask any member for money, gifts, loans or dowry, or promote a business or investment.",
          "Send sexually explicit, hateful or unlawful content.",
          "Record, screenshot or share another member's profile, photos, messages or calls without their consent.",
          "Copy or scrape data from the service, or use bots or automated tools.",
          "Use the service for anything other than finding a partner for marriage.",
        ],
      },
      {
        type: "p",
        text: "You can block or report any member from their profile or chat. We review reports and may act on them without notice to the member reported.",
      },
    ],
  },
  {
    title: "8. Your safety",
    blocks: [
      {
        type: "p",
        text: "We verify identity, but we do not run background, criminal or financial checks, and we are not a party to anything you arrange with another member. Please take your own care:",
      },
      {
        type: "bullets",
        items: [
          "Keep conversations inside the app until you are comfortable.",
          "Never send money or share bank, card or UPI details with a match.",
          "Meet for the first time in a public place, and tell family or a friend where you are going.",
          "Involve your family and make your own enquiries before deciding to marry.",
        ],
      },
    ],
  },
  {
    title: "9. Premium, payments and refunds",
    blocks: [
      {
        type: "p",
        text: "Restart Matrimony Free has no charge. Restart Matrimony Premium is a paid subscription that renews automatically until you cancel in account settings. Prices are shown in the app and include applicable taxes unless stated otherwise. Cancellations and refunds are covered by our Refund Policy.",
      },
    ],
  },
  {
    title: "10. Your content",
    blocks: [
      {
        type: "p",
        text: "You keep ownership of the photos, text and voice notes you add. You give us permission to store, display and process them in order to run the service, including showing your profile to other members. This permission ends when you delete the content or your account, except where we must keep a copy by law.",
      },
    ],
  },
  {
    title: "11. Our content",
    blocks: [
      {
        type: "p",
        text: "The Restart Matrimony name, logo, app, website and everything in them other than member content belong to us or our licensors. You may use them only to use the service as intended.",
      },
    ],
  },
  {
    title: "12. Suspension and closing accounts",
    blocks: [
      {
        type: "p",
        text: "You can delete your account at any time from account settings. We may suspend or remove an account that breaks these terms, fails verification, or puts other members at risk. Where the law allows, we will tell you why.",
      },
    ],
  },
  {
    title: "13. What we are not responsible for",
    blocks: [
      {
        type: "p",
        text: "We provide a platform for members to find and talk to each other. We do not vouch for any member or for the accuracy of what members say about themselves. The service is provided as it is, and we do not promise that it will be uninterrupted or free of errors.",
      },
      {
        type: "p",
        text: "To the extent the law allows, we are not liable for indirect or consequential losses, or for the conduct of any member on or off the service. Our total liability to you is limited to the amount you paid us in the 12 months before the claim. Nothing in these terms removes rights that the law does not allow to be removed.",
      },
    ],
  },
  {
    title: "14. Governing law and disputes",
    blocks: [
      {
        type: "p",
        text: `These terms are governed by the laws of India. If something goes wrong, please contact our Grievance Officer first. Disputes that cannot be resolved that way are subject to the courts at ${SUPPORT.city}, ${SUPPORT.state}.`,
      },
      {
        type: "p",
        text: `Grievance Officer: ${SUPPORT.grievanceName}, ${SUPPORT.grievanceEmail}.`,
      },
    ],
  },
  {
    title: "15. Changes to these terms",
    blocks: [
      {
        type: "p",
        text: "We may update these terms. We will post the new version here with a new date, and tell you in the app before any significant change takes effect. Continuing to use the service after that means you accept the new terms.",
      },
    ],
  },
  {
    title: "16. Contact us",
    blocks: [
      {
        type: "p",
        text: `${SUPPORT.legalName}\n${SUPPORT.address}\nSupport: ${SUPPORT.supportEmail}`,
      },
      {
        type: "p",
        text: `**Grievance Officer:** ${SUPPORT.grievanceName}, ${SUPPORT.grievanceEmail}. We acknowledge complaints within 24 hours and aim to resolve them within 15 days.`,
      },
    ],
  },
];

export default function TermsScreen() {
  return (
    <SettingsScreen
      title="Terms of Service"
      subtitle="The rules for using Restart Matrimony"
      menuId="help"
    >
      <DocIntro
        intro={TERMS_INTRO}
        icon="document-text-outline"
        updated={SUPPORT.lastUpdated}
      />

      <DocSections sections={TERMS_SECTIONS} />
    </SettingsScreen>
  );
}
