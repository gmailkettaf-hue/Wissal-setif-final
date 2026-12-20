import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../legacy-services';

/** Marks one notification as read. */
export async function markCustomerNotificationRead(notificationId: string): Promise<void> {
  await updateDoc(doc(db, 'notifications', notificationId), { read: true });
}
