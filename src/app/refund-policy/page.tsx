import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Refund Policy" };

export default function Page() {
  return (
    <LegalPage
      title="Refund Policy"
      sections={[
        { heading: "Digital products", body: "Plans, topic packs and digital service guides are delivered instantly after payment. Because access is given immediately, payments are generally non-refundable. You can read free samples before buying." },
        { heading: "Exceptions", body: "If you were charged twice, or paid but did not receive access, contact us and we will give you access or refund the amount." },
        { heading: "Printed book", body: "The printed book is sold on Flipkart. Returns and refunds for it follow Flipkart's policy." },
        { heading: "How to request", body: `Email ${siteConfig.contact.email} from your registered email with your payment ID. Approved refunds are returned to the original payment method, usually within 5-7 working days.` },
      ]}
    />
  );
}
