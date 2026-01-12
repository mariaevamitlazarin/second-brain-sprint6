import type { Metadata } from "next";
import "./page.css";

export const metadata: Metadata = {
  title: "Second Brain",
  description: "Private knowledge graph prototype",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
