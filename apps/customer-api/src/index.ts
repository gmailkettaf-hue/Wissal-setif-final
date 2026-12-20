import { betterAuth } from "better-auth";

interface Env {
  DB: D1Database;
  BETTER_AUTH_SECRET: string;
  API_ORIGIN: string;
  APP_ORIGIN: string;
}

type AuthUser = { id: string; name: string; email: string; image?: string | null };
type AuthSession = { user: AuthUser } | null;
type Row = Record<string, unknown>;

const COMMUNES = [
  "سطيف","العلمة","عين ولمان","بوقاعة","عين أزال","عين الكبيرة","عين أرنات","أولاد صابر","قجال","بني عزيز",
  "صالح باي","جميلة","بئر العرش","بازر سكرة","الأوريسية","عموشة","بوعنداس","بني ورتيلان","حمام السخنة","حمام قرقور",
  "عين عباسة","عين الروى","عين لقراج","بابور","بئر حدادة","بيضاء برج","بلاعة","بني شبانة","بني فودة","بني حسين",
  "بني محلي","بوسلام","بوطالب","الدهامشة","ذراع قبيلة","قنزات","قلال","القلتة الزرقاء","قصر الأبطال","الحامة",
  "حربيل","ماوكلان","معاوية","أولاد عدوان","أولاد سي أحمد","أولاد تبان","الولجة","أم لعجول","رأس الماء","الرصفة",
  "سرج الغول","تاشودة","تالة إيفاسن","الطاية","تلة","تيزي نبشار","تيزي نبراهم","واد البارد","أيت نوال مزادة","أيت تيزي"
];

const CATEGORIES = [
  { id: "plumbing", nameAr: "السباكة والتدفئة", shortDescAr: "كشف التسربات والتركيب والصيانة.", subServices: ["كشف تسربات المياه","تركيب وصيانة الشوديار","تركيب سخان الماء","تسليك المجاري"] },
  { id: "electrical", nameAr: "الكهرباء والأمان", shortDescAr: "التمديدات الكهربائية وأجهزة الأمان.", subServices: ["إصلاح الأعطال الكهربائية","تركيب لوحة التوزيع","كاميرات المراقبة","الإنتركوم"] },
  { id: "painting", nameAr: "الدهان والديكور", shortDescAr: "طلاء الجدران والديكور الداخلي.", subServices: ["طلاء داخلي","تركيب البلاكو بلاطر","الجبس والديكور","معالجة الرطوبة"] },
  { id: "appliances", nameAr: "الأجهزة والتبريد", shortDescAr: "صيانة الأجهزة والتبريد.", subServices: ["تركيب المكيفات","تعبئة غاز التبريد","إصلاح الغسالات","تصليح الثلاجات"] },
  { id: "masonry", nameAr: "البناء والبلاط", shortDescAr: "البناء والترميم والبلاط.", subServices: ["تركيب البلاط","العزل المائي","أشغال البناء","تلبيس الجدران"] },
  { id: "carpentry", nameAr: "النجارة والألمنيوم", shortDescAr: "الأبواب والنوافذ والمطابخ.", subServices: ["نوافذ PVC","تصميم المطابخ","صيانة الأبواب","الحدادة"] },
  { id: "cleaning", nameAr: "التنظيف والصيانة", shortDescAr: "تنظيف المنازل والخزانات.", subServices: ["تنظيف ما بعد الأشغال","تنظيف الخزانات","غسيل السجاد","التعقيم"] },
  { id: "moving", nameAr: "النقل والترحيل", shortDescAr: "نقل الأثاث والبضائع.", subServices: ["نقل الأثاث","فك وتركيب الغرف","نقل البضائع","التغليف"] }
] as const;

function makeAuth(env: Env, request: Request) {
  const secure = new URL(request.url).protocol === "https:";
  return betterAuth({
    appName: "Wissal",
    baseURL: env.API_ORIGIN,
    secret: env.BETTER_AUTH_SECRET,
    database: env.DB,
    trustedOrigins: [env.APP_ORIGIN],
    emailAndPassword: { enabled: true },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    advanced: {
      defaultCookieAttributes: {
        sameSite: secure ? "none" : "lax",
        secure,
        httpOnly: true
      }
    }
  });
}

