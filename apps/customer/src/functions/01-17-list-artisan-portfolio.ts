import { customerApi } from "../api";
import type { ArtisanAchievement } from "../types/wisal";

export async function listCustomerVisibleArtisanPortfolio(artisanId: string): Promise<ArtisanAchievement[]> {
  const result = await customerApi<{ items: ArtisanAchievement[] }>(
    "/api/v1/customer/artisans/" + encodeURIComponent(artisanId) + "/portfolio"
  );
  return result.items;
}