# VIBE — Security checklist (Phase 12)

**Տարբերակ.** 0.1 · 2026-12-02 · սպասում է Product Owner-ի հաստատմանը
**Կապված փաստաթղթեր.** [SECURITY.md](SECURITY.md) (ինչպես է աշխատում), [PRIVACY.md](PRIVACY.md), [TEST_PLAN.md](TEST_PLAN.md)

> Պարզ բացատրություն. Սա ստուգաթերթ է՝ հիմնված OWASP-ի երկու ստանդարտի վրա. ASVS (server և web) և MASVS (mobile app)։ Ամեն տող ասում է՝ ինչ է պահանջվում, արվա՞ծ է, և ինչով է ստուգված։ ✅ արված և թեստով ստուգված, 🟡 մասամբ կամ ընդունված ռիսկ, ⏳ կարվի Phase 13-ում (deploy)։

## 1. Phase 12-ում գտնված և շտկված խնդիրներ

| # | Խնդիր | Ռիսկ | Շտկում | Թեստ |
| --- | --- | --- | --- | --- |
| 1 | Մեկ հաշվի գաղտնաբառը կարելի էր գուշակել տարբեր IP-ներից (սահմանափակումը միայն IP-ով էր) | Բարձր | 15 րոպեում 10 սխալից հետո հաշիվը 15 րոպե չի ընդունում մուտք (նույնիսկ ճիշտ գաղտնաբառով)։ Password reset-ը աշխատում է | `auth.e2e` «per-account lock», `login-attempts.service.spec` |
| 2 | Production-ում կարելի էր գործարկել repo-ում գրված CI/e2e secret-ով, `NODE_ENV=development`-ով կամ `CORS_ORIGINS=*`-ով | Բարձր | Staging/production-ում API-ն չի միանում այդ դեպքերում և ասում է պատճառը | `env.spec` |
| 3 | «Մոռացել եմ գաղտնաբառը»-ի պատասխանը ավելի դանդաղ էր գոյություն ունեցող email-ի համար (սպասում էր email-ի ուղարկմանը) | Միջին | Email-ը ուղարկվում է առանց պատասխանը սպասեցնելու | `auth.e2e` (նույն պատասխան) |
| 4 | Admin panel-ը չուներ Content Security Policy և HSTS | Միջին | CSP (`frame-ancestors 'none'`, `object-src 'none'`, միայն իր domain-ը և R2 upload-ը), HSTS production-ում | Playwright `admin.spec` (header + 0 violation) |
| 5 | Release app-ը կարող էր build լինել `http://` API հասցեով | Միջին | Release build-ում API հասցեն պետք է `https://` լինի (բացի localhost-ից թեստերի համար) | `config.test` |
| 6 | Օգտատիրոջ saves/collections-ը պահվում էին հեռախոսում չգաղտնագրված cache-ում | Ցածր | Հեռախոսում պահվում է միայն public content-ը։ Ելքի ժամանակ cache-ը ջնջվում է նաև սկավառակից | `query-client.test` |
| 7 | Ժամկետանց token-ները մնում էին բազայում անվերջ | Ցածր | Օրական job-ը ջնջում է դրանք | `auth.e2e` «purges sign-in tokens» |
| 8 | Analytics-ը միացված էր default-ով (PR #7)։ Հին հաշիվներում մնացել էր `true` | Privacy | Migration-ը բոլորին դնում է «անջատված» | migration `20261202200000` |
| 9 | Dependency-ներում 78 հայտնի խոցելիություն (43 high) | Բարձր | NestJS 11.2, Zod 4, Nodemailer 10, Prisma 6.19.3, postcss override։ Մնացել է 28՝ միայն build գործիքներում (տես §4) | `pnpm audit` |

## 2. Server և admin (OWASP ASVS 4.0, L1 + L2-ի կարևոր կետերը)

| Բաժին | Պահանջ | Կարգավիճակ |
| --- | --- | --- |
| V2 Authentication | Գաղտնաբառ ≥ 8, ≤ 128 նիշ, argon2id (OWASP պարամետրեր) | ✅ |
| | Նույն պատասխանը և ժամանակը գոյություն ունեցող / չունեցող email-ի համար (login, forgot) | ✅ |
| | Brute force-ի դեմ՝ IP-ով և հաշվով սահմանափակում | ✅ |
| | Reset link-ը մեկանգամյա է, 60 րոպե, միայն վերջինն է աշխատում, reset-ից հետո բոլոր սարքերը դուրս են գալիս | ✅ |
| | Գրանցումը ցույց է տալիս, որ email-ը զբաղված է (409) | 🟡 ընդունված. սովորական app-երի համար UX-ը ավելի կարևոր է, սահմանափակված է rate limit-ով |
| | Կոտրված գաղտնաբառերի ստուգում (Have I Been Pwned) | 🟡 v1.1 |
| V3 Session | Access token 15 րոպե, միայն հիշողության մեջ։ Refresh token-ը rotation-ով, reuse-ի դեպքում ամբողջ family-ն փակվում է | ✅ |
| | Admin cookie-ները `httpOnly`, `SameSite=Strict`, production-ում `Secure` | ✅ |
| | Ելքը փակում է refresh token-ը server-ում | ✅ |
| V4 Access control | Default-ով ամեն route պահանջում է մուտք (`@Public()` միայն բացահայտ) | ✅ |
| | Ուրիշի collection-ը չի երևում և չի փոխվում (404, առանց տվյալների արտահոսքի) | ✅ |
| | Role-ը չի կարող փոխվել client-ից, admin-ը չի փոխում իր role-ը | ✅ |
| V5 Validation | Ամեն մուտք ստուգվում է Zod schema-ով (նույնը mobile, admin, API) | ✅ |
| | SQL injection. Prisma + parameterized raw query (search) | ✅ |
| V7 Errors, logging | Սխալները չեն ցույց տալիս stack trace։ Log-երում չկան գաղտնաբառեր, token-ներ, email-ի բովանդակություն | ✅ |
| | Audit log admin գործողությունների համար, IP-ն hash-ով | ✅ |
| V8 Data protection | Միայն hash-եր token-ների համար, ոչ մի raw token բազայում | ✅ |
| | Անձնական տվյալների export և ջնջում | ✅ |
| V9 Communication | TLS ամենուր, HSTS | ⏳ Cloudflare / Render-ում (Phase 13) |
| V12 Files | Upload-ը ուղիղ R2, presigned URL 5 րոպե, տեսակ և չափ ստորագրված | ✅ |
| V12 Files (v2 նկարներ) | Գաղտնի bucket, ստորագրված GET 1 ժամ, սերվերում JPEG-ի ստուգում (magic bytes, structure) և EXIF/GPS-ի ջնջում, owner check (ուրիշինը՝ 404), local driver-ում bucket-ը ստորագրության մաս է, public route-ը չի կարդում private թղթապանակը | ✅ e2e `photos`, `photos-local` |
| V14 Config | Helmet headers API-ում, CSP/HSTS admin-ում | ✅ |
| | Secrets-ը միայն environment-ում, repo-ի secret-ները արգելված են deploy-ում | ✅ |
| | Swagger-ը production-ում անջատված է | ✅ (staging-ում միացված է) |
| | Docker container-ը non-root | ✅ |

## 3. Mobile app (OWASP MASVS 2.0)

| Բաժին | Պահանջ | Կարգավիճակ |
| --- | --- | --- |
| STORAGE | Refresh token-ը Keychain/Keystore-ում (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`), access token-ը միայն հիշողության մեջ | ✅ |
| | Անձնական ցուցակները չեն գրվում չգաղտնագրված storage-ում | ✅ |
| | Ելքի և ջնջման ժամանակ ամեն ինչ ջնջվում է | ✅ |
| CRYPTO | App-ը ինքը չի գաղտնագրում, օգտագործում է OS-ի Keychain-ը | ✅ |
| AUTH | Session-ը կառավարում է server-ը, 401-ի դեպքում մեկ refresh և retry | ✅ |
| NETWORK | Release build-ը միայն HTTPS | ✅ |
| | Certificate pinning | 🟡 չի արվում. Cloudflare-ը փոխում է certificate-ները, pinning-ը կարող է app-ը կոտրել։ OWASP-ը այն պարտադիր չի համարում L1-ի համար |
| PLATFORM | Deep link-երը (`vibe://reset-password`) միայն բացում են էկրան, token-ը ստուգում է server-ը | ✅ |
| CODE | Bundle-ում չկան secret-ներ (միայն `EXPO_PUBLIC_API_URL`) | ✅ |
| | Dependency-ների ստուգում | ✅ `pnpm audit` |
| RESILIENCE | Jailbreak/root detection, obfuscation | 🟡 MVP-ի համար պետք չէ (app-ում չկան վճարումներ կամ զգայուն տվյալներ) |
| PRIVACY | Analytics միայն համաձայնությամբ, տվյալների export, հաշվի ջնջում app-ի ներսից | ✅ |

## 4. Մնացած dependency խոցելիություններ (ընդունված ռիսկ)

`pnpm audit --prod`. 28 (21 high, 7 moderate)։ Բոլորը **build կամ developer գործիքներում** են, ոչ server-ում և ոչ app-ի ներսում, բացի մեկից.

| Package | Որտեղ | Ինչու ռիսկը փոքր է | Ինչ անել |
| --- | --- | --- | --- |
| `tar`, `glob`, `minimatch` | Expo CLI | Աշխատում են միայն ծրագրավորողի համակարգչում / CI-ում, վստահելի archive-ների հետ | Կթարմացվի Expo SDK 55-ի հետ |
| `image-size` | Metro bundler | Միայն build-ի ժամանակ, մեր նկարների հետ | Expo SDK 55 |
| `effect`, `deepmerge-ts` | Prisma CLI config | Միայն migration-ների ժամանակ | Prisma 7-ի հետ |
| `decode-uri-component` | expo-router (app-ում) | Վատ link-ը կարող է դանդաղեցնել միայն այն բացող օգտատիրոջ app-ը, տվյալների ռիսկ չկա | Patched տարբերակը ESM-only է և կոտրում է router-ը։ Կթարմացվի expo-router-ի հետ |

CI-ը կանգնում է **critical** խոցելիության դեպքում (`pnpm audit --prod --audit-level=critical`)։ High-ները ստուգվում են ձեռքով ամեն փուլում. նոր **server** խոցելիությունը պետք է շտկվի մինչև release։

## 5. Phase 13-ում (deploy) անելիք

- TLS և HSTS API-ի և CDN-ի համար (Cloudflare), `TRUST_PROXY=1` Render-ում։
- Secrets-ը միայն Render / Vercel / EAS / GitHub secrets-ում, `openssl rand -base64 48`։
- Sentry (errors) և alert-ներ 5xx-ի, 429-ի աճի համար։
- Օրական job՝ `purge-deleted-accounts` (հաշիվներ և ժամկետանց token-ներ)։
- Բազայի backup և վերականգնման փորձ։
