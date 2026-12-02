# VIBE — Privacy (Phase 12)

**Տարբերակ.** 0.1 · 2026-12-02 · սպասում է Product Owner-ի հաստատմանը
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
| Analytics | **Միայն եթե օգտատերը միացնի** Profile-ում | Համաձայնություն (art. 6(1)(a)) | Default՝ **անջատված**։ SDK-ն դեռ միացված չէ (v1.1) |

**Չենք հավաքում.** տեղադրություն, կոնտակտներ, լուսանկարներ օգտատիրոջից, գովազդային ID (IDFA/AAID), tracking այլ app-երում, վճարային տվյալներ։

**Հեռախոսում.** refresh token-ը Keychain/Keystore-ում։ Public content-ի cache-ը (ideas) AsyncStorage-ում 24 ժամ։ Անձնական ցուցակները չեն գրվում սարքում։ Ելքի ժամանակ ամեն ինչ ջնջվում է։

## 2. Ում հետ ենք կիսում (processors)

| Ծառայություն | Ինչ | Տարածաշրջան | Պետք է |
| --- | --- | --- | --- |
| Neon (PostgreSQL) | Բոլոր տվյալները | EU | DPA ստորագրել |
| Render | API server (տվյալները անցնում են) | EU region ընտրել | DPA |
| Cloudflare (R2, CDN) | Content-ի նկարներ (ոչ օգտատիրոջ) | Global | DPA |
| Resend | Email հասցե և reset email-ի բովանդակություն | EU/US | DPA, SCC |
| Sentry, PostHog | Errors, analytics (v1.1, analytics-ը միայն համաձայնությամբ) | EU | DPA |

Տվյալները **չենք վաճառում** և չենք կիսում գովազդի համար։

## 3. Օգտատիրոջ իրավունքներ (GDPR) և ինչպես են իրականացված

| Իրավունք | Ինչպես | Կարգավիճակ |
| --- | --- | --- |
| Տեսնել և ստանալ իր տվյալները (art. 15, 20) | Profile → **Download my data** (`GET /v1/me/export`, JSON)։ Ներառում է ամեն ինչ §1-ից, բացի hash-երից | ✅ Phase 12 |
| Ուղղել (art. 16) | Profile, Preferences | ✅ |
| Ջնջել (art. 17) | Profile → Delete account։ Մուտքը փակվում է անմիջապես, տվյալները ջնջվում են 30 օրից (cascade) | ✅ |
| Հետ կանչել համաձայնությունը | Analytics-ի switch-ը Profile-ում | ✅ |
| Բողոք | Email privacy@… (Privacy Policy-ում) | ⏳ email-ը պետք է ստեղծել |

## 4. App Store — App Privacy («nutrition label»)

Ըստ ներկայիս կոդի (առանց analytics SDK-ի).

| Apple category | Data type | Linked to user | Tracking | Purpose |
| --- | --- | --- | --- | --- |
| Contact Info | Email Address | Yes | No | App Functionality |
| Contact Info | Name (optional) | Yes | No | App Functionality |
| User Content | Other User Content (saves, collections, feedback) | Yes | No | App Functionality, Product Personalization |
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
| User IDs | Yes | No | No | Account management |

- Data is encrypted in transit: **Yes** (HTTPS only release builds)։
- Users can request deletion: **Yes**, app-ի ներսից։ Google-ը պահանջում է նաև **web link** ջնջման համար (⏳ Phase 14, պարզ էջ admin domain-ում)։

## 6. Բաց հարցեր (որոշում է Product Owner-ը)

1. Privacy Policy և Terms՝ իրավաբանի հետ (roadmap շաբաթ 8–10)։
2. Privacy contact email (օր.՝ privacy@ ձեր domain-ում)։
3. Վերահաստատել. 16+ տարիք (GDPR art. 8, Հայաստանում և EU-ում կարող է տարբերվել)։
4. DPA-ներ processor-ների հետ՝ հաշիվները ստեղծելիս (Phase 13)։
