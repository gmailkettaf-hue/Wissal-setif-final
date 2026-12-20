import { doc, increment, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, dispatchLifecycleEvent } from '../legacy-services';

/** Confirms a service as completed and dispatches the existing completion lifecycle event. */
export async function confirmCustomerServiceCompletion(requestId: string, customerUid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const requestRef = doc(db, 'requests', requestId);
    const snapshot = await tx.get(requestRef);
    if (!snapshot.exists()) throw new Error('الطلب غير موجود.');
    const request = snapshot.data();
    if (request.clientId !== customerUid) throw new Error('لا تملك صلاحية تأكيد هذا الطلب.');
    if (request.status !== 'in_progress' || !request.acceptedArtisanId) {
      throw new Error('لا يمكن إكمال طلب لم يبدأ تنفيذه.');
    }
    tx.update(requestRef, { status: 'completed', updatedAt: serverTimestamp() });
    tx.update(doc(db, 'artisans', request.acceptedArtisanId), {
      completedJobs: increment(1), lastCompletedRequestId: requestId, updatedAt: serverTimestamp(),
    });
  });
  await dispatchLifecycleEvent('rewardCompletedService', requestId)
    .catch((error) => console.warn('Customer completion reward dispatch deferred:', error));
  await dispatchLifecycleEvent('syncPublicServiceRequest', requestId)
    .catch((error) => console.warn('Public request sync deferred:', error));
}
