export type CustomerAuthUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

type ApiErrorBody = { error?: string };

const API_BASE = (import.meta.env.VITE_CUSTOMER_API_URL || "http://localhost:8787").replace(/\/$/, "");

function normalizeApiValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeApiValue);
  if (!value || typeof value !== "object") return value;
  const output: Record<string, unknown> = {};
  const aliases: Record<string, string> = {
    createdAtMs: "createdAt",
    updatedAtMs: "updatedAt",
    budgetMinDzd: "budgetMin",
    budgetMaxDzd: "budgetMax",
    photoUrl: "photoURL",
    isRead: "read",
    photosJson: "photos",
    coveredCommunesJson: "coveredCommunes",
  };
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    const camel = key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const target = aliases[camel] || camel;
    let next = raw;
    if ((target === "photos" || target === "coveredCommunes") && typeof raw === "string") {
      try { next = JSON.parse(raw); } catch { next = []; }
    } else if (["verified", "active", "read", "verifiedJob", "publicMarketplace", "isArtisan"].includes(target)) {
      next = raw === true || raw === 1;
    } else {
      next = normalizeApiValue(raw);
    }
    output[target] = next;
  }
  return output;
}

export async function customerApi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(API_BASE + path, {
    ...init,
    headers,
    credentials: "include",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const code = (payload as ApiErrorBody).error || "request_failed";
    const messages: Record<string, string> = {
      authentication_required: "يرجى تسجيل الدخول أولاً.",
      request_not_found: "الطلب غير موجود.",
      artisan_not_found: "الحرفي غير موجود.",
      invalid_json_body: "البيانات المرسلة غير صالحة.",
      internal_server_error: "حدث خطأ في الخادم. حاول لاحقاً.",
      photo_upload_unavailable_until_R2_is_enabled: "رفع الصور سيتاح بعد تفعيل خدمة تخزين الملفات.",
    };
    throw new Error(messages[code] || code);
  }
  return normalizeApiValue(payload) as T;
}

export async function getCustomerSession(): Promise<CustomerAuthUser | null> {
  const result = await customerApi<{ user?: CustomerAuthUser } | null>("/api/auth/get-session");
  return result?.user || null;
}

export async function signInCustomer(email: string, password: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) throw new Error("أدخل البريد الإلكتروني وكلمة المرور.");
  await customerApi("/api/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify({ email: normalizedEmail, password }),
  });
}

export async function signUpCustomer(name: string, email: string, password: string): Promise<void> {
  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedName) throw new Error("أدخل اسمك الكامل.");
  if (!normalizedEmail || !password) throw new Error("أدخل البريد الإلكتروني وكلمة المرور.");
  if (password.length < 8) throw new Error("يجب ألا تقل كلمة المرور عن 8 أحرف.");
  await customerApi("/api/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify({ name: normalizedName, email: normalizedEmail, password }),
  });
}

export async function signOutCustomer(): Promise<void> {
  await customerApi("/api/auth/sign-out", { method: "POST", body: JSON.stringify({}) });
}
