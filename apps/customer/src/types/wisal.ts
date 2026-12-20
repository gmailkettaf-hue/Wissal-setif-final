export type UserRole = "client" | "artisan";
export type RequestUrgency = "urgent" | "week" | "flexible";
export type RequestStatus = "open" | "in_progress" | "completed" | "cancelled";
export type QuoteStatus = "pending" | "accepted" | "rejected";
export type NotificationType = "new_quote" | "new_message" | "quote_accepted" | "verification_update" | "monetization_update";
export type ReportTargetType = "request" | "artisan" | "user" | "reel" | "job_offer";
export type ReportReason = "spam" | "fraud" | "inappropriate" | "sexual_services" | "fake_info" | "other";
export type EpochMillis = number;

export interface UserPublic {
  uid: string; displayName: string; photoURL?: string; role: UserRole; commune: string;
  bio?: string; isArtisan: boolean; createdAt: EpochMillis; updatedAt: EpochMillis;
}
export interface ArtisanProfile {
  id: string; ownerId: string; businessName: string; categoryId: string; commune: string;
  coveredCommunes: string[]; experienceYears: number; startingPriceDzd: number; bio: string;
  verified: boolean; active: boolean; ratingAvg: number; reviewsCount: number; completedJobs: number;
  lastCompletedRequestId?: string; lastReviewRequestId?: string; photoURL?: string;
  subscriptionTier?: "free" | "pro_artisan" | "company_pro"; subscriptionStatus?: "inactive" | "active";
  featuredUntilMs?: number; createdAt: EpochMillis; updatedAt: EpochMillis;
}
export interface ArtisanAchievement {
  id: string; artisanId: string; title: string; categoryId: string; commune: string;
  completionDate: string; description: string; photo?: string; verifiedJob: boolean;
  requestId?: string; createdAt: EpochMillis;
}
export interface ServiceRequest {
  id: string; clientId: string; clientName: string; title: string; description: string;
  categoryId: string; commune: string; urgency: RequestUrgency; budgetMin: number; budgetMax: number;
  status: RequestStatus; quotesCount: number; acceptedQuoteId: string; acceptedArtisanId: string;
  photos?: string[]; preferredArtisanId?: string; publicMarketplace?: boolean; createdAt: EpochMillis; updatedAt: EpochMillis;
}
export interface ServiceQuote {
  id: string; requestId: string; requestTitle: string; clientId: string; artisanId: string;
  artisanName: string; priceDzd: number; estimatedDuration: string; message: string;
  status: QuoteStatus; createdAt: EpochMillis; updatedAt: EpochMillis;
}
export interface ServiceReview {
  id: string; requestId: string; artisanId: string; clientId: string; clientName: string;
  rating: number; qualityRating?: number; speedRating?: number; comment: string; createdAt: EpochMillis;
}
export interface FavoriteArtisan {
  id: string; userId: string; artisanId: string; businessName: string; categoryId: string;
  commune: string; createdAt: EpochMillis;
}
export interface AppNotification {
  id: string; recipientId: string; senderId: string; senderName: string; type: NotificationType;
  title: string; body: string; requestId: string; conversationId: string; read: boolean; createdAt: EpochMillis;
}
