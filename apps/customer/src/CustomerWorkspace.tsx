import { useEffect, useMemo, useState, type FormEvent } from "react";
import { SETIF_COMMUNES, SERVICE_CATEGORIES } from "./data/setifData";
import { searchCustomerArtisans } from "./functions/01-05-search-artisans";
import { getCustomerLocation, type CustomerLocation } from "./functions/01-04-get-customer-location";
import { listCustomerRequests } from "./functions/01-09-list-customer-requests";
import { createCustomerServiceRequest } from "./functions/01-08-create-service-request";
import { getCustomerRequestQuotes } from "./functions/01-10-get-request-quotes";
import { getCustomerRequestDetails } from "./functions/01-18-get-request-details";
import { acceptCustomerQuote } from "./functions/01-11-accept-quote";
import { cancelCustomerRequest } from "./functions/01-12-cancel-customer-request";
import { rejectCustomerRequestQuote } from "./functions/01-24-reject-request-quote";
import { confirmCustomerServiceCompletion } from "./functions/01-25-confirm-service-completion";
import { submitCustomerServiceReview } from "./functions/01-13-submit-service-review";
import { listCustomerReviewedRequestIds } from "./functions/01-26-list-customer-reviewed-requests";
import { compareCustomerRequestQuotes } from "./functions/01-23-compare-request-quotes";
import { getCustomerVisibleArtisanProfile } from "./functions/01-07-get-artisan-profile";
import { listCustomerVisibleArtisanPortfolio } from "./functions/01-17-list-artisan-portfolio";
import { submitCustomerReport } from "./functions/01-15-submit-abuse-report";
import { listCustomerFavoriteArtisans } from "./functions/01-20-list-favorite-artisans";
import { subscribeToCustomerNotifications } from "./functions/01-16-read-customer-notifications";
import { markCustomerNotificationRead } from "./functions/01-21-mark-customer-notification-read";
import { markAllCustomerNotificationsRead } from "./functions/01-22-mark-all-customer-notifications-read";
import { toggleCustomerFavoriteArtisan, removeCustomerFavoriteArtisan } from "./functions/01-14-manage-favorite-artisans";
import type { AppNotification, ArtisanAchievement, ArtisanProfile, FavoriteArtisan, ReportReason, ServiceQuote, ServiceRequest } from "./types/wisal";

type Tab = "discover" | "requests" | "favorites" | "notifications";

