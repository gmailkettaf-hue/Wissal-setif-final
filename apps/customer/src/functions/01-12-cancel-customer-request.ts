import { customerApi, getCustomerSession } from "../api";

export async function cancelCustomerRequest(requestId: string, customerUid: string): Promise<void> {
  const user = await getCustomerSession();
  if (!user || user.id !== customerUid) throw new Error("لا تملك صلاحية إلغاء هذا الطلب.");
  await customerApi(
    "/api/v1/customer/requests/" + encodeURIComponent(requestId) + "/cancel",
    { method: "POST", body: JSON.stringify({}) }
  );
}