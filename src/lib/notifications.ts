import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/settings";

function renderTemplate(template: string, vars: Record<string, string | number | undefined>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = vars[key];
    return val !== undefined && val !== null ? String(val) : "";
  });
}

export async function dispatchOrderNotification(
  templateKey: string,
  recipient: { email?: string | null; phone?: string | null },
  vars: Record<string, string | number | undefined>
): Promise<{ emailSent: boolean; smsSent: boolean }> {
  const result = { emailSent: false, smsSent: false };
  try {
    const [templates, settings] = await Promise.all([
      prisma.notificationTemplate.findMany({
        where: { key: { in: [`email_${templateKey}`, `sms_${templateKey}`, templateKey] }, isActive: true },
      }),
      getSiteSettings(),
    ]);

    for (const tpl of templates) {
      const renderedBody = renderTemplate(tpl.body, vars);
      if (tpl.channel === "EMAIL" && recipient.email) {
        console.info(
          `[EmailDispatcher] SMTP=${settings.email.smtpHost}:${settings.email.smtpPort} To=${recipient.email} Subject="${renderTemplate(tpl.subject ?? tpl.name, vars)}" Body="${renderedBody.slice(0, 120)}"`
        );
        result.emailSent = true;
      }
      if (tpl.channel === "SMS" && recipient.phone) {
        console.info(
          `[SmsDispatcher] Provider=${settings.sms.providerName} To=${recipient.phone} Sender=${settings.sms.senderId} Message="${renderedBody.slice(0, 120)}"`
        );
        result.smsSent = true;
      }
    }
  } catch (err) {
    console.error("[NotificationDispatcher] Error:", err);
  }
  return result;
}
