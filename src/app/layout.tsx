import type { Metadata } from "next";
import Script from "next/script";
import {
  Inter,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
  DM_Sans,
} from "next/font/google";
import "./globals.css";
import { getPublicSiteConfig } from "@/lib/settings";
import { buildMetadata } from "@/lib/seo";
import { SiteProvider } from "@/components/shared/SiteProvider";
import { ToastProvider } from "@/components/ui/Toast";

export const dynamic = "force-dynamic";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plus-jakarta",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-sans",
});

export async function generateMetadata(): Promise<Metadata> {
  const config = await getPublicSiteConfig();
  return buildMetadata({
    storeName: config.branding.storeName,
    tagline: config.branding.tagline,
    favicon: config.branding.favicon,
    path: "/",
  });
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const config = await getPublicSiteConfig();
  const { marketing, branding } = config;
  const fontVars = [
    inter.variable,
    jetbrainsMono.variable,
    plusJakarta.variable,
    spaceGrotesk.variable,
    dmSans.variable,
  ].join(" ");

  return (
    <html
      lang="en"
      className={fontVars}
      data-radius={branding.radiusPreset || "balanced"}
      suppressHydrationWarning
    >
      <body className="bg-canvas text-primary antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-foreground focus:shadow-md"
        >
          Skip to main content
        </a>

        <SiteProvider initialConfig={config}>
          <ToastProvider>{children}</ToastProvider>
        </SiteProvider>

        {marketing.active && marketing.ga4MeasurementId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(marketing.ga4MeasurementId)}`}
              strategy="lazyOnload"
            />
            <Script id="ga4-init" strategy="lazyOnload">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(marketing.ga4MeasurementId)});`}
            </Script>
          </>
        )}

        {marketing.active && marketing.gtmContainerId && (
          <Script id="gtm-init" strategy="lazyOnload">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(marketing.gtmContainerId)});`}
          </Script>
        )}

        {marketing.active && marketing.facebookPixelId && (
          <Script id="fb-pixel" strategy="lazyOnload">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(marketing.facebookPixelId)});fbq('track','PageView');`}
          </Script>
        )}

        {marketing.active && marketing.tiktokPixelId && (
          <Script id="tiktok-pixel" strategy="lazyOnload">
            {`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=i;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript";o.async=!0;o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load(${JSON.stringify(marketing.tiktokPixelId)});ttq.page();}(window,document,'ttq');`}
          </Script>
        )}
      </body>
    </html>
  );
}
