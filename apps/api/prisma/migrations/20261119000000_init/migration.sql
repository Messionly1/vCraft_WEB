-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('BUYER', 'ARTISAN', 'ADMIN');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'LOCKED');

-- CreateEnum
CREATE TYPE "ArtisanProfileStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ShowroomStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PUBLIC', 'HIDDEN');

-- CreateEnum
CREATE TYPE "CategoryStatus" AS ENUM ('ACTIVE', 'HIDDEN');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('IN_PRODUCTION', 'COMPLETED');

-- CreateEnum
CREATE TYPE "NewsType" AS ENUM ('MATERIAL_PRICE', 'POWER_OUTAGE', 'SUPPORT_POLICY', 'EVENT');

-- CreateEnum
CREATE TYPE "NewsStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "QuoteRequestStatus" AS ENUM ('DRAFT', 'SENT', 'BIDDING', 'ACCEPTED', 'IN_PRODUCTION', 'DELIVERED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "CancelledBy" AS ENUM ('BUYER', 'ADMIN');

-- CreateEnum
CREATE TYPE "BidStatus" AS ENUM ('SUBMITTED', 'WITHDRAWN', 'ACCEPTED', 'REJECTED', 'VOID');

-- CreateEnum
CREATE TYPE "AllotmentStatus" AS ENUM ('AWARDED', 'IN_PRODUCTION', 'HANDED_OVER', 'DELIVERED');

-- CreateEnum
CREATE TYPE "HistoryEntityType" AS ENUM ('QUOTE_REQUEST', 'BID', 'ALLOTMENT');

-- CreateEnum
CREATE TYPE "MediaContext" AS ENUM ('SHOWROOM', 'PRODUCT', 'MILESTONE', 'NEWS', 'PROFILE', 'BID_SAMPLE', 'MESSAGE', 'RFQ_ATTACHMENT');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('IMAGE', 'PDF');

-- CreateEnum
CREATE TYPE "MediaVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

-- CreateEnum
CREATE TYPE "AttachmentOwnerType" AS ENUM ('SHOWROOM_GALLERY', 'PRODUCT', 'MILESTONE', 'NEWS', 'PROFILE_WORKSHOP', 'PROFILE_CERTIFICATE', 'BID_VERSION', 'MESSAGE', 'QUOTE_REQUEST');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('NTF_01', 'NTF_02', 'NTF_03', 'NTF_04', 'NTF_05', 'NTF_06', 'NTF_07', 'NTF_08', 'NTF_09', 'NTF_10', 'NTF_11', 'NTF_12', 'NTF_13', 'NTF_14', 'NTF_15', 'NTF_16', 'NTF_17', 'NTF_18');

-- CreateEnum
CREATE TYPE "NotificationTargetType" AS ENUM ('QUOTE_REQUEST', 'BID', 'ALLOTMENT', 'ARTISAN_PROFILE', 'SHOWROOM');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('PROFILE_APPROVE', 'PROFILE_REJECT', 'ARTISAN_CREATE', 'ARTISAN_INITIAL_PASSWORD_CHANGE', 'ACCOUNT_LOCK', 'ACCOUNT_UNLOCK', 'RFQ_CANCEL_VIOLATION', 'RFQ_VIEW_CLOSED_BIDS', 'RFQ_VIEW_CONVERSATION', 'NEWS_CREATE', 'NEWS_UPDATE', 'NEWS_DELETE', 'NEWS_PIN', 'NEWS_UNPIN');

-- CreateEnum
CREATE TYPE "AuditTargetType" AS ENUM ('USER', 'ARTISAN_PROFILE', 'QUOTE_REQUEST', 'BID', 'NEWS');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "passwordHash" VARCHAR(100) NOT NULL,
    "role" "Role" NOT NULL,
    "displayName" VARCHAR(80) NOT NULL,
    "phone" VARCHAR(10),
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "lockReason" VARCHAR(500),
    "lockedAt" TIMESTAMPTZ(3),
    "lockedById" UUID,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "adminNationalId" CHAR(12),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "lastUsedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userAgent" VARCHAR(300),
    "ipAddress" VARCHAR(45),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArtisanProfile" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "status" "ArtisanProfileStatus" NOT NULL DEFAULT 'PENDING',
    "ownerName" VARCHAR(80) NOT NULL,
    "nationalId" CHAR(12) NOT NULL,
    "activeNationalId" CHAR(12),
    "phone" VARCHAR(10) NOT NULL,
    "workshopAddress" VARCHAR(200) NOT NULL,
    "submissionCount" INTEGER NOT NULL DEFAULT 1,
    "submittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMPTZ(3),
    "rejectReason" VARCHAR(500),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ArtisanProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArtisanProfileSubmission" (
    "id" UUID NOT NULL,
    "profileId" UUID NOT NULL,
    "submissionNo" INTEGER NOT NULL,
    "ownerName" VARCHAR(80) NOT NULL,
    "nationalId" CHAR(12) NOT NULL,
    "phone" VARCHAR(10) NOT NULL,
    "workshopAddress" VARCHAR(200) NOT NULL,
    "submittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decision" "ArtisanProfileStatus" NOT NULL DEFAULT 'PENDING',
    "decidedById" UUID,
    "decidedAt" TIMESTAMPTZ(3),
    "reason" VARCHAR(500),

    CONSTRAINT "ArtisanProfileSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "action" "AuditAction" NOT NULL,
    "targetType" "AuditTargetType" NOT NULL,
    "targetId" UUID NOT NULL,
    "targetLabel" VARCHAR(250) NOT NULL,
    "reason" VARCHAR(500),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "News" (
    "id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "type" "NewsType",
    "content" TEXT,
    "status" "NewsStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMPTZ(3),
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "pinnedAt" TIMESTAMPTZ(3),
    "authorId" UUID NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "News_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" UUID NOT NULL,
    "recipientId" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "summary" VARCHAR(200) NOT NULL,
    "targetType" "NotificationTargetType",
    "targetId" UUID,
    "quoteRequestId" UUID,
    "readAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "description" VARCHAR(300),
    "sortOrder" INTEGER NOT NULL,
    "status" "CategoryStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessStage" (
    "id" UUID NOT NULL,
    "name" VARCHAR(60) NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "ProcessStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Showroom" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "status" "ShowroomStatus" NOT NULL DEFAULT 'DRAFT',
    "slug" VARCHAR(60),
    "name" VARCHAR(80) NOT NULL,
    "coverImageId" UUID,
    "story" TEXT,
    "familyHistory" TEXT,
    "address" VARCHAR(200),
    "contactPhone" VARCHAR(10) NOT NULL,
    "contactEmail" VARCHAR(254),
    "otherLinks" VARCHAR(200),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "acceptsVisitors" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Showroom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShowroomArtisan" (
    "id" UUID NOT NULL,
    "showroomId" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "bio" VARCHAR(500),
    "portraitImageId" UUID,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ShowroomArtisan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Certificate" (
    "id" UUID NOT NULL,
    "showroomId" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "issuer" VARCHAR(120),
    "issuedYear" INTEGER,
    "imageId" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OpeningHour" (
    "showroomId" UUID NOT NULL,
    "weekday" SMALLINT NOT NULL,
    "isClosed" BOOLEAN NOT NULL DEFAULT false,
    "openTime" CHAR(5),
    "closeTime" CHAR(5),

    CONSTRAINT "OpeningHour_pkey" PRIMARY KEY ("showroomId","weekday")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" UUID NOT NULL,
    "showroomId" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "nameNormalized" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "material" VARCHAR(200),
    "dimensions" VARCHAR(100),
    "referencePrice" INTEGER,
    "status" "ProductStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMPTZ(3),
    "featuredOrder" INTEGER,
    "collectionOrder" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Batch" (
    "id" UUID NOT NULL,
    "code" VARCHAR(16) NOT NULL,
    "productId" UUID NOT NULL,
    "showroomId" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "startDate" DATE NOT NULL,
    "note" VARCHAR(500),
    "status" "BatchStatus" NOT NULL DEFAULT 'IN_PRODUCTION',
    "completedDate" DATE,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BatchMilestone" (
    "id" UUID NOT NULL,
    "batchId" UUID NOT NULL,
    "stageId" UUID,
    "stageName" VARCHAR(60) NOT NULL,
    "performedDate" DATE NOT NULL,
    "description" VARCHAR(1000) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "BatchMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" UUID NOT NULL,
    "uploaderId" UUID NOT NULL,
    "context" "MediaContext" NOT NULL,
    "kind" "MediaKind" NOT NULL DEFAULT 'IMAGE',
    "visibility" "MediaVisibility" NOT NULL,
    "originalName" VARCHAR(150) NOT NULL,
    "mimeType" VARCHAR(50) NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "storageKey" VARCHAR(120) NOT NULL,
    "attachedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaAttachment" (
    "id" UUID NOT NULL,
    "mediaId" UUID NOT NULL,
    "ownerType" "AttachmentOwnerType" NOT NULL,
    "ownerId" UUID NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "alt" VARCHAR(150),

    CONSTRAINT "MediaAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteRequest" (
    "id" UUID NOT NULL,
    "buyerId" UUID NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "categoryId" UUID,
    "referenceProductId" UUID,
    "referenceProductName" VARCHAR(120),
    "quantity" INTEGER,
    "description" TEXT,
    "budget" BIGINT,
    "bidDeadline" DATE,
    "bidClosesAt" TIMESTAMPTZ(3),
    "deliveryDeadline" DATE,
    "status" "QuoteRequestStatus" NOT NULL DEFAULT 'DRAFT',
    "postedAt" TIMESTAMPTZ(3),
    "acceptedAt" TIMESTAMPTZ(3),
    "cancelledBy" "CancelledBy",
    "cancelReason" VARCHAR(500),
    "cancelledAt" TIMESTAMPTZ(3),
    "expiredAt" TIMESTAMPTZ(3),
    "bidCount" INTEGER NOT NULL DEFAULT 0,
    "allotmentCount" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "QuoteRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Allotment" (
    "id" UUID NOT NULL,
    "quoteRequestId" UUID NOT NULL,
    "bidId" UUID NOT NULL,
    "artisanId" UUID NOT NULL,
    "bidVersionNo" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "committedDate" DATE NOT NULL,
    "status" "AllotmentStatus" NOT NULL DEFAULT 'AWARDED',
    "progressPercent" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMPTZ(3),
    "handedOverAt" TIMESTAMPTZ(3),
    "handoverNote" VARCHAR(500),
    "deliveredAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Allotment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AllotmentProgress" (
    "id" UUID NOT NULL,
    "allotmentId" UUID NOT NULL,
    "percent" SMALLINT NOT NULL,
    "note" VARCHAR(500),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AllotmentProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AllotmentBatch" (
    "allotmentId" UUID NOT NULL,
    "batchId" UUID NOT NULL,
    "linkedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AllotmentBatch_pkey" PRIMARY KEY ("allotmentId","batchId")
);

-- CreateTable
CREATE TABLE "StatusHistory" (
    "id" UUID NOT NULL,
    "quoteRequestId" UUID NOT NULL,
    "entityType" "HistoryEntityType" NOT NULL,
    "entityId" UUID NOT NULL,
    "fromStatus" VARCHAR(20),
    "toStatus" VARCHAR(20) NOT NULL,
    "transitionCode" VARCHAR(8) NOT NULL,
    "actorId" UUID,
    "reason" VARCHAR(500),
    "bidVersionNo" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bid" (
    "id" UUID NOT NULL,
    "quoteRequestId" UUID NOT NULL,
    "artisanId" UUID NOT NULL,
    "status" "BidStatus" NOT NULL DEFAULT 'SUBMITTED',
    "currentVersion" INTEGER NOT NULL DEFAULT 1,
    "acceptedVersion" INTEGER,
    "firstSubmittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Bid_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BidVersion" (
    "id" UUID NOT NULL,
    "bidId" UUID NOT NULL,
    "versionNo" INTEGER NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "completionDate" DATE NOT NULL,
    "note" VARCHAR(1000),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BidVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" UUID NOT NULL,
    "bidId" UUID NOT NULL,
    "senderId" UUID NOT NULL,
    "content" VARCHAR(2000),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ShowroomCategories" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_ShowroomCategories_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_ShowroomStages" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_ShowroomStages_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_QuoteRequestStages" (
    "A" UUID NOT NULL,
    "B" UUID NOT NULL,

    CONSTRAINT "_QuoteRequestStages_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_adminNationalId_key" ON "User"("adminNationalId");

-- CreateIndex
CREATE INDEX "User_role_status_createdAt_idx" ON "User"("role", "status", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "ArtisanProfile_userId_key" ON "ArtisanProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ArtisanProfile_activeNationalId_key" ON "ArtisanProfile"("activeNationalId");

-- CreateIndex
CREATE INDEX "ArtisanProfile_status_submittedAt_idx" ON "ArtisanProfile"("status", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ArtisanProfileSubmission_profileId_submissionNo_key" ON "ArtisanProfileSubmission"("profileId", "submissionNo");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "AuditLog"("actorId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "News_status_isPinned_publishedAt_idx" ON "News"("status", "isPinned", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "News_status_type_publishedAt_idx" ON "News"("status", "type", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "Notification_recipientId_createdAt_idx" ON "Notification"("recipientId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Notification_recipientId_readAt_idx" ON "Notification"("recipientId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");

-- CreateIndex
CREATE INDEX "Category_status_sortOrder_idx" ON "Category"("status", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessStage_name_key" ON "ProcessStage"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ProcessStage_sortOrder_key" ON "ProcessStage"("sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Showroom_ownerId_key" ON "Showroom"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "Showroom_slug_key" ON "Showroom"("slug");

-- CreateIndex
CREATE INDEX "Showroom_status_name_idx" ON "Showroom"("status", "name");

-- CreateIndex
CREATE INDEX "ShowroomArtisan_showroomId_sortOrder_idx" ON "ShowroomArtisan"("showroomId", "sortOrder");

-- CreateIndex
CREATE INDEX "Certificate_showroomId_issuedYear_idx" ON "Certificate"("showroomId", "issuedYear" DESC);

-- CreateIndex
CREATE INDEX "Product_status_publishedAt_idx" ON "Product"("status", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "Product_categoryId_status_publishedAt_idx" ON "Product"("categoryId", "status", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "Product_showroomId_status_collectionOrder_idx" ON "Product"("showroomId", "status", "collectionOrder");

-- CreateIndex
CREATE INDEX "Product_showroomId_updatedAt_idx" ON "Product"("showroomId", "updatedAt" DESC);

-- CreateIndex
CREATE INDEX "Product_status_referencePrice_idx" ON "Product"("status", "referencePrice");

-- CreateIndex
CREATE UNIQUE INDEX "Batch_code_key" ON "Batch"("code");

-- CreateIndex
CREATE INDEX "Batch_showroomId_status_createdAt_idx" ON "Batch"("showroomId", "status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Batch_productId_createdAt_idx" ON "Batch"("productId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BatchMilestone_batchId_performedDate_createdAt_idx" ON "BatchMilestone"("batchId", "performedDate", "createdAt");

-- CreateIndex
CREATE INDEX "MediaAsset_attachedAt_createdAt_idx" ON "MediaAsset"("attachedAt", "createdAt");

-- CreateIndex
CREATE INDEX "MediaAsset_uploaderId_createdAt_idx" ON "MediaAsset"("uploaderId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "MediaAttachment_ownerType_ownerId_position_idx" ON "MediaAttachment"("ownerType", "ownerId", "position");

-- CreateIndex
CREATE INDEX "MediaAttachment_mediaId_idx" ON "MediaAttachment"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAttachment_ownerType_ownerId_mediaId_key" ON "MediaAttachment"("ownerType", "ownerId", "mediaId");

-- CreateIndex
CREATE INDEX "QuoteRequest_status_postedAt_idx" ON "QuoteRequest"("status", "postedAt" DESC);

-- CreateIndex
CREATE INDEX "QuoteRequest_categoryId_status_postedAt_idx" ON "QuoteRequest"("categoryId", "status", "postedAt" DESC);

-- CreateIndex
CREATE INDEX "QuoteRequest_buyerId_status_updatedAt_idx" ON "QuoteRequest"("buyerId", "status", "updatedAt" DESC);

-- CreateIndex
CREATE INDEX "QuoteRequest_status_bidClosesAt_idx" ON "QuoteRequest"("status", "bidClosesAt");

-- CreateIndex
CREATE UNIQUE INDEX "Allotment_bidId_key" ON "Allotment"("bidId");

-- CreateIndex
CREATE INDEX "Allotment_artisanId_status_createdAt_idx" ON "Allotment"("artisanId", "status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Allotment_quoteRequestId_status_idx" ON "Allotment"("quoteRequestId", "status");

-- CreateIndex
CREATE INDEX "AllotmentProgress_allotmentId_createdAt_idx" ON "AllotmentProgress"("allotmentId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "AllotmentBatch_batchId_idx" ON "AllotmentBatch"("batchId");

-- CreateIndex
CREATE INDEX "StatusHistory_quoteRequestId_createdAt_idx" ON "StatusHistory"("quoteRequestId", "createdAt");

-- CreateIndex
CREATE INDEX "StatusHistory_entityType_entityId_createdAt_idx" ON "StatusHistory"("entityType", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "Bid_quoteRequestId_status_firstSubmittedAt_idx" ON "Bid"("quoteRequestId", "status", "firstSubmittedAt");

-- CreateIndex
CREATE INDEX "Bid_artisanId_status_updatedAt_idx" ON "Bid"("artisanId", "status", "updatedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "Bid_quoteRequestId_artisanId_key" ON "Bid"("quoteRequestId", "artisanId");

-- CreateIndex
CREATE UNIQUE INDEX "BidVersion_bidId_versionNo_key" ON "BidVersion"("bidId", "versionNo");

-- CreateIndex
CREATE INDEX "Message_bidId_createdAt_idx" ON "Message"("bidId", "createdAt");

-- CreateIndex
CREATE INDEX "_ShowroomCategories_B_index" ON "_ShowroomCategories"("B");

-- CreateIndex
CREATE INDEX "_ShowroomStages_B_index" ON "_ShowroomStages"("B");

-- CreateIndex
CREATE INDEX "_QuoteRequestStages_B_index" ON "_QuoteRequestStages"("B");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_lockedById_fkey" FOREIGN KEY ("lockedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtisanProfile" ADD CONSTRAINT "ArtisanProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtisanProfile" ADD CONSTRAINT "ArtisanProfile_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtisanProfileSubmission" ADD CONSTRAINT "ArtisanProfileSubmission_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ArtisanProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtisanProfileSubmission" ADD CONSTRAINT "ArtisanProfileSubmission_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "News" ADD CONSTRAINT "News_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Showroom" ADD CONSTRAINT "Showroom_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Showroom" ADD CONSTRAINT "Showroom_coverImageId_fkey" FOREIGN KEY ("coverImageId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowroomArtisan" ADD CONSTRAINT "ShowroomArtisan_showroomId_fkey" FOREIGN KEY ("showroomId") REFERENCES "Showroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShowroomArtisan" ADD CONSTRAINT "ShowroomArtisan_portraitImageId_fkey" FOREIGN KEY ("portraitImageId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_showroomId_fkey" FOREIGN KEY ("showroomId") REFERENCES "Showroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Certificate" ADD CONSTRAINT "Certificate_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OpeningHour" ADD CONSTRAINT "OpeningHour_showroomId_fkey" FOREIGN KEY ("showroomId") REFERENCES "Showroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_showroomId_fkey" FOREIGN KEY ("showroomId") REFERENCES "Showroom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_showroomId_fkey" FOREIGN KEY ("showroomId") REFERENCES "Showroom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchMilestone" ADD CONSTRAINT "BatchMilestone_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "Batch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BatchMilestone" ADD CONSTRAINT "BatchMilestone_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "ProcessStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAttachment" ADD CONSTRAINT "MediaAttachment_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteRequest" ADD CONSTRAINT "QuoteRequest_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteRequest" ADD CONSTRAINT "QuoteRequest_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteRequest" ADD CONSTRAINT "QuoteRequest_referenceProductId_fkey" FOREIGN KEY ("referenceProductId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allotment" ADD CONSTRAINT "Allotment_quoteRequestId_fkey" FOREIGN KEY ("quoteRequestId") REFERENCES "QuoteRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allotment" ADD CONSTRAINT "Allotment_bidId_fkey" FOREIGN KEY ("bidId") REFERENCES "Bid"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allotment" ADD CONSTRAINT "Allotment_artisanId_fkey" FOREIGN KEY ("artisanId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AllotmentProgress" ADD CONSTRAINT "AllotmentProgress_allotmentId_fkey" FOREIGN KEY ("allotmentId") REFERENCES "Allotment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AllotmentBatch" ADD CONSTRAINT "AllotmentBatch_allotmentId_fkey" FOREIGN KEY ("allotmentId") REFERENCES "Allotment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AllotmentBatch" ADD CONSTRAINT "AllotmentBatch_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "Batch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusHistory" ADD CONSTRAINT "StatusHistory_quoteRequestId_fkey" FOREIGN KEY ("quoteRequestId") REFERENCES "QuoteRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusHistory" ADD CONSTRAINT "StatusHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bid" ADD CONSTRAINT "Bid_quoteRequestId_fkey" FOREIGN KEY ("quoteRequestId") REFERENCES "QuoteRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bid" ADD CONSTRAINT "Bid_artisanId_fkey" FOREIGN KEY ("artisanId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BidVersion" ADD CONSTRAINT "BidVersion_bidId_fkey" FOREIGN KEY ("bidId") REFERENCES "Bid"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_bidId_fkey" FOREIGN KEY ("bidId") REFERENCES "Bid"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ShowroomCategories" ADD CONSTRAINT "_ShowroomCategories_A_fkey" FOREIGN KEY ("A") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ShowroomCategories" ADD CONSTRAINT "_ShowroomCategories_B_fkey" FOREIGN KEY ("B") REFERENCES "Showroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ShowroomStages" ADD CONSTRAINT "_ShowroomStages_A_fkey" FOREIGN KEY ("A") REFERENCES "ProcessStage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ShowroomStages" ADD CONSTRAINT "_ShowroomStages_B_fkey" FOREIGN KEY ("B") REFERENCES "Showroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_QuoteRequestStages" ADD CONSTRAINT "_QuoteRequestStages_A_fkey" FOREIGN KEY ("A") REFERENCES "ProcessStage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_QuoteRequestStages" ADD CONSTRAINT "_QuoteRequestStages_B_fkey" FOREIGN KEY ("B") REFERENCES "QuoteRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
