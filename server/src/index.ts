import dotenv from "dotenv";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose, { Types } from "mongoose";
import jwt from "jsonwebtoken";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import nodemailer from "nodemailer";
import {
  AuditLog, ContactMessage, hashPassword, Notification, RecoveryAmountHistory, RecoveryCase,
  SupportMessage, User, verifyPassword, WithdrawalRequest,
} from "./models";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

declare global {
  namespace Express {
    interface Request { auth?: { id: string; role: "user" | "admin" }; uploadRejected?: boolean }
  }
}

const app = express();
const port = Number(process.env.PORT || 4000);
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) throw new Error("JWT_SECRET must be set to at least 32 characters.");

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

const sendMail = async (to: string, subject: string, text: string) => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    if (process.env.NODE_ENV !== "production") console.info(`[development email] ${to} | ${subject}\n${text}`);
    return;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
  await transporter.sendMail({ from: process.env.SMTP_FROM, to, subject, text });
};

const asyncRoute = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => { void fn(req, res).catch(next); };
const signToken = (user: { _id: Types.ObjectId; role: "user" | "admin" }) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, jwtSecret!, { expiresIn: (process.env.JWT_EXPIRES_IN || "1d") as jwt.SignOptions["expiresIn"] });
const userView = (user: any) => ({
  id: user._id.toString(), fullName: user.fullName, email: user.email,
  phone: user.phone, country: user.country, role: user.role, active: user.active,
  createdAt: user.createdAt,
});
const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ message: "Please sign in to continue." });
  try {
    const claims = jwt.verify(token, jwtSecret!) as jwt.JwtPayload;
    if (typeof claims.sub !== "string" || (claims.role !== "user" && claims.role !== "admin")) throw new Error("Invalid token");
    req.auth = { id: claims.sub, role: claims.role };
    return next();
  } catch {
    return res.status(401).json({ message: "Your session is invalid or has expired. Please sign in again." });
  }
};
const optionalAuth = (req: Request, _res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (token) {
    try {
      const claims = jwt.verify(token, jwtSecret!) as jwt.JwtPayload;
      if (typeof claims.sub === "string" && (claims.role === "user" || claims.role === "admin")) req.auth = { id: claims.sub, role: claims.role };
    } catch { /* Public contact requests do not require a valid session. */ }
  }
  next();
};
const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.auth?.role !== "admin") return res.status(403).json({ message: "Administrator access is required." });
  return next();
};
const authUser = (req: Request) => User.findById(req.auth!.id);
const caseIdParam = (req: Request) => z.string().regex(/^[a-f\d]{24}$/i).parse(req.params.id);
const notify = async (user: Types.ObjectId, title: string, message: string, caseId?: Types.ObjectId) =>
  Notification.create({ user, title, message, case: caseId });
