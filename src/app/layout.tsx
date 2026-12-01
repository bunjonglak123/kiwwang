import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-thai/thai-400.css";
import "@fontsource/ibm-plex-sans-thai/thai-500.css";
import "@fontsource/ibm-plex-sans-thai/thai-600.css";
import "@fontsource/ibm-plex-sans-thai/latin-400.css";
import "@fontsource/ibm-plex-sans-thai/latin-500.css";
import "@fontsource/ibm-plex-sans-thai/latin-600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "คิวว่าง · ระบบจองคิวสำหรับร้านเล็ก", template: "%s · คิวว่าง" },
  description: "ให้ลูกค้าจองคิวร้านตัดผม ร้านเสริมสวย ร้านนวด ผ่านลิงก์เดียว ร้านกดยืนยันได้ และแจ้งเตือนทาง LINE",
};

export const viewport: Viewport = { themeColor: "#17624a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
