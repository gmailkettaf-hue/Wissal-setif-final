import { customerApi } from "../api";
import type { ArtisanProfile } from "../types/wisal";

export async function getCustomerVisibleArtisanProfile(artisanId: string): Promise<ArtisanProfile | null> {
  try {
    const result = await customerApi<{ artisan: ArtisanProfile }>(
      "/api/v1/customer/artisans/" + encodeURIComponent(artisanId)
    );
    return result.artisan;
  } catch (error) {
    if (error instanceof Error && error.message === "artisan_not_found") return null;
    throw error;
  }
}