import { customerApi, getCustomerSession } from "../api";
import { validateReportDraft, type ReportDraftInput } from "../lib/validation";

export async function submitCustomerReport(reporterUid: string, reporterName: string, draft: ReportDraftInput): Promise<void> {
  const user = await getCustomerSession();
  if (!user || user.id !== reporterUid) throw new Error("يرجى تسجيل الدخول لإرسال البلاغ.");
  const validated = validateReportDraft(draft);
  if (!validated.ok) throw new Error(validated.error);
  await customerApi("/api/v1/customer/reports", {
    method: "POST",
    body: JSON.stringify({ ...validated.data, reporterName }),
  });
}