import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../legacy-services';
import type { ArtisanAchievement } from '../types/wisal';

/** Lists public achievement/gallery items for the selected artisan. */
export async function listCustomerVisibleArtisanPortfolio(artisanId: string): Promise<ArtisanAchievement[]> {
  const snapshot = await getDocs(query(collection(db, 'artisans', artisanId, 'achievements'), limit(30)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as ArtisanAchievement))
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}
