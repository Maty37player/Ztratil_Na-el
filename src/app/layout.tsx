import type { Metadata } from "next";
import "./globals.css";
import "maplibre-gl/dist/maplibre-gl.css";
import { StoreProvider } from "@/components/Store";
import { Shell } from "@/components/Shell";
export const metadata: Metadata = {
  title: "Ztratil–Našel | Každá věc má cestu domů",
  description: "Demonstrační aplikace pro ztráty a nálezy v Praze.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="cs">
      <body>
        <StoreProvider>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
