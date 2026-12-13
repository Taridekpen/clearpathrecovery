import axios from "axios";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api" });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("clearpath-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const messageFromError = (error: unknown) =>
  axios.isAxiosError(error) ? error.response?.data?.message || "Something went wrong. Please try again." : "Something went wrong. Please try again.";

export type User = { id: string; fullName: string; email: string; phone: string; country: string; role: "user" | "admin"; active: boolean };
export type RecoveryCase = {
  _id: string; reference: string; lossType: string; reportedLoss: number; currency: string; incidentDate: string;
  platform: string; transactionReference?: string; description: string; contactName: string; contactEmail: string;
  contactPhone: string; evidence: { _id: string; originalName: string; size: number }[]; approvedAmount: number;
  recoveredAmount: number; recoveredAt?: string; recoveryDescription: string; status: string; adminNotes: string;
  updates: { message: string; createdAt: string; authorRole: string }[]; createdAt: string; updatedAt: string;
  user?: { _id: string; fullName: string; email: string; phone?: string; country?: string };
};
export type WithdrawalRequest = {
  _id: string; walletAddress: string; status: "Under Review" | "Approved" | "Rejected"; createdAt: string;
};
