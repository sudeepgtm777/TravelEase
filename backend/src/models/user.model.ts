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
  /** The address of the Google picture, or a file name in public/img/users. */
  photo: string;
  role: UserRole;
  /** Missing until the owner of an older account first logs in with Google. */
  googleId?: string;
  /** Logins from before this moment are no longer accepted. */
  passwordChangedAt?: Date;
  active: boolean;
  /** True after Google login, or after the email code was accepted. */
  emailVerified: boolean;
  password?: string;
}

interface UserMethods {
  sessionEnded(jwtIssuedAt: number): boolean;
  passwordMatches(candidate: string): Promise<boolean>;
}

type UserModel = Model<User, object, UserMethods>;
export type UserDocument = HydratedDocument<User, UserMethods>;

/** Still stored on accounts whose owner has not logged in with Google yet. */
export const LEGACY_PASSWORD_FIELDS = [
  'passwordResetToken',
  'passwordResetExpires',
];

const PRIVATE_FIELDS = [
  ...LEGACY_PASSWORD_FIELDS,
  'password',
  'googleId',
  'passwordChangedAt',
  'emailVerified',
  'active',
  '__v',
];

const userSchema = new Schema<User, UserModel, UserMethods>(
  {
    name: {
      type: String,
      required: [true, 'A user must have a name!!!'],
      trim: true,
      maxlength: [100, 'A name can have at most 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'A user must have an Email!'],
      unique: true,
      lowercase: true,
      validate: {
        validator: (val: string) => validator.isEmail(val),
        message: 'Use a valid Email!',
      },
    },
    photo: { type: String, default: 'default.jpg' },
    role: { type: String, enum: USER_ROLES, default: 'user' },
    googleId: { type: String, unique: true, sparse: true },
    passwordChangedAt: Date,
    active: { type: Boolean, default: true, select: false },
    emailVerified: { type: Boolean, default: false },
    password: { type: String, select: false },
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

// Deactivated accounts are invisible to every find query, unless it asks for them.
userSchema.pre(
  /^(find|countDocuments)/,
  function (this: Query<unknown, User>) {
    if (this.getOptions().includeInactive) return;
    this.where({ active: { $ne: false } });
  },
);

userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
  // One second back, so the token issued right after this stays valid.
  this.passwordChangedAt = new Date(Date.now() - 1000);
});

userSchema.methods.sessionEnded = function (jwtIssuedAt) {
  if (!this.passwordChangedAt) return false;
  return jwtIssuedAt < Math.floor(this.passwordChangedAt.getTime() / 1000);
};

userSchema.methods.passwordMatches = async function (candidate) {
  if (!this.password) return false;
  return bcrypt.compare(candidate, this.password);
};

export const UserModel = model<User, UserModel>('User', userSchema);
