import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { normalizeFlatNumber, normalizePhone, normalizeWing } from '../utils/normalize.js';

const { Schema } = mongoose;

export const MEMBER_ROLES = ['owner', 'tenant', 'family'];
export const MEMBER_STATUS = ['pending', 'active', 'rejected'];
export const SALT_ROUNDS = 10;

const memberSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, unique: true, index: true },
    email: { type: String, trim: true, lowercase: true, default: '', maxlength: 160 },
    flatNumber: { type: String, required: true, trim: true, maxlength: 20 },
    flatNormalized: { type: String, index: true, default: '' },
    wing: { type: String, trim: true, uppercase: true, default: '', maxlength: 10 },
    role: { type: String, enum: MEMBER_ROLES, default: 'owner' },
    photoUrl: { type: String, trim: true, default: '', maxlength: 500 },
    isActive: { type: Boolean, default: true },
    status: { type: String, enum: MEMBER_STATUS, default: 'pending', index: true },
    isAdmin: { type: Boolean, default: false, index: true },
    passwordHash: { type: String, required: true, select: false },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

memberSchema.index({ name: 1 });
memberSchema.index({ status: 1, wing: 1, flatNormalized: 1 });

memberSchema.pre('validate', function normalizeFields(next) {
  if (this.phone) this.phone = normalizePhone(this.phone);
  if (this.flatNumber) this.flatNumber = this.flatNumber.trim().toUpperCase();
  this.wing = normalizeWing(this.wing || '');
  // Canonical "B204" so B-204, b 204 and B-204 all match the same resident.
  this.flatNormalized = normalizeFlatNumber(formatFlat(this.wing, this.flatNumber || ''));
  if (this.email === null || this.email === undefined) this.email = '';
  next();
});

memberSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(plain, SALT_ROUNDS);
};

memberSchema.methods.verifyPassword = function verifyPassword(plain) {
  if (!this.passwordHash) return Promise.resolve(false);
  return bcrypt.compare(plain, this.passwordHash);
};

/** Shape returned to clients: phone only exists for signed-in residents, never for pending users. */
memberSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    phone: this.phone,
    email: this.isAdmin ? this.email : undefined,
    flatNumber: this.flatNumber,
    wing: this.wing,
    flatLabel: formatFlat(this.wing, this.flatNumber),
    role: this.role,
    photoUrl: this.photoUrl || '',
    isActive: this.isActive,
    status: this.status,
    isAdmin: this.isAdmin,
    createdAt: this.createdAt,
  };
};

export function formatFlat(wing, flatNumber) {
  const flat = String(flatNumber || '').trim();
  const block = String(wing || '').trim();
  if (!block) return flat;
  if (flat.toUpperCase().startsWith(block.toUpperCase())) return flat;
  return `${block}-${flat}`;
}

export const Member = mongoose.model('Member', memberSchema);
