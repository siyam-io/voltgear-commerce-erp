import { prisma } from "@/lib/prisma";
import { CurrencyConfig, DEFAULT_CURRENCY } from "@/lib/currency";
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { DEFAULT_THEME_CONFIG, StorefrontThemeConfig } from "@/lib/themes";

export interface BrandingSettings {
  storeName: string;
  tagline: string;
  lightLogo: string;
  darkLogo: string;
  favicon: string;
  primaryColor: string;
  accentColor: string;
  radiusPreset: "sharp" | "balanced" | "rounded";
  defaultTheme: "light" | "dark";
  currency: CurrencyConfig;
}

export interface PaymentSettings {
  codEnabled: boolean;
  codInstructions: string;
  sslcommerzEnabled: boolean;
  sslcommerzStoreId: string;
  sslcommerzStorePassword: string;
  sslcommerzSandbox: boolean;
  mfsEnabled: boolean;
  mfsInstructions: string;
}

export interface AuthSettings {
  allowRegistration: boolean;
  allowGuestCheckout: boolean;
  jwtTtlHours: number;
  minPasswordLength: number;
  googleClientId: string;
  googleClientSecret: string;
  facebookAppId: string;
  facebookAppSecret: string;
}

export interface ContactSettings {
  phone: string;
  supportEmail: string;
  address: string;
  mapEmbedUrl: string;
  businessHours: string;
  whatsappNumber: string;
}

export interface MarketingSettings {
  facebookPixelId: string;
  facebookCapiToken: string;
  ga4MeasurementId: string;
  gtmContainerId: string;
  tiktokPixelId: string;
  verificationMetaTags: string;
  active: boolean;
}

export interface EmailSettings {
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  smtpPass: string;
  fromName: string;
  fromEmail: string;
}

export interface SmsSettings {
  providerName: string;
  endpointUrl: string;
  apiKey: string;
  senderId: string;
  httpMethod: "POST" | "GET";
  payloadTemplate: string;
}

export interface CloudinarySettings {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  folder: string;
}

export interface AllSiteSettings {
  branding: BrandingSettings;
  payments: PaymentSettings;
  auth: AuthSettings;
  contacts: ContactSettings;
  marketing: MarketingSettings;
  email: EmailSettings;
  sms: SmsSettings;
  cloudinary: CloudinarySettings;
  theme: StorefrontThemeConfig;
}

export const DEFAULT_SETTINGS: AllSiteSettings = {
  branding: {
    storeName: "VoltGear",
    tagline: "Precision Power & Mobile Hardware",
    lightLogo: "",
    darkLogo: "",
    favicon: "",
    primaryColor: "#111827",
    accentColor: "#ea580c",
    radiusPreset: "balanced",
    defaultTheme: "light",
    currency: DEFAULT_CURRENCY,
  },
  payments: {
    codEnabled: true,
    codInstructions: "Pay in cash upon delivery. Verify package seal before payment.",
    sslcommerzEnabled: true,
    sslcommerzStoreId: "voltg65a1b2c3d4e5f",
    sslcommerzStorePassword: "voltg65a1b2c3d4e5f@ssl",
    sslcommerzSandbox: true,
    mfsEnabled: true,
    mfsInstructions: "bKash / Nagad Merchant: 01700-000000 (Reference: Order Number)",
  },
  auth: {
    allowRegistration: true,
    allowGuestCheckout: true,
    jwtTtlHours: 168,
    minPasswordLength: 8,
    googleClientId: "",
    googleClientSecret: "",
    facebookAppId: "",
    facebookAppSecret: "",
  },
  contacts: {
    phone: "+880 1711-004820",
    supportEmail: "support@voltgear.com",
    address: "Level 4, Multiplan Center, New Elephant Road, Dhaka 1205, Bangladesh",
    mapEmbedUrl: "https://maps.google.com/?q=Multiplan+Center+Dhaka",
    businessHours: "Sat - Thu: 10:00 AM - 8:30 PM",
    whatsappNumber: "+8801711004820",
  },
  marketing: {
    facebookPixelId: "",
    facebookCapiToken: "",
    ga4MeasurementId: "",
    gtmContainerId: "",
    tiktokPixelId: "",
    verificationMetaTags: "",
    active: false,
  },
  email: {
    smtpHost: "smtp.mailtrap.io",
    smtpPort: 587,
    smtpSecure: false,
    smtpUser: "",
    smtpPass: "",
    fromName: "VoltGear Store",
    fromEmail: "orders@voltgear.com",
  },
  sms: {
    providerName: "BulkSMSBD",
    endpointUrl: "https://bulksmsbd.net/api/smsapi",
    apiKey: "",
    senderId: "VOLTGEAR",
    httpMethod: "POST",
    payloadTemplate: '{"api_key":"{{apiKey}}","senderid":"{{senderId}}","number":"{{phone}}","message":"{{message}}"}',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
    folder: process.env.CLOUDINARY_UPLOAD_FOLDER || "voltgear",
  },
  theme: DEFAULT_THEME_CONFIG,
};

