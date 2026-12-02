# VIBE — Privacy (Phase 12)

**Տարբերակ.** 0.2 · 2026-12-02 · v2-ում ավելացավ «Իմ նկարները» (§7) · սպասում է Product Owner-ի հաստատմանը
**Կապված փաստաթղթեր.** [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md), [DATABASE.md](DATABASE.md), [PRD.md](PRD.md)

> Պարզ բացատրություն. Այս փաստաթուղթը թվարկում է, թե ինչ անձնական տվյալներ է հավաքում VIBE-ը, ինչու, որքան ժամանակ է պահում, ում հետ է կիսում, և ինչ իրավունքներ ունի օգտատերը։ Այն հիմք է Privacy Policy-ի (իրավաբանը պետք է ստուգի) և App Store / Google Play-ի privacy ձևերի համար։
>
> ⚠️ Սա իրավաբանական խորհուրդ չէ։ Privacy Policy-ը և Terms-ը պետք է ստուգի իրավաբան (roadmap-ում՝ շաբաթ 8–10)։

## 1. Ինչ տվյալներ ենք պահում

| Տվյալ | Երբ | Ինչու (GDPR հիմք) | Որքան ժամանակ |
| --- | --- | --- | --- |
| Email | Գրանցում | Հաշիվ, մուտք, password reset (պայմանագիր, art. 6(1)(b)) | Մինչև հաշվի ջնջում + 30 օր |
| Գաղտնաբառ | Գրանցում | Մուտք. պահվում է **միայն argon2id hash**, ոչ գաղտնաբառը | Նույնը |
| Անուն (ըստ ցանկության) | Profile | Ցուցադրում app-ում | Նույնը |
| 16+ տարիքի և Terms-ի ընդունման ժամանակ | Գրանցում | Օրինական պահանջ, ապացույց | Նույնը |
| Հետաքրքրություններ, նպատակ | Onboarding | Անհատականացված Home (պայմանագիր) | Նույնը |
| Saves, collections, reactions | Օգտագործում | App-ի հիմնական ֆունկցիա | Նույնը |
| Feedback (տեքստ, app version, platform) | Երբ օգտատերը ուղարկում է | App-ի բարելավում (օրինական շահ, art. 6(1)(f)) | Հաշվի ջնջումից հետո մնում է **առանց** օգտատիրոջ կապի |
| Մուտքի session-ներ (device user agent, ժամանակ) | Մուտք | Անվտանգություն, ելք բոլոր սարքերից | Token-ի ժամկետից հետո 1 օր |
| Password reset token (hash) | «Մոռացել եմ» | Գաղտնաբառի վերականգնում | Ժամկետից հետո 1 օր |
| Admin գործողությունների audit log, IP-ն **keyed hash**-ով | Միայն admin/editor | Անվտանգություն, հաշվետվողականություն | Admin հաշվի հետ |
| **Օգտատիրոջ նկարներ (v2)** | Երբ օգտատերը ինքը ավելացնում է «Իմ նկարները»-ում | App-ի ֆունկցիա, պայմանագիր (art. 6(1)(b)), կանոնների համաձայնությամբ | Մինչև օգտատերը ջնջի, կամ հաշվի ջնջում + 30 օր։ Չհաստատված upload-ները՝ 1 օր |
| Analytics | **Միայն եթե օգտատերը միացնի** Profile-ում | Համաձայնություն (art. 6(1)(a)) | Default՝ **անջատված**։ SDK-ն դեռ միացված չէ (v1.1) |

**Չենք հավաքում.** տեղադրություն (նկարների GPS-ը ջնջվում է, տե՛ս §7), կոնտակտներ, գովազդային ID (IDFA/AAID), tracking այլ app-երում, վճարային տվյալներ։

**Հեռախոսում.** refresh token-ը Keychain/Keystore-ում։ Public content-ի cache-ը (ideas) AsyncStorage-ում 24 ժամ։ Անձնական ցուցակները չեն գրվում սարքում։ Ելքի ժամանակ ամեն ինչ ջնջվում է։

