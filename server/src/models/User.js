import mongoose from "mongoose";

const accessSchema = new mongoose.Schema({
  plan: { type: String, default: null },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["member", "admin"], default: "member", index: true },
  status: { type: String, enum: ["active", "blocked"], default: "active", index: true },
  access: { type: accessSchema, default: () => ({}) },
  lastLoginAt: { type: Date, default: null },
  // Password reset: only a hash of the emailed token is stored.
  resetTokenHash: { type: String, default: null, index: { sparse: true } },
  resetTokenExpires: { type: Date, default: null },
  // Email confirmation. Accounts made before confirmation existed have no value here and count as confirmed.
  emailVerified: { type: Boolean },
  verifyTokenHash: { type: String, default: null, index: { sparse: true } },
  verifyTokenExpires: { type: Date, default: null },
  // Admin sign-in second step: hashes of the emailed code and of the one-time key that ties it to the password step.
  signinCodeHash: { type: String, default: null },
  signinChallengeHash: { type: String, default: null, index: { sparse: true } },
  signinCodeExpires: { type: Date, default: null },
  signinCodeTries: { type: Number, default: 0 },
  // Sign-ins issued before this time stop working (set when the password changes).
  passwordChangedAt: { type: Date, default: null },
  // Emails about new guides. Off until the member turns them on (at sign-up or on the account page).
  emailPrefs: {
    newGuides: { type: Boolean, default: false },
    // When and where they last turned them on or off, as a record of consent.
    newGuidesChangedAt: { type: Date, default: null },
    newGuidesSource: { type: String, enum: ["signup", "account", "unsubscribe", null], default: null },
  },
  savedGuides: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Guide" }], default: [] },
}, { timestamps: true });

userSchema.methods.hasActiveAccess = function () {
  if (this.role === "admin") return true;
  return Boolean(this.access?.endsAt && this.access.endsAt > new Date());
};

userSchema.methods.isEmailVerified = function () {
  return this.emailVerified !== false;
};

/** Turns new-guide emails on or off and records when and from where. */
userSchema.methods.setNewGuideEmails = function (on, source) {
  this.set("emailPrefs.newGuides", Boolean(on));
  this.set("emailPrefs.newGuidesChangedAt", new Date());
  this.set("emailPrefs.newGuidesSource", source);
};

userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    role: this.role,
    emailVerified: this.isEmailVerified(),
    newGuideEmails: Boolean(this.emailPrefs?.newGuides),
    access: {
      active: this.hasActiveAccess(),
      plan: this.access?.plan || null,
      endsAt: this.access?.endsAt || null,
    },
    createdAt: this.createdAt,
  };
};

userSchema.index({ "emailPrefs.newGuides": 1, _id: 1 });

export const User = mongoose.models.User || mongoose.model("User", userSchema);
