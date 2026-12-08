import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "MedCare - запись к врачу по ИИ",
  description:
    "Каталог врачей MedCare: поиск специалистов и помощь по ИИ.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}