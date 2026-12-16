import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return (
    <LegalPage
      title="Privacy Policy"
      sections={[
        { heading: "Information we collect", body: "To use your account and download material we require your name, email address, mobile number, date of birth, target exam, city and state. We also store your test results and progress." },
        { heading: "PIQ and SSB details", body: "If you fill the PIQ, we store what you enter there, which can include family, education, religion, category and income details, plus your SSB dates, results and notes. Our mentor (admin) can view it only with your consent." },
        { heading: "Downloads and purchases", body: "We keep a history of the files you download (file name, date and number of times) so you can find them again under My Downloads. We also keep records of your purchases, payment status and access period." },
        { heading: "How we use it", body: "We use your information to provide the service, check your access, show your progress and downloads, process payments and answer support requests. We send SSB updates and offers by WhatsApp, phone or email only if you tick the optional box. We do not sell your personal data." },
        { heading: "AI interview questions", body: "If you choose to generate interview questions, the answers in your PIQ and SSB entry are sent to Groq, an AI service, only to create your questions. We ask for your consent first. We have asked the service not to keep this data, and it is not used to train AI models. The questions are saved in your account." },
        { heading: "Payments", body: "Payments are processed by Razorpay. We do not receive or store your card, UPI PIN or netbanking details." },
        { heading: "Visitor statistics", body: "We use Vercel Web Analytics to count page visits, so we can improve the site. It does not use cookies and does not identify you." },
        { heading: "Third-party services", body: "We use Google Firebase for sign-in, data storage and notifications, Google Drive to deliver study files, Vercel to host the website and Razorpay for payments. They process data only as needed to provide these services." },
        { heading: "Users under 18", body: "The service is for users aged 13 and above. If you are under 18, a parent or guardian must read this policy and agree before you create an account, give your details or buy anything. We do not send promotional messages to users we know are under 18. A parent or guardian can ask us to see, correct or delete their child's data." },
        { heading: "Your rights", body: `You can ask to see, correct or delete your data, including your download history, or withdraw your consent, at any time by writing to ${siteConfig.contact.email}. We may need to keep payment records where the law requires it.` },
        { heading: "Contact and complaints", body: `Questions or complaints about your data: ${siteConfig.contact.email}.` },
      ]}
    />
  );
}
