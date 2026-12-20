import { collection, getDocs, limit, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../legacy-services';

/** Marks all unread notifications belonging to the customer as read in bounded batches. */
export async function markAllCustomerNotificationsRead(uid: string): Promise<void> {
  while (true) {
    const snapshot = await getDocs(query(collection(db, 'notifications'),
      where('recipientId', '==', uid), where('read', '==', false), limit(450)));
    if (snapshot.empty) return;
    const batch = writeBatch(db);
    snapshot.docs.forEach((item) => batch.update(item.ref, { read: true }));
    await batch.commit();
    if (snapshot.size < 450) return;
  }
}
