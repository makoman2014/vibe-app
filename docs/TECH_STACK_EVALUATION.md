# VIBE — Technology Stack Evaluation (Phase 2)

**Տարբերակ.** 0.1 · 2026-12-02 · սպասում է Product Owner-ի հաստատմանը

> Գների մասին. նշված գները մոտավոր են՝ իմ գիտելիքների հիման վրա, և **ստուգված չեն** այսօրվա կայքերում։ Մինչև account-ներ բացելը կստուգեմ յուրաքանչյուրը։

Գնահատման չափանիշներ (1–5, 5 = լավագույն). **Cost, Scalability, Security, Maintenance, Performance, Complexity (5 = պարզ), Flexibility**։

---

## 1. Mobile

| Տարբերակ | Cost | Scale | Security | Maint. | Perf. | Simple | Flex. | Ընդհանուր |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Expo + React Native + TypeScript** | 5 | 4 | 4 | 5 | 4 | 5 | 4 | **31** |
| Bare React Native (առանց Expo) | 5 | 4 | 4 | 3 | 4 | 3 | 5 | 28 |
| Flutter (Dart) | 5 | 4 | 4 | 4 | 5 | 4 | 4 | 30 |
| Native (Swift + Kotlin) | 2 | 5 | 5 | 2 | 5 | 2 | 5 | 26 |

**Առաջարկ. Expo (React Native) + TypeScript.**
- Մեկ codebase iOS-ի և Android-ի համար։
- **EAS Build** — iOS build-եր առանց Mac-ի, **EAS Update** — արագ bug fix-եր առանց store review-ի (JS փոփոխությունների համար)։
- Նույն լեզուն (TypeScript), ինչ backend-ը և admin-ը → ավելի հեշտ է գտնել և պահել ծրագրավորող։
- Flutter-ը նույնքան լավ է performance-ով, բայց Dart-ը backend-ի հետ կոդ կիսել չի թույլ տալիս։
- Հիմնական գրադարաններ. Expo Router (navigation), TanStack Query (server state), Zustand (local state), React Hook Form + Zod (forms), expo-image (նկարների cache), Reanimated (animations), expo-secure-store (tokens)։
- **Ծախս.** EAS-ի free tier-ը սովորաբար բավական է MVP-ի համար (~$0–19/ամիս)։

## 2. Backend

| Տարբերակ | Cost | Scale | Security | Maint. | Perf. | Simple | Flex. | Ընդհանուր |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **NestJS (Node.js, TS)** | 5 | 4 | 5 | 5 | 4 | 3 | 5 | **31** |
| Supabase (BaaS) | 4 | 4 | 4 | 4 | 4 | 5 | 3 | 28 |
| Express/Fastify (առանց framework) | 5 | 4 | 3 | 3 | 5 | 4 | 5 | 29 |
| Firebase | 3 | 5 | 4 | 4 | 4 | 5 | 2 | 27 |

**Առաջարկ. NestJS.**
- Master Prompt-ը պահանջում է RBAC, validation, Swagger, rate limiting, transactions, unit/integration tests։ NestJS-ը սա տալիս է պատրաստի կառուցվածքով (modules, guards, pipes, interceptors)։
- Supabase-ը ավելի արագ սկիզբ է տալիս, բայց business logic-ը ցրվում է database policies-ի և edge functions-ի մեջ, իսկ AI/subscription logic-ի համար ամեն դեպքում backend պետք կլինի։
- Firebase-ը NoSQL է, իսկ մեր տվյալները (users, saves, collections, tags) relational են։
- Գրադարաններ. class-validator/Zod, @nestjs/swagger, @nestjs/throttler, Passport + JWT, argon2, Pino (logging), Jest + Supertest։

## 3. Database և ORM

| Տարբերակ | Մեկնաբանություն |
| --- | --- |
| **PostgreSQL** | Relational, հուսալի, full-text search (pg_trgm), JSONB storyboard-ների համար |
| MySQL | Նույնպես լավ, բայց PostgreSQL-ն ավելի հարուստ է search-ի և JSON-ի համար |
| MongoDB | Relations-ի (saves, collections, tags) համար ավելի թույլ |

| ORM | Մեկնաբանություն |
| --- | --- |
| **Prisma** | Type-safe, պարզ migrations, լավ docs |
| Drizzle | Ավելի թեթև և արագ, բայց ավելի նոր ecosystem |
| TypeORM | NestJS-ի հետ ավանդական, բայց ավելի շատ runtime սխալներ |

**Առաջարկ. PostgreSQL + Prisma.**

**Hosting.** Managed PostgreSQL — **Neon** (serverless, branching staging-ի համար, free tier) կամ Supabase Postgres (միայն որպես database)։ Ծախս՝ ~$0–25/ամիս MVP-ում։ Backup-ը և point-in-time recovery-ն ներառված են վճարովի պլաններում։

## 4. Media storage

| Տարբերակ | Cost | Մեկնաբանություն |
| --- | --- | --- |
| **Cloudflare R2 + Cloudflare CDN/Images** | Ցածր, egress-ը անվճար | S3-համատեղելի API, արագ CDN |
| AWS S3 + CloudFront | Միջին, egress-ը վճարովի | Ամենատարածվածը |
| Cloudinary | Բարձր scale-ի դեպքում | Շատ հարմար transformations, բայց թանկանում է |

**Առաջարկ. Cloudflare R2.** Մեր app-ը նկարներով հարուստ է, և egress-ի (ներբեռնման) վճար չունենալը մեծ խնայողություն է։ Upload-ը՝ presigned URL-ով (admin-ից ուղիղ storage)։ Ծախս՝ ~$0–5/ամիս MVP-ում։

## 5. Authentication

| Տարբերակ | Cost | Մեկնաբանություն |
| --- | --- | --- |
| **Սեփական (NestJS + JWT + Apple/Google token verification)** | $0 | Լիարժեք վերահսկում, vendor lock-in չկա, ավելի շատ աշխատանք |
| Clerk | Free մինչև որոշ MAU, հետո վճարովի | Արագ, բայց թանկանում է scale-ի հետ |
| Supabase Auth / Firebase Auth | Ցածր | Կապում է մեզ իրենց platform-ին |

**Առաջարկ. սեփական auth module NestJS-ում.** Access token (15 րոպե) + refresh token (30 օր, rotation, hashed DB-ում), argon2 password hashing, Apple/Google ID token-ների server-side ստուգում, password reset email-ով։ Email-ների համար՝ **Resend** կամ **Postmark** (~$0–15/ամիս)։

## 6. API hosting

| Տարբերակ | Cost | Մեկնաբանություն |
| --- | --- | --- |
| **Render** կամ **Railway** | ~$7–25/ամիս | Docker, պարզ staging/prod, auto deploy GitHub-ից |
| Fly.io | ~$5–20/ամիս | Լավ, մի փոքր ավելի բարդ |
| AWS ECS/Fargate | ~$30+/ամիս | Ամենաճկունը, բայց բարդ MVP-ի համար |

**Առաջարկ. Render** (Docker image, առանձին staging և production services)։ Docker-ի շնորհիվ ապագայում հեշտ է տեղափոխվել AWS։

## 7. Admin panel

**Առաջարկ. Next.js (React + TypeScript)** — նույն լեզուն, կարող է կիսել API types-ը, deploy՝ Vercel կամ Render (~$0–20/ամիս)։ Այլընտրանք՝ Retool/AdminJS — ավելի արագ, բայց ավելի քիչ վերահսկում և վճարովի seats։

## 8. Notifications (v1.1)

**Առաջարկ. Expo Push Notifications** — անվճար, մեկ API iOS-ի (APNs) և Android-ի (FCM) համար։ Transactional email-ներ՝ Resend։

## 9. Analytics, errors, monitoring

| Կարիք | Առաջարկ | Ծախս |
| --- | --- | --- |
| Product analytics | **PostHog** (EU cloud՝ GDPR-ի համար) | Free tier-ը մեծ է |
| Crash/error tracking | **Sentry** (mobile + backend) | Free/~$26/ամիս |
| Uptime | Better Stack կամ UptimeRobot | Free |
| Logs | Render logs + Pino | Ներառված |

## 10. Payments և subscriptions (v1.1)

**Առաջարկ. RevenueCat** + Apple In-App Purchase + Google Play Billing։ Mobile app-ներում digital subscription-ը պետք է անցնի App Store/Play billing-ով (Stripe-ը այստեղ չի թույլատրվում digital content-ի համար)։ RevenueCat-ը անվճար է մինչև որոշակի ամսական եկամուտ, հետո՝ տոկոս։ Store-ների commission՝ 15–30%։

## 11. AI (v1.1)

| Provider | Ուժեղ կողմ | Մեկնաբանություն |
| --- | --- | --- |
| **Anthropic Claude** | Որակյալ ստեղծագործական տեքստ, structured JSON output | Փոքր model-ը (Haiku) էժան է սցենարների համար |
| OpenAI | Լայն ecosystem, image models | Համեմատելի |
| Google Gemini | Ցածր գին, multimodal | Համեմատելի |

**Առաջարկ. Claude API, միայն backend-ից**, provider-ի abstraction-ով (`AiProvider` interface), որպեսզի հնարավոր լինի փոխել։ Օրական limit օգտատիրոջ համար, usage tracking DB-ում, caching, curated fallback։ Իրական ծախսը կհաշվարկենք Phase 9-ում՝ այդ պահի գներով։

## 12. Dev tooling

- **Monorepo.** pnpm workspaces + Turborepo (`apps/mobile`, `apps/api`, `apps/admin`, `packages/shared`)։
- **Code quality.** ESLint, Prettier, TypeScript strict, Husky + lint-staged։
- **CI/CD.** GitHub Actions (lint, typecheck, tests, build)։
- **Testing.** Jest + Supertest (API), Testcontainers PostgreSQL (integration), React Native Testing Library, Maestro (mobile E2E), Playwright (admin)։

---

## Վերջնական առաջարկվող stack

| Շերտ | Ընտրություն |
| --- | --- |
| Mobile | Expo + React Native + TypeScript |
| Backend | NestJS (Node.js 22 LTS) |
| Database | PostgreSQL 16 + Prisma (Neon) |
| Storage | Cloudflare R2 + CDN |
| Auth | Սեփական JWT + Apple/Google Sign-In |
| Email | Resend |
| API hosting | Render (Docker) |
| Admin | Next.js |
| Analytics / errors | PostHog (EU) / Sentry |
| Push (v1.1) | Expo Notifications |
| Subscriptions (v1.1) | RevenueCat |
| AI (v1.1) | Claude API (server-side, abstraction-ով) |
| Repo / CI | GitHub monorepo (pnpm + Turborepo) / GitHub Actions |

## Մոտավոր ամսական ծախս (չստուգված գներ)

| Փուլ | Ամսական |
| --- | --- |
| Development (free tiers) | ~$0–20 |
| MVP pilot (մինչև ~1,000 օգտատեր) | ~$30–80 |
| Մինչև ~10,000 MAU | ~$100–250 + AI ծախս |
| Միանվագ | Apple Developer $99/տարի, Google Play $25 մեկ անգամ, domain ~$15/տարի |

## Ինչու ոչ «ամեն ինչ Supabase-ով»

Supabase-ը ավելի արագ MVP կտար (auth, DB, storage մեկ տեղում)։ Ես այն չեմ առաջարկում հիմնական backend, քանի որ (1) Master Prompt-ը պահանջում է հստակ RBAC, Swagger, testing և admin audit, որոնք ավելի մաքուր են NestJS-ում, (2) AI և subscription logic-ի համար ամեն դեպքում backend պետք է, (3) vendor lock-in-ը ավելի փոքր է։ Եթե Ձեզ համար ամենակարևորը արագությունն է և բյուջեն շատ սահմանափակ է, Supabase-ը լավ այլընտրանք է։ Այս ընտրությունը Ձերն է։

## Հաստատման կարիք ունեցող որոշումներ

1. Expo + React Native (թե՞ Flutter)։
2. NestJS + PostgreSQL + Prisma (թե՞ Supabase)։
3. Cloudflare R2, Render, Neon որպես provider-ներ։
4. Monorepo GitHub-ում (repo-ն կստեղծեմ Phase 6-ում՝ Ձեր account-ում, private)։
