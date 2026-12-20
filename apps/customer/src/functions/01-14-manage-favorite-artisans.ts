import { customerApi, getCustomerSession } from "../api";
import type { ArtisanProfile } from "../types/wisal";

export async function toggleCustomerFavoriteArtisan(uid: string, artisan: ArtisanProfile, currentlySaved: boolean): Promise<void> {
  const user = await getCustomerSession();
  if (!user || user.id !== uid) throw new Error("يرجى تسجيل الدخول إلى حساب العميل.");
  await customerApi(
    "/api/v1/customer/favorites/" + encodeURIComponent(artisan.id),
    { method: currentlySaved ? "DELETE" : "POST", body: currentlySaved ? undefined : JSON.stringify({}) }
  );
}
export async function removeCustomerFavoriteArtisan(uid: string, artisanId: string): Promise<void> {
  const user = await getCustomerSession();
  if (!user || user.id !== uid) throw new Error("يرجى تسجيل الدخول إلى حساب العميل.");
  await customerApi("/api/v1/customer/favorites/" + encodeURIComponent(artisanId), {
    method: "DELETE",
  });
}
