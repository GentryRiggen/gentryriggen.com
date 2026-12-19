import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import { ThemeProvider } from "@/components/ThemeProvider";
import { THEME_SCRIPT } from "@/lib/theme/themeScript";

/** Inter, latin, variable 100–900: shipped in fonts/ (see fonts/README.md). */
const inter = localFont({
  src: "../fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-inter",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#030712" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://gentryriggen.com"),
  title: "Gentry Riggen",
  description:
    "Gentry Riggen: Engineering leader building with AI agents. I lead software engineering at JBREC, build AI-driven products, and ship games for my two boys along the way.",
  keywords: [
    "Gentry Riggen",
    "software engineer",
    "software leader",
    "engineering leadership",
    "AI agents",
    "agentic coding",
    "Claude Code",
    "React",
    "Next.js",
    "TypeScript",
    "Node.js",
    "full stack developer",
    "frontend developer",
    "web developer",
    "GraphQL",
    "Tailwind CSS",
    "React Native",
  ],
  alternates: {
    canonical: "https://gentryriggen.com",
    types: { "text/markdown": "https://gentryriggen.com/llms.txt" },
  },
  openGraph: {
    title: "Gentry Riggen",
    description:
      "Engineering leader building with AI agents. I lead software engineering at JBREC, build AI-driven products, and ship games for my two boys along the way.",
    url: "https://gentryriggen.com",
    siteName: "Gentry Riggen",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "Gentry Riggen",
    description:
      "Engineering leader building with AI agents. I lead software engineering at JBREC, build AI-driven products, and ship games for my two boys along the way.",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  other: {
    "apple-mobile-web-app-status-bar-style": "black-translucent",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#ffffff" />
        <script
          dangerouslySetInnerHTML={{
            __html: THEME_SCRIPT,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "Person",
                name: "Gentry Riggen",
                url: "https://gentryriggen.com",
                jobTitle: "Director of Software Engineering",
                description:
                  "Engineering leader building with AI agents. I lead software engineering at JBREC, build AI-driven products, and ship games for my two boys along the way.",
                knowsAbout: [
                  "Engineering leadership",
                  "AI agents",
                  "Agentic coding",
                  "LLM applications",
                  "TypeScript",
                  "JavaScript",
                  "React",
                  "Next.js",
                  "Node.js",
                  "GraphQL",
                  "Tailwind CSS",
                  "Docker",
                  "Terraform",
                  "PostgreSQL",
                ],
                sameAs: [
                  "https://linkedin.com/in/gentryriggen",
                  "https://github.com/gentryriggen",
                ],
              },
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: "Gentry Riggen",
                url: "https://gentryriggen.com",
              },
            ]),
          }}
        />
      </head>
      {/* Extensions (e.g. ColorZilla) add attributes to <body> before hydration. */}
      <body className="antialiased" suppressHydrationWarning>
        <AnalyticsTracker />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
