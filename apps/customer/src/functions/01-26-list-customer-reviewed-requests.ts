import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../legacy-services';
import type { ServiceReview } from '../types/wisal';

/** Returns a map of request IDs already reviewed by the customer. */
export async function listCustomerReviewedRequestIds(customerUid: string): Promise<Record<string, boolean>> {
  const snapshot = await getDocs(query(collection(db, 'reviews'), where('rating', '>=', 1), limit(100)));
  const result: Record<string, boolean> = {};
  for (const item of snapshot.docs) {
    const review = item.data() as ServiceReview;
    if (review.clientId === customerUid && review.requestId) result[review.requestId] = true;
  }
  return result;
}
