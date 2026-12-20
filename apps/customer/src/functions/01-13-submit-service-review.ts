import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db, dispatchLifecycleEvent } from '../legacy-services';
import { validateReviewDraft } from '../lib/validation';

/** Submits one verified review and updates artisan rating statistics atomically. */
export async function submitCustomerServiceReview(input: {
  requestId: string; artisanId: string; customerUid: string; customerName: string;
  rating: number; qualityRating?: number; speedRating?: number; comment: string;
}): Promise<void> {
  if (input.artisanId === input.customerUid) {
    throw new Error('لا يمكنك تقييم حسابك الشخصي.');
  }
  const validated = validateReviewDraft({
    rating: input.rating,
    qualityRating: input.qualityRating,
    speedRating: input.speedRating,
    comment: input.comment,
  });
  if (!validated.ok) throw new Error(validated.error);

  const reviewId = `req_${input.requestId}`;
  const requestRef = doc(db, 'requests', input.requestId);
  const reviewRef = doc(db, 'reviews', reviewId);
  const artisanRef = doc(db, 'artisans', input.artisanId);

  await runTransaction(db, async (transaction) => {
    const [requestSnap, reviewSnap, artisanSnap] = await Promise.all([
      transaction.get(requestRef),
      transaction.get(reviewRef),
      transaction.get(artisanRef),
    ]);

    if (!requestSnap.exists()) throw new Error('الطلب غير موجود.');
    const request = requestSnap.data();
    if (request.clientId !== input.customerUid || request.status !== 'completed' ||
        request.acceptedArtisanId !== input.artisanId ||
        request.acceptedQuoteId !== input.artisanId) {
      throw new Error('لا يمكن تقييم هذا الطلب.');
    }
    if (reviewSnap.exists()) throw new Error('تم تقييم هذا الطلب سابقاً.');
    if (!artisanSnap.exists()) throw new Error('ملف الحرفي غير موجود.');

    const artisan = artisanSnap.data();
    const oldCount = Number(artisan.reviewsCount || 0);
    const oldAverage = Number(artisan.ratingAvg || 0);
    const nextCount = oldCount + 1;
    const nextAverage = Number(((oldAverage * oldCount + validated.rating) / nextCount).toFixed(2));

    transaction.set(reviewRef, {
      requestId: input.requestId,
      artisanId: input.artisanId,
      clientId: input.customerUid,
      clientName: input.customerName.trim().slice(0, 80) || 'زبون وصال',
      ...validated.data,
      createdAt: serverTimestamp(),
    });
    transaction.update(artisanRef, {
      ratingAvg: nextAverage,
      reviewsCount: nextCount,
      lastReviewRequestId: input.requestId,
      updatedAt: serverTimestamp(),
    });
  });

  await dispatchLifecycleEvent('rewardVerifiedReview', input.requestId)
    .catch((error) => console.warn('Worker verified review reward dispatch deferred:', error));
}
