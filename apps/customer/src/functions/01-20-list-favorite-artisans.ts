import { customerApi, getCustomerSession } from "../api";
import type { FavoriteArtisan } from "../types/wisal";

export async function listCustomerFavoriteArtisans(uid: string): Promise<FavoriteArtisan[]> {
  const user = await getCustomerSession();
  if (!user || user.id !== uid) throw new Error("يرجى تسجيل الدخول إلى حساب العميل.");
  const result = await customerApi<{ items: FavoriteArtisan[] }>("/api/v1/customer/favorites");
  return result.items;
}