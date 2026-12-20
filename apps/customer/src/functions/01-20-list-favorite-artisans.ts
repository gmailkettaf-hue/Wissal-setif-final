import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../legacy-services';
import type { FavoriteArtisan } from '../types/wisal';

/** Lists the signed-in customer's saved artisans. */
export async function listCustomerFavoriteArtisans(uid: string): Promise<FavoriteArtisan[]> {
  const snapshot = await getDocs(query(collection(db, 'users', uid, 'favorites'), limit(50)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as FavoriteArtisan))
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}
