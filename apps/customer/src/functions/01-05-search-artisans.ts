import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../legacy-services';
import { getArtisanPriorityRank } from '../data/setifData';
import type { ArtisanProfile } from '../types/wisal';

/** Searches the active public artisan catalogue with optional category and municipality filters. */
export async function searchCustomerArtisans(filters: {
  queryText?: string;
  categoryId?: string;
  commune?: string;
} = {}): Promise<ArtisanProfile[]> {
  const snapshot = await getDocs(query(
    collection(db, 'artisans'),
    where('active', '==', true),
    limit(100),
  ));
  const needle = (filters.queryText || '').trim().toLocaleLowerCase();
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() } as ArtisanProfile))
    .filter((artisan) => !filters.categoryId || filters.categoryId === 'all' || artisan.categoryId === filters.categoryId)
    .filter((artisan) => !filters.commune || filters.commune === 'all' || artisan.commune === filters.commune)
    .filter((artisan) => !needle || [artisan.businessName, artisan.bio, artisan.commune]
      .some((value) => String(value || '').toLocaleLowerCase().includes(needle)))
    .sort((a, b) => {
      const priority = getArtisanPriorityRank(b) - getArtisanPriorityRank(a);
      if (priority) return priority;
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      return (b.ratingAvg || 0) - (a.ratingAvg || 0);
    });
}