const recordAudit = (req: Request, action: string, targetType: string, targetId: Types.ObjectId, details: object) =>
  AuditLog.create({ actor: req.auth!.id, action, targetType, targetId, details, ipAddress: req.ip });

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120), email: z.string().trim().email().max(254),
  phone: z.string().trim().min(5).max(40), country: z.string().trim().min(2).max(80),
  password: z.string().min(10).max(128).regex(/[a-z]/).regex(/[A-Z]/).regex(/\d/),
});
const withdrawalRequestInputSchema = z.object({ walletAddress: z.string().trim().min(10).max(200) });
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1).max(128) });
const caseSchema = z.object({
  lossType: z.enum(["Cryptocurrency scam", "Investment fraud", "Online scam", "Unauthorized transaction", "Other"]),
  reportedLoss: z.coerce.number().finite().positive().max(1_000_000_000_000),
  currency: z.string().trim().length(3).transform((v) => v.toUpperCase()),
  incidentDate: z.coerce.date().max(new Date()),
  platform: z.string().trim().min(2).max(160),
  transactionReference: z.string().trim().max(160).optional(),
  description: z.string().trim().min(20).max(5000),
  contactName: z.string().trim().min(2).max(120), contactEmail: z.string().email().max(254),
  contactPhone: z.string().trim().min(5).max(40),
});
const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
const validFileSignature = (file: Express.Multer.File) => {
  const bytes = Buffer.alloc(12);
  const descriptor = fs.openSync(file.path, "r");
  try { fs.readSync(descriptor, bytes, 0, bytes.length, 0); }
  finally { fs.closeSync(descriptor); }
  if (file.mimetype === "application/pdf") return bytes.toString("ascii", 0, 5) === "%PDF-";
  if (file.mimetype === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (file.mimetype === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return file.mimetype === "image/webp" && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
};
const uploadDir = path.resolve(process.cwd(), "uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const extension = file.mimetype === "application/pdf" ? ".pdf"
        : file.mimetype === "image/jpeg" ? ".jpg"
          : file.mimetype === "image/png" ? ".png" : ".webp";
      cb(null, `${crypto.randomUUID()}${extension}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    if (!allowedTypes.has(file.mimetype)) req.uploadRejected = true;
    cb(null, allowedTypes.has(file.mimetype));
  },
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const input = registerSchema.parse(req.body);
  const user = new User({ ...input, email: input.email.toLowerCase() });
  user.passwordHash = await hashPassword(input.password);
  await user.save();
  res.status(201).json({ token: signToken(user), user: userView(user) });
}));
app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await User.findOne({ email: input.email.toLowerCase() }).select("+passwordHash");
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) return res.status(401).json({ message: "Email or password is incorrect." });
  if (!user.active) return res.status(403).json({ message: "This account is currently disabled. Please contact support." });
  res.json({ token: signToken(user), user: userView(user) });
}));
app.post("/api/auth/forgot-password", asyncRoute(async (req, res) => {
  const email = z.string().email().parse(req.body.email).toLowerCase();
  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    user.set("resetTokenHash", crypto.createHash("sha256").update(token).digest("hex"));
    user.set("resetTokenExpires", new Date(Date.now() + 60 * 60 * 1000));
    await user.save();
    const resetUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password?token=${token}`;
    await sendMail(user.email, "Reset your password", `Use this link within one hour to reset your password:\n${resetUrl}`);
  }
  res.json({ message: "If an account exists for that email, password reset instructions have been sent." });
}));
app.post("/api/auth/reset-password", asyncRoute(async (req, res) => {
  const input = z.object({ token: z.string().min(32), password: registerSchema.shape.password }).parse(req.body);
  const hash = crypto.createHash("sha256").update(input.token).digest("hex");
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } }).select("+passwordHash +resetTokenHash +resetTokenExpires");
  if (!user) return res.status(400).json({ message: "This reset link is invalid or has expired." });
  user.passwordHash = await hashPassword(input.password);
  user.set("resetTokenHash", undefined);
  user.set("resetTokenExpires", undefined);
  await user.save();
  res.json({ message: "Password updated. You can now sign in." });
}));
app.get("/api/auth/me", requireAuth, asyncRoute(async (req, res) => {
  const user = await authUser(req);
  if (!user || !user.active) return res.status(401).json({ message: "Account is unavailable." });
  res.json({ user: userView(user) });
}));

app.patch("/api/profile", requireAuth, asyncRoute(async (req, res) => {
  const input = z.object({ fullName: z.string().trim().min(2).max(120), phone: z.string().trim().min(5).max(40), country: z.string().trim().min(2).max(80) }).parse(req.body);
  const user = await User.findByIdAndUpdate(req.auth!.id, input, { new: true, runValidators: true });
  if (!user) return res.status(404).json({ message: "Account not found." });
  res.json({ user: userView(user) });
}));
app.post("/api/profile/change-password", requireAuth, asyncRoute(async (req, res) => {
  const input = z.object({ currentPassword: z.string().min(1), password: registerSchema.shape.password }).parse(req.body);
  const user = await User.findById(req.auth!.id).select("+passwordHash");
  if (!user || !(await verifyPassword(input.currentPassword, user.passwordHash))) return res.status(400).json({ message: "Current password is incorrect." });
  user.passwordHash = await hashPassword(input.password);
  await user.save();
  res.json({ message: "Password changed." });
}));

