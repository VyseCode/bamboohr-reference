export interface MailMessage {
  to: string;
  subject: string;
  body: string;
}

export interface MailResult {
  id: string;
  sentAt: string;
  channel: "simulated";
}

export interface MailerAdapter {
  send(message: MailMessage): Promise<MailResult>;
  outbox(): MailMessage[];
}

declare global {
  var mailerOutbox: MailMessage[] | undefined;
}

const outbox: MailMessage[] = global.mailerOutbox ?? [];
if (!global.mailerOutbox) global.mailerOutbox = outbox;

class SimulatedMailer implements MailerAdapter {
  async send(message: MailMessage): Promise<MailResult> {
    outbox.push({ ...message });
    if (outbox.length > 200) outbox.splice(0, outbox.length - 200);
    return {
      id: `mail_${Date.now().toString(36)}_${outbox.length}`,
      sentAt: new Date().toISOString(),
      channel: "simulated",
    };
  }

  outbox(): MailMessage[] {
    return outbox.slice();
  }
}

export const mailer: MailerAdapter = new SimulatedMailer();