## 2. Ում հետ ենք կիսում (processors)

| Ծառայություն | Ինչ | Տարածաշրջան | Պետք է |
| --- | --- | --- | --- |
| Neon (PostgreSQL) | Բոլոր տվյալները | EU | DPA ստորագրել |
| Render | API server (տվյալները անցնում են) | EU region ընտրել | DPA |
| Cloudflare (R2, CDN) | Content-ի նկարներ (public bucket + CDN) և օգտատիրոջ նկարներ (**առանձին գաղտնի bucket, առանց CDN**) | Global (R2 location hint՝ EU) | DPA |
| Resend | Email հասցե և reset email-ի բովանդակություն | EU/US | DPA, SCC |
| Sentry, PostHog | Errors, analytics (v1.1, analytics-ը միայն համաձայնությամբ) | EU | DPA |

Տվյալները **չենք վաճառում** և չենք կիսում գովազդի համար։

## 3. Օգտատիրոջ իրավունքներ (GDPR) և ինչպես են իրականացված

| Իրավունք | Ինչպես | Կարգավիճակ |
| --- | --- | --- |
| Տեսնել և ստանալ իր տվյալները (art. 15, 20) | Profile → **Download my data** (`GET /v1/me/export`, JSON)։ Ներառում է ամեն ինչ §1-ից, բացի hash-երից։ Նկարները՝ ներբեռնման հղումներով (24 ժամ) | ✅ Phase 12, նկարները՝ v2 |
| Ուղղել (art. 16) | Profile, Preferences | ✅ |
| Ջնջել (art. 17) | Profile → Delete account։ Մուտքը փակվում է անմիջապես, տվյալները ջնջվում են 30 օրից (cascade), նկարների ֆայլերը storage-ից՝ նույն job-ում։ Առանձին նկարը՝ My photos → Delete, ֆայլը ջնջվում է **անմիջապես** | ✅ |
| Հետ կանչել համաձայնությունը | Analytics-ի switch-ը Profile-ում | ✅ |
| Բողոք | Email privacy@… (Privacy Policy-ում) | ⏳ email-ը պետք է ստեղծել |

## 4. App Store — App Privacy («nutrition label»)

Ըստ ներկայիս կոդի (առանց analytics SDK-ի).

| Apple category | Data type | Linked to user | Tracking | Purpose |
| --- | --- | --- | --- | --- |
| Contact Info | Email Address | Yes | No | App Functionality |
| Contact Info | Name (optional) | Yes | No | App Functionality |
| User Content | Other User Content (saves, collections, feedback) | Yes | No | App Functionality, Product Personalization |
| User Content | Photos or Videos (My photos, v2) | Yes | No | App Functionality |
| Identifiers | User ID | Yes | No | App Functionality |

- **Data Used to Track You.** None։
- PostHog/Sentry-ը ավելացնելիս պետք է ավելացնել «Usage Data» և «Diagnostics»։
- App-ը ունի հաշվի ջնջում app-ի ներսից (Apple-ի պահանջ 5.1.1(v)) ✅։

## 5. Google Play — Data safety

| Data type | Collected | Shared | Optional | Purpose |
| --- | --- | --- | --- | --- |
| Email address | Yes | No | No | Account management, App functionality |
| Name | Yes | No | Yes | App functionality |
| Other in-app content | Yes | No | Yes | App functionality, Personalization |
| Photos (v2) | Yes | No | Yes | App functionality |
| User IDs | Yes | No | No | Account management |

- Data is encrypted in transit: **Yes** (HTTPS only release builds)։
- Users can request deletion: **Yes**, app-ի ներսից։ Google-ը պահանջում է նաև **web link** ջնջման համար (⏳ Phase 14, պարզ էջ admin domain-ում)։

## 6. Բաց հարցեր (որոշում է Product Owner-ը)

