import { customerApi } from "../api";
import type { AppNotification } from "../types/wisal";

export function subscribeToCustomerNotifications(
  _uid: string,
  onData: (items: AppNotification[]) => void
): () => void {
  let stopped = false;
  let timer: number | undefined;

  const load = async () => {
    try {
      const result = await customerApi<{ items: AppNotification[] }>("/api/v1/customer/notifications");
      if (!stopped) onData(result.items);
    } catch (error) {
      if (!stopped) console.error("تعذر تحديث إشعارات العميل:", error);
    }
  };

  void load();
  timer = window.setInterval(() => void load(), 15000);
  return () => {
    stopped = true;
    if (timer !== undefined) window.clearInterval(timer);
  };
}