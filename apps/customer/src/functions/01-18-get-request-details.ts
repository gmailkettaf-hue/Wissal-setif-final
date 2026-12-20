import { doc, getDoc } from 'firebase/firestore';
import { db } from '../legacy-services';
import type { ServiceRequest } from '../types/wisal';

/** Retrieves request details, preferring the private record and falling back to its privacy-safe public projection. */
export async function getCustomerRequestDetails(requestId: string): Promise<ServiceRequest | null> {
  try {
    const privateSnap = await getDoc(doc(db, 'requests', requestId));
    if (privateSnap.exists()) return { id: privateSnap.id, ...privateSnap.data() } as ServiceRequest;
  } catch { /* Public visitors may not have access to the private source. */ }
  try {
    const publicSnap = await getDoc(doc(db, 'publicRequests', requestId));
    if (!publicSnap.exists()) return null;
    return { id: publicSnap.id, ...publicSnap.data(), clientId: '', clientName: 'زبون وصال' } as ServiceRequest;
  } catch { return null; }
}