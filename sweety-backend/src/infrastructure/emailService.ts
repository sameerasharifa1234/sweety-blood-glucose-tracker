import nodemailer, { Transporter } from 'nodemailer';
import { IEmailService, SendEmailOptions } from '../application/interfaces/IEmailService';
import { config } from '../config';
import { Logger } from '../shared/logger';

export class EmailService implements IEmailService {
  private transporter: Transporter | null = null;

  constructor() {
    if (config.email.user && config.email.pass) {
      this.transporter = nodemailer.createTransport({
        host: config.email.host,
        port: config.email.port,
        secure: config.email.port === 465,
        auth: {
          user: config.email.user,
          pass: config.email.pass,
        },
      });
      Logger.info('Email service initialized with SMTP transport.');
    } else {
      Logger.warn('No SMTP credentials provided. Email service will run in development console mode.');
    }
  }

  public async sendEmail(options: SendEmailOptions): Promise<void> {
    const mailOptions = {
      from: config.email.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    };

    if (this.transporter) {
      try {
        await this.transporter.sendMail(mailOptions);
        Logger.info(`Email successfully sent to ${options.to} with subject "${options.subject}"`);
      } catch (error) {
        Logger.error(`Failed to send email to ${options.to}:`, error);
        throw error;
      }
    } else {
      Logger.info(`[DEV EMAIL MOCK] To: ${options.to} | Subject: ${options.subject} | Content: ${options.text || options.html}`);
    }
  }

  public async sendOtpEmail(to: string, otp: string, userName?: string): Promise<void> {
    const greeting = userName ? `Hello ${userName},` : 'Hello,';
    const subject = 'Sweety Tracker - Password Reset Verification Code';
    const text = `${greeting}\n\nYour password reset OTP verification code is: ${otp}\n\nThis code will expire in 10 minutes.\nIf you did not request a password reset, please ignore this email.`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #2563eb; margin-bottom: 8px;">Sweety Blood Glucose Tracker</h2>
        <p style="color: #475569; font-size: 15px;">${greeting}</p>
        <p style="color: #475569; font-size: 15px;">You requested a password reset code. Use the verification code below to proceed:</p>
        <div style="background-color: #f1f5f9; padding: 14px; text-align: center; border-radius: 6px; margin: 20px 0;">
          <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1e293b;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 13px;">This OTP will expire in <strong>10 minutes</strong>. If you did not request this, you can safely disregard this email.</p>
      </div>
    `;

    await this.sendEmail({ to, subject, text, html });
  }
}
