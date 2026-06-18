import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Hettich Katalog",
  description: "Katalog kování Hettich",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="cs">
      <body className="bg-gray-50 min-h-screen antialiased">
        <header className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center">
            <Link href="/" className="text-xl font-bold text-gray-900 tracking-tight">
              Hettich
            </Link>
            <nav className="flex gap-4 text-sm ml-6">
              <Link href="/catalog" className="text-gray-600 hover:text-gray-900">
                Katalog
              </Link>
            </nav>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