1. Privacy Policy և Terms՝ իրավաբանի հետ (roadmap շաբաթ 8–10)։
2. Privacy contact email (օր.՝ privacy@ ձեր domain-ում)։
3. Վերահաստատել. 16+ տարիք (GDPR art. 8, Հայաստանում և EU-ում կարող է տարբերվել)։
4. DPA-ներ processor-ների հետ՝ հաշիվները ստեղծելիս (Phase 13)։
5. **v2 նկարներ.** հաստատել «Իմ նկարները»-ի կանոնների տեքստը (§7) իրավաբանի հետ, և որոշել, արդյոք նկարները երբևէ կիսվելու են ուրիշների հետ (այդ դեպքում պետք է moderation, report և CSAM scanning՝ **մինչ** կիսելը)։

## 7. Օգտատիրոջ նկարներ (v2)

> Պարզ բացատրություն. օգտատերը կարող է ավելացնել իր նկարները (տեսախցիկով կամ գալերեայից), օրինակ՝ pose-եր և outfit-ներ փորձելու համար, և ընտրել մեկը որպես profile նկար։ Նկարները **գաղտնի են**. տեսնում է միայն ինքը։

| Ինչ | Ինչպես |
| --- | --- |
| Ով է տեսնում | Միայն տերը։ Ուրիշ օգտատերը ստանում է 404 (նույնիսկ չի իմանում, որ նկարը կա)։ Admin-ները **չեն կարող** դիտել կամ ցուցակել նկարները |
| Պահպանում | Cloudflare R2-ի **առանձին գաղտնի** bucket, առանց public domain/CDN։ Հղումները ստորագրված են և գործում են 1 ժամ (export-ում՝ 24 ժամ)։ Ֆայլի անունը պատահական UUID է, առանց user id-ի |
| GPS և EXIF | Ջնջվում է **երկու անգամ**. հեռախոսում (JPEG-ի վերակոդավորում) և սերվերում (EXIF, XMP, IPTC, comment segment-ները հանվում են, նախքան նկարը կերևա) |
| Սահմանափակումներ | Միայն JPEG, ≤ 5 MB, ամենաերկար կողմը ≤ 2048 px, ≤ 200 նկար հաշվի վրա, ≤ 30 upload ժամում |
| Համաձայնություն | Առաջին upload-ից առաջ app-ը ցույց է տալիս կանոնները. միայն իր կամ համաձայնած մարդկանց նկարներ, առանց մերկության և բռնության։ API-ն պահանջում է `consent: true` ամեն upload-ի համար |
| 16+ | Գրանցումը արդեն պահանջում է 16+ տարիքի հաստատում։ Քանի որ նկարները կիսված չեն, անչափահասների ռիսկը սահմանափակված է իր իսկ հաշվով |
| Moderation | Hook (`PhotoModerationService`) կանչվում է ամեն նկարի համար. հիմա թողնում է ամեն ինչ (նկարները գաղտնի են)։ Մինչև կիսելը պետք է միացնել Cloudflare CSAM Scanning Tool և classifier (տե՛ս DEPLOYMENT.md §3) |
| Իրավական պահանջ | Admin-ը կարող է ջնջել նկարը **միայն id-ով** (`DELETE /v1/admin/user-photos/:id`, պատճառը պարտադիր), գործողությունը գրվում է audit log-ում |
| Ջնջում | Նկարը՝ անմիջապես (ֆայլ + տող)։ Հաշիվը՝ ֆայլերը ջնջվում են purge job-ում, և եթե storage-ը անհասանելի է, հաշիվը չի ջնջվում մինչև ֆայլերը ջնջվեն (հաջորդ օրը նորից)։ Չհաստատված upload-ները ջնջվում են 1 օրից |
| Հեռախոսում | Նկարները պահվում են միայն հիշողության cache-ում (ոչ սկավառակի վրա), ելքից հետո չեն մնում |

