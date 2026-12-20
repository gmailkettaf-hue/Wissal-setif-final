import { customerApi } from "../api";

export async function markCustomerNotificationRead(notificationId: string): Promise<void> {
  await customerApi(
    "/api/v1/customer/notifications/" + encodeURIComponent(notificationId) + "/read",
    { method: "POST", body: JSON.stringify({}) }
  );
}