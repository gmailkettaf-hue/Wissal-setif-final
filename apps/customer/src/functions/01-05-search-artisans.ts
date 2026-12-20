import { customerApi } from "../api";
import type { ArtisanProfile } from "../types/wisal";

export async function searchCustomerArtisans(filters: {
  queryText?: string;
  categoryId?: string;
  commune?: string;
} = {}): Promise<ArtisanProfile[]> {
  const params = new URLSearchParams();
  if (filters.queryText?.trim()) params.set("q", filters.queryText.trim());
  if (filters.categoryId && filters.categoryId !== "all") params.set("categoryId", filters.categoryId);
  if (filters.commune && filters.commune !== "all") params.set("commune", filters.commune);
  const result = await customerApi<{ items: ArtisanProfile[] }>(
    "/api/v1/customer/artisans?" + params.toString()
  );
  return result.items;
}