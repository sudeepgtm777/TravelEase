import { Schema, model } from 'mongoose';

export const EMAIL_CODE_PURPOSES = ['signup', 'reset'] as const;
export type EmailCodePurpose = (typeof EMAIL_CODE_PURPOSES)[number];

export interface EmailCode {
  email: string;
  purpose: EmailCodePurpose;
  /** Only set while a new account is waiting for its code. */
  name?: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  sentAt: Date;
}

const emailCodeSchema = new Schema<EmailCode>({
  email: { type: String, required: true, lowercase: true },
  purpose: { type: String, enum: EMAIL_CODE_PURPOSES, required: true },
  name: String,
  codeHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  attempts: { type: Number, default: 0 },
  sentAt: { type: Date, required: true },
});

emailCodeSchema.index({ email: 1, purpose: 1 }, { unique: true });
// MongoDB deletes the row itself once the code can no longer be used.
emailCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const EmailCodeModel = model<EmailCode>('EmailCode', emailCodeSchema);
