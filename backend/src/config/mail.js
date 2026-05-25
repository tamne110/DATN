import nodemailer from 'nodemailer';
import { env } from './env.js';

const transporter = env.smtpHost
  ? nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPass } : undefined,
    })
  : nodemailer.createTransport({
      jsonTransport: true,
    });

export { transporter };