export default function CustomerWorkspace({ userId }: { userId: string }) {
  const [tab, setTab] = useState<Tab>("discover");
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [commune, setCommune] = useState("all");
  const [artisans, setArtisans] = useState<ArtisanProfile[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [favorites, setFavorites] = useState<FavoriteArtisan[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [requestTitle, setRequestTitle] = useState("");
  const [requestDescription, setRequestDescription] = useState("");
  const [requestCategory, setRequestCategory] = useState(SERVICE_CATEGORIES[0].id);
  const [requestCommune, setRequestCommune] = useState(SETIF_COMMUNES[0]);
  const [requestUrgency, setRequestUrgency] = useState<"urgent" | "week" | "flexible">("flexible");
  const [budgetMin, setBudgetMin] = useState("0");
  const [budgetMax, setBudgetMax] = useState("0");
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);
  const [quotes, setQuotes] = useState<ServiceQuote[]>([]);
  const [reviewedIds, setReviewedIds] = useState<Record<string, boolean>>({});
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewComment, setReviewComment] = useState("");
  const [selectedArtisan, setSelectedArtisan] = useState<ArtisanProfile | null>(null);
  const [achievements, setAchievements] = useState<ArtisanAchievement[]>([]);
  const [reportingArtisan, setReportingArtisan] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>("other");
  const [reportDetails, setReportDetails] = useState("");
  const [customerLocation, setCustomerLocation] = useState<CustomerLocation | null>(null);
  const [locating, setLocating] = useState(false);

  async function detectCustomerLocation() {
    setLocating(true); setError(""); setNotice("");
    try {
      const location = await getCustomerLocation();
      setCustomerLocation(location);
      setNotice("تم تحديد موقعك على هذا الجهاز. لم نرسل الإحداثيات إلى الخادم.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحديد موقع العميل.");
    } finally {
      setLocating(false);
    }
  }

  async function loadArtisans() {
    setBusy(true); setError("");
    try { setArtisans(await searchCustomerArtisans({ queryText: query, categoryId, commune })); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل الحرفيين."); }
    finally { setBusy(false); }
  }

  async function loadRequests() {
    setBusy(true); setError("");
    try {
      const [items, reviewed] = await Promise.all([listCustomerRequests(userId), listCustomerReviewedRequestIds(userId)]);
      setRequests(items); setReviewedIds(reviewed);
    }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل الطلبات."); }
    finally { setBusy(false); }
  }

  async function createRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      await createCustomerServiceRequest(userId, "", {
        title: requestTitle,
        description: requestDescription,
        categoryId: requestCategory,
        commune: requestCommune,
        urgency: requestUrgency,
        budgetMin: Number(budgetMin) || 0,
        budgetMax: Number(budgetMax) || 0,
      });
      setRequestTitle(""); setRequestDescription("");
      await loadRequests();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر نشر طلب الخدمة."); }
    finally { setBusy(false); }
  }

  async function openArtisan(artisanId: string) {
    setBusy(true); setError(""); setReportingArtisan(false);
    try {
      const [profile, portfolio] = await Promise.all([
        getCustomerVisibleArtisanProfile(artisanId),
        listCustomerVisibleArtisanPortfolio(artisanId),
      ]);
      setSelectedArtisan(profile);
      setAchievements(portfolio);
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل ملف الحرفي."); }
    finally { setBusy(false); }
  }

  async function sendArtisanReport() {
    if (!selectedArtisan) return;
    setBusy(true); setError("");
    try {
      await submitCustomerReport(userId, "", {
        targetType: "artisan",
        targetId: selectedArtisan.id,
        targetTitle: selectedArtisan.businessName,
        reason: reportReason,
        details: reportDetails,
      });
      setReportingArtisan(false); setReportDetails("");
      setNotice("تم إرسال البلاغ للمراجعة.");
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر إرسال البلاغ."); }
    finally { setBusy(false); }
  }

  async function openRequest(item: ServiceRequest) {
    setBusy(true); setError("");
    try {
      const details = await getCustomerRequestDetails(item.id);
      if (!details) throw new Error("request_not_found");
      setSelectedRequest(details);
      setQuotes(compareCustomerRequestQuotes(await getCustomerRequestQuotes(item.id)));
    }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل عروض الطلب."); setQuotes([]); }
    finally { setBusy(false); }
  }

  async function refreshSelectedRequest() {
    if (!selectedRequest) return;
    const [updated, reviewed] = await Promise.all([
      listCustomerRequests(userId),
      listCustomerReviewedRequestIds(userId),
    ]);
    setRequests(updated);
    setReviewedIds(reviewed);
    const current = updated.find(item => item.id === selectedRequest.id) || selectedRequest;
    setSelectedRequest(current);
    try { setQuotes(compareCustomerRequestQuotes(await getCustomerRequestQuotes(current.id))); }
    catch { setQuotes([]); }
  }

  async function acceptQuote(quote: ServiceQuote) {
    if (!selectedRequest) return;
    setBusy(true); setError("");
    try { await acceptCustomerQuote(selectedRequest, quote); await refreshSelectedRequest(); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر قبول العرض."); }
    finally { setBusy(false); }
  }

  async function rejectQuote(quoteId: string) {
    if (!selectedRequest) return;
    setBusy(true); setError("");
    try { await rejectCustomerRequestQuote(selectedRequest.id, quoteId); await refreshSelectedRequest(); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر رفض العرض."); }
    finally { setBusy(false); }
  }

  async function cancelRequest() {
    if (!selectedRequest) return;
    setBusy(true); setError("");
    try { await cancelCustomerRequest(selectedRequest.id, userId); await refreshSelectedRequest(); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر إلغاء الطلب."); }
    finally { setBusy(false); }
  }

  async function completeRequest() {
    if (!selectedRequest) return;
    setBusy(true); setError("");
    try { await confirmCustomerServiceCompletion(selectedRequest.id, userId); await refreshSelectedRequest(); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تأكيد إتمام الخدمة."); }
    finally { setBusy(false); }
  }

  async function submitReview() {
    if (!selectedRequest?.acceptedArtisanId) return;
    setBusy(true); setError("");
    try {
      await submitCustomerServiceReview({
        requestId: selectedRequest.id,
        artisanId: selectedRequest.acceptedArtisanId,
        customerUid: userId,
        customerName: "",
        rating: Number(reviewRating),
        comment: reviewComment,
      });
      setReviewComment("");
      await loadRequests();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر إرسال التقييم."); }
    finally { setBusy(false); }
  }

  async function loadFavorites() {
    setBusy(true); setError("");
    try { setFavorites(await listCustomerFavoriteArtisans(userId)); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحميل المفضلة."); }
    finally { setBusy(false); }
  }

  useEffect(() => {
    void loadArtisans();
    void listCustomerFavoriteArtisans(userId).then(setFavorites).catch(() => undefined);
  }, [userId]);
  useEffect(() => {
    if (tab === "requests") void loadRequests();
    if (tab === "favorites") void loadFavorites();
    if (tab === "notifications") {
      return subscribeToCustomerNotifications(userId, setNotifications);
    }
  }, [tab, userId]);

  const unreadCount = useMemo(() => notifications.filter(item => !item.read).length, [notifications]);

  async function toggleFavorite(artisan: ArtisanProfile) {
    const saved = favorites.some(item => item.artisanId === artisan.id);
    try {
      await toggleCustomerFavoriteArtisan(userId, artisan, saved);
      await loadFavorites();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تحديث المفضلة."); }
  }

  async function removeFavorite(artisanId: string) {
    try {
      await removeCustomerFavoriteArtisan(userId, artisanId);
      await loadFavorites();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر إزالة الحرفي من المفضلة."); }
  }

  async function markRead(notificationId: string) {
    try { await markCustomerNotificationRead(notificationId); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحديث الإشعار."); }
  }

  async function markAllRead() {
    try { await markAllCustomerNotificationsRead(userId); }
    catch (e) { setError(e instanceof Error ? e.message : "تعذر تحديث الإشعارات."); }
  }

  return <section className="workspace" dir="rtl">
    <nav className="workspace-nav" aria-label="أقسام حساب العميل">
      <button className={tab === "discover" ? "active" : ""} onClick={() => setTab("discover")}>اكتشف الحرفيين</button>
      <button className={tab === "requests" ? "active" : ""} onClick={() => setTab("requests")}>طلباتي</button>
      <button className={tab === "favorites" ? "active" : ""} onClick={() => setTab("favorites")}>المفضلة</button>
      <button className={tab === "notifications" ? "active" : ""} onClick={() => setTab("notifications")}>الإشعارات{unreadCount > 0 ? ` (${unreadCount})` : ""}</button>
    </nav>

    {error && <p className="message error" role="alert">{error}</p>}
    {notice && <p className="message" role="status">{notice}</p>}
    {busy && <p className="muted" role="status">جارٍ التحميل...</p>}

    {tab === "discover" && <>
      <h2>اعثر على الحرفي المناسب</h2>
      <div className="location-panel">
        <div><strong>موقعك الحالي</strong><p>{customerLocation ? `تم التحديد بدقة تقريبية ${Math.round(customerLocation.accuracy)} متر` : "يمكنك تحديد موقعك للسياق المحلي. لن تُرسل الإحداثيات إلى الخادم."}</p></div>
        <button type="button" className="secondary compact" onClick={() => void detectCustomerLocation()} disabled={locating}>{locating ? "جارٍ تحديد الموقع..." : customerLocation ? "تحديث الموقع" : "تحديد موقعي"}</button>
      </div>
      {customerLocation && <p className="location-coordinates">خط العرض: {customerLocation.latitude.toFixed(5)} · خط الطول: {customerLocation.longitude.toFixed(5)}</p>}
      <form className="search-form" onSubmit={event => { event.preventDefault(); void loadArtisans(); }}>
        <label>ابحث باسم الحرفي أو الخدمة<input value={query} onChange={event => setQuery(event.target.value)} placeholder="مثلاً: سباك، كهربائي..." /></label>
        <label>التخصص<select value={categoryId} onChange={event => setCategoryId(event.target.value)}><option value="all">كل التخصصات</option>{SERVICE_CATEGORIES.map(item => <option key={item.id} value={item.id}>{item.nameAr}</option>)}</select></label>
        <label>البلدية<select value={commune} onChange={event => setCommune(event.target.value)}><option value="all">كل بلديات سطيف</option>{SETIF_COMMUNES.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
        <button type="submit" disabled={busy}>بحث</button>
      </form>
      <div className="workspace-list">
        {artisans.map(artisan => <article className="workspace-card" key={artisan.id}>
          <div><strong>{artisan.businessName}</strong><p>{artisan.commune} · {SERVICE_CATEGORIES.find(item => item.id === artisan.categoryId)?.nameAr || artisan.categoryId}</p>
          <small>{artisan.verified ? "حرفي موثّق" : "حساب حرفي"} · التقييم {Number(artisan.ratingAvg || 0).toFixed(1)} ({artisan.reviewsCount || 0})</small></div>
          <div className="card-actions"><button type="button" className="secondary compact" onClick={() => void openArtisan(artisan.id)}>عرض الملف</button><button type="button" className="secondary compact" onClick={() => void toggleFavorite(artisan)}>{favorites.some(item => item.artisanId === artisan.id) ? "إزالة من المفضلة" : "إضافة للمفضلة"}</button></div>
        </article>)}
        {!busy && artisans.length === 0 && <p className="muted">لا توجد نتائج مطابقة حالياً.</p>}
      </div>
      {selectedArtisan && <section className="request-detail">
        <div className="section-heading"><h2>{selectedArtisan.businessName}</h2><button type="button" className="secondary compact" onClick={() => setSelectedArtisan(null)}>إغلاق</button></div>
        <p>{selectedArtisan.bio || "لا توجد نبذة متاحة."}</p>
        <small>{selectedArtisan.commune} · {selectedArtisan.experienceYears} سنوات خبرة · {selectedArtisan.startingPriceDzd || 0} دج بداية السعر</small>
        <h3>معرض الأعمال</h3>
        <div className="workspace-list">{achievements.map(item => <article className="workspace-card" key={item.id}><div><strong>{item.title}</strong><p>{item.description}</p><small>{item.commune} · {item.completionDate}</small></div></article>)}{achievements.length === 0 && <p className="muted">لا توجد أعمال معروضة حالياً.</p>}</div>
        <button type="button" className="secondary" onClick={() => setReportingArtisan(!reportingArtisan)}>الإبلاغ عن هذا الحرفي</button>
        {reportingArtisan && <div className="review-form"><label>سبب البلاغ<select value={reportReason} onChange={event => setReportReason(event.target.value as ReportReason)}><option value="other">أخرى</option><option value="spam">محتوى مزعج</option><option value="fraud">احتيال</option><option value="inappropriate">محتوى غير مناسب</option><option value="fake_info">معلومات مزيفة</option><option value="sexual_services">خدمات غير قانونية</option></select></label><label>التفاصيل<textarea value={reportDetails} onChange={event => setReportDetails(event.target.value)} rows={3} minLength={5} /></label><button type="button" onClick={() => void sendArtisanReport()} disabled={busy || reportDetails.trim().length < 5}>إرسال البلاغ</button></div>}
      </section>}
    </>}

    {tab === "requests" && <>
      <h2>إنشاء طلب خدمة</h2>
      <form className="request-form" onSubmit={createRequest}>
        <label>عنوان الطلب<input value={requestTitle} onChange={event => setRequestTitle(event.target.value)} required minLength={4} maxLength={120} /></label>
        <label>وصف الخدمة<textarea value={requestDescription} onChange={event => setRequestDescription(event.target.value)} required minLength={10} maxLength={1200} rows={3} /></label>
        <label>التخصص<select value={requestCategory} onChange={event => setRequestCategory(event.target.value)}>{SERVICE_CATEGORIES.map(item => <option key={item.id} value={item.id}>{item.nameAr}</option>)}</select></label>
        <label>البلدية<select value={requestCommune} onChange={event => setRequestCommune(event.target.value)}>{SETIF_COMMUNES.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>درجة الاستعجال<select value={requestUrgency} onChange={event => setRequestUrgency(event.target.value as "urgent" | "week" | "flexible")}><option value="urgent">مستعجل</option><option value="week">خلال أسبوع</option><option value="flexible">غير مستعجل</option></select></label>
        <div className="budget-fields">
          <label>الميزانية الدنيا (دج)<input type="number" min="0" value={budgetMin} onChange={event => setBudgetMin(event.target.value)} /></label>
          <label>الميزانية القصوى (دج)<input type="number" min="0" value={budgetMax} onChange={event => setBudgetMax(event.target.value)} /></label>
        </div>
        <button type="submit" disabled={busy}>نشر طلب الخدمة</button>
      </form>
      <h2>طلباتي السابقة</h2>
      <div className="workspace-list">{requests.map(item => <article className="workspace-card" key={item.id}>
        <button type="button" className="request-open" onClick={() => void openRequest(item)}><strong>{item.title}</strong><p>{item.commune} · {item.categoryId}</p><small>الحالة: {item.status} · العروض: {item.quotesCount}</small></button>
      </article>)}{!busy && requests.length === 0 && <p className="muted">لا توجد طلبات خدمة بعد.</p>}</div>
      {selectedRequest && <section className="request-detail">
        <div className="section-heading"><h2>{selectedRequest.title}</h2><button type="button" className="secondary compact" onClick={() => { setSelectedRequest(null); setQuotes([]); }}>إغلاق التفاصيل</button></div>
        <p>{selectedRequest.description}</p>
        <small>الحالة: {selectedRequest.status}</small>
        {selectedRequest.status === "open" && <button type="button" className="secondary" onClick={() => void cancelRequest()} disabled={busy}>إلغاء الطلب</button>}
        {selectedRequest.status === "in_progress" && <button type="button" onClick={() => void completeRequest()} disabled={busy}>تأكيد إتمام الخدمة</button>}
        {selectedRequest.status === "completed" && selectedRequest.acceptedArtisanId && !reviewedIds[selectedRequest.id] && <div className="review-form">
          <h3>تقييم الخدمة</h3>
          <label>التقييم<select value={reviewRating} onChange={event => setReviewRating(event.target.value)}><option value="5">5 - ممتاز</option><option value="4">4 - جيد جداً</option><option value="3">3 - جيد</option><option value="2">2 - مقبول</option><option value="1">1 - ضعيف</option></select></label>
          <label>تعليقك<textarea value={reviewComment} onChange={event => setReviewComment(event.target.value)} rows={3} minLength={4} maxLength={600} placeholder="اكتب تجربتك مع الحرفي..." /></label>
          <button type="button" onClick={() => void submitReview()} disabled={busy || reviewComment.trim().length < 4}>إرسال التقييم</button>
        </div>}
        <h3>عروض الحرفيين</h3>
        <div className="workspace-list">{quotes.map(quote => <article className="workspace-card" key={quote.id}>
          <div><strong>{quote.artisanName || "حرفي"}</strong><p>{quote.priceDzd} دج · {quote.estimatedDuration || "المدة غير محددة"}</p><small>{quote.message}</small></div>
          {selectedRequest.status === "open" && quote.status === "pending" && <div className="quote-actions"><button type="button" onClick={() => void acceptQuote(quote)} disabled={busy}>قبول</button><button type="button" className="secondary compact" onClick={() => void rejectQuote(quote.id)} disabled={busy}>رفض</button></div>}
          {quote.status !== "pending" && <small>{quote.status === "accepted" ? "تم القبول" : "مرفوض"}</small>}
        </article>)}{quotes.length === 0 && <p className="muted">لم تصل عروض لهذا الطلب بعد.</p>}</div>
      </section>}
    </>}

    {tab === "favorites" && <>
      <h2>الحرفيون المفضلون</h2>
      <div className="workspace-list">{favorites.map(item => <article className="workspace-card" key={item.artisanId}>
        <div><strong>{item.businessName}</strong><p>{item.commune} · {item.categoryId}</p></div>
        <button type="button" className="secondary compact" onClick={() => void removeFavorite(item.artisanId)}>إزالة</button>
      </article>)}{!busy && favorites.length === 0 && <p className="muted">لم تضف أي حرفي إلى المفضلة بعد.</p>}</div>
    </>}

    {tab === "notifications" && <>
      <div className="section-heading"><h2>الإشعارات</h2><button type="button" className="secondary compact" onClick={() => void markAllRead()} disabled={unreadCount === 0}>تعليم الكل كمقروء</button></div>
      <div className="workspace-list">{notifications.map(item => <article className="workspace-card" key={item.id}>
        <div><strong>{item.title}</strong><p>{item.body}</p><small>{item.read ? "مقروء" : "غير مقروء"}</small></div>
        {!item.read && <button type="button" className="secondary compact" onClick={() => void markRead(item.id)}>تعليم كمقروء</button>}
      </article>)}{notifications.length === 0 && <p className="muted">لا توجد إشعارات حالياً.</p>}</div>
    </>}
  </section>;
}
