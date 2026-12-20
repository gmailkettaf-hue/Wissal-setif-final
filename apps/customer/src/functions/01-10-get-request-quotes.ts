import { customerApi } from "../api";
import type { ServiceQuote } from "../types/wisal";

export async function getCustomerRequestQuotes(requestId: string): Promise<ServiceQuote[]> {
  const result = await customerApi<{ items: ServiceQuote[] }>(
    "/api/v1/customer/requests/" + encodeURIComponent(requestId) + "/quotes"
  );
  return result.items;
}