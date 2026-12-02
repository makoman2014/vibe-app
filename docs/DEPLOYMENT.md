# VIBE — Deployment (Phase 13)

**Տարբերակ.** 0.1 · 2026-12-02 · սպասում է Product Owner-ի հաստատմանը
**Կապված փաստաթղթեր.** [TECH_STACK.md](TECH_STACK.md) §6, [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md) §5, [PRIVACY.md](PRIVACY.md)

> Պարզ բացատրություն. Այս փաստաթուղթը ասում է, թե որտեղ է աշխատելու app-ը ինտերնետում, ինչպես է նոր տարբերակը հասնում server-ին, և ինչ է պետք անել առաջին անգամ։ Կոդը պատրաստ է. մնում է բացել account-ները և լրացնել գաղտնիքները (§3)։ Ոչինչ չի deploy լինում, քանի դեռ դուք չեք միացրել այն։

## 1. Միջավայրեր

| Միջավայր | Ինչի համար | API | Admin | Բազա | App build |
| --- | --- | --- | --- | --- | --- |
| local | Ծրագրավորում | `localhost:3000` | `localhost:3001` | Docker Postgres | Simulator |
| staging | Թեստ թիմի և pilot-ի համար | Render `vibe-api-staging` | Render `vibe-admin-staging` | Neon branch `staging` | EAS `preview` (TestFlight / internal) |
| production | Իրական օգտատերեր | Render `vibe-api` | Render `vibe-admin` | Neon branch `main` | EAS `production` (App Store / Play) |

Ամեն ինչ EU-ում է (Render Frankfurt, Neon EU)՝ GDPR-ի համար։

## 2. Ինչպես է նոր տարբերակը հասնում server-ին

```mermaid
flowchart LR
    PR[Pull request] --> CI{CI: lint, tests, e2e, Docker}
    CI -->|merge main| CImain{CI main-ում}
    CImain -->|կանաչ| STG[Staging deploy ավտոմատ]
    STG --> CHK[Սպասում է, մինչև նոր տարբերակը healthy լինի]
    CHK -->|ձեռքով, Run workflow + հաստատում| PROD[Production deploy]
```

- **Staging.** `main`-ում CI-ը կանաչ է → `.github/workflows/deploy.yml`-ը կանչում է Render-ի deploy hook-երը → API-ն նախ գործարկում է migration-ները (`preDeployCommand`), հետո միայն փոխում տարբերակը → workflow-ը սպասում է, որ `/v1/health`-ը ցույց տա նոր commit-ը։
- **Production.** Միայն ձեռքով. GitHub → Actions → Deploy → Run workflow → `production`։ GitHub environment `production`-ը պահանջում է հաստատում (reviewer)։
- **Admin-ը** նույն ձևով, առանձին Docker image-ով (`apps/admin/Dockerfile`)։
- **Օրական job** `purge-deleted-accounts` (03:30 UTC). ջնջում է 30 օրից հին ջնջված հաշիվները և ժամկետանց token-ները։
- Եթե deploy-ը ձախողվի (health check-ը չի անցնում), Render-ը թողնում է հին տարբերակը աշխատելիս։

Կարգավորումը կոդով է՝ `render.yaml` (Render Blueprint)։

## 3. Առաջին անգամ. ինչ պետք է անի Product Owner-ը

Account-ները բացվում են **ձեր անունով** (կամ ընկերության)։ Գաղտնիքները **երբեք** չեն ուղարկվում chat-ով և չեն գրվում repo-ում. դրանք լրացնում եք անմիջապես Render / GitHub / Expo-ի կայքում։

| # | Account | Ինչի համար | Ծախս (մոտավոր, ստուգել կայքում) |
| --- | --- | --- | --- |
| 1 | **Render** | API, admin, օրական job | Starter ≈ $7/ամիս ամեն service-ի համար։ Staging + production՝ 4 web + 2 cron ≈ $30/ամիս։ Խնայողություն. staging-ը կարելի է պահել միայն pilot-ի ժամանակ |
| 2 | **Neon** | PostgreSQL (EU) | Free plan-ը բավական է MVP-ի համար |
| 3 | **Resend** + ձեր domain | Password reset email-եր | Free plan (≈ 3000 email/ամիս)։ Պետք է domain (≈ $10–15/տարի), եթե չունեք |
| 4 | **Cloudflare** (R2) | Նկարներ և CDN | R2 free tier (≈ 10 GB) |
| 5 | **Expo (EAS)** | App-ի build-եր | Free plan-ը բավական է սկզբում |
| 6 | **Apple Developer** | TestFlight, App Store | $99/տարի (Phase 14) |
| 7 | **Google Play Console** | Play Store | $25 մեկ անգամ (Phase 14) |

Sentry-ն (errors) և PostHog-ը (analytics) v1.1-ում են։

### Քայլեր (մոտ 1 ժամ, ես կօգնեմ ամեն քայլում)

1. **Neon.** Ստեղծել project (region EU), branch-եր `main` և `staging`։ Պատճենել երկու **direct** (ոչ pooled) connection string-ը `sslmode=require`-ով։
2. **Resend.** Ավելացնել domain-ը, DNS record-ները, ստեղծել API key։
3. **Cloudflare R2.** Ստեղծել bucket `vibe-staging` և `vibe-prod`, API token միայն այդ bucket-ների համար, CORS՝ admin domain-ի համար (PUT)։
4. **Render.** New → Blueprint → ընտրել `makoman2014/vibe-app` repo-ն։ Render-ը կարդում է `render.yaml`-ը և հարցնում է `sync: false` արժեքները (DATABASE_URL, RESEND_API_KEY, EMAIL_FROM, R2_*, CDN_BASE_URL, admin-ի API_URL)։ `JWT_ACCESS_SECRET`-ը Render-ը ստեղծում է ինքը։
5. **Render deploy hooks.** Ամեն service-ի Settings → Deploy Hook. պատճենել (6 հատ)։
6. **GitHub.** Settings → Environments.
   - `staging`. secrets `RENDER_HOOK_API`, `RENDER_HOOK_ADMIN`, `RENDER_HOOK_CRON` (staging-ի hook-երը), variable `STAGING_API_URL` (օր.՝ `https://vibe-api-staging.onrender.com`)։
   - `production`. նույն secrets-ը production-ի hook-երով, variable `PRODUCTION_API_URL`, **Required reviewers**՝ ձեզ։
   - Repository variable `DEPLOY_ENABLED` = `true` (մինչ այդ deploy workflow-ը բաց է թողնվում)։
7. **Expo.** `eas login`, `eas init` (`apps/mobile`-ում)։ Եթե Render-ի հասցեները տարբեր են, թարմացնել `eas.json`-ում `EXPO_PUBLIC_API_URL`-ը։
8. **Domain-ներ (ըստ ցանկության).** `api.`, `admin.` Cloudflare DNS-ով → Render custom domain։

## 4. Գաղտնիքներ (ամփոփում)

| Որտեղ | Անուն | Ով է ստեղծում |
| --- | --- | --- |
| Render (API + cron) | `DATABASE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `CDN_BASE_URL` | Դուք, §3 |
| Render (env group) | `JWT_ACCESS_SECRET` | Render (`generateValue`) |
| Render (admin) | `API_URL` | Դուք |
| Render (API) | `PASSWORD_RESET_URL` = admin-ի `https://…/reset-password` էջը (գրված է `render.yaml`-ում, փոխել, եթե admin-ի հասցեն այլ է) | `render.yaml` |
| GitHub environments | `RENDER_HOOK_API`, `RENDER_HOOK_ADMIN`, `RENDER_HOOK_CRON` | Դուք |
| EAS | `EXPO_PUBLIC_API_URL` (գաղտնիք չէ) | `eas.json` |

API-ն **չի միանում**, եթե staging/production-ում բացակայում է պարտադիր արժեք, օգտագործված է repo-ի secret, `CORS_ORIGINS`-ը `*` է (Phase 12), կամ `PASSWORD_RESET_URL`-ը `https://` չէ։ Գաղտնաբառի վերականգնման email-ի link-ը բացում է admin-ի public էջ, որը աշխատում է ցանկացած հեռախոսում և համակարգչում։

## 5. Rollback և migration-ներ

- **Կոդի rollback.** Render → service → Deploys → նախորդ deploy → **Rollback**։ Մի քանի վայրկյան։
- **Migration-ները միայն առաջ են գնում.** Rollback-ը չի հետ բերում բազան, ուստի migration-ները գրում ենք այնպես, որ հին կոդն էլ աշխատի նոր schema-ով (expand → deploy → contract)։ Սյուն ջնջելը միշտ առանձին, ավելի ուշ release-ով։
- **Բազայի վերականգնում.** Neon-ը թույլ է տալիս վերականգնել նախորդ պահի վիճակը (point-in-time restore, free plan-ում կարճ ժամանակահատված)։ Production-ից առաջ՝ մեկ անգամ փորձել վերականգնումը staging-ում։
- **Ամեն production deploy-ից առաջ.** staging-ը նույն commit-ով աշխատում է, [TEST_PLAN.md](TEST_PLAN.md) §5-ի ձեռքով checklist-ը անցած է։

## 6. Monitoring (MVP)

- Render health check. `/v1/health/ready` (API + բազա), `/login` (admin)։ Ձախողման դեպքում Render-ը email է ուղարկում։
- `/v1/health`-ը ցույց է տալիս աշխատող commit-ը։
- Log-երը JSON են (pino), request id-ով, առանց անձնական տվյալների և token-ների։ Render → Logs։
- Sentry (errors) և alert-ներ՝ v1.1, երբ account-ը լինի։

## 7. Ինչ է ստուգված և ինչ՝ ոչ

- ✅ API և admin Docker image-ները build են լինում, աշխատում են non-root-ով, admin-ը ունի CSP/HSTS, admin-ով մուտքը աշխատում է image-ից (local, 2026-12-02)։ CI-ը ստուգում է նույնը ամեն PR-ի համար։
- ✅ `scripts/render-deploy.sh` և `scripts/wait-healthy.sh` ստուգված են local server-ով։
- ⚠️ `render.yaml`-ը, `deploy.yml`-ի deploy մասը և `eas.json`-ը **չեն ստուգվել** իրական Render / Expo account-ով (account-ներ դեռ չկան)։ Առաջին staging deploy-ը կլինի դրանց իրական ստուգումը։
