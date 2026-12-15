import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { getPublicSiteConfig } from "@/lib/settings";
import { SiteProvider } from "@/components/shared/SiteProvider";
import { ToastProvider } from "@/components/ui/Toast";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicSiteConfig();
  return {
    title: `${config.branding.storeName} — ${config.branding.tagline}`,
    description:
      "Certified mobile accessories, GaN chargers, power banks, braided USB-C cables, and precision electrical gadgets.",
    icons: config.branding.favicon ? { icon: config.branding.favicon } : undefined,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const config = await getPublicSiteConfig();
  const { marketing, branding } = config;

  return (
    <html lang="en" data-radius={branding.radiusPreset || "balanced"} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        {marketing.active && marketing.ga4MeasurementId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${marketing.ga4MeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${marketing.ga4MeasurementId}');`}
            </Script>
          </>
        )}
        {marketing.active && marketing.facebookPixelId && (
          <Script id="fb-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${marketing.facebookPixelId}');fbq('track','PageView');`}
          </Script>
        )}
      </head>
      <body className="bg-canvas text-primary antialiased">
        <SiteProvider initialConfig={config}>
          <ToastProvider>{children}</ToastProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
