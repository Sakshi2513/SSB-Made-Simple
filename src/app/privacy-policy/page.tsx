import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return (
    <LegalPage
      title="Privacy Policy"
      sections={[
        { heading: "Information we collect", body: "To use your account and download material we require your name, email address, mobile number, date of birth, target exam, city and state. We also store your test results and progress. If you fill the PIQ, we store what you enter there, which can include family, education, religion, category and income details, plus your SSB dates, results and notes; our mentor (admin) can view it with your consent." },
        { heading: "How we use it", body: "We use your information to provide the service, show your progress, process payments, and, only if you tick the optional box, send SSB updates and offers by WhatsApp, phone or email. We do not sell your personal data." },
        { heading: "Payments", body: "Payments are processed by Razorpay. We do not store your card or bank details." },
        { heading: "Third-party services", body: "We use Firebase for authentication, data storage and notifications, and analytics tools to improve the service." },
        { heading: "Your rights", body: `You can request access to, correction of, or deletion of your data at any time by contacting ${siteConfig.contact.email}.` },
        { heading: "Children", body: "The service is intended for users aged 13 and above. Users under 18 should use it with parental guidance." },
        { heading: "Contact", body: `Questions about this policy: ${siteConfig.contact.email}.` },
      ]}
    />
  );
}
