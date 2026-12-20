import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref as storageRef, uploadString } from 'firebase/storage';
import { auth, db, storage, dispatchLifecycleEvent } from '../legacy-services';
import { validateRequestDraft, type RequestDraftInput } from '../lib/validation';

function makeId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return `req_${Date.now()}_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
async function uploadRequestPhoto(uid: string, requestId: string, dataUrl: string, index: number): Promise<string> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    throw new Error('يجب تسجيل الدخول ببريد إلكتروني موثق لرفع الصور.');
  }
  const match = /^data:(image\/(?:jpeg|png|webp));base64,/.exec(dataUrl);
  if (!match) throw new Error('صيغة الصورة غير مدعومة.');
  const ext = match[1] === 'image/png' ? 'png' : match[1] === 'image/webp' ? 'webp' : 'jpg';
  const uploaded = await uploadString(storageRef(storage, `publicRequests/${requestId}/${index}.${ext}`), dataUrl, 'data_url', {
    contentType: match[1], customMetadata: { ownerId: uid },
  });
  return getDownloadURL(uploaded.ref);
}

/** Creates a customer service request and uploads its public request photos. */
export async function createCustomerServiceRequest(uid: string, customerName: string, draft: RequestDraftInput): Promise<string> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    throw new Error('يجب تسجيل الدخول ببريد إلكتروني موثق لنشر طلب خدمة.');
  }
  const validated = validateRequestDraft(draft);
  if (!validated.ok) throw new Error(validated.error);
  const requestId = makeId();
  const photos = await Promise.all((validated.data.photos || []).map((photo, i) => uploadRequestPhoto(uid, requestId, photo, i)));
  await setDoc(doc(db, 'requests', requestId), {
    clientId: uid, clientName: customerName.trim().slice(0, 80) || 'زبون وصال',
    ...validated.data, photos, status: 'open', quotesCount: 0, acceptedQuoteId: '',
    acceptedArtisanId: '', publicMarketplace: !validated.data.preferredArtisanId,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  // Keep the privacy-safe public marketplace projection in sync, as the legacy flow does.
  await dispatchLifecycleEvent('syncPublicServiceRequest', requestId)
    .catch((error) => console.warn('Worker public request sync deferred:', error));
  return requestId;
}