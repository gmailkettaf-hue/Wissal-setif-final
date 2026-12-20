import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, dispatchLifecycleEvent } from '../legacy-services';
import type { ServiceRequest, ServiceQuote } from '../types/wisal';

function createNotificationId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `notif_${Date.now()}_${Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('')}`;
}

/** Accepts a pending quote, notifies its artisan and syncs the public request atomically. */
export async function acceptCustomerQuote(request: ServiceRequest, quote: ServiceQuote): Promise<void> {
  const requestRef = doc(db, 'requests', request.id);
  const quoteRef = doc(db, 'requests', request.id, 'quotes', quote.id);

  await runTransaction(db, async (transaction) => {
    const [requestSnap, quoteSnap] = await Promise.all([
      transaction.get(requestRef),
      transaction.get(quoteRef),
    ]);
    if (!requestSnap.exists() || !quoteSnap.exists()) {
      throw new Error('الطلب أو عرض السعر غير موجود.');
    }

    const currentRequest = requestSnap.data();
    const currentQuote = quoteSnap.data();
    if (currentRequest.status !== 'open' || currentQuote.status !== 'pending' ||
        currentQuote.requestId !== request.id || currentQuote.clientId !== currentRequest.clientId ||
        currentRequest.clientId !== request.clientId) {
      throw new Error('لم يعد بالإمكان قبول هذا العرض.');
    }

    transaction.update(requestRef, {
      status: 'in_progress',
      acceptedQuoteId: currentQuote.id || quote.id,
      acceptedArtisanId: currentQuote.artisanId,
      updatedAt: serverTimestamp(),
    });
    transaction.update(quoteRef, { status: 'accepted', updatedAt: serverTimestamp() });

    if (currentQuote.artisanId !== currentRequest.clientId) {
      transaction.set(doc(db, 'notifications', createNotificationId()), {
        recipientId: currentQuote.artisanId,
        senderId: currentRequest.clientId,
        senderName: String(currentRequest.clientName || 'زبون وصال').slice(0, 90),
        type: 'quote_accepted',
        title: 'تم قبول عرضك للتنفيذ',
        body: `وافق الزبون على عرضك لطلب: ${String(currentRequest.title || '').slice(0, 250)}`,
        requestId: request.id,
        conversationId: '',
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  });

  await dispatchLifecycleEvent('syncPublicServiceRequest', request.id)
    .catch((error) => console.warn('Worker public request sync deferred:', error));
}
