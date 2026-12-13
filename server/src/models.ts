import mongoose, { Schema, Types } from "mongoose";
import bcrypt from "bcryptjs";

export type CaseStatus = "Pending" | "Under Review" | "Approved" | "In Progress" | "Recovered" | "Rejected";
export type UserRole = "user" | "admin";

const userSchema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  phone: { type: String, required: true, trim: true, maxlength: 40 },
  country: { type: String, required: true, trim: true, maxlength: 80 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["user", "admin"], default: "user", index: true },
  active: { type: Boolean, default: true },
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false },
}, { timestamps: true });

export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const verifyPassword = (password: string, passwordHash: string) => bcrypt.compare(password, passwordHash);

const recoveryCaseSchema = new Schema({
  reference: { type: String, required: true, unique: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  lossType: { type: String, required: true, enum: ["Cryptocurrency scam", "Investment fraud", "Online scam", "Unauthorized transaction", "Other"] },
  reportedLoss: { type: Number, required: true, min: 0.01 },
  currency: { type: String, required: true, uppercase: true, minlength: 3, maxlength: 3 },
  incidentDate: { type: Date, required: true },
  platform: { type: String, required: true, trim: true, maxlength: 160 },
  transactionReference: { type: String, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  contactName: { type: String, required: true, trim: true, maxlength: 120 },
  contactEmail: { type: String, required: true, lowercase: true, trim: true },
  contactPhone: { type: String, required: true, trim: true, maxlength: 40 },
  evidence: [{ originalName: String, storedName: String, mimeType: String, size: Number }],
  approvedAmount: { type: Number, default: 0, min: 0 },
  recoveredAmount: { type: Number, default: 0, min: 0 },
  recoveredAt: Date,
  recoveryDescription: { type: String, default: "", maxlength: 2000 },
  status: { type: String, enum: ["Pending", "Under Review", "Approved", "In Progress", "Recovered", "Rejected"], default: "Pending", index: true },
  adminNotes: { type: String, default: "", maxlength: 5000 },
  updates: [{ message: { type: String, required: true }, createdAt: { type: Date, default: Date.now }, author: { type: Types.ObjectId, ref: "User" }, authorRole: { type: String, enum: ["user", "admin"] } }],
}, { timestamps: true });
recoveryCaseSchema.index({ user: 1, createdAt: -1 });

const amountHistorySchema = new Schema({
  case: { type: Schema.Types.ObjectId, ref: "RecoveryCase", required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  admin: { type: Schema.Types.ObjectId, ref: "User", required: true },
  previousApproved: { type: Number, required: true },
  newApproved: { type: Number, required: true },
  previousRecovered: { type: Number, required: true },
  newRecovered: { type: Number, required: true },
  recoveredAt: Date,
  description: { type: String, default: "", maxlength: 2000 },
  note: { type: String, default: "", maxlength: 2000 },
}, { timestamps: true });

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  case: { type: Schema.Types.ObjectId, ref: "RecoveryCase" },
  title: { type: String, required: true, maxlength: 160 },
  message: { type: String, required: true, maxlength: 1000 },
  readAt: Date,
}, { timestamps: true });
notificationSchema.index({ user: 1, readAt: 1, createdAt: -1 });

const contactMessageSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, lowercase: true, trim: true },
  subject: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: { type: String, enum: ["Open", "Replied", "Closed"], default: "Open", index: true },
  replies: [{ message: String, author: { type: Schema.Types.ObjectId, ref: "User" }, createdAt: { type: Date, default: Date.now } }],
}, { timestamps: true });

const supportMessageSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  case: { type: Schema.Types.ObjectId, ref: "RecoveryCase" },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  authorRole: { type: String, enum: ["user", "admin"], required: true },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  readAt: Date,
}, { timestamps: true });
supportMessageSchema.index({ user: 1, createdAt: 1 });

const withdrawalRequestSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  walletAddress: { type: String, required: true, trim: true, maxlength: 200 },
  status: { type: String, enum: ["Under Review", "Approved", "Rejected"], default: "Under Review", index: true },
}, { timestamps: true });
withdrawalRequestSchema.index({ user: 1, createdAt: -1 });

const auditLogSchema = new Schema({
  actor: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  action: { type: String, required: true, maxlength: 100 },
  targetType: { type: String, required: true, maxlength: 50 },
  targetId: { type: Schema.Types.ObjectId, required: true, index: true },
  details: { type: Schema.Types.Mixed, default: {} },
  ipAddress: String,
}, { timestamps: true });

export const User = mongoose.model("User", userSchema);
export const RecoveryCase = mongoose.model("RecoveryCase", recoveryCaseSchema);
export const RecoveryAmountHistory = mongoose.model("RecoveryAmountHistory", amountHistorySchema);
export const Notification = mongoose.model("Notification", notificationSchema);
export const ContactMessage = mongoose.model("ContactMessage", contactMessageSchema);
export const SupportMessage = mongoose.model("SupportMessage", supportMessageSchema);
export const WithdrawalRequest = mongoose.model("WithdrawalRequest", withdrawalRequestSchema);
export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
