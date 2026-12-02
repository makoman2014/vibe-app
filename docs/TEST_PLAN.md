# VIBE — Test Plan (Phase 11)

**Տարբերակ.** 0.1 · 2026-12-02 · սպասում է Product Owner-ի հաստատմանը
**Կապված փաստաթղթեր.** [ARCHITECTURE.md](ARCHITECTURE.md), [SECURITY.md](SECURITY.md), [MVP_SCOPE.md](MVP_SCOPE.md)

> Պարզ բացատրություն. Այս փաստաթուղթը նկարագրում է, թե ինչպես ենք ստուգում, որ app-ը ճիշտ է աշխատում․ ինչ է ստուգվում ավտոմատ (ամեն փոփոխության ժամանակ), ինչ է պետք ստուգել ձեռքով իրական հեռախոսի վրա, և ինչ թերություններ ենք գտել։

---

## 1. Թեստերի մակարդակներ

| Մակարդակ | Ինչ է ստուգում | Գործիք | Որտեղ |
| --- | --- | --- | --- |
| Unit | Առանձին ֆունկցիաներ՝ validation (Zod schema-ներ), API client-ի token refresh, cache patching, config plugin-ներ | Jest | `packages/shared`, `apps/api/src/**/*.spec.ts`, `apps/mobile/src/**/*.test.ts`, `apps/mobile/plugins/*.test.js`, `apps/admin` |
| API e2e | Ամբողջ API-ն իրական PostgreSQL-ով՝ auth, content, search, saves, collections, admin, rate limit | Jest + supertest | `apps/api/test/*.e2e-spec.ts` |
| Database | Migration-ները դատարկ բազայի վրա, schema drift, seed-ը երկու անգամ (idempotent) | Prisma CLI | CI job `api-e2e` |
| UI e2e (browser) | Իրական օգտատիրոջ ճանապարհներ mobile app-ում (web build) և admin panel-ում | Playwright | `e2e/*.spec.ts` |
| Native build | iOS prebuild-ը ներառում է iOS 27 / Xcode 27 fix-երը, iOS JS bundle-ը build է լինում | Expo CLI | CI job `checks` |
| Docker | API image-ը build է լինում, migration-ները աշխատում են, container-ը non-root է | Docker | CI job `docker` |
| Ձեռքով | Իրական սարք, accessibility, deep link-եր, offline | iPhone / Android | §5 checklist |

## 2. Ինչ է ծածկված UI e2e-ով

**Mobile app (`e2e/mobile.spec.ts`)**
1. Guest՝ onboarding → Home → pose և reel detail → search (գտնում է, դատարկ վիճակ), առանց JavaScript սխալների։
2. Guest-ը save է անում → պահանջվում է գրանցում → գրանցվելուց հետո վերադառնում է նույն pose-ին, save-ը պահպանվում է, reaction-ը աշխատում է, Saved tab, նոր collection, Profile-ում analytics-ը **անջատված** է default-ով։
3. Սխալ գաղտնաբառ → պարզ սխալի հաղորդագրություն։

**Admin panel (`e2e/admin.spec.ts`)**
1. Սովորական օգտատերը չի կարող մտնել admin։
2. Session cookie-ները `httpOnly` և `SameSite=Strict` են, JavaScript-ը չի տեսնում դրանք։
3. Editor-ի ամբողջ ճանապարհը՝ draft → publish-ը մերժվում է առանց cover-ի → cover → publish (հասանելի է public API-ում) → unpublish (404) → audit log → sign out։

> Նշում. mobile e2e-ն աշխատում է app-ի **web build**-ի վրա (react-native-web)։ Web build-ը միայն թեստերի համար է, օգտատերերին չի տրվում։ Web-ում refresh token-ը պահվում է միայն հիշողության մեջ (ոչ localStorage)։ Native-ին հատուկ բաները (SecureStore, deep link-եր, VoiceOver) ստուգվում են ձեռքով (§5)։

## 3. Ինչպես աշխատեցնել

Պետք է PostgreSQL 16 և `DATABASE_URL` (տես README)։

```bash
pnpm lint && pnpm typecheck && pnpm test          # unit + lint + types
pnpm --filter @vibe/api test:e2e                   # API e2e (պետք է բազա)

# UI e2e
pnpm build
EXPO_PUBLIC_API_URL=http://localhost:3998/v1 pnpm --filter @vibe/mobile export:web
pnpm exec playwright install chromium              # առաջին անգամ
pnpm test:e2e:ui
```

Playwright-ը ինքն է միացնում API-ն (port 3998), app-ի web build-ը (8082) և admin-ը (3001)։ Test օգտատերերը ստեղծվում են `e2e/global-setup.ts`-ում, թեստային տվյալները ջնջվում են `e2e/global-teardown.ts`-ում։ Թեստային գաղտնաբառերը և JWT secret-ը միայն թեստերի համար են, իրական միջավայրում չեն օգտագործվում։

## 4. Coverage (2026-12-02, local run)

| Package | Lines | Մեկնաբանություն |
| --- | --- | --- |
| `@vibe/shared` | 100% | |
| `@vibe/api` (e2e) | 92% lines · 90% statements · 68% branches | 0%՝ `env.ts`, `mail.service.ts` (SMTP), `purge-deleted-accounts.ts` (cron script) |
| `@vibe/admin` (unit) | 85% | Էջերը ծածկված են UI e2e-ով |
| `@vibe/mobile` (unit) | 25% բոլոր ֆայլերից | Unit-ով ծածկված են API client-ը, cache-ը, plugin-ները։ Էկրանները ծածկված են UI e2e-ով, որը coverage չի չափում |

MVP-ի նպատակը՝ business logic (API) ≥ 80% lines։ Կատարված է։

## 5. Ձեռքով checklist (release-ից առաջ, իրական սարքով)

**iOS (iPhone, iOS 27)**
- [ ] App-ը բացվում է առանց crash-ի (UIScene fix), splash → onboarding։
- [ ] Գրանցում, ելք, կրկին մուտք․ app-ը փակել-բացելուց հետո session-ը պահպանվում է։
- [ ] Reset password email-ի link-ը բացում է app-ը ճիշտ էկրանով (app-ը փակ և բաց վիճակում)։
- [ ] VoiceOver՝ բոլոր կոճակներն ունեն անուն, tab-երը կարդացվում են, save/reaction-ի վիճակը հայտարարվում է։
- [ ] Dynamic Type 200%՝ տեքստը չի կտրվում, կոճակները հասանելի են։
- [ ] Offline՝ cache-ված Home-ը երևում է, save-ը ցույց է տալիս սխալ և չի կորցնում վիճակը։
- [ ] Dark mode, landscape (եթե միացված է), փոքր էկրան (iPhone SE)։

**Android (Android 14+)**
- [ ] Նույն կետերը՝ TalkBack-ով, font scale 200%-ով, back կոճակով նավիգացիա։

## 6. CI

`.github/workflows/ci.yml` ամեն PR-ի համար աշխատեցնում է՝ `checks` (lint, typecheck, unit, build, iOS prebuild և bundle), `api-e2e` (migration-ներ, drift, seed, API e2e), `app-e2e` (Playwright), `docker`։

> Ուշադրություն. 2026-12-02 17:03 UTC-ից հետո GitHub Actions-ը նոր run-եր չի սկսում (հավանաբար Actions-ի minutes կամ billing settings)։ Մինչև դա շտկվի, բոլոր ստուգումները աշխատեցվում են ձեռքով և արդյունքները գրվում են PR-ում։

## 7. Phase 11-ում գտնված թերություններ

| # | Թերություն | Կարգավիճակ |
| --- | --- | --- |
| 1 | Analytics-ը միացված էր default-ով (privacy-ի դեմ) | Շտկված՝ PR #7 |
| 2 | Search-ը հաշվի էր առնում շեշտանշանները՝ «cafe»-ն չէր գտնում «café» | Շտկված՝ `unaccent` migration + e2e թեստ |
| 3 | Sign in-ից հետո Home-ը ցույց էր տալիս guest վիճակ | Շտկված (Phase 8c) |
| 4 | Search-ը փնտրում էր միայն ընտրված տեսակում | Շտկված (Phase 8c) |
| 5 | Web build-ում tab-երի պիտակները մի փոքր կտրվում են | Միայն web (թեստային build), native-ում չկա։ Չի շտկվում |

## 8. Հայտնի բացեր

- Native-ին հատուկ բաները (SecureStore, deep link-եր, push) ավտոմատ չեն ստուգվում․ անհրաժեշտ է Detox/Maestro (v1.1-ի թեկնածու) կամ §5 ձեռքով checklist-ը։
- Email-ի իրական ուղարկում (SMTP) թեստերում չկա․ թեստերը օգտագործում են `MAIL_TRANSPORT=log`։
- Load testing չկա․ կավելացվի Phase 13-ում (staging)։
