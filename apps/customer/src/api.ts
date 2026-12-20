export type CustomerAuthUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

type ApiErrorBody = { error?: string };

const API_BASE = (import.meta.env.VITE_CUSTOMER_API_URL || "http://localhost:8787").replace(/\/$/, "");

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
  return payload as T;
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

export async function signOutCustomer(): Promise<void> {
  await customerApi("/api/auth/sign-out", { method: "POST", body: JSON.stringify({}) });
}
