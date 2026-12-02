-- v2: user photos (private, owner-only) and profile photo.
-- The app checks that avatar_photo_id is one of the user's own active photos.

-- CreateEnum
CREATE TYPE "photo_status" AS ENUM ('pending', 'active', 'blocked');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatar_photo_id" UUID;

-- CreateTable
CREATE TABLE "user_photos" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "storage_key" VARCHAR(300) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "status" "photo_status" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmed_at" TIMESTAMPTZ(3),

    CONSTRAINT "user_photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_photos_storage_key_key" ON "user_photos"("storage_key");

-- CreateIndex
CREATE INDEX "user_photos_user_id_status_created_at_idx" ON "user_photos"("user_id", "status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "user_photos_status_created_at_idx" ON "user_photos"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "users_avatar_photo_id_key" ON "users"("avatar_photo_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_avatar_photo_id_fkey" FOREIGN KEY ("avatar_photo_id") REFERENCES "user_photos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_photos" ADD CONSTRAINT "user_photos_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

