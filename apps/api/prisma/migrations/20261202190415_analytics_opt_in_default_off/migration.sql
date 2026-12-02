-- Analytics is opt-in (GDPR): new users start with it off. No production data exists yet,
-- so existing rows are left as they are.
-- AlterTable
ALTER TABLE "user_preferences" ALTER COLUMN "analytics_opt_in" SET DEFAULT false;
