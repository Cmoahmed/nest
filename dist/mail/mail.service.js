var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var MailService_1;
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
let MailService = MailService_1 = class MailService {
    config;
    logger = new Logger(MailService_1.name);
    constructor(config) {
        this.config = config;
    }
    async welcome(email, name) {
        if (!this.config.getOrThrow('MAIL_ENABLED'))
            return;
        const mailer = createTransport({
            host: this.config.getOrThrow('SMTP_HOST'),
            port: this.config.getOrThrow('SMTP_PORT'),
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
        }
        catch {
            // The account was saved before SMTP was contacted.
            this.logger.warn('Welcome email skipped. Check Mailpit and SMTP_PORT.');
        }
    }
};
MailService = MailService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], MailService);
export { MailService };
