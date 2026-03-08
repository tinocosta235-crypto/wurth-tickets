import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wurth Tickets — Torino & Genoa",
  description: "Gestione richieste biglietti Torino FC e Genoa CFC per i venditori Wurth",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
