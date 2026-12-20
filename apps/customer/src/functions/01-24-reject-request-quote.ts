import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../legacy-services';

/** Rejects one quote on a customer's request; Firestore rules must verify request ownership. */
export async function rejectCustomerRequestQuote(requestId: string, quoteId: string): Promise<void> {
  await updateDoc(doc(db, 'requests', requestId, 'quotes', quoteId), {
    status: 'rejected', updatedAt: serverTimestamp(),
  });
}
