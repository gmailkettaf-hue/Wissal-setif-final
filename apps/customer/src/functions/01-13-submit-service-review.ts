import { customerApi, getCustomerSession } from "../api";
import { validateReviewDraft } from "../lib/validation";

export async function submitCustomerServiceReview(input: {
  requestId: string; artisanId: string; customerUid: string; customerName: string;
  rating: number; qualityRating?: number; speedRating?: number; comment: string;
}): Promise<void> {
  const user = await getCustomerSession();
  if (!user || user.id !== input.customerUid) throw new Error("يرجى تسجيل الدخول إلى حساب العميل.");
  if (input.artisanId === input.customerUid) throw new Error("لا يمكنك تقييم حسابك الشخصي.");
  const validated = validateReviewDraft({
    rating: input.rating,
    qualityRating: input.qualityRating,
    speedRating: input.speedRating,
    comment: input.comment,
  });
  if (!validated.ok) throw new Error(validated.error);
  await customerApi(
    "/api/v1/customer/requests/" + encodeURIComponent(input.requestId) + "/reviews",
    {
      method: "POST",
      body: JSON.stringify({ artisanId: input.artisanId, ...validated.data }),
    }
  );
}