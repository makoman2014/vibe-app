# VIBE. Անվտանգություն (Փուլ 7)

Այս փաստաթուղթը նկարագրում է, թե ինչպես է API-ն պաշտպանում հաշիվները և տվյալները, և ինչ է ստուգվում թեստերով։

## 1. Մուտք և token-ներ

| Ինչ | Ինչպես | Ինչու |
| --- | --- | --- |
| Գաղտնաբառ | argon2id hash (19 MiB, 2 iteration)։ Գաղտնաբառը ինքնին ոչ մի տեղ չի պահվում և չի log-վում | Նույնիսկ database-ի արտահոսքի դեպքում գաղտնաբառերը չեն բացահայտվում |
| Access token | JWT, HS256, 15 րոպե, issuer/audience ստուգմամբ | Կարճ կյանք. գողացված token-ը արագ անպետք է դառնում |
| Refresh token | 256-bit պատահական տող, DB-ում միայն SHA-256 hash, 30 օր | Database-ից token-ը հնարավոր չէ վերցնել և օգտագործել |
| Rotation | Ամեն refresh-ի ժամանակ հինը չեղարկվում է, նորը տրվում | Եթե հին token-ը կրկին օգտագործվի, ամբողջ «ընտանիքը» չեղարկվում է (գողության հայտնաբերում) |
| Սխալ մուտք | Նույն պատասխանը և մոտավորապես նույն ժամանակը, անկախ email-ի գոյությունից | Հնարավոր չէ պարզել, թե որ email-ն ունի հաշիվ |
| Ամեն request | User-ը կարդացվում է database-ից | Role-ի փոփոխությունը կամ հաշվի ջնջումը գործում է անմիջապես |

**Զուգահեռ refresh.** Եթե երկու request-ը միաժամանակ օգտագործում են նույն refresh token-ը (օր. մի քանի էջ միանգամից), 30 վայրկյանի ընթացքում դա համարվում է «մրցավազք», ոչ թե գողություն. երկրորդը մերժվում է, բայց session-ը չի փակվում։ Ավելի ուշ կրկնակի օգտագործումը չեղարկում է ամբողջ ընտանիքը։

## 2. Secure by default

Բոլոր endpoint-ները պահանջում են մուտք, բացի `@Public()` նշվածներից (health, auth)։ Admin/editor endpoint-ները՝ `@Roles('editor', 'admin')`։ Client-ից եկած `role` դաշտը միշտ անտեսվում կամ մերժվում է։

## 3. Rate limiting (մեկ IP-ի համար)

| Endpoint | Limit |
| --- | --- |
| Բոլորը | 100 / րոպե |
| `POST /auth/login` | 10 / 15 րոպե |
| `POST /auth/register` | 10 / ժամ |
| `POST /auth/password/forgot` | 5 / ժամ |
| `POST /auth/password/reset` | 10 / 15 րոպե |
| `POST /auth/refresh`, `/auth/logout` | 30 / րոպե |

Render-ում `TRUST_PROXY=1`, որպեսզի limit-ը գործի իրական օգտատիրոջ IP-ով, ոչ թե proxy-ի։ Limit-ները պահվում են հիշողության մեջ (մեկ server-ի համար բավարար)։ Մի քանի server-ի դեպքում կտեղափոխվեն Redis։

## 4. Գաղտնաբառի վերականգնում

- Պատասխանը միշտ նույնն է (`202`), գոյություն ունի email-ը, թե ոչ։
- Link-ը գործում է 60 րոպե, մեկ անգամ։ Նոր link-ը անվավեր է դարձնում նախորդները։
- Հաջող reset-ից հետո բոլոր սարքերից դուրս է գալիս։

## 5. Հաշվի ջնջում (App Store-ի պահանջ)

`DELETE /v1/me`. հաշիվը անմիջապես արգելափակվում է, բոլոր սարքերից դուրս է գալիս։ 30 օր հետո օրական job-ը (`start:purge`) ջնջում է այն ամբողջությամբ (cascade)։ Job-ի պլանավորումը՝ Փուլ 9-ում (deployment)։

## 6. Գաղտնիքներ և log-եր

- API-ն չի գործարկվում, եթե env-ը սխալ է, իսկ staging/production-ում՝ եթե օգտագործվում է օրինակի JWT secret-ը կամ email-ները իրականում չեն ուղարկվում։
- Log-երից հեռացվում են. `Authorization`, cookie, `password`, `refreshToken`, reset `token`։ Email-ի բովանդակությունը (reset link) չի log-վում։
- `.env` ֆայլերը Git չեն մտնում։

## 7. Թեստերով ստուգվածը

`apps/api/test/auth.e2e-spec.ts` (իրական PostgreSQL)։ Գրանցում, կրկնվող email, 16+ պահանջ, `role`-ի ներարկման փորձ, սխալ մուտքի միատեսակ պատասխան, rate limit (429), կեղծ/առանց ստորագրության JWT, ժամկետանց token, refresh rotation և գողացված token-ի կրկնակի օգտագործում, logout, reset-ի ամբողջական flow և link-ի կրկնակի օգտագործում, profile, preferences, հաշվի ջնջում և purge։ CI-ում նաև Docker image-ը build է արվում և գործարկվում։

## 8. Admin panel (Փուլ 8b)

- Մուտքը՝ միայն `editor` և `admin` role-ով։ Սովորական user-ի session-ը անմիջապես փակվում է։
- Token-ները պահվում են **httpOnly, SameSite=Strict, Secure** cookie-ներում. JavaScript-ը չի կարող կարդալ դրանք, և browser-ը չի ուղարկում դրանք այլ կայքերից (CSRF պաշտպանություն)։ Browser-ը API-ին ուղղակի չի դիմում. ամեն ինչ գնում է Next.js server-ի միջով։
- Token-ը թարմացվում է middleware-ում ժամկետը լրանալուց 2 րոպե առաջ, բայց երբեք link prefetch-ի ժամանակ (browser-ը կարող է prefetch-ի պատասխանը չպահել)։
- Headers. `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`։
- Role-ի փոփոխությունը գործում է անմիջապես։ Admin-ը չի կարող փոխել իր սեփական role-ը։
- Ամեն գործողություն գրանցվում է `audit_logs`-ում (ով, ինչ, երբ, ինչ փոխվեց)։ IP-ն պահվում է միայն keyed hash-ով։
- **Նկարների իրավունքներ.** ամեն նկար ունի `source` և `license`։ `placeholder` license-ով նկարով content-ը հնարավոր չէ հրապարակել։
- **Upload.** Browser-ը ֆայլը ուղարկում է ուղիղ R2, 5 րոպե գործող presigned URL-ով, որում ստորագրված են ֆայլի տեսակը և չափը։ Թույլատրված է JPEG/PNG/WebP, մինչև 10 MB։ Ֆայլի բանալին ստեղծում է server-ը։ Գրանցելուց առաջ API-ն ստուգում է, որ ֆայլը իրականում կա և համապատասխանում է։

## 9. Phase 12

OWASP ASVS / MASVS ստուգաթերթը, գտնված և շտկված խնդիրները՝ [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md)։ Անձնական տվյալներ և store-ի privacy ձևեր՝ [PRIVACY.md](PRIVACY.md)։

## 10. Դեռ չարված (հաջորդ քայլեր)

- Apple / Google Sign-In (պետք են Apple Developer և Google Cloud հաշիվներ)
- Email-ի հաստատում (MVP-ում պարտադիր չէ)
- Sentry և security monitoring (Փուլ 13)
