import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: "NOVORA — Good things, delivered",
  description: "Order fresh groceries and neighborhood favorites from NOVORA.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <main>{children}</main>
        <footer className="site-footer">
          <div className="footer-inner">
            <span className="brand"><span className="brand-mark">N</span> NOVORA</span>
            <span>Good things, delivered by your neighborhood.</span>
            <span>© {new Date().getFullYear()} NOVORA</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
