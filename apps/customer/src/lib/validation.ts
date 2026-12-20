import { SERVICE_CATEGORIES, SETIF_COMMUNES } from "../data/setifData";
import type { ReportReason, ReportTargetType } from "../types/wisal";

export interface RequestDraftInput {
  title: string; description: string; categoryId: string; commune: string;
  urgency: "urgent" | "week" | "flexible"; budgetMin: number; budgetMax: number;
  photos?: string[]; preferredArtisanId?: string;
}
export interface ReportDraftInput {
  targetType: ReportTargetType; targetId: string; targetTitle: string; reason: ReportReason; details: string;
}
const clean = (value: string, max: number) => value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, max);
const validId = (value: string) => /^[A-Za-z0-9_-]{1,128}$/.test(value);

export function validatePrivateInfo(phone: string, addressNote: string) {
  const cleanPhone = clean(phone, 24);
  const cleanAddress = clean(addressNote, 200);
  if (!/^[0-9+\s-]{0,24}$/.test(cleanPhone)) return { ok: false as const, error: "رقم الهاتف يجب أن يحتوي على أرقام أو رموز (+ / -) فقط." };
  return { ok: true as const, phone: cleanPhone, addressNote: cleanAddress };
}

export function validateRequestDraft(input: RequestDraftInput) {
  const title = clean(input.title, 120);
  const description = clean(input.description, 1200);
  const commune = clean(input.commune, 60);
  const categoryId = SERVICE_CATEGORIES.some((item) => item.id === input.categoryId) ? input.categoryId : SERVICE_CATEGORIES[0].id;
  const budgetMin = Math.max(0, Math.round(Number(input.budgetMin) || 0));
  const budgetMax = Math.max(budgetMin, Math.round(Number(input.budgetMax) || budgetMin));
  if (!["urgent", "week", "flexible"].includes(input.urgency)) return { ok: false as const, error: "يرجى اختيار درجة استعجال صحيحة." };
  const photos = (input.photos || []).filter((p) => typeof p === "string" && p.startsWith("data:image/") && p.length <= 160000).slice(0, 3);
  const preferredArtisanId = input.preferredArtisanId?.trim() || undefined;
  if (preferredArtisanId && !validId(preferredArtisanId)) return { ok: false as const, error: "ملف الحرفي المحدد غير صالح." };
  if (title.length < 4) return { ok: false as const, error: "يجب أن لا يقل عنوان الطلب عن 4 أحرف." };
  if (description.length < 10) return { ok: false as const, error: "يرجى كتابة وصف واضح لا يقل عن 10 أحرف لمساعدة الحرفيين." };
  if (!SETIF_COMMUNES.includes(commune)) return { ok: false as const, error: "يرجى اختيار بلدية صحيحة من ولاية سطيف." };
  return { ok: true as const, data: { title, description, categoryId, commune, urgency: input.urgency, budgetMin, budgetMax, photos, ...(preferredArtisanId ? { preferredArtisanId } : {}) } };
}

export function validateReviewDraft(input: { rating: number; qualityRating?: number; speedRating?: number; comment: string }) {
  const rating = Math.min(5, Math.max(1, Math.round(input.rating || 0)));
  const qualityRating = Math.min(5, Math.max(1, Math.round(input.qualityRating ?? rating)));
  const speedRating = Math.min(5, Math.max(1, Math.round(input.speedRating ?? rating)));
  const comment = clean(input.comment, 600);
  if (comment.length < 4) return { ok: false as const, error: "يرجى كتابة تعليق تقييمي لا يقل عن 4 أحرف." };
  return { ok: true as const, rating, data: { rating, qualityRating, speedRating, comment } };
}

export function validateReportDraft(input: ReportDraftInput) {
  const targetId = clean(input.targetId, 128);
  const targetTitle = clean(input.targetTitle, 120);
  const details = clean(input.details, 500);
  const targetTypes: ReportTargetType[] = ["request", "artisan", "user", "reel", "job_offer"];
  const reasons: ReportReason[] = ["spam", "fraud", "inappropriate", "sexual_services", "fake_info", "other"];
  if (!targetTypes.includes(input.targetType) || !reasons.includes(input.reason)) return { ok: false as const, error: "نوع البلاغ أو سببه غير صالح." };
  if (!validId(targetId) || targetTitle.length < 2) return { ok: false as const, error: "تعذر تحديد العنصر المبلّغ عنه." };
  if (details.length < 5) return { ok: false as const, error: "يرجى كتابة تفاصيل البلاغ (5 أحرف على الأقل)." };
  return { ok: true as const, data: { targetType: input.targetType, targetId, targetTitle, reason: input.reason, details } };
}
