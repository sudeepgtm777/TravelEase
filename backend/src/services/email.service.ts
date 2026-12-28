import nodemailer from 'nodemailer';
import { env, isProduction } from '../config/env';
import {
  passwordResetEmail,
  welcomeEmail,
  type EmailContent,
} from './emailTemplates';

interface Recipient {
  name: string;
  email: string;
}

const firstName = (user: Recipient) => user.name.split(' ')[0];

const createTransport = () =>
  isProduction
    ? nodemailer.createTransport({
        host: env.BREVO_HOST,
        port: env.BREVO_PORT,
        auth: { user: env.BREVO_USER, pass: env.BREVO_PASSWORD },
      })
    : nodemailer.createTransport({
        host: env.EMAIL_HOST,
        port: env.EMAIL_PORT,
        auth: { user: env.EMAIL_USERNAME, pass: env.EMAIL_PASSWORD },
      });

async function send(to: Recipient, content: EmailContent) {
  await createTransport().sendMail({
    from: `TravelEase <${env.EMAIL_FROM}>`,
    to: to.email,
    ...content,
  });
}

/** Not sent at the moment: signup has never had this turned on. */
export const sendWelcomeEmail = (user: Recipient) =>
  send(user, welcomeEmail(firstName(user), `${env.FRONTEND_URL}/me`));

export const sendPasswordResetEmail = (user: Recipient, token: string) =>
  send(
    user,
    passwordResetEmail(
      firstName(user),
      `${env.FRONTEND_URL}/reset-password/${token}`,
    ),
  );
