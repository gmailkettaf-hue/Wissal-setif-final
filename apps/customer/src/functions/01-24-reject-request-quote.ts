import { customerApi } from "../api";

export async function rejectCustomerRequestQuote(requestId: string, quoteId: string): Promise<void> {
  await customerApi(
    "/api/v1/customer/requests/" + encodeURIComponent(requestId) +
    "/quotes/" + encodeURIComponent(quoteId) + "/reject",
    { method: "POST", body: JSON.stringify({}) }
  );
}