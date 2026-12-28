import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async welcome(email: string, name: string) {
    if (!this.config.getOrThrow<boolean>('MAIL_ENABLED')) return;

    const mailer = createTransport({
      host: this.config.getOrThrow<string>('SMTP_HOST'),
      port: this.config.getOrThrow<number>('SMTP_PORT'),
      secure: false,
      ignoreTLS: true,
      connectionTimeout: 2000,
      greetingTimeout: 2000,
      socketTimeout: 3000,
    });
    try {
      await mailer.sendMail({
        from: 'Nest Assignment <welcome@example.test>',
        to: email,
        subject: 'Welcome to Nest Assignment',
        text: 'Hi ' + name + ', your account is ready.',
      });
    } catch {
      // The account was saved before SMTP was contacted.
      this.logger.warn('Welcome email skipped. Check Mailpit and SMTP_PORT.');
    }
  }
}
