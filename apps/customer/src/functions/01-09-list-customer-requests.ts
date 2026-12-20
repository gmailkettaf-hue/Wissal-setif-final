import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../legacy-services';
import type { ServiceRequest } from '../types/wisal';

/** Lists requests owned by the authenticated customer. */
export async function listCustomerRequests(uid: string): Promise<ServiceRequest[]> {
  const snapshot = await getDocs(query(collection(db, 'requests'), where('clientId', '==', uid), limit(50)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as ServiceRequest))
    .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
}