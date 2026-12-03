import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Terms of Use" };

export default function Page() {
  return (
    <LegalPage
      title="Terms of Use"
      sections={[
        { heading: "Acceptance", body: "By using this website or app you agree to these terms and to our Privacy Policy and Refund Policy." },
        { heading: "Who can use it", body: "You must be at least 13. If you are under 18, you may use the service and buy material only with the permission of a parent or guardian, who accepts these terms for you." },
        { heading: "Educational purpose", body: "All content is for educational guidance only. We do not guarantee selection in the SSB or any armed forces examination. Facts such as appointments, equipment and policies change, so check official sources before your interview." },
        { heading: "No affiliation", body: "SSBMadeSimple is an independent platform and is not affiliated with, endorsed by, or connected to the Indian Armed Forces or any government body." },
        { heading: "Accounts", body: "You are responsible for giving correct details, keeping your login secure and all activity under your account." },
        { heading: "Purchases and access", body: "Prices are shown in Indian rupees. The 30-day plan and the service guides give access for 90 days from purchase. Topic packs have no end date for as long as the service is offered. Access is for your own account only." },
        { heading: "Intellectual property", body: "All content, including books, study files, tests and articles, belongs to SSBMadeSimple or its author. You may not copy, share, resell or redistribute it without written permission. We may suspend accounts that do." },
        { heading: "Changes", body: "We may update these terms from time to time. Continued use means you accept the updated terms." },
        { heading: "Law and contact", body: `These terms are governed by the laws of India. Questions: ${siteConfig.contact.email}.` },
      ]}
    />
  );
}