export async function getSiteSettings(): Promise<AllSiteSettings> {
  return cachedQuery(
    "settings:all",
    60_000,
    async () => {
    try {
      const rows = await prisma.siteSetting.findMany();
      const map = new Map(rows.map((r) => [r.group, r.data as Record<string, unknown>]));

      const brandingRaw = (map.get("branding") ?? {}) as Partial<BrandingSettings>;
      return {
        branding: {
          ...DEFAULT_SETTINGS.branding,
          ...brandingRaw,
          currency: {
            ...DEFAULT_SETTINGS.branding.currency,
            ...(brandingRaw.currency ?? {}),
          },
        },
        payments: { ...DEFAULT_SETTINGS.payments, ...(map.get("payments") as Partial<PaymentSettings>) },
        auth: { ...DEFAULT_SETTINGS.auth, ...(map.get("auth") as Partial<AuthSettings>) },
        contacts: { ...DEFAULT_SETTINGS.contacts, ...(map.get("contacts") as Partial<ContactSettings>) },
        marketing: { ...DEFAULT_SETTINGS.marketing, ...(map.get("marketing") as Partial<MarketingSettings>) },
        email: { ...DEFAULT_SETTINGS.email, ...(map.get("email") as Partial<EmailSettings>) },
        sms: { ...DEFAULT_SETTINGS.sms, ...(map.get("sms") as Partial<SmsSettings>) },
        cloudinary: { ...DEFAULT_SETTINGS.cloudinary, ...(map.get("cloudinary") as Partial<CloudinarySettings>) },
        theme: {
          ...DEFAULT_THEME_CONFIG,
          ...(map.get("theme") as Partial<StorefrontThemeConfig>),
          pageOverrides: {
            ...((map.get("theme") as Partial<StorefrontThemeConfig> | undefined)?.pageOverrides ?? {}),
          },
          lightOverrides: {
            ...((map.get("theme") as Partial<StorefrontThemeConfig> | undefined)?.lightOverrides ?? {}),
          },
          darkOverrides: {
            ...((map.get("theme") as Partial<StorefrontThemeConfig> | undefined)?.darkOverrides ?? {}),
          },
        },
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },
  [CACHE_TAGS.settings]
  );
}

export async function getPublicSiteConfig() {
  return cachedQuery(
    "settings:public",
    60_000,
    async () => {
    const [settings, socialLinks, shippingMethods] = await Promise.all([
      getSiteSettings(),
      prisma.socialLink
        .findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, platform: true, url: true, sortOrder: true },
        })
        .catch(() => []),
      prisma.shippingMethod
        .findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            zone: true,
            baseFee: true,
            freeThreshold: true,
            estimatedDays: true,
          },
        })
        .catch(() => []),
    ]);

    return {
      branding: settings.branding,
      theme: settings.theme,
      contacts: settings.contacts,
      marketing: settings.marketing,
      payments: {
        codEnabled: settings.payments.codEnabled,
        codInstructions: settings.payments.codInstructions,
        sslcommerzEnabled: settings.payments.sslcommerzEnabled,
        sslcommerzSandbox: settings.payments.sslcommerzSandbox,
        mfsEnabled: settings.payments.mfsEnabled,
        mfsInstructions: settings.payments.mfsInstructions,
      },
      auth: {
        allowRegistration: settings.auth.allowRegistration,
        allowGuestCheckout: settings.auth.allowGuestCheckout,
        minPasswordLength: settings.auth.minPasswordLength,
      },
      socialLinks,
      shippingMethods,
    };
  },
  [CACHE_TAGS.settings]
  );
}
