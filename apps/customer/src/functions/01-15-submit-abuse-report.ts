import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../legacy-services';
import { validateReportDraft, type ReportDraftInput } from '../lib/validation';

/** Sends a customer report for a profile, request or other supported target. */
export async function submitCustomerReport(reporterUid: string, reporterName: string, draft: ReportDraftInput): Promise<void> {
  const validated = validateReportDraft(draft);
  if (!validated.ok) throw new Error(validated.error);
  const id = `rep_${validated.data.targetType}_${validated.data.targetId}_${reporterUid}`.slice(0, 128);
  await setDoc(doc(db, 'reports', id), {
    reporterId: reporterUid, reporterName: reporterName.trim().slice(0, 90) || 'مستخدم وصال',
    ...validated.data, status: 'open', adminNote: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
}