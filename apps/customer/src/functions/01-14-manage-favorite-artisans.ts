import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, dispatchLifecycleEvent } from '../legacy-services';
import type { ArtisanProfile } from '../types/wisal';

/** Adds or removes one artisan from the customer's favorites. */
export async function toggleCustomerFavoriteArtisan(uid: string, artisan: ArtisanProfile, currentlySaved: boolean): Promise<void> {
  const favoriteRef = doc(db, 'users', uid, 'favorites', artisan.id);
  if (currentlySaved) {
    await deleteDoc(favoriteRef);
    return;
  }
  await setDoc(favoriteRef, {
    userId: uid, artisanId: artisan.id, businessName: artisan.businessName.slice(0, 90),
    categoryId: artisan.categoryId, commune: artisan.commune, createdAt: serverTimestamp(),
  });
  await dispatchLifecycleEvent('rewardFavoriteAdded', artisan.id)
    .catch((error) => console.warn('Worker favorite reward dispatch deferred:', error));
}
