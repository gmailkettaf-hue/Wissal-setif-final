import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, dispatchLifecycleEvent } from '../legacy-services';

/** Cancels an open customer request. Requests already in execution cannot be cancelled here. */
export async function cancelCustomerRequest(requestId: string, customerUid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const requestRef = doc(db, 'requests', requestId);
    const snapshot = await tx.get(requestRef);
    if (!snapshot.exists()) throw new Error('الطلب غير موجود.');
    const request = snapshot.data();
    if (request.clientId !== customerUid) throw new Error('لا تملك صلاحية إلغاء هذا الطلب.');
    if (request.status !== 'open') throw new Error('لا يمكن إلغاء طلب بدأ تنفيذه أو أُغلق.');
    tx.update(requestRef, { status: 'cancelled', updatedAt: serverTimestamp() });
  });
  await dispatchLifecycleEvent('syncPublicServiceRequest', requestId)
    .catch((error) => console.warn('Worker public request sync deferred:', error));
}