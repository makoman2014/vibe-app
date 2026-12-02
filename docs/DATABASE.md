# VIBE — Database Design (Phase 4)

**Տարբերակ.** 0.1 · 2026-12-02 · սպասում է Product Owner-ի հաստատմանը
**DBMS.** PostgreSQL 16 · **ORM.** Prisma · **Region.** EU (Frankfurt) — հաստատված 2026-12-02

**Ֆայլեր.**
| Ֆայլ | Ինչ է |
| --- | --- |
| [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma) | Database-ի «ճշմարտության աղբյուրը» (source of truth) |
| [`apps/api/prisma/migrations/20261202000000_init/migration.sql`](../apps/api/prisma/migrations/20261202000000_init/migration.sql) | Առաջին migration-ը (SQL), ներառյալ `-- custom` բլոկները |
| [`apps/api/prisma/seed.ts`](../apps/api/prisma/seed.ts) | Development/staging seed data (16 category, 24 tag, 12 content) |
| [`apps/api/prisma/tests.sql`](../apps/api/prisma/tests.sql) | 15 smoke test՝ constraints, search, cascade |

> Պարզ բացատրություն. **Schema**-ն database-ի աղյուսակների նկարագրությունն է։ **Migration**-ը SQL ֆայլ է, որը database-ը տանում է մի վիճակից մյուսը (օր. ավելացնում է աղյուսակ)։ Migration-ները պահվում են Git-ում և կիրառվում են հերթականությամբ ամեն միջավայրում։ **Seed**-ը փորձնական տվյալներ է development-ի համար։

---

## 1. Ինչ է ստուգվել (իրական run)

Բոլորը կատարվել են 2026-12-02-ին **PostgreSQL 16.15**-ի վրա (local, cloud container) Prisma 6.19.0-ով.

| Ստուգում | Արդյունք |
| --- | --- |
| `prisma validate` | ✅ valid |
| `prisma migrate deploy` մաքուր database-ի վրա | ✅ applied |
| Drift check (`prisma migrate diff` DB ↔ schema) | ✅ դատարկ (exit 0)՝ schema-ն և SQL-ը համընկնում են |
| `seed.ts` TypeScript strict type-check | ✅ 0 սխալ |
| Seed run 2 անգամ անընդմեջ (idempotency) | ✅ երկու անգամ էլ `reel=3, outfit=3, pose=6` |
| `tests.sql` — 15 smoke test | ✅ 15/15 վարվեցին սպասվածի պես (8 constraint ճիշտ մերժեց, search/index/cascade աշխատեցին) |

**Ինչ ՉԻ ստուգվել.** Neon-ի վրա deploy (account դեռ չկա), performance մեծ ծավալի տվյալներով, backup/restore-ը (նկարագրված է ստորև, կստուգվի Phase 13-ում)։

## 2. Ամբողջական ERD

```mermaid
erDiagram
    users ||--o{ auth_identities : "signs in with"
    users ||--o{ refresh_tokens : has
    users ||--o{ password_reset_tokens : has
    users ||--o| user_preferences : has
    users ||--o{ saved_items : saves
    users ||--o{ collections : owns
    users ||--o{ content_reactions : rates
    users ||--o{ feedback : sends
    users ||--o{ audit_logs : "acts (admin)"
    users ||--o{ content_items : "created (editor)"
    users ||--o{ media_assets : uploaded

    categories ||--o{ content_items : groups
    content_items ||--o| pose_details : "type=pose"
    content_items ||--o| reel_details : "type=reel"
    content_items ||--o| outfit_details : "type=outfit"
    reel_details ||--|{ reel_shots : "3-8 shots"
    outfit_details ||--o{ outfit_items : contains
    content_items ||--o{ content_tags : tagged
    tags ||--o{ content_tags : labels
    content_items ||--o{ content_media : shows
    media_assets ||--o{ content_media : "used in"
    media_assets |o--o{ content_items : "cover of"
    media_assets |o--o{ reel_shots : illustrates
    content_items ||--o{ content_relations : "related to"
    content_items ||--o{ saved_items : "saved as"
    collections ||--o{ collection_items : contains
    content_items ||--o{ collection_items : "in"
    content_items ||--o{ content_reactions : receives

    users {
        uuid id PK
        varchar email UK "lowercase, nullable"
        text password_hash "argon2id, nullable"
        varchar display_name
        user_role role "user|editor|admin"
        timestamptz age_confirmed_at
        timestamptz terms_accepted_at
        varchar terms_version
        timestamptz deletion_requested_at
        timestamptz created_at
        timestamptz updated_at
    }
    auth_identities {
        uuid id PK
        uuid user_id FK
        auth_provider provider "apple|google"
        varchar subject "UK with provider"
    }
    refresh_tokens {
        uuid id PK
        uuid user_id FK
        uuid family_id
        char token_hash UK "SHA-256"
        timestamptz expires_at
        timestamptz revoked_at
    }
    password_reset_tokens {
        uuid id PK
        uuid user_id FK
        char token_hash UK
        timestamptz expires_at
        timestamptz used_at
    }
    user_preferences {
        uuid user_id PK
        interest_array interests
        user_goal goal
        timestamptz onboarding_completed_at
        boolean analytics_opt_in
    }
    categories {
        uuid id PK
        content_type content_type
        varchar slug "UK with type"
        varchar name
        int position
        boolean is_active
    }
    tags {
        uuid id PK
        tag_group group "location|occasion|style|season|color|vibe|people"
        varchar slug "UK with group"
        varchar name
    }
    content_items {
        uuid id PK
        content_type type "pose|reel|outfit|beauty"
        varchar slug UK
        varchar title
        varchar summary
        uuid category_id FK
        content_status status "draft|published|archived"
        boolean is_premium
        difficulty difficulty
        uuid cover_media_id FK
        int featured_rank
        timestamptz published_at
        tsvector search_vector "trigger"
    }
    pose_details {
        uuid content_id PK
        varchar hands_tip
        varchar body_tip
        varchar gaze_tip
        varchar camera_tip
        text_array extra_tips
        int people_count "1-10"
    }
    reel_details {
        uuid content_id PK
        varchar hook
        int total_duration_sec "3-600"
        text_array captions
        text_array hashtags
    }
    reel_shots {
        uuid id PK
        uuid reel_id FK
        int position "1-8"
        varchar description
        varchar camera_angle
        varchar movement
        varchar lighting
        int duration_sec
    }
    outfit_details {
        uuid content_id PK
        text_array palette "hex colors"
        text_array accessories
        varchar styling_tip
    }
    outfit_items {
        uuid id PK
        uuid outfit_id FK
        int position
        varchar kind
        varchar name
    }
    media_assets {
        uuid id PK
        varchar storage_key UK
        varchar mime_type "jpeg|png|webp"
        int size_bytes "max 10 MB"
        varchar blurhash
        varchar source "required"
        varchar license "required"
        varchar credit
    }
    saved_items {
        uuid user_id PK
        uuid content_id PK
        timestamptz created_at
    }
    collections {
        uuid id PK
        uuid user_id FK
        varchar name "UK per user"
    }
    collection_items {
        uuid collection_id PK
        uuid content_id PK
    }
    content_reactions {
        uuid user_id PK
        uuid content_id PK
        reaction_value value "up|down"
    }
    feedback {
        uuid id PK
        uuid user_id FK
        feedback_category category
        varchar message "max 1000"
        feedback_status status
    }
    audit_logs {
        bigint id PK
        uuid actor_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        jsonb changes
        timestamptz created_at
    }
```

## 3. Աղյուսակներ (22) — ամփոփում

| Խումբ | Աղյուսակ | Նպատակ | Ջնջման վարքագիծ |
| --- | --- | --- | --- |
| Users | `users` | Account, role, համաձայնություններ | Ջնջելիս՝ cascade բոլոր անձնական տվյալներով |
| | `auth_identities` | Apple/Google կապեր | cascade |
| | `refresh_tokens` | Session-ներ (hash, rotation) | cascade |
| | `password_reset_tokens` | Reset (hash, 1 ժամ) | cascade |
| | `user_preferences` | Interests, goal, onboarding | cascade |
| Taxonomy | `categories` | Կատեգորիաներ ըստ content type-ի | Restrict, եթե օգտագործվում է |
| | `tags` | Tag-եր խմբերով (location, occasion...) | cascade կապերի վրա |
| Content | `content_items` | Բոլոր գաղափարների ընդհանուր մաս | cascade դեպի details |
| | `pose_details` | Պոզի 4 հրահանգ + tips | cascade |
| | `reel_details` / `reel_shots` | Սցենար + storyboard 1–8 կադր | cascade |
| | `outfit_details` / `outfit_items` | Palette, accessories, items | cascade |
| | `content_tags` | Content ↔ tag (many-to-many) | cascade |
| | `content_relations` | «Pose this look», similar | cascade |
| Media | `media_assets` | Նկարներ + **source/license պարտադիր** | Restrict, եթե օգտագործվում է |
| | `content_media` | Content ↔ նկարներ (gallery) | cascade content-ից |
| Activity | `saved_items` | Save | cascade |
| | `collections` / `collection_items` | Collections | cascade |
| | `content_reactions` | 👍/👎 (մեկը մեկ օգտատիրոջ համար) | cascade |
| | `feedback` | Ընդհանուր feedback | user-ը ջնջելիս՝ `user_id = NULL` (անանուն) |
| Admin | `audit_logs` | Admin գործողությունների պատմություն | user-ը ջնջելիս՝ `actor_id = NULL` |

