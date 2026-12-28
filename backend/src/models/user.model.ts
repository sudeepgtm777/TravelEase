import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  Schema,
  model,
  type HydratedDocument,
  type Model,
  type Query,
} from 'mongoose';
import validator from 'validator';

export const USER_ROLES = ['user', 'admin', 'guide'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  name: string;
  email: string;
  photo: string;
  role: UserRole;
  password: string;
  passwordChangedAt?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  active: boolean;
}

interface UserMethods {
  correctPassword(candidate: string): Promise<boolean>;
  changedPasswordAfter(jwtIssuedAt: number): boolean;
  createPasswordResetToken(): string;
}

type UserModel = Model<User, object, UserMethods>;
export type UserDocument = HydratedDocument<User, UserMethods>;

const ALLOWED_EMAIL_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'protonmail.com',
];

const PRIVATE_FIELDS = [
  'password',
  'passwordChangedAt',
  'passwordResetToken',
  'passwordResetExpires',
  'active',
  '__v',
];

export const hashResetToken = (token: string) =>
  crypto.createHash('sha256').update(token).digest('hex');

const userSchema = new Schema<User, UserModel, UserMethods>(
  {
    name: {
      type: String,
      required: [true, 'A user must have a name!!!'],
      validate: {
        // At least two words, each made of alphabetic letters only.
        validator: (val: string) =>
          /^[A-Za-z]+(?:\s+[A-Za-z]+)+$/.test(val.trim()),
        message:
          'Please enter your full name (first and last), using alphabets only.',
      },
    },
    email: {
      type: String,
      required: [true, 'A user must have an Email!'],
      unique: true,
      lowercase: true,
      validate: [
        {
          validator: (val: string) => validator.isEmail(val),
          message: 'Use a valid Email!',
        },
        {
          validator: (val: string) => {
            const [username = '', domain = ''] = val.split('@');
            return (
              ALLOWED_EMAIL_DOMAINS.includes(domain.toLowerCase()) &&
              !/^\d+$/.test(username) &&
              username.length >= 6
            );
          },
          message:
            'Please use a valid Email Address with at least 6 characters long and not all digits!',
        },
      ],
    },
    photo: { type: String, default: 'default.jpg' },
    role: { type: String, enum: USER_ROLES, default: 'user' },
    password: {
      type: String,
      required: [true, 'Provide a password!'],
      minlength: 8,
      select: false,
    },
    passwordChangedAt: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    active: { type: Boolean, default: true, select: false },
  },
  {
    toJSON: {
      transform: (_doc, ret) => {
        const output = ret as unknown as Record<string, unknown>;
        for (const field of PRIVATE_FIELDS) delete output[field];
        return output;
      },
    },
  },
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  this.password = await bcrypt.hash(this.password, 10);
  // One second back, so a token issued right after the change stays valid.
  if (!this.isNew) this.passwordChangedAt = new Date(Date.now() - 1000);
});

// Deactivated accounts are invisible to every find query.
userSchema.pre(/^find/, function (this: Query<unknown, User>) {
  this.where({ active: { $ne: false } });
});

userSchema.methods.correctPassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.changedPasswordAfter = function (jwtIssuedAt) {
  if (!this.passwordChangedAt) return false;
  return jwtIssuedAt < Math.floor(this.passwordChangedAt.getTime() / 1000);
};

userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString('hex');
  this.passwordResetToken = hashResetToken(resetToken);
  this.passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000);
  return resetToken;
};

export const UserModel = model<User, UserModel>('User', userSchema);
