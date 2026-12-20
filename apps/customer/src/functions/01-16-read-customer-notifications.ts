import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../legacy-services';
import type { AppNotification } from '../types/wisal';

/** Subscribes to the signed-in customer's notification inbox. */
export function subscribeToCustomerNotifications(uid: string, onData: (items: AppNotification[]) => void): () => void {
  return onSnapshot(query(collection(db, 'notifications'), where('recipientId', '==', uid), orderBy('createdAt', 'desc'), limit(100)),
    (snapshot) => onData(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as AppNotification))),
    (error) => handleFirestoreError(error, OperationType.LIST, 'notifications'));
}
