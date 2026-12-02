# VIBE — System Architecture (Phase 3)

**Տարբերակ.** 0.1 · 2026-12-02 · սպասում է Product Owner-ի հաստատմանը
**Կապված փաստաթղթեր.** [SYSTEM_DIAGRAM.md](SYSTEM_DIAGRAM.md) (բոլոր դիագրամները), [TECH_STACK.md](TECH_STACK.md), [PRD.md](PRD.md), [MVP_SCOPE.md](MVP_SCOPE.md)

> Պարզ բացատրություն. «Ճարտարապետությունը» նկարագրում է, թե app-ը ինչ մասերից է բաղկացած, որտեղ է աշխատում յուրաքանչյուրը և ինչպես են նրանք խոսում իրար հետ։ Սա շենքի նախագիծն է՝ մինչև պատերը կառուցելը։

---

## 1. Հիմնական սկզբունքներ

1. **Մեկ մուտքի կետ.** Mobile app-ը և admin panel-ը խոսում են միայն VIBE API-ի հետ։ Database-ին, storage-ին կամ AI-ին ուղիղ հասանելիություն չունեն։ Այսպես գաղտնի key-երը երբեք չեն հայտնվում հեռախոսում։
2. **Modular monolith.** Backend-ը մեկ ծրագիր է (մեկ deploy), բայց ներսում բաժանված է հստակ module-ների (auth, content, saves...)։ Microservices-ը MVP-ի համար ավելորդ բարդություն է։ Եթե հետագայում մի module շատ ծանրանա (օրինակ AI), այն կարելի է առանձնացնել։
3. **Stateless API.** API-ն սերվերի հիշողության մեջ session չի պահում (JWT), ուստի կարելի է միացնել մի քանի instance։
4. **Content-ը read-heavy է.** Օգտատերերը հիմնականում կարդում են (պոզեր, սցենարներ), քիչ են գրում (save, feedback)։ Դրա համար՝ CDN նկարների համար, HTTP caching և mobile-ում local cache։
5. **Secure by default.** HTTPS ամենուր, validation ամեն input-ի վրա, RBAC, rate limiting, secrets միայն environment variables-ում։
6. **Միջավայրերը առանձին.** development, staging, production՝ առանձին database, storage bucket և secrets։

## 2. High-level պատկեր

Տես SYSTEM_DIAGRAM.md §1։ Բաղադրիչները.

| Բաղադրիչ | Տեխնոլոգիա | Որտեղ է աշխատում | Պատասխանատվություն |
| --- | --- | --- | --- |
| Mobile app | Expo + React Native + TS | Օգտատիրոջ հեռախոս (iOS/Android) | UI, local cache, secure token storage |
| Admin panel | Next.js | Vercel/Render (web) | Content management թիմի համար |
| VIBE API | NestJS (Docker) | Render | Business logic, auth, validation, RBAC |
| Database | PostgreSQL 16 | Neon (managed) | Բոլոր կառուցվածքային տվյալները |
| Media storage | Cloudflare R2 | Cloudflare | Նկարներ (originals + variants) |
| CDN | Cloudflare CDN | Cloudflare | Նկարների արագ առաքում ամբողջ աշխարհում |
| Email | Resend | SaaS | Password reset, verification |
| Analytics | PostHog (EU) | SaaS | Product metrics |
| Error tracking | Sentry | SaaS | Crash-եր և սխալներ |
| AI (v1.1) | Claude API | Anthropic | Reel սցենարներ, recommendations |
| Subscriptions (v1.1) | RevenueCat + App Store/Play | SaaS | Վճարումներ |
| Push (v1.1) | Expo Push → APNs/FCM | SaaS | Notifications |

## 3. Mobile architecture

**Կառուցվածք (feature-based).**
```
apps/mobile/
  app/                    # Expo Router routes (screens)
    (auth)/               # login, register, forgot-password
    (onboarding)/         # intro, interests, goal
    (tabs)/               # home, explore, saved, profile
    pose/[id].tsx
    reel/[id].tsx
    outfit/[id].tsx
  src/
    features/             # pose, reel, style, saves, auth, profile
      <feature>/api.ts    # API calls (typed)
      <feature>/hooks.ts  # TanStack Query hooks
      <feature>/components/
    components/ui/        # design system (Button, Card, Chip...)
    lib/                  # api client, auth storage, analytics, i18n
    theme/                # colors, typography, spacing tokens
```

**Navigation.** Expo Router, 4 tab՝ **Home, Explore, Saved, Profile**։ Explore-ի ներսում՝ Pose / Reels / Style segment-ներ։

**State management.**
- *Server state* (content, saves) → **TanStack Query**. Cache, retry, background refresh, optimistic updates։
- *Client state* (auth status, onboarding progress, UI) → **Zustand**։
- *Persistent cache* → TanStack Query persister + MMKV, որպեսզի Saved items-ը աշխատեն offline։

**API integration.** Մեկ `apiClient` (fetch wrapper), որը ավելացնում է access token-ը, 401-ի դեպքում ավտոմատ refresh է անում և կրկնում request-ը։ Request/response types-ը գալիս են `packages/shared`-ից (Zod schemas), այսինքն mobile-ը և backend-ը օգտագործում են նույն տիպերը։

**Նկարներ.** `expo-image` (disk cache, blurhash placeholder)։ API-ն վերադարձնում է CDN URL-ներ տարբեր չափերի համար (thumb 400px, detail 1080px)։

**Token storage.** Refresh token → `expo-secure-store` (iOS Keychain / Android Keystore)։ Access token → միայն հիշողության մեջ։

## 4. Backend architecture

**Module-ներ (NestJS).**

| Module | MVP | Պատասխանատվություն |
| --- | --- | --- |
| `auth` | ✅ | Register, login, Apple/Google, refresh, logout, password reset |
| `users` | ✅ | Profile, account deletion |
| `preferences` | ✅ | Interests, goal |
| `categories` | ✅ | Categories և tags |
| `content` | ✅ | Poses, outfits, reels (և beauty v1.1-ում)՝ list, detail, filters |
| `search` | ✅ | Full-text search բոլոր content-ի վրա |
| `saves` | ✅ | Saved items և collections |
| `feedback` | ✅ | 👍/👎 և ընդհանուր feedback |
| `media` | ✅ | Presigned upload URL-ներ, image variants |
| `admin` | ✅ | Admin CRUD, publish, roles |
| `audit` | ✅ | Admin գործողությունների log |
| `health` | ✅ | `/health` monitoring-ի համար |
| `notifications` | v1.1 | Push tokens, sending |
| `subscriptions` | v1.1 | RevenueCat webhooks, entitlements |
| `ai` | v1.1 | AI provider abstraction, usage, limits |

**Շերտեր ամեն module-ում.** `controller` (HTTP) → `service` (business logic) → `repository` (Prisma)։ DTO-ները validate են արվում Zod/class-validator-ով։

**Ընդհանուր (cross-cutting).**
- **Guards.** `JwtAuthGuard`, `RolesGuard` (`user`, `editor`, `admin`)։
- **Rate limiting.** `@nestjs/throttler`, խիստ limit auth endpoint-ների վրա (օր. 5 փորձ / 15 րոպե)։
- **Error handling.** Global exception filter → միասնական JSON ձևաչափ՝ `{ error: { code, message, details? } }` և ճիշտ HTTP status-ներ։
- **Logging.** Pino, JSON logs, request ID ամեն request-ի համար, առանց անձնական տվյալների (password, token)։
- **Transactions.** Prisma `$transaction`՝ օր. account deletion, collection-ի ջնջում item-ներով։
- **OpenAPI.** `/docs` (Swagger)՝ միայն staging-ում և development-ում։

## 5. API design

- **Ոճ.** REST, JSON, version prefix՝ `/v1`։
- **Pagination.** Cursor-based (`?cursor=...&limit=20`)՝ արագ է և կայուն infinite scroll-ի համար։
- **Filtering.** Query params՝ `/v1/poses?category=selfie&location=cafe&people=solo`։
- **Caching.** Public content-ի համար `Cache-Control` + `ETag`։

**Հիմնական endpoint-ներ (MVP).**

| Method | Path | Auth | Նկարագրություն |
| --- | --- | --- | --- |
| POST | `/v1/auth/register` | — | Email գրանցում |
| POST | `/v1/auth/login` | — | Email մուտք |
| POST | `/v1/auth/oauth/apple` | — | Apple Sign-In |
| POST | `/v1/auth/oauth/google` | — | Google Sign-In |
| POST | `/v1/auth/refresh` | refresh token | Նոր access token |
| POST | `/v1/auth/logout` | user | Refresh token-ի չեղարկում |
| POST | `/v1/auth/password/forgot` | — | Reset email |
| POST | `/v1/auth/password/reset` | reset token | Նոր password |
| GET/PATCH | `/v1/me` | user | Profile |
| DELETE | `/v1/me` | user | Account deletion |
| GET/PUT | `/v1/me/preferences` | user | Interests, goal |
| GET | `/v1/home` | optional | Shortcuts + For you |
| GET | `/v1/categories` | — | Categories և tags |
| GET | `/v1/poses`, `/v1/poses/:id` | optional | Pose list/detail |
| GET | `/v1/reels`, `/v1/reels/:id` | optional | Reel list/detail |
| GET | `/v1/outfits`, `/v1/outfits/:id` | optional | Outfit list/detail |
| GET | `/v1/search?q=` | optional | Search |
| GET | `/v1/me/saves` | user | Saved items |
| PUT/DELETE | `/v1/me/saves/:contentId` | user | Save/unsave |
| GET/POST/PATCH/DELETE | `/v1/me/collections[/:id]` | user | Collections |
| PUT/DELETE | `/v1/me/collections/:id/items/:contentId` | user | Item collection-ում |
| PUT | `/v1/content/:id/reaction` | user | 👍/👎 |
| POST | `/v1/feedback` | user | Ընդհանուր feedback |
| `/v1/admin/*` | | editor/admin | Content CRUD, uploads, publish, users |

«optional» = աշխատում է guest-ի համար, բայց login-ի դեպքում ավելացնում է `isSaved`, `myReaction`։

## 6. Data model (ամփոփում)

Մանրամասն ERD-ն և SQL-ը՝ Phase 4-ում։ Հիմնական որոշում. **մեկ `content_items` աղյուսակ** բոլոր տեսակի գաղափարների համար (`type`: pose, reel, outfit, beauty) + տեսակին հատուկ աղյուսակներ (`pose_details`, `reel_details`, `outfit_details`)։ Սա թույլ է տալիս, որ save, feedback, search և collections-ը աշխատեն բոլոր տեսակների համար մեկ անգամ գրված կոդով։ Reel-ի storyboard-ի կադրերը առանձին աղյուսակում են (`reel_shots`)։

Նախնական ERD-ն՝ SYSTEM_DIAGRAM.md §3։

## 7. Authentication architecture

- **Email/password.** Password-ը պահվում է **argon2id** hash-ով։ Գրանցման ժամանակ ստուգվում է 16+ տարիքի հաստատումը և terms-ի ընդունումը։
- **Apple/Google.** Mobile-ը ստանում է ID token-ը provider-ից → ուղարկում API-ին → API-ն ստուգում է token-ի ստորագրությունը provider-ի public key-երով → գտնում կամ ստեղծում է user-ին (`auth_identities` աղյուսակ)։
- **Tokens.** Access JWT (15 րոպե, ստորագրված `JWT_SECRET`-ով) + refresh token (պատահական, 30 օր, DB-ում պահվում է hash-ը)։ Ամեն refresh-ի ժամանակ հինը չեղարկվում է, նորը տրվում (**rotation**)։ Եթե հին refresh token-ը կրկին օգտագործվի, ամբողջ token family-ն չեղարկվում է (գողացված token-ի պաշտպանություն)։
- **Password reset.** Պատահական token, DB-ում hash, 1 ժամ, մեկանգամյա։
- **Admin.** Նույն auth համակարգը + `role` (editor/admin)։ Admin panel-ը պահում է token-ը httpOnly, secure cookie-ում։

Flow-ը՝ SYSTEM_DIAGRAM.md §4։

## 8. Media storage architecture

- **Bucket-ներ.** `vibe-media-dev`, `vibe-media-staging`, `vibe-media-prod` (private)։ Հանրային հասանելիությունը՝ միայն CDN-ի միջոցով published նկարների համար։
- **Upload (admin).** Admin panel → API-ից խնդրում է presigned URL (ստուգում է role-ը, ֆայլի տեսակը, չափը ≤ 10 MB) → ուղիղ upload R2 → API-ին հաստատում է → API-ն ստեղծում է `media_assets` գրառում։
- **Variants.** Cloudflare Image Resizing (կամ upload-ից հետո `sharp`-ով generated)՝ 400px thumb, 1080px detail, WebP/AVIF։
- **Rights.** Ամեն `media_asset` ունի `source`, `license`, `credit` դաշտեր (պարտադիր publish-ի համար)։
- **User uploads.** MVP-ում չկան (privacy)։

Flow-ը՝ SYSTEM_DIAGRAM.md §6։

## 9. AI architecture (դիզայն հիմա, իրականացում v1.1-ում)

- `ai` module-ը ունի `AiProvider` interface (`generateReelScript`, `recommend`), իսկ `ClaudeProvider`-ը՝ դրա իրականացումն է։ Provider-ը կարելի է փոխել առանց մնացած կոդը փոխելու։
- **Անվտանգություն.** API key-ը միայն backend-ի environment-ում։ Input-ը validate և սահմանափակված է (երկարություն, թեմա), output-ը validate է արվում JSON schema-ով։
- **Ծախսի վերահսկում.** Օրական limit օգտատիրոջ համար (free/premium), `ai_usage` աղյուսակ (tokens, cost), cache նույնանման request-ների համար, ընդհանուր ամսական budget alert։
- **Fallback.** Սխալի կամ timeout-ի դեպքում վերադարձվում են curated սցենարներ նույն թեմայով։
- **Moderation.** System prompt-ը սահմանափակում է թեմաները (առանց բժշկական/վտանգավոր խորհուրդների)։

Flow-ը՝ SYSTEM_DIAGRAM.md §7։

## 10. Notifications (v1.1)

Mobile-ը գրանցում է Expo push token-ը → `POST /v1/me/devices`։ Backend-ը scheduled job-ով (օր. «Daily idea») ուղարկում է Expo Push API-ի միջոցով։ Միայն opt-in, Settings-ում անջատելու հնարավորությամբ։

## 11. Payments (v1.1)

Mobile-ը գնում է RevenueCat SDK-ով (App Store / Google Play billing)։ RevenueCat-ը webhook-ով տեղեկացնում է API-ին → API-ն թարմացնում է `subscriptions` և `entitlements`։ Premium content-ը ստուգվում է **server-side** (`isPremium` content-ի վրա + user entitlement)։

## 12. Admin panel architecture

- Next.js App Router, server-side rendering, auth՝ httpOnly cookie։
- Օգտագործում է նույն API-ի `/v1/admin/*` endpoint-ները (admin-ը database-ին ուղիղ չի դիմում)։
- MVP էջեր. Login, Content list (filters, status), Content editor (pose/reel/outfit ձևեր, image upload, storyboard editor), Categories/Tags, Feedback list։
- Ամեն փոփոխություն գրանցվում է `audit_logs`-ում (ով, երբ, ինչ)։

## 13. Միջավայրեր (development → production)

| | Development | Staging | Production |
| --- | --- | --- | --- |
| Որտեղ | Ծրագրավորողի համակարգիչ (Docker Compose՝ Postgres + MinIO) | Render + Neon branch + R2 staging | Render + Neon main + R2 prod |
| Data | Seed data | Seed + test content | Իրական |
| Mobile | Expo Go / dev client | EAS «preview» build (TestFlight/internal) | EAS «production» build (stores) |
| Deploy | — | Ավտոմատ `main` branch-ից | Manual հաստատմամբ (tag/release) |
| Swagger | ✅ | ✅ (password-ով) | ❌ |

Deploy flow-ը՝ SYSTEM_DIAGRAM.md §8։

## 14. Scalability plan

| Օգտատերեր (MAU) | Ինչ ենք անում |
| --- | --- |
| < 10k | 1 API instance, Neon small, CDN |
| 10k–50k | 2+ API instance, DB read replica կամ մեծ plan, Redis cache (home/feeds) |
| 50k+ | Առանձնացնել AI-ն worker-ով (queue), search-ը՝ Meilisearch/Typesense, AWS-ի դիտարկում |

## 15. Ճարտարապետական որոշումներ (ADR ամփոփում)

| # | Որոշում | Այլընտրանք | Ինչու |
| --- | --- | --- | --- |
| ADR-1 | Modular monolith | Microservices | Պարզ է, էժան, բավարար MVP-ի համար |
| ADR-2 | REST + OpenAPI | GraphQL | Պարզ caching, ավելի պարզ մեկ փոքր թիմի համար |
| ADR-3 | Մեկ `content_items` + type-specific աղյուսակներ | Առանձին աղյուսակ ամեն տեսակի համար | Save/feedback/search մեկ անգամ |
| ADR-4 | Սեփական JWT auth | Clerk/Supabase Auth | Վերահսկում, ծախս, lock-in չկա |
| ADR-5 | Presigned direct upload | Upload API-ի միջով | API-ն չի ծանրաբեռնվում մեծ ֆայլերով |
| ADR-6 | Cursor pagination | Offset | Կայուն infinite scroll |
| ADR-7 | Monorepo + shared types | Առանձին repo-ներ | Մեկ տիպ mobile-ի և API-ի համար |
| ADR-8 | PostgreSQL full-text search (MVP) | Algolia/Meilisearch | Լրացուցիչ service պետք չէ մինչև 50k |

## 16. Բաց հարցեր

1. Admin panel-ը պե՞տք է հասանելի լինի միայն որոշակի IP-ներից (լրացուցիչ պաշտպանություն)։ Առաջարկ՝ ոչ MVP-ում, բայց 2FA admin-ների համար v1.1-ում։
2. Content-ի նկարներ՝ իրական լուսանկարնե՞ր, թե՞ illustration-ներ։ Սա ազդում է image pipeline-ի վրա (illustration-ները կարող են լինել SVG/PNG)։
3. Database-ի region՝ EU (Frankfurt) — առաջարկում եմ, GDPR-ի և Հայաստանին մոտ լինելու համար։