**Ինչու մեկ `content_items` աղյուսակ** (հաստատված). save, 👍/👎, collections, search և «For you» feed-ը գրվում են **մեկ անգամ** բոլոր տեսակների համար։ Տեսակին հատուկ դաշտերը առանձին 1:1 աղյուսակներում են, ուստի ավելորդ դատարկ սյունակներ չկան։ `beauty` տեսակը արդեն enum-ում է v1.1-ի համար։

**Admin users.** Առանձին `admin_users` աղյուսակ չկա. admin/editor-ը սովորական `users` է `role` դաշտով։ Սա ավելի պարզ է և անվտանգ, քանի որ կա մեկ auth համակարգ (RBAC-ը ստուգվում է API-ում)։

## 4. Constraints (կանոններ, որոնք database-ը ինքն է պահպանում)

Բացի primary/foreign key-երից և unique-ներից.

| Constraint | Ինչ է արգելում |
| --- | --- |
| `users_email_lowercase_chk` | Մեծատառով email (կրկնօրինակներից խուսափելու համար) |
| `users_login_method_chk` | Password առանց email-ի |
| `content_items_published_at_chk` | `published` status առանց `published_at` |
| `*_slug_format_chk` | Slug-եր բացատներով կամ մեծատառերով |
| `pose_details_people_count_chk` | 1–10-ից դուրս մարդկանց քանակ |
| `reel_details_duration_chk` | Reel 3 վ-ից կարճ կամ 10 րոպեից երկար |
| `reel_shots_position_chk` | 8-ից ավելի կադր |
| `media_assets_size_chk` / `_mime_chk` | > 10 MB կամ ոչ jpeg/png/webp |
| `content_relations_not_self_chk` | Content-ը կապված ինքն իր հետ |
| `collections_name_not_blank_chk`, `feedback_message_not_blank_chk` | Դատարկ անուն/հաղորդագրություն |

## 5. Indexes

| Index | Ինչի համար |
| --- | --- |
| `content_items_published_feed_idx` (partial, `WHERE status='published'`) | Feed-եր՝ ըստ type և նորության, cursor pagination։ Ստուգված է EXPLAIN-ով՝ օգտագործվում է Index Only Scan |
| `content_items_search_vector_idx` (GIN) | Full-text search (title՝ ավելի բարձր քաշ, summary) |
| `content_items_title_trgm_idx` (GIN, pg_trgm) | Fuzzy search՝ տառասխալների դեպքում |
| `content_tags (tag_id, content_id)` | Filter ըստ tag-ի (location, people...) |
| `categories (content_type, is_active, position)` | Կատեգորիաների ցանկ |
| `saved_items (user_id, created_at DESC)` | «Saved» էկրան |
| `content_reactions (content_id, value)` | 👍 ratio admin-ում |
| `refresh_tokens (family_id)`, `(expires_at)` | Token family-ի չեղարկում, մաքրում |
| `audit_logs (entity_type, entity_id)`, `(actor_id, created_at)` | Admin պատմություն |
| `feedback (status, created_at DESC)` | Admin feedback list |

`search_vector`-ը թարմացվում է **trigger**-ով (ոչ թե generated column-ով), որպեսզի Prisma-ն «drift» չտեսնի և պատահաբար չփորձի ջնջել այն հաջորդ migration-ում։

## 6. v1.1 աղյուսակներ (նախագծված, դեռ չստեղծված)

Master Prompt-ը նշում է subscriptions, payments, notifications։ Դրանք MVP-ում պետք չեն, ուստի կավելացվեն առանձին migration-ով v1.1-ում (սա «unnecessary complexity»-ից խուսափելու համար է).

| Աղյուսակ | Հիմնական դաշտեր |
| --- | --- |
| `subscriptions` | user_id, provider (`revenuecat`), product_id, status, period_end, original_transaction_id |
| `payment_events` | provider event id (UK, idempotency), type, payload (jsonb), received_at |
| `device_tokens` | user_id, expo_push_token (UK), platform, last_seen_at |
| `notifications` | user_id, type, title, body, sent_at, opened_at |
| `ai_usage` | user_id, feature, input_tokens, output_tokens, cost_usd, cache_hit, created_at |
| `beauty_details` | content_id, look_type, hair_length, products (text[]), disclaimer_shown |

## 6a. v2. `user_photos` (ստեղծված, migration `20261202210000_user_photos`)

| Սյունակ | Նշանակություն |
| --- | --- |
| `user_id` → users (CASCADE) | Տերը։ Միայն նա է տեսնում |
| `storage_key` (unique) | `user-photos/YYYY/MM/<uuid>.jpg` գաղտնի bucket-ում (առանց user id-ի) |
| `status` (`photo_status`: pending, active, blocked) | pending = upload URL տրված, ֆայլը դեռ հաստատված չէ |
| `size_bytes`, `width`, `height` | Սերվերի ստուգումից հետո (EXIF-ը ջնջած) |
| `users.avatar_photo_id` → user_photos (SET NULL, unique) | Profile նկարը. app-ը ստուգում է, որ դա տիրոջ active նկարն է |

Indexes. `(user_id, status, created_at DESC)` ցուցակի համար, `(status, created_at)` չհաստատված upload-ների մաքրման համար։ Մանրամասները՝ PRIVACY.md §7։

## 7. Migrations — կանոններ

1. Schema-ն փոխվում է միայն `schema.prisma`-ում → `prisma migrate dev --create-only` → SQL-ը ստուգվում է code review-ում → commit։
2. Production-ում միայն `prisma migrate deploy` (CI/CD-ի միջոցով, ոչ ձեռքով)։
3. **Expand → contract.** Սյունակ վերանվանելիս կամ ջնջելիս՝ նախ ավելացնել նորը, deploy, տեղափոխել տվյալները, հաջորդ release-ում ջնջել հինը։ Այսպես rollback-ը միշտ հնարավոր է։
4. Չփոխել արդեն կիրառված migration ֆայլը։
5. `-- custom` բլոկները (constraints, trigger, partial index) պահպանվում են SQL-ում։ Drift check-ը (`prisma migrate diff --exit-code`) կավելացվի CI-ում Phase 13-ում։

## 8. Backup strategy

| Միջավայր | Ինչպես | Պահպանման ժամկետ |
| --- | --- | --- |
| Production | Neon-ի point-in-time recovery (PITR) — վերականգնում ցանկացած պահի | Ըստ Neon plan-ի (նպատակ՝ ≥ 7 օր, ստուգել plan-ը) |
| Production | Լրացուցիչ օրական `pg_dump` (GitHub Actions cron) → encrypted, առանձին R2 bucket (`vibe-backups`, այլ account key-ով) | 30 օրական + 12 ամսական |
| Staging | Neon branch, կարելի է վերստեղծել seed-ով | Կարիք չկա |
| Media (R2) | Object versioning prod bucket-ում | 30 օր |

**Ստուգում.** Ամսական մեկ անգամ restore-ի փորձ staging-ում վերջին dump-ից (checklist Phase 15-ում)։ Backup-ը, որը երբեք չի ստուգվել, backup չէ։

**Թիրախներ.** RPO (որքան տվյալ կարող ենք կորցնել) ≤ 24 ժամ dump-ով, մի քանի րոպե PITR-ով։ RTO (որքան ժամանակում վերականգնել) ≤ 4 ժամ։

## 9. Data retention strategy

Սկզբունք. պահել միայն այն, ինչ պետք է, և միայն այնքան, որքան պետք է (GDPR — data minimization)։

| Տվյալ | Պահպանում | Ինչպես է ջնջվում |
| --- | --- | --- |
| Account (user-ը խնդրել է ջնջել) | Մինչև 30 օր (`deletion_requested_at`), հետո hard delete | Օրական job → `DELETE FROM users` (cascade) |
| Refresh tokens | Մինչև լրանալը + 7 օր | Օրական cleanup job |
| Password reset tokens | 24 ժամ | Օրական cleanup job |
| Saves, collections, reactions | Քանի դեռ account-ը կա | Cascade account-ի հետ |
| Feedback | 24 ամիս, user-ը ջնջելիս՝ անանուն | Տարեկան cleanup |
| Audit logs | 24 ամիս | Ամսական cleanup (հետագայում partition) |
| Inactive accounts (24 ամիս մուտք չկա) | Email-ով նախազգուշացում, հետո ջնջում | v1.1 |
| Backups | 30 օր (daily) / 12 ամիս (monthly) | Ավտոմատ lifecycle rule |
| Analytics (PostHog) | Առանց email/անվան, միայն user id | PostHog retention կարգավորում |

Ջնջված user-ը կարող է մնալ backup-ներում մինչև 30 օր, սա պետք է նշել privacy policy-ում։

## 10. Բաց հարցեր

1. `users.locale`-ը default `en` է։ Երբ ավելացնենք հայերենը, content-ը պետք է թարգմանվի։ Առաջարկ v1.1-ում՝ `content_translations` աղյուսակ (content_id, locale, title, summary...)։ MVP-ում ոչ։
2. Neon plan-ի PITR-ի ժամկետը կստուգեմ account բացելիս (Phase 7/13)։
