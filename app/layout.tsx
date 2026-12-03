import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/src/providers/app-providers";
import { readEnvironment } from "@/src/lib/env";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-heading",
  subsets: ["latin", "latin-ext"],
});
const inter = Inter({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
});
const jetbrains = JetBrains_Mono({
  variable: "--font-code",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(readEnvironment(process.env).appUrl),
  title: {
    default: "File Storage Platform",
    template: "%s | File Storage Platform",
  },
  description:
    "Tổ chức tệp theo project, quản lý API key và theo dõi dung lượng lưu trữ.",
  applicationName: "File Storage Platform",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${jakarta.variable} ${inter.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
