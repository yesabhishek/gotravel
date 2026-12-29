import type { Metadata, Viewport } from "next";
import { KeplerScript } from "@/components/KeplerScript";
import { gabarito } from "./font";
import "./globals.css";

export const metadata: Metadata = {
  title: "gotravel: where to go next, from where you are",
  description: "Type your city and get the 20 best countries to visit, ranked by trip cost, exchange rate, weather, visas, festivals and stability.",
};

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={gabarito.variable}>
      <body>
        {children}
        <KeplerScript />
      </body>
    </html>
  );
}