function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  const output = new Headers(headers);
  output.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), { status, headers: output });
}

function withCors(request: Request, response: Response, env: Env): Response {
  const origin = request.headers.get("Origin");
  const headers = new Headers(response.headers);
  if (origin && origin === env.APP_ORIGIN) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS");
    headers.set("Vary", "Origin");
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function bodyJson(request: Request): Promise<Row> {
  try {
    const value = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_body");
    return value as Row;
  } catch {
    throw new HttpError(400, "invalid_json_body");
  }
}

class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

function text(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function integer(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : fallback;
}
function changed(result: D1Result): number {
  return Number(result.meta?.changes || 0);
}
async function all(db: D1Database, sql: string, ...values: unknown[]): Promise<Row[]> {
  const result = await db.prepare(sql).bind(...values).all<Row>();
  return result.results || [];
}
async function first(db: D1Database, sql: string, ...values: unknown[]): Promise<Row | null> {
  return db.prepare(sql).bind(...values).first<Row>();
}
async function run(db: D1Database, sql: string, ...values: unknown[]): Promise<D1Result> {
  return db.prepare(sql).bind(...values).run();
}
async function requireUser(auth: ReturnType<typeof makeAuth>, request: Request): Promise<AuthUser> {
  const session = await auth.api.getSession({ headers: request.headers }) as AuthSession;
  if (!session?.user?.id) throw new HttpError(401, "authentication_required");
  return session.user;
}
async function ensureProfile(db: D1Database, user: AuthUser): Promise<Row> {
  const now = Date.now();
  const name = text(user.name, 100) || text(user.email.split("@")[0], 80) || "عميل وصال";
  await run(db,
    "INSERT INTO users (uid, display_name, photo_url, role, commune, bio, is_artisan, moderation_status, created_at_ms, updated_at_ms) VALUES (?, ?, ?, 'client', '', NULL, 0, 'active', ?, ?) ON CONFLICT(uid) DO NOTHING",
    user.id, name, user.image || null, now, now
  );
  const profile = await first(db, "SELECT uid, display_name, photo_url, role, commune, bio, created_at_ms, updated_at_ms FROM users WHERE uid = ?", user.id);
  if (!profile) throw new HttpError(500, "customer_profile_unavailable");
  return profile;
}
function profileView(profile: Row, privateData: Row | null) {
  return {
    uid: profile.uid,
    displayName: profile.display_name,
    photoUrl: profile.photo_url,
    role: profile.role,
    commune: profile.commune,
    bio: profile.bio,
    phoneNumber: privateData?.phone || "",
    email: privateData?.email || ""
  };
}
async function customerProfile(db: D1Database, user: AuthUser) {
  const profile = await ensureProfile(db, user);
  const privateData = await first(db, "SELECT email, phone FROM user_private WHERE uid = ?", user.id);
  return profileView(profile, privateData);
}
function assertValidRequest(input: Row) {
  const title = text(input.title, 120);
  const description = text(input.description, 3000);
  const categoryId = text(input.categoryId, 80);
  const commune = text(input.commune, 80);
  const urgency = text(input.urgency, 20);
  const budgetMin = Math.max(0, integer(input.budgetMinDzd ?? input.budgetMin));
  const budgetMax = Math.max(0, integer(input.budgetMaxDzd ?? input.budgetMax));
  if (!title || !description || !categoryId || !commune) throw new HttpError(422, "request_fields_required");
  if (!["urgent", "week", "flexible"].includes(urgency)) throw new HttpError(422, "invalid_urgency");
  if (!COMMUNES.includes(commune)) throw new HttpError(422, "invalid_commune");
  if (!CATEGORIES.some((item) => item.id === categoryId)) throw new HttpError(422, "invalid_category");
  if (budgetMax > 0 && budgetMin > budgetMax) throw new HttpError(422, "invalid_budget_range");
  const photos = Array.isArray(input.photos) ? input.photos : [];
  if (photos.length) throw new HttpError(501, "photo_upload_unavailable_until_R2_is_enabled");
  return { title, description, categoryId, commune, urgency, budgetMin, budgetMax, preferredArtisanId: text(input.preferredArtisanId, 100) || null };
}

async function enqueueLifecycleEvent(db: D1Database, eventType: string, documentId: string, actorId: string) {
  await run(db,
    "INSERT INTO customer_lifecycle_events (id, event_type, document_id, actor_id, status, created_at_ms) VALUES (?, ?, ?, ?, 'pending', ?)",
    "evt_" + crypto.randomUUID().replace(/-/g, ""), eventType, documentId, actorId, Date.now()
  );
}

async function handleApi(request: Request, env: Env, auth: ReturnType<typeof makeAuth>): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (path === "/health" && method === "GET") {
    return json({ ok: true, service: "wissal-customer-api", database: "wissal-db" });
  }
  if (path === "/api/v1/customer/categories" && method === "GET") return json({ items: CATEGORIES });
  if (path === "/api/v1/customer/communes" && method === "GET") return json({ items: COMMUNES });

  const publicNow = Date.now();
  if (path === "/api/v1/customer/artisans" && method === "GET") {
    const query = text(url.searchParams.get("q"), 100);
    const category = text(url.searchParams.get("categoryId"), 80);
    const commune = text(url.searchParams.get("commune"), 80);
    const rows = await all(env.DB,
      "SELECT id, owner_id, business_name, category_id, commune, covered_communes_json, experience_years, starting_price_dzd, bio, verified, active, rating_avg, reviews_count, completed_jobs, last_completed_request_id, last_review_request_id, photo_url, account_type, subscription_tier, subscription_status, featured_until_ms, created_at_ms, updated_at_ms FROM artisans WHERE active = 1 AND (? = '' OR category_id = ?) AND (? = '' OR commune = ?) AND (? = '' OR business_name LIKE ? OR bio LIKE ?) ORDER BY CASE WHEN featured_until_ms > ? THEN 1 ELSE 0 END DESC, verified DESC, rating_avg DESC, reviews_count DESC LIMIT 100",
      category, category, commune, commune, query, "%" + query + "%", "%" + query + "%", publicNow
    );
    return json({ items: rows });
  }

  const artisanMatch = path.match(/^\/api\/v1\/customer\/artisans\/([^/]+)$/);
  if (artisanMatch && method === "GET") {
    const artisanId = decodeURIComponent(artisanMatch[1]);
    const artisan = await first(env.DB,
      "SELECT a.*, u.display_name AS owner_name FROM artisans a LEFT JOIN users u ON u.uid = a.owner_id WHERE a.id = ? AND a.active = 1",
      artisanId
    );
    if (!artisan) throw new HttpError(404, "artisan_not_found");
    return json({ artisan });
  }

  const portfolioMatch = path.match(/^\/api\/v1\/customer\/artisans\/([^/]+)\/portfolio$/);
  if (portfolioMatch && method === "GET") {
    const artisanId = decodeURIComponent(portfolioMatch[1]);
    const rows = await all(env.DB,
      "SELECT id, artisan_id, title, category_id, commune, completion_date, description, photo, verified_job, request_id, created_at_ms FROM artisan_achievements WHERE artisan_id = ? ORDER BY created_at_ms DESC LIMIT 100",
      artisanId
    );
    return json({ items: rows });
  }


  const user = await requireUser(auth, request);
  const now = Date.now();

  if (path === "/api/v1/customer/profile" && (method === "GET" || method === "POST")) {
    return json({ profile: await customerProfile(env.DB, user) });
  }
  if (path === "/api/v1/customer/profile" && method === "PATCH") {
    const input = await bodyJson(request);
    const displayName = text(input.displayName, 100);
    const phone = text(input.phoneNumber, 30);
    const commune = text(input.commune, 80);
    if (!displayName) throw new HttpError(422, "display_name_required");
    if (commune && !COMMUNES.includes(commune)) throw new HttpError(422, "invalid_commune");
    await run(env.DB,
      "UPDATE users SET display_name = ?, commune = CASE WHEN ? = '' THEN commune ELSE ? END, updated_at_ms = ? WHERE uid = ?",
      displayName, commune, commune, now, user.id
    );
    await run(env.DB,
      "INSERT INTO user_private (uid, email, phone, address_note, updated_at_ms) VALUES (?, ?, ?, '', ?) ON CONFLICT(uid) DO UPDATE SET email = excluded.email, phone = excluded.phone, updated_at_ms = excluded.updated_at_ms",
      user.id, user.email, phone, now
    );
    return json({ profile: await customerProfile(env.DB, user) });
  }

  if (path === "/api/v1/customer/requests" && method === "POST") {
    const input = await bodyJson(request);
    const data = assertValidRequest(input);
    const profile = await customerProfile(env.DB, user);
    if (data.preferredArtisanId) {
      const preferred = await first(env.DB, "SELECT id FROM artisans WHERE id = ? AND active = 1", data.preferredArtisanId);
      if (!preferred) throw new HttpError(422, "preferred_artisan_unavailable");
    }
    const id = "req_" + crypto.randomUUID().replace(/-/g, "");
    await run(env.DB,
      "INSERT INTO service_requests (id, client_id, client_name, title, description, category_id, commune, urgency, budget_min_dzd, budget_max_dzd, status, quotes_count, accepted_quote_id, accepted_artisan_id, photos_json, preferred_artisan_id, public_marketplace, created_at_ms, updated_at_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 0, '', '', '[]', ?, ?, ?, ?)",
      id, user.id, text(profile.displayName, 80) || "عميل وصال", data.title, data.description,
      data.categoryId, data.commune, data.urgency, data.budgetMin, data.budgetMax,
      data.preferredArtisanId, data.preferredArtisanId ? 0 : 1, now, now
    );
    await enqueueLifecycleEvent(env.DB, "syncPublicServiceRequest", id, user.id);
    return json({ requestId: id }, 201);
  }

  if (path === "/api/v1/customer/requests" && method === "GET") {
    const rows = await all(env.DB,
      "SELECT id, title, description, category_id, commune, urgency, budget_min_dzd, budget_max_dzd, status, quotes_count, accepted_quote_id, accepted_artisan_id, photos_json, created_at_ms, updated_at_ms FROM service_requests WHERE client_id = ? ORDER BY created_at_ms DESC LIMIT 100",
      user.id
    );
    return json({ items: rows });
  }

  const requestMatch = path.match(/^\/api\/v1\/customer\/requests\/([^/]+)$/);
  if (requestMatch && method === "GET") {
    const requestId = decodeURIComponent(requestMatch[1]);
    const item = await first(env.DB,
      "SELECT * FROM service_requests WHERE id = ? AND client_id = ?",
      requestId, user.id
    );
    if (!item) throw new HttpError(404, "request_not_found");
    return json({ request: item });
  }

  const requestCancelMatch = path.match(/^\/api\/v1\/customer\/requests\/([^/]+)\/cancel$/);
  if (requestCancelMatch && method === "POST") {
    const result = await run(env.DB,
      "UPDATE service_requests SET status = 'cancelled', updated_at_ms = ? WHERE id = ? AND client_id = ? AND status = 'open'",
      now, decodeURIComponent(requestCancelMatch[1]), user.id
    );
    if (!changed(result)) throw new HttpError(409, "request_not_open_or_not_owned");
    await enqueueLifecycleEvent(env.DB, "syncPublicServiceRequest", decodeURIComponent(requestCancelMatch[1]), user.id);
    return json({ success: true });
  }

  const quotesMatch = path.match(/^\/api\/v1\/customer\/requests\/([^/]+)\/quotes$/);
  if (quotesMatch && method === "GET") {
    const requestId = decodeURIComponent(quotesMatch[1]);
    const owned = await first(env.DB, "SELECT id FROM service_requests WHERE id = ? AND client_id = ?", requestId, user.id);
    if (!owned) throw new HttpError(404, "request_not_found");
    const rows = await all(env.DB,
      "SELECT q.*, a.rating_avg, a.reviews_count, a.verified, a.photo_url FROM service_quotes q LEFT JOIN artisans a ON a.id = q.artisan_id WHERE q.request_id = ? AND q.client_id = ? ORDER BY q.created_at_ms DESC",
      requestId, user.id
    );
    return json({ items: rows });
  }

  const compareMatch = path.match(/^\/api\/v1\/customer\/requests\/([^/]+)\/quotes\/compare$/);
  if (compareMatch && method === "GET") {
    const requestId = decodeURIComponent(compareMatch[1]);
    const owned = await first(env.DB, "SELECT id FROM service_requests WHERE id = ? AND client_id = ?", requestId, user.id);
    if (!owned) throw new HttpError(404, "request_not_found");
    const rows = await all(env.DB,
      "SELECT q.*, a.rating_avg, a.reviews_count, a.verified, a.photo_url FROM service_quotes q LEFT JOIN artisans a ON a.id = q.artisan_id WHERE q.request_id = ? AND q.client_id = ? ORDER BY CASE WHEN q.status = 'accepted' THEN 0 ELSE 1 END, q.price_dzd ASC, a.rating_avg DESC",
      requestId, user.id
    );
    return json({ items: rows });
  }

  const acceptMatch = path.match(/^\/api\/v1\/customer\/requests\/([^/]+)\/quotes\/([^/]+)\/accept$/);
  if (acceptMatch && method === "POST") {
    const requestId = decodeURIComponent(acceptMatch[1]);
    const quoteId = decodeURIComponent(acceptMatch[2]);
    const quote = await first(env.DB,
      "SELECT id, artisan_id FROM service_quotes WHERE id = ? AND request_id = ? AND client_id = ? AND status = 'pending'",
      quoteId, requestId, user.id
    );
    if (!quote) throw new HttpError(404, "pending_quote_not_found");
    const results = await env.DB.batch([
      env.DB.prepare("UPDATE service_requests SET status = 'in_progress', accepted_quote_id = ?, accepted_artisan_id = ?, updated_at_ms = ? WHERE id = ? AND client_id = ? AND status = 'open' AND accepted_quote_id = ''")
        .bind(quoteId, quote.artisan_id, now, requestId, user.id),
      env.DB.prepare("UPDATE service_quotes SET status = 'accepted', updated_at_ms = ? WHERE id = ? AND request_id = ? AND client_id = ? AND status = 'pending' AND EXISTS (SELECT 1 FROM service_requests WHERE id = ? AND accepted_quote_id = ?)")
        .bind(now, quoteId, requestId, user.id, requestId, quoteId),
      env.DB.prepare("UPDATE service_quotes SET status = 'rejected', updated_at_ms = ? WHERE request_id = ? AND client_id = ? AND id <> ? AND status = 'pending' AND EXISTS (SELECT 1 FROM service_requests WHERE id = ? AND accepted_quote_id = ?)")
        .bind(now, requestId, user.id, quoteId, requestId, quoteId),
      env.DB.prepare("INSERT INTO notifications (id, recipient_id, sender_id, sender_name, type, title, body, request_id, conversation_id, is_read, created_at_ms) SELECT ?, ?, ?, client_name, 'quote_accepted', ?, ?, ?, '', 0, ? FROM service_requests WHERE id = ? AND accepted_quote_id = ?")
        .bind("notif_" + crypto.randomUUID().replace(/-/g, ""), quote.artisan_id, user.id, "تم قبول عرضك للتنفيذ", "وافق العميل على عرضك لطلب: " + requestId, requestId, now, requestId, quoteId)
    ]);
    if (!changed(results[0])) throw new HttpError(409, "request_no_longer_open");
    await enqueueLifecycleEvent(env.DB, "syncPublicServiceRequest", requestId, user.id);
    return json({ success: true, acceptedQuoteId: quoteId });
  }

  const rejectMatch = path.match(/^\/api\/v1\/customer\/requests\/([^/]+)\/quotes\/([^/]+)\/reject$/);
  if (rejectMatch && method === "POST") {
    const result = await run(env.DB,
      "UPDATE service_quotes SET status = 'rejected', updated_at_ms = ? WHERE id = ? AND request_id = ? AND client_id = ? AND status = 'pending' AND EXISTS (SELECT 1 FROM service_requests WHERE id = ? AND client_id = ? AND status = 'open')",
      now, decodeURIComponent(rejectMatch[2]), decodeURIComponent(rejectMatch[1]), user.id,
      decodeURIComponent(rejectMatch[1]), user.id
    );
    if (!changed(result)) throw new HttpError(409, "quote_not_rejectable");
    return json({ success: true });
  }

  const reviewMatch = path.match(/^\/api\/v1\/customer\/requests\/([^/]+)\/reviews$/);
  if (reviewMatch && method === "POST") {
    const requestId = decodeURIComponent(reviewMatch[1]);
    const input = await bodyJson(request);
    const artisanId = text(input.artisanId, 100);
    const rating = integer(input.rating);
    const quality = input.qualityRating == null ? null : integer(input.qualityRating);
    const speed = input.speedRating == null ? null : integer(input.speedRating);
    const comment = text(input.comment, 1500);
    if (!artisanId || rating < 1 || rating > 5 || (quality !== null && (quality < 1 || quality > 5)) || (speed !== null && (speed < 1 || speed > 5))) {
      throw new HttpError(422, "invalid_review");
    }
    const profile = await customerProfile(env.DB, user);
    const reviewId = "review_" + requestId;
    const inserted = await run(env.DB,
      "INSERT INTO reviews (id, request_id, artisan_id, client_id, client_name, rating, quality_rating, speed_rating, comment, created_at_ms) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM service_requests WHERE id = ? AND client_id = ? AND status = 'completed' AND accepted_artisan_id = ?) AND NOT EXISTS (SELECT 1 FROM reviews WHERE request_id = ?)",
      reviewId, requestId, artisanId, user.id, text(profile.displayName, 80), rating, quality, speed, comment, now,
      requestId, user.id, artisanId, requestId
    );
    if (!changed(inserted)) throw new HttpError(409, "request_not_reviewable_or_already_reviewed");
    await run(env.DB,
      "UPDATE artisans SET rating_avg = (SELECT AVG(rating) FROM reviews WHERE artisan_id = ?), reviews_count = (SELECT COUNT(*) FROM reviews WHERE artisan_id = ?), last_review_request_id = ?, updated_at_ms = ? WHERE id = ?",
      artisanId, artisanId, requestId, now, artisanId
    );
    await enqueueLifecycleEvent(env.DB, "rewardVerifiedReview", requestId, user.id);
    return json({ success: true, reviewId }, 201);
  }

  const completeMatch = path.match(/^\/api\/v1\/customer\/requests\/([^/]+)\/complete$/);
  if (completeMatch && method === "POST") {
    const requestId = decodeURIComponent(completeMatch[1]);
    const item = await first(env.DB, "SELECT accepted_artisan_id FROM service_requests WHERE id = ? AND client_id = ? AND status = 'in_progress'", requestId, user.id);
    if (!item?.accepted_artisan_id) throw new HttpError(409, "request_not_in_progress");
    const results = await env.DB.batch([
      env.DB.prepare("UPDATE service_requests SET status = 'completed', updated_at_ms = ? WHERE id = ? AND client_id = ? AND status = 'in_progress'")
        .bind(now, requestId, user.id),
      env.DB.prepare("UPDATE artisans SET completed_jobs = completed_jobs + 1, last_completed_request_id = ?, updated_at_ms = ? WHERE id = ? AND (last_completed_request_id IS NULL OR last_completed_request_id <> ?) AND EXISTS (SELECT 1 FROM service_requests WHERE id = ? AND status = 'completed' AND accepted_artisan_id = ?)")
        .bind(requestId, now, item.accepted_artisan_id, requestId, requestId, item.accepted_artisan_id)
    ]);
    if (!changed(results[0])) throw new HttpError(409, "request_completion_conflict");
    await enqueueLifecycleEvent(env.DB, "rewardCompletedService", requestId, user.id);
    await enqueueLifecycleEvent(env.DB, "syncPublicServiceRequest", requestId, user.id);
    return json({ success: true });
  }

  if (path === "/api/v1/customer/favorites" && method === "GET") {
    const rows = await all(env.DB,
      "SELECT a.id, f.user_id, f.artisan_id, f.created_at_ms, a.business_name, a.category_id, a.commune, a.photo_url, a.rating_avg, a.reviews_count, a.verified FROM favorites f JOIN artisans a ON a.id = f.artisan_id WHERE f.user_id = ? ORDER BY f.created_at_ms DESC",
      user.id
    );
    return json({ items: rows });
  }
  const favoriteMatch = path.match(/^\/api\/v1\/customer\/favorites\/([^/]+)$/);
  if (favoriteMatch && (method === "POST" || method === "DELETE")) {
    const artisanId = decodeURIComponent(favoriteMatch[1]);
    if (method === "DELETE") {
      await run(env.DB, "DELETE FROM favorites WHERE user_id = ? AND artisan_id = ?", user.id, artisanId);
      return json({ success: true });
    }
    const result = await run(env.DB,
      "INSERT INTO favorites (user_id, artisan_id, business_name, category_id, commune, created_at_ms) SELECT ?, id, business_name, category_id, commune, ? FROM artisans WHERE id = ? AND active = 1 ON CONFLICT(user_id, artisan_id) DO NOTHING",
      user.id, now, artisanId
    );
    if (!changed(result)) {
      const existing = await first(env.DB, "SELECT artisan_id FROM favorites WHERE user_id = ? AND artisan_id = ?", user.id, artisanId);
      if (!existing) throw new HttpError(404, "active_artisan_not_found");
    } else {
      await enqueueLifecycleEvent(env.DB, "rewardFavoriteAdded", artisanId, user.id);
    }
    return json({ success: true });
  }

  if (path === "/api/v1/customer/reports" && method === "POST") {
    const input = await bodyJson(request);
    const targetType = text(input.targetType, 40);
    const targetId = text(input.targetId, 100);
    const targetTitle = text(input.targetTitle, 160);
    const reason = text(input.reason, 120);
    const details = text(input.details, 2000);
    if (!["artisan", "request", "review", "user", "reel", "job_offer"].includes(targetType) || !targetId || !reason) {
      throw new HttpError(422, "invalid_report");
    }
    const profile = await customerProfile(env.DB, user);
    const id = "report_" + crypto.randomUUID().replace(/-/g, "");
    await run(env.DB,
      "INSERT INTO abuse_reports (id, reporter_id, reporter_name, target_type, target_id, target_title, reason, details, status, admin_note, created_at_ms, updated_at_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open', '', ?, ?)",
      id, user.id, text(profile.displayName, 80), targetType, targetId, targetTitle, reason, details, now, now
    );
    return json({ reportId: id }, 201);
  }

  if (path === "/api/v1/customer/notifications" && method === "GET") {
    const rows = await all(env.DB,
      "SELECT id, sender_id, sender_name, type, title, body, request_id, conversation_id, is_read, created_at_ms FROM notifications WHERE recipient_id = ? ORDER BY created_at_ms DESC LIMIT 100",
      user.id
    );
    return json({ items: rows });
  }
  const notificationReadMatch = path.match(/^\/api\/v1\/customer\/notifications\/([^/]+)\/read$/);
  if (notificationReadMatch && method === "POST") {
    const result = await run(env.DB,
      "UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_id = ?",
      decodeURIComponent(notificationReadMatch[1]), user.id
    );
    if (!changed(result)) throw new HttpError(404, "notification_not_found");
    return json({ success: true });
  }
  if (path === "/api/v1/customer/notifications/read-all" && method === "POST") {
    const result = await run(env.DB, "UPDATE notifications SET is_read = 1 WHERE recipient_id = ? AND is_read = 0", user.id);
    return json({ success: true, updated: changed(result) });
  }

  if (path === "/api/v1/customer/reviews/requests" && method === "GET") {
    const rows = await all(env.DB,
      "SELECT r.request_id, r.artisan_id, r.rating, r.comment, r.created_at_ms, s.title, s.commune FROM reviews r LEFT JOIN service_requests s ON s.id = r.request_id WHERE r.client_id = ? ORDER BY r.created_at_ms DESC LIMIT 100",
      user.id
    );
    return json({ items: rows });
  }

  throw new HttpError(404, "route_not_found");
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const origin = request.headers.get("Origin");
      if (request.method === "OPTIONS") {
        if (origin !== env.APP_ORIGIN) return json({ error: "origin_not_allowed" }, 403);
        return withCors(request, new Response(null, { status: 204 }), env);
      }

      const auth = makeAuth(env, request);
      const url = new URL(request.url);
      let response: Response;

      if (url.pathname.startsWith("/api/auth/")) {
        response = await auth.handler(request);
      } else {
        response = await handleApi(request, env, auth);
      }
      return withCors(request, response, env);
    } catch (error) {
      if (error instanceof HttpError) return withCors(request, json({ error: error.message }, error.status), env);
      console.error("customer_api_error", error);
      return withCors(request, json({ error: "internal_server_error" }, 500), env);
    }
  }
} satisfies ExportedHandler<Env>;
