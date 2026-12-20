import { customerApi, getCustomerSession } from "../api";

export async function confirmCustomerServiceCompletion(requestId: string, customerUid: string): Promise<void> {
  const user = await getCustomerSession();
  if (!user || user.id !== customerUid) throw new Error("لا تملك صلاحية تأكيد هذا الطلب.");
  await customerApi(
    "/api/v1/customer/requests/" + encodeURIComponent(requestId) + "/complete",
    { method: "POST", body: JSON.stringify({}) }
  );
}