import { customerApi } from "../api";
import type { ServiceRequest } from "../types/wisal";

export async function getCustomerRequestDetails(requestId: string): Promise<ServiceRequest | null> {
  try {
    const result = await customerApi<{ request: ServiceRequest }>(
      "/api/v1/customer/requests/" + encodeURIComponent(requestId)
    );
    return result.request;
  } catch (error) {
    if (error instanceof Error && error.message === "request_not_found") return null;
    throw error;
  }
}