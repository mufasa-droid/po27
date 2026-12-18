import "server-only";

export type NotificationChannel = "in_app" | "web_push" | "email" | "whatsapp";

export interface ChannelSendPayload {
  notificationId: string;
  userId: string;
  title: string;
  body: string;
  destinationReference?: string | null;
  pushSubscription?: {
    id: string;
    endpoint: string;
    p256dhKey: string;
    authKey: string;
  } | null;
}

export interface ChannelSendResult {
  ok: boolean;
  providerMessageId?: string;
  transientError?: boolean;
  permanentInvalidRecipient?: boolean;
  errorCode?: string;
}

export interface NotificationChannelAdapter {
  readonly channel: NotificationChannel;
  send(payload: ChannelSendPayload): Promise<ChannelSendResult>;
}

/**
 * Safe dry-run Web Push adapter used until VAPID credentials are approved.
 */
export class DryRunWebPushAdapter implements NotificationChannelAdapter {
  readonly channel = "web_push" as const;

  async send(payload: ChannelSendPayload): Promise<ChannelSendResult> {
    if (!payload.pushSubscription) {
      return {
        ok: false,
        permanentInvalidRecipient: true,
        errorCode: "NO_ACTIVE_SUBSCRIPTION",
      };
    }

    return {
      ok: true,
      providerMessageId: `dryrun-push-${payload.notificationId}`,
    };
  }
}

/**
 * Safe dry-run Email adapter used until an email provider is approved.
 */
export class DryRunEmailAdapter implements NotificationChannelAdapter {
  readonly channel = "email" as const;

  async send(payload: ChannelSendPayload): Promise<ChannelSendResult> {
    if (!payload.destinationReference) {
      return {
        ok: false,
        permanentInvalidRecipient: true,
        errorCode: "MISSING_EMAIL_DESTINATION",
      };
    }

    return {
      ok: true,
      providerMessageId: `dryrun-email-${payload.notificationId}`,
    };
  }
}

/**
 * WhatsApp remains disabled until provider, opt-in, and policy review are approved.
 */
export class DisabledWhatsAppAdapter implements NotificationChannelAdapter {
  readonly channel = "whatsapp" as const;

  async send(): Promise<ChannelSendResult> {
    return {
      ok: false,
      permanentInvalidRecipient: true,
      errorCode: "WHATSAPP_DISABLED_PENDING_APPROVAL",
    };
  }
}