app.get("/api/dashboard", requireAuth, asyncRoute(async (req, res) => {
  const user = new Types.ObjectId(req.auth!.id);
  const [cases, unreadNotifications] = await Promise.all([
    RecoveryCase.find({ user }).sort({ updatedAt: -1 }).limit(8).lean(),
    Notification.countDocuments({ user, readAt: { $exists: false } }),
  ]);
  const all = await RecoveryCase.find({ user }).select("currency reportedLoss approvedAmount recoveredAmount status").lean();
  const amountsByCurrency = Object.values(all.reduce<Record<string, { currency: string; reportedLoss: number; approvedAmount: number; recoveredAmount: number }>>((totals, item) => {
    const bucket = totals[item.currency] || (totals[item.currency] = { currency: item.currency, reportedLoss: 0, approvedAmount: 0, recoveredAmount: 0 });
    bucket.reportedLoss += item.reportedLoss;
    bucket.approvedAmount += item.approvedAmount;
    bucket.recoveredAmount += item.recoveredAmount;
    return totals;
  }, {})).map((item) => ({ ...item, outstanding: Math.max(0, item.reportedLoss - item.recoveredAmount) }));
  res.json({
    totals: {
      amountsByCurrency,
      caseCount: all.length, activeCases: all.filter((c) => !["Recovered", "Rejected"].includes(c.status)).length,
    }, cases, unreadNotifications,
  });
}));

app.get("/api/withdrawals", requireAuth, asyncRoute(async (req, res) => {
  if (req.auth!.role !== "user") return res.status(403).json({ message: "Only users can view withdrawal requests." });
  const requests = await WithdrawalRequest.find({ user: req.auth!.id }).sort({ createdAt: -1 }).lean();
  res.json({ requests });
}));
app.post("/api/withdrawals", requireAuth, asyncRoute(async (req, res) => {
  if (req.auth!.role !== "user") return res.status(403).json({ message: "Only users can submit withdrawal requests." });
  const input = withdrawalRequestInputSchema.parse(req.body);
  const withdrawal = await WithdrawalRequest.create({ ...input, user: req.auth!.id, status: "Under Review" });
  res.status(201).json({ withdrawal });
}));

