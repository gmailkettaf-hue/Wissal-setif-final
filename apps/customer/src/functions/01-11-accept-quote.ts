import { customerApi } from "../api";
import type { ServiceRequest, ServiceQuote } from "../types/wisal";

export async function acceptCustomerQuote(request: ServiceRequest, quote: ServiceQuote): Promise<void> {
  await customerApi(
    "/api/v1/customer/requests/" + encodeURIComponent(request.id) +
    "/quotes/" + encodeURIComponent(quote.id) + "/accept",
    { method: "POST", body: JSON.stringify({}) }
  );
}