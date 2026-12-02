# VIBE — Tech Stack (Phase 3)

**Տարբերակ.** 0.1 · 2026-12-02
Սա Phase 2-ում ընտրված stack-ի վերջնական ցանկն է՝ տարբերակներով և կարգավորումներով։ Ինչու է ընտրված յուրաքանչյուրը՝ [TECH_STACK_EVALUATION.md](TECH_STACK_EVALUATION.md)։

> Տարբերակները (versions) կֆիքսվեն Phase 6-ում՝ այդ պահի վերջին կայուն (stable) տարբերակներով, և կգրանցվեն lockfile-ում։ Ստորև նշվածը նախնական թիրախ է։

## 1. Լեզու և runtime

| Գործիք | Թիրախ տարբերակ | Նշում |
| --- | --- | --- |
| TypeScript | 5.x, `strict: true` | Ամենուր |
| Node.js | 22 LTS | API, admin, tooling |
| pnpm | 9.x | Package manager, workspaces |
| Turborepo | 2.x | Monorepo build/test orchestration |

## 2. Mobile (`apps/mobile`)

| Կարիք | Գրադարան |
| --- | --- |
| Framework | Expo SDK (վերջին stable) + React Native |
| Navigation | Expo Router |
| Server state | TanStack Query (+ persister) |
| Client state | Zustand |
| Local storage | react-native-mmkv |
| Secure storage | expo-secure-store |
| Forms / validation | React Hook Form + Zod (`packages/shared`) |
| Images | expo-image |
| Animations | react-native-reanimated, moti (ընտրովի) |
| Auth providers | expo-apple-authentication, @react-native-google-signin/google-signin |
| i18n | i18next + react-i18next, expo-localization |
| Analytics / errors | posthog-react-native, @sentry/react-native |
| Testing | Jest + React Native Testing Library, Maestro (E2E) |
| Build / release | EAS Build, EAS Submit, EAS Update |

## 3. Backend (`apps/api`)

| Կարիք | Գրադարան |
| --- | --- |
| Framework | NestJS 10/11 |
| ORM | Prisma |
| Validation | Zod (shared schemas) + `nestjs-zod` |
| Auth | @nestjs/jwt, argon2, jose (Apple/Google token verification) |
| Rate limiting | @nestjs/throttler |
| API docs | @nestjs/swagger |
| Logging | nestjs-pino |
| Security headers | helmet |
| Storage | @aws-sdk/client-s3 + s3-request-presigner (R2-ը S3-համատեղելի է) |
| Email | resend |
| Config | @nestjs/config + Zod-ով env validation |
| Errors | @sentry/nestjs |
| Testing | Jest, Supertest, Testcontainers (PostgreSQL) |
| AI (v1.1) | @anthropic-ai/sdk՝ `AiProvider` abstraction-ի ներքո |

## 4. Admin (`apps/admin`)

| Կարիք | Գրադարան |
| --- | --- |
| Framework | Next.js (App Router) |
| UI | Tailwind CSS + shadcn/ui |
| Data | TanStack Query |
| Forms | React Hook Form + Zod |
| Testing | Playwright |

## 5. Shared (`packages/shared`)

- Zod schemas (DTOs) → TypeScript types mobile-ի, API-ի և admin-ի համար։
- Enums (`ContentType`, `UserRole`, `ContentStatus`), error codes։
- `packages/config`՝ ESLint, Prettier, tsconfig base։

## 6. Infrastructure

| Ծառայություն | Provider | Միջավայրեր |
| --- | --- | --- |
| API hosting | Render (Docker) | staging, production |
| Admin hosting | Vercel կամ Render | staging, production |
| PostgreSQL | Neon (EU region) | dev branch, staging branch, main |
| Object storage | Cloudflare R2 | 3 bucket |
| CDN / DNS / TLS | Cloudflare | `api.`, `admin.`, `cdn.` subdomains |
| Email | Resend | 1 domain, verified |
| Errors | Sentry | 3 project (mobile, api, admin) |
| Analytics | PostHog EU | 2 project (staging, prod) |
| CI/CD | GitHub Actions | — |
| Local dev | Docker Compose (Postgres + MinIO + Mailpit) | — |

## 7. Environment variables (անուններ, առանց արժեքների)

Իրական արժեքները **երբեք** չեն պահվում Git-ում։ Պահվում են Render/Vercel/EAS secrets-ում և GitHub Actions secrets-ում։ `.env.example`-ը կստեղծվի Phase 6-ում։

**API**
```
NODE_ENV
PORT
DATABASE_URL
JWT_ACCESS_SECRET
JWT_ACCESS_TTL=15m
REFRESH_TOKEN_TTL_DAYS=30
APPLE_CLIENT_ID
GOOGLE_CLIENT_IDS
R2_ACCOUNT_ID
R2_ACCESS_KEY_ID
R2_SECRET_ACCESS_KEY
R2_BUCKET
CDN_BASE_URL
RESEND_API_KEY
EMAIL_FROM
SENTRY_DSN
CORS_ORIGINS
ANTHROPIC_API_KEY        # v1.1
REVENUECAT_WEBHOOK_SECRET # v1.1
```

**Mobile** (միայն public արժեքներ՝ `EXPO_PUBLIC_` prefix-ով, գաղտնիքներ չկան)
```
EXPO_PUBLIC_API_URL
EXPO_PUBLIC_POSTHOG_KEY
EXPO_PUBLIC_SENTRY_DSN
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
```

**Admin**
```
NEXT_PUBLIC_API_URL
SESSION_COOKIE_SECRET
```

## 8. Account-ներ, որոնք պետք է բացել (Product Owner-ի անունով)

| Account | Երբ է պետք | Ծախս (մոտավոր, չստուգված) |
| --- | --- | --- |
| GitHub | Phase 6 | Անվճար |
| Expo (EAS) | Phase 8 | Free tier |
| Neon | Phase 7 | Free → ~$19/ամիս |
| Render | Phase 13 | ~$7–25/ամիս |
| Cloudflare (R2, DNS) | Phase 7 | ~$0–5/ամիս |
| Domain (օր. vibe-app.xyz) | Phase 13 | ~$10–20/տարի |
| Resend | Phase 7 | Free tier |
| Sentry, PostHog | Phase 8 | Free tier |
| Apple Developer | Phase 14 (TestFlight-ի համար՝ ավելի շուտ) | $99/տարի |
| Google Play Console | Phase 14 | $25 մեկ անգամ |
| Anthropic API | v1.1 | Ըստ օգտագործման |
| RevenueCat | v1.1 | Free մինչև որոշակի եկամուտ |

Account-ների բացման քայլ առ քայլ հրահանգները կտամ այն phase-ում, որտեղ դրանք պետք կգան։
