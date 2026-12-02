-- Analytics used to be ON by default (before 20261202190415). Those values were never
-- an explicit choice by the user, so under GDPR they are not valid consent.
-- Reset everyone to OFF; users can turn it on again in Profile.
-- Safe to run now: the app has not been released, so no real user has opted in yet.
UPDATE "user_preferences" SET "analytics_opt_in" = false WHERE "analytics_opt_in" = true;