app.get("/api/cases", requireAuth, asyncRoute(async (req, res) => {
  const cases = await RecoveryCase.find(req.auth!.role === "admin" ? {} : { user: req.auth!.id })
    .populate("user", "fullName email").sort({ updatedAt: -1 }).lean();
  res.json({ cases });
}));
app.post("/api/cases", requireAuth, upload.array("evidence", 5), asyncRoute(async (req, res) => {
  if (req.auth!.role === "admin") return res.status(403).json({ message: "Administrators cannot submit user recovery requests." });
  const input = caseSchema.parse(req.body);
  const files = (req.files || []) as Express.Multer.File[];
  if (req.uploadRejected || files.some((file) => !validFileSignature(file))) {
    files.forEach((file) => fs.unlink(file.path, () => undefined));
    return res.status(400).json({ message: "Evidence must be a PDF, JPEG, PNG, or WebP file." });
  }
  const invalidType = files.find((file) => !allowedTypes.has(file.mimetype));
  if (invalidType) {
    files.forEach((file) => fs.unlink(file.path, () => undefined));
    return res.status(400).json({ message: "Evidence must be a PDF, JPEG, PNG, or WebP file (maximum 5 MB each)." });
  }
  const user = await authUser(req);
  if (!user) return res.status(404).json({ message: "Account not found." });
  const recoveryCase = await RecoveryCase.create({
    ...input, user: user._id, reference: `CR-${new Date().getFullYear()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
    contactEmail: input.contactEmail.toLowerCase(),
    evidence: files.map((f) => ({ originalName: path.basename(f.originalname).slice(0, 180), storedName: f.filename, mimeType: f.mimetype, size: f.size })),
    updates: [{ message: "Your recovery request was submitted and is awaiting review.", author: user._id, authorRole: "user" }],
  });
  await notify(user._id, "Request submitted", `Your case ${recoveryCase.reference} has been received. Recovery is not guaranteed.`, recoveryCase._id);
  res.status(201).json({ case: recoveryCase });
}));
app.get("/api/cases/:id", requireAuth, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const recoveryCase = await RecoveryCase.findById(id).populate("user", "fullName email phone country").lean();
  if (!recoveryCase) return res.status(404).json({ message: "Case not found." });
  const ownerId = (recoveryCase.user as any)._id?.toString() || (recoveryCase.user as any).toString();
  if (req.auth!.role !== "admin" && ownerId !== req.auth!.id) return res.status(404).json({ message: "Case not found." });
  const history = await RecoveryAmountHistory.find({ case: recoveryCase._id }).sort({ createdAt: -1 }).populate("admin", "fullName").lean();
  res.json({ case: recoveryCase, amountHistory: history });
}));
app.get("/api/cases/:id/evidence/:fileId", requireAuth, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const record = await RecoveryCase.findById(id).select("user evidence");
  if (!record || (req.auth!.role !== "admin" && record.user.toString() !== req.auth!.id)) return res.status(404).json({ message: "Evidence not found." });
  const evidence = record.evidence.find((item: any) => item._id.toString() === req.params.fileId);
  if (!evidence || !evidence.storedName || !evidence.originalName) return res.status(404).json({ message: "Evidence not found." });
  const filename = path.resolve(uploadDir, evidence.storedName);
  if (!filename.startsWith(`${uploadDir}${path.sep}`)) return res.status(400).json({ message: "Invalid evidence path." });
  return res.download(filename, evidence.originalName);
}));

app.get("/api/notifications", requireAuth, asyncRoute(async (req, res) => {
  const notifications = await Notification.find({ user: req.auth!.id }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ notifications });
}));
app.patch("/api/notifications/:id/read", requireAuth, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const notification = await Notification.findOneAndUpdate({ _id: id, user: req.auth!.id }, { readAt: new Date() }, { new: true });
  if (!notification) return res.status(404).json({ message: "Notification not found." });
  res.json({ notification });
}));
app.post("/api/notifications/read-all", requireAuth, asyncRoute(async (req, res) => {
  await Notification.updateMany({ user: req.auth!.id, readAt: { $exists: false } }, { readAt: new Date() });
  res.json({ message: "Notifications marked as read." });
}));

app.post("/api/contact", optionalAuth, asyncRoute(async (req, res) => {
  const input = z.object({
    name: z.string().trim().min(2).max(120), email: z.string().email().max(254),
    subject: z.string().trim().min(2).max(160), message: z.string().trim().min(10).max(5000),
  }).parse(req.body);
  const contact = await ContactMessage.create({ ...input, email: input.email.toLowerCase(), user: req.auth?.id || null });
  res.status(201).json({ message: "Your enquiry has been sent.", id: contact._id });
}));
app.get("/api/contact", requireAuth, asyncRoute(async (req, res) => {
  const messages = await ContactMessage.find(req.auth!.role === "admin" ? {} : { user: req.auth!.id }).sort({ createdAt: -1 }).lean();
  res.json({ messages });
}));
app.post("/api/contact/:id/reply", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const text = z.string().trim().min(2).max(3000).parse(req.body.message);
  const message = await ContactMessage.findByIdAndUpdate(id, { $push: { replies: { message: text, author: req.auth!.id } }, status: "Replied" }, { new: true });
  if (!message) return res.status(404).json({ message: "Enquiry not found." });
  if (message.user) await notify(message.user, "Support replied", `There is a reply to your enquiry: ${message.subject}`);
  await sendMail(message.email, `Reply to: ${message.subject}`, text);
  await recordAudit(req, "contact.replied", "ContactMessage", message._id, { subject: message.subject });
  res.json({ message });
}));

app.get("/api/support", requireAuth, asyncRoute(async (req, res) => {
  const filter: Record<string, unknown> = req.auth!.role === "admin" ? {} : { user: req.auth!.id };
  if (typeof req.query.userId === "string" && req.auth!.role === "admin") filter.user = req.query.userId;
  if (typeof req.query.caseId === "string") filter.case = req.query.caseId;
  const messages = await SupportMessage.find(filter).populate("author", "fullName role").populate("case", "reference").sort({ createdAt: 1 }).lean();
  res.json({ messages });
}));
app.post("/api/support", requireAuth, asyncRoute(async (req, res) => {
  const input = z.object({ message: z.string().trim().min(2).max(3000), caseId: z.string().regex(/^[a-f\d]{24}$/i).optional(), userId: z.string().regex(/^[a-f\d]{24}$/i).optional() }).parse(req.body);
  const targetUser = req.auth!.role === "admin" ? input.userId : req.auth!.id;
  if (!targetUser) return res.status(400).json({ message: "Select a user for this reply." });
  if (input.caseId) {
    const record = await RecoveryCase.findById(input.caseId);
    if (!record || (req.auth!.role !== "admin" && record.user.toString() !== req.auth!.id)) return res.status(404).json({ message: "Case not found." });
  }
  const item = await SupportMessage.create({ user: targetUser, case: input.caseId, author: req.auth!.id, authorRole: req.auth!.role, message: input.message });
  await notify(new Types.ObjectId(targetUser), req.auth!.role === "admin" ? "Support replied" : "New support message", input.message, input.caseId ? new Types.ObjectId(input.caseId) : undefined);
  if (req.auth!.role === "admin") await recordAudit(req, "support.replied", "SupportMessage", item._id, { user: targetUser, case: input.caseId });
  res.status(201).json({ message: item });
}));

app.get("/api/admin/overview", requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const [users, totalCases, pending, approved, rejected, recovered, amounts] = await Promise.all([
    User.countDocuments({ role: "user" }),
    RecoveryCase.countDocuments(),
    RecoveryCase.countDocuments({ status: { $in: ["Pending", "Under Review"] } }),
    RecoveryCase.countDocuments({ status: "Approved" }),
    RecoveryCase.countDocuments({ status: "Rejected" }),
    RecoveryCase.countDocuments({ status: "Recovered" }),
    RecoveryCase.aggregate([{ $group: { _id: "$currency", reportedLoss: { $sum: "$reportedLoss" }, approvedAmount: { $sum: "$approvedAmount" }, recoveredAmount: { $sum: "$recoveredAmount" } } }]),
  ]);
  res.json({ users, totalCases, pending, approved, rejected, recovered, amountsByCurrency: amounts.map((item) => ({ currency: item._id, reportedLoss: item.reportedLoss, approvedAmount: item.approvedAmount, recoveredAmount: item.recoveredAmount })) });
}));
app.get("/api/admin/users", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 100) : "";
  const filter: Record<string, unknown> = { role: "user" };
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [{ fullName: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }, ...( /^[a-f\d]{24}$/i.test(q) ? [{ _id: q }] : [])];
  }
  const users = await User.find(filter).select("-passwordHash -resetTokenHash -resetTokenExpires").sort({ createdAt: -1 }).limit(100).lean();
  res.json({ users: users.map(userView) });
}));
app.get("/api/admin/users/:id", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const user = await User.findOne({ _id: id, role: "user" }).select("-passwordHash -resetTokenHash -resetTokenExpires").lean();
  if (!user) return res.status(404).json({ message: "User not found." });
  const cases = await RecoveryCase.find({ user: id }).sort({ createdAt: -1 }).lean();
  res.json({ user: userView(user), cases });
}));
app.patch("/api/admin/users/:id", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const active = z.boolean().parse(req.body.active);
  const user = await User.findOneAndUpdate({ _id: id, role: "user" }, { active }, { new: true });
  if (!user) return res.status(404).json({ message: "User not found." });
  await recordAudit(req, active ? "user.enabled" : "user.disabled", "User", user._id, { active });
  res.json({ user: userView(user) });
}));
app.get("/api/admin/cases", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.status === "string" && ["Pending", "Under Review", "Approved", "In Progress", "Recovered", "Rejected"].includes(req.query.status)) filter.status = req.query.status;
  const cases = await RecoveryCase.find(filter).populate("user", "fullName email phone country").sort({ updatedAt: -1 }).lean();
  res.json({ cases });
}));
app.patch("/api/admin/cases/:id", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const input = z.object({
    status: z.enum(["Pending", "Under Review", "Approved", "In Progress", "Recovered", "Rejected"]),
    adminNotes: z.string().max(5000), updateMessage: z.string().trim().min(2).max(1000),
  }).parse(req.body);
  const recoveryCase = await RecoveryCase.findById(id);
  if (!recoveryCase) return res.status(404).json({ message: "Case not found." });
  recoveryCase.status = input.status;
  recoveryCase.adminNotes = input.adminNotes;
  recoveryCase.updates.push({ message: input.updateMessage, author: new Types.ObjectId(req.auth!.id), authorRole: "admin" } as any);
  await recoveryCase.save();
  await notify(recoveryCase.user, `Case ${input.status.toLowerCase()}`, `${recoveryCase.reference}: ${input.updateMessage}`, recoveryCase._id);
  await recordAudit(req, "case.updated", "RecoveryCase", recoveryCase._id, { status: input.status, adminNotes: input.adminNotes });
  res.json({ case: recoveryCase });
}));
app.patch("/api/admin/cases/:id/amounts", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const input = z.object({
    approvedAmount: z.coerce.number().finite().min(0).max(1_000_000_000_000),
    recoveredAmount: z.coerce.number().finite().min(0).max(1_000_000_000_000),
    recoveredAt: z.coerce.date().optional().nullable(),
    description: z.string().max(2000).default(""),
    note: z.string().max(2000).default(""),
  }).parse(req.body);
  const recoveryCase = await RecoveryCase.findById(id);
  if (!recoveryCase) return res.status(404).json({ message: "Case not found." });
  if (input.approvedAmount > recoveryCase.reportedLoss) return res.status(400).json({ message: "Approved recovery cannot exceed the reported loss." });
  if (input.recoveredAmount > recoveryCase.reportedLoss) return res.status(400).json({ message: "Actual recovered funds cannot exceed the reported loss." });
  if (input.recoveredAmount > 0 && !input.recoveredAt) return res.status(400).json({ message: "Enter the date funds were confirmed recovered." });
  const before = { approvedAmount: recoveryCase.approvedAmount, recoveredAmount: recoveryCase.recoveredAmount };
  await RecoveryAmountHistory.create({
    case: recoveryCase._id, user: recoveryCase.user, admin: req.auth!.id,
    previousApproved: before.approvedAmount, newApproved: input.approvedAmount,
    previousRecovered: before.recoveredAmount, newRecovered: input.recoveredAmount,
    recoveredAt: input.recoveredAt || undefined, description: input.description, note: input.note,
  });
  recoveryCase.approvedAmount = input.approvedAmount;
  recoveryCase.recoveredAmount = input.recoveredAmount;
  recoveryCase.recoveredAt = input.recoveredAt || undefined;
  recoveryCase.recoveryDescription = input.description;
  if (input.recoveredAmount >= recoveryCase.reportedLoss && recoveryCase.reportedLoss > 0) recoveryCase.status = "Recovered";
  await recoveryCase.save();
  const updateText = `Recovery figures updated. Approved assistance: ${input.approvedAmount} ${recoveryCase.currency}; actual recovered: ${input.recoveredAmount} ${recoveryCase.currency}.`;
  recoveryCase.updates.push({ message: updateText, author: new Types.ObjectId(req.auth!.id), authorRole: "admin" } as any);
  await recoveryCase.save();
  await notify(recoveryCase.user, "Recovery figures updated", `${updateText} A figure update is not proof of a financial transaction.`, recoveryCase._id);
  await recordAudit(req, "case.amounts_updated", "RecoveryCase", recoveryCase._id, { before, after: input, caveat: "not proof of a financial transaction" });
  res.json({ case: recoveryCase });
}));
app.get("/api/admin/cases/:id/history", requireAuth, requireAdmin, asyncRoute(async (req, res) => {
  const id = caseIdParam(req);
  const history = await RecoveryAmountHistory.find({ case: id }).populate("admin", "fullName").sort({ createdAt: -1 }).lean();
  res.json({ history });
}));

app.get("/api/admin/support", requireAuth, requireAdmin, asyncRoute(async (_req, res) => {
  const messages = await SupportMessage.aggregate([
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$user", latest: { $first: "$$ROOT" }, unread: { $sum: { $cond: [{ $and: [{ $eq: ["$authorRole", "user"] }, { $eq: [{ $type: "$readAt" }, "missing"] }] }, 1, 0] } } } },
    { $sort: { "latest.createdAt": -1 } },
  ]);
  const ids = messages.map((entry) => entry._id);
  const users = await User.find({ _id: { $in: ids } }).select("fullName email").lean();
  res.json({ threads: messages.map((item) => ({ ...item, user: users.find((u) => u._id.equals(item._id)) })) });
}));

app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  const uploaded = (req.files || []) as Express.Multer.File[];
  uploaded.forEach((file) => fs.unlink(file.path, () => undefined));
  if (err instanceof z.ZodError) return res.status(400).json({ message: "Your payment is currently being processed, once confirmed your withdrawal form will be available.", issues: err.issues.map((item) => ({ path: item.path.join("."), message: item.message })) });
  if (err instanceof multer.MulterError) return res.status(400).json({ message: err.code === "LIMIT_FILE_SIZE" ? "Each evidence file must be 5 MB or smaller." : err.message });
  if (err?.code === 11000) return res.status(409).json({ message: "An account with that email already exists." });
  if (err instanceof mongoose.Error.ValidationError) return res.status(400).json({ message: err.message });
  console.error(err);
  return res.status(500).json({ message: "The request could not be completed. Please try again." });
});

async function start() {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/funds_recovery");
  app.listen(port, () => console.info(`API listening on http://localhost:${port}`));
}
void start().catch((error) => { console.error("Could not start API:", error); process.exit(1); });
