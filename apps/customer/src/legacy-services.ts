import { customerAuth, customerDb, customerStorage } from "./firebase";

export const auth = customerAuth;
export const db = customerDb;
export const storage = customerStorage;

export type LifecycleEventType =
  | "syncPublicServiceRequest"
  | "rewardFavoriteAdded"
  | "rewardVerifiedReview"
  | "rewardCompletedService";

export async function dispatchLifecycleEvent(type: LifecycleEventType, documentId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error("يجب تسجيل الدخول ببريد موثق.");
  const token = await user.getIdToken();
  const response = await fetch("https://wissal-api.wissal-algeria.workers.dev/v1/lifecycle/events", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ type, documentId }),
  });
  const result = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(result.error || "تعذر إكمال معالجة الحدث على الخادم.");
}

export enum OperationType {
  CREATE = "create", UPDATE = "update", DELETE = "delete", LIST = "list", GET = "get", WRITE = "write"
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const message = error instanceof Error ? error.message : "Unknown Firestore error";
  console.error("Firestore Error:", JSON.stringify({ error: message, operationType, path }));
  throw new Error(message);
}
