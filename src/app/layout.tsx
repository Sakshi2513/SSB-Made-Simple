import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Devanagari, Baloo_2 } from "next/font/google";
import "./globals.css";

const deva = Noto_Sans_Devanagari({ variable: "--font-deva", subsets: ["devanagari"], weight: ["500", "600", "700", "800"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const heading = Baloo_2({ variable: "--font-heading", subsets: ["latin"], weight: ["800"] });
import { siteConfig } from "@/config/site";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileNav from "@/components/MobileNav";
import FloatingContacts from "@/components/FloatingContacts";
import ChatWidget from "@/components/ChatWidget";
import AnnouncementBar from "@/components/AnnouncementBar";
import SplashScreen from "@/components/SplashScreen";
import { Analytics } from "@vercel/analytics/next";
import JoinNudge from "@/components/JoinNudge";
import { AuthProvider } from "@/context/AuthContext";
import ProfileGate from "@/components/ProfileGate";


export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `${siteConfig.name} | SSB Preparation`, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    type: "website",
    locale: "en_IN",
    images: [{ url: "/brand/logo.webp", width: 1254, height: 1254, alt: "SSB Made Simple" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#08142e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${deva.variable} ${heading.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col pb-16 md:pb-0">
        <AuthProvider>
          <SplashScreen />
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[100] focus:rounded focus:bg-gold focus:px-3 focus:py-2"
          >
            Skip to content
          </a>
          <AnnouncementBar />
          <Header />
          <ProfileGate />
          <JoinNudge />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <MobileNav />
          <FloatingContacts />
          <ChatWidget />
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
