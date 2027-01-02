import { Resend } from 'resend';
import { env } from '../config/env';
import { AppError } from '../utils/appError';
import logger from '../utils/logger';

let client: Resend | undefined;

const getClient = () => {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
    throw new AppError('Email login is not set up on this server.', 503);
  }
  client ??= new Resend(env.RESEND_API_KEY);
  return client;
};

/** Sends the 6-digit code. The code itself is never written to the logs. */
export async function sendOtpEmail(
  to: string,
  code: string,
  purpose: 'signup' | 'reset',
) {
  const resend = getClient();
  const action =
    purpose === 'signup' ? 'finish creating your account' : 'reset your password';
  const { error } = await resend.emails.send({
    from: `TravelEase <${env.RESEND_FROM_EMAIL}>`,
    to,
    subject: 'Your TravelEase code',
    text: `Your code is ${code}. It expires in 10 minutes. Use it to ${action}. If you did not ask for this, you can ignore this email.`,
    html: `<p>Your code is <strong>${code}</strong>.</p><p>It expires in 10 minutes. Use it to ${action}.</p><p>If you did not ask for this, you can ignore this email.</p>`,
  });
  if (error) {
    logger.error(`Could not send the email code: ${error.message}`);
    throw new AppError('The email could not be sent. Please try again.', 502);
  }
}
