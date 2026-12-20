import { collection, getDocs, limit, query } from 'firebase/firestore';
import { db } from '../legacy-services';
import type { ServiceQuote } from '../types/wisal';

/** Loads quotes attached to one customer-owned request; Firestore rules enforce ownership. */
export async function getCustomerRequestQuotes(requestId: string): Promise<ServiceQuote[]> {
  const snapshot = await getDocs(query(collection(db, 'requests', requestId, 'quotes'), limit(40)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as ServiceQuote))
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}