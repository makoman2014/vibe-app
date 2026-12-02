# VIBE — Product Requirements Document (PRD)

**Տարբերակ.** 0.1 (draft, սպասում է Product Owner-ի հաստատմանը)
**Ամսաթիվ.** 2026-12-02
**Product Owner.** Mamikon
**Աղբյուր.** VIBE App Startup Concept (Armenian), VIBE Claude Master Prompt

> Նշում. որտեղ կոնցեպտը պատասխան չի տալիս, ընտրել եմ ենթադրություն և նշել եմ **[ԵՆԹԱԴՐՈՒԹՅՈՒՆ]** պիտակով։ Դրանք կարելի է հեշտությամբ փոխել։

---

## 1. Product vision

**VIBE — Your daily visual playground.**

VIBE-ը երիտասարդների համար visual content companion է, որը մեկ տեղում տալիս է նկարվելու պոզեր, outfit inspiration, beauty looks և short-video գաղափարներ՝ **կոնկրետ քայլերով**։ Նպատակը՝ օգտատիրոջը արագ տանել inspiration-ից դեպի իրական լուսանկար, վիդեո կամ կերպար։

**Հիմնական խոստում.** «Մի գաղափարից՝ պատրաստ content»։

**Vision 2 տարվա հորիզոնով.** դառնալ այն հավելվածը, որը 16–30 տարեկանը բացում է ամեն անգամ, երբ պատրաստվում է նկարվել, Reel անել կամ ընտրել՝ ինչ հագնել։

## 2. Target audience

| Խումբ | Նկարագրություն |
| --- | --- |
| Հիմնական | 16–30 տարեկան, ակտիվ Instagram/TikTok/Pinterest օգտատերեր |
| Երկրորդային | Սկսնակ content creator-ներ, beauty/fashion սիրահարներ, լուսանկարվելիս անվստահ մարդիկ, փոքր բիզնեսների SMM մասնագետներ |

**[ԵՆԹԱԴՐՈՒԹՅՈՒՆ]** Առաջին շուկա՝ Հայաստան + հայկական diaspora, UI-ը՝ անգլերեն, i18n պատրաստ (հայերեն/ռուսերեն հետագայում)։ Նվազագույն տարիք՝ 16։

## 3. Personas

### Persona 1 — Անի, 21, ուսանողուհի
- Ամեն շաբաթ նկարվում է սրճարանում կամ քաղաքում, բայց բոլոր նկարները «նույնն են»։
- Pinterest-ում պահում է պոզեր, բայց նկարվելիս մոռանում է։
- **Ուզում է.** բացել app-ը, ընտրել «սրճարան», տեսնել 5 պոզ և ընկերոջը ցույց տալ՝ որտեղից նկարել։

### Persona 2 — Դավիթ, 26, սկսնակ creator
- Ուզում է շաբաթական 3 Reel անել, բայց գաղափարներ չունի։
- **Ուզում է.** պատրաստ սցենար՝ hook, 3–8 կադր, caption։

### Persona 3 — Մարիամ, 18, դպրոցի շրջանավարտ
- Ծննդյան օր ունի, չգիտի՝ ինչ հագնի, ինչ makeup անի, ինչպես նկարվի։
- **Ուզում է.** մեկ occasion-ի համար ամբողջական «look + pose» գաղափար և պահել այն։

### Persona 4 — Լիլիթ, 29, փոքր բրենդի SMM
- Պետք է product showcase վիդեոներ նկարել առանց photographer-ի։
- **Ուզում է.** product showcase Reel կաղապարներ և filming tip-եր։

## 4. User problems

1. Չգիտի՝ ինչ pose անել լուսանկարվելիս։
2. Ստեղծում է միանման լուսանկարներ և վիդեոներ։
3. Չգիտի՝ ինչ հագուստ, makeup կամ hairstyle համադրել։
4. Ուզում է Reel անել, բայց չունի գաղափար կամ սցենար։
5. Inspiration-ը ցրված է տարբեր app-երում, դժվար է կազմակերպել։
6. Ուզում է լինել վստահ և ստեղծագործ՝ առանց photographer-ի կամ stylist-ի։

## 5. Functional requirements

Priority: **P0** = MVP-ի համար պարտադիր, **P1** = v1.1, **P2** = ավելի ուշ։

### 5.1 Authentication և account
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-AUTH-1 | Գրանցում email + password-ով | P0 |
| FR-AUTH-2 | Sign in with Apple (iOS-ի համար պարտադիր, եթե կա այլ social login) | P0 |
| FR-AUTH-3 | Sign in with Google | P0 |
| FR-AUTH-4 | Password recovery email-ով | P0 |
| FR-AUTH-5 | Guest mode՝ content դիտել առանց account-ի, Save-ի համար պահանջվում է account | P0 |
| FR-AUTH-6 | Account deletion app-ի ներսից (App Store-ի պահանջ) | P0 |
| FR-AUTH-7 | Տարիքի հաստատում (16+) գրանցման ժամանակ | P0 |

### 5.2 Onboarding և preferences
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-ONB-1 | 3–4 էկրանից բաղկացած onboarding | P0 |
| FR-ONB-2 | Հետաքրքրությունների ընտրություն՝ photos, fashion, beauty, video, travel | P0 |
| FR-ONB-3 | Նպատակի ընտրություն՝ «նկարվել», «Reel անել», «outfit ընտրել» | P0 |
| FR-ONB-4 | Preferences-ի փոփոխություն Profile-ից | P0 |

### 5.3 Home
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-HOME-1 | «What are you creating today?» և 1–2 tap-ով անցում նպատակին | P0 |
| FR-HOME-2 | Shortcuts՝ Create a photo, Make a Reel, Find my outfit (Try a beauty look՝ P1) | P0 |
| FR-HOME-3 | «For you» բաժին՝ ըստ preferences-ի curated գաղափարներ | P0 (rule-based) |
| FR-HOME-4 | Saved ideas shortcut | P0 |

### 5.4 POSE
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-POSE-1 | 50–100 պոզ՝ կատեգորիաներով (selfie, full-body, mirror, seated, walking, candid) | P0 |
| FR-POSE-2 | Filter ըստ իրավիճակի (café, street, nature, event, travel) և մարդկանց քանակի (solo, couple, friends) | P0 |
| FR-POSE-3 | Pose detail՝ նկար, ձեռքերի դիրք, մարմնի անկյուն, հայացք, camera placement, tip-եր | P0 |
| FR-POSE-4 | AI pose matching օգտատիրոջ նկարով | P2 |

### 5.5 CREATE (Reel ideas)
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-REEL-1 | 30–50 Reel սցենար՝ ըստ նպատակի (outfit, beauty, travel, day-in-my-life, product showcase) | P0 |
| FR-REEL-2 | Storyboard՝ 3–8 կադր, յուրաքանչյուրի համար camera angle, շարժում, լույս, տևողություն | P0 |
| FR-REEL-3 | Hook և caption առաջարկներ | P0 (curated) |
| FR-REEL-4 | AI Reel script generator | P1 |

### 5.6 STYLE
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-STYLE-1 | Սահմանափակ outfit library (մոտ 30–50 look)՝ casual, elegant, streetwear, minimalist, party | P0 |
| FR-STYLE-2 | Filter ըստ occasion-ի (date, birthday, office, travel, concert, everyday) | P0 |
| FR-STYLE-3 | Գունային համադրություններ և accessories գաղափարներ outfit detail-ում | P0 |
| FR-STYLE-4 | Wardrobe upload և համադրություններ | P2 |

### 5.7 GLOW (beauty)
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-GLOW-1 | Makeup looks (natural, evening, soft glam, trend) | P1 |
| FR-GLOW-2 | Hairstyle գաղափարներ ըստ մազերի երկարության և occasion-ի | P1 |
| FR-GLOW-3 | Disclaimer՝ խորհուրդները չեն փոխարինում մասնագետին | P1 |

### 5.8 Save և MOOD
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-SAVE-1 | Ցանկացած գաղափար պահել 1 tap-ով | P0 |
| FR-SAVE-2 | Saved items էկրան՝ filter ըստ տեսակի | P0 |
| FR-SAVE-3 | Պարզ collections (անվանված թղթապանակներ) | P0 |
| FR-MOOD-1 | Moodboard tag-երով (color, vibe, location, style, season, occasion) | P1 |
| FR-MOOD-2 | Shared moodboard ընկերների հետ | P2 |

### 5.9 Feedback
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-FB-1 | 👍/👎 «օգտակար էր» ամեն գաղափարի վրա | P0 |
| FR-FB-2 | Ընդհանուր feedback ձև Settings-ում | P0 |

### 5.10 Share
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-SHARE-1 | Գաղափարը կիսվել native share sheet-ով (link/նկար) | P0 |

### 5.11 Admin
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-ADM-1 | Admin login, roles (admin, editor) | P0 |
| FR-ADM-2 | Content CRUD՝ poses, outfits, reels, categories, tags | P0 |
| FR-ADM-3 | Image upload, draft/published status | P0 |
| FR-ADM-4 | Content-ի իրավունքների աղբյուրի դաշտ (license/source) | P0 |
| FR-ADM-5 | Statistics dashboard, feedback դիտում | P1 |
| FR-ADM-6 | User management (block, delete) | P1 |

### 5.12 Monetization և notifications
| ID | Պահանջ | Priority |
| --- | --- | --- |
| FR-SUB-1 | Freemium + subscription (RevenueCat) | P1 |
| FR-NOT-1 | Push notifications՝ daily idea, նոր content | P1 |

## 6. Non-functional requirements

| ID | Կատեգորիա | Պահանջ |
| --- | --- | --- |
| NFR-1 | Performance | App cold start < 3 վ միջին սարքի վրա, API p95 < 300 ms, նկարները CDN-ով և WebP/AVIF ձևաչափով |
| NFR-2 | Offline | Saved items-ը և վերջին դիտված content-ը հասանելի են առանց ինտերնետի (cache) |
| NFR-3 | Security | Password hashing (argon2), JWT access + refresh, secure token storage (Keychain/Keystore), HTTPS, rate limiting |
| NFR-4 | Privacy | GDPR-ի սկզբունքներ, նվազագույն տվյալներ, account և data deletion, privacy policy |
| NFR-5 | Accessibility | WCAG 2.1 AA contrast, Dynamic Type, screen reader labels |
| NFR-6 | Scalability | Մինչև 50,000 MAU առանց ճարտարապետական փոփոխության |
| NFR-7 | Availability | 99.5% uptime MVP-ում |
| NFR-8 | Platforms | iOS 15+, Android 8+ (API 26+) |
| NFR-9 | Localization | Բոլոր տեքստերը i18n key-երով, MVP-ն՝ անգլերեն |
| NFR-10 | Observability | Crash reporting, error tracking, product analytics |
| NFR-11 | Content rights | Ամեն նկար ունի գրանցված աղբյուր և լիցենզիա |

## 7. User journeys

### Journey A — «Ուզում եմ նկարվել» (Անի)
1. Բացում է app-ը → Home → «Create a photo»։
2. Ընտրում է իրավիճակ՝ «Café»։
3. Տեսնում է 10–15 pose card։
4. Բացում է մեկը → կարդում է 4 քայլ (ձեռքեր, մարմին, հայացք, camera)։
5. Սեղմում է Save → պահվում է «Café shoot» collection-ում։
6. Նկարվելուց հետո սեղմում է 👍։

### Journey B — «Ուզում եմ Reel անել» (Դավիթ)
1. Home → «Make a Reel» → ընտրում է «Day in my life»։
2. Բացում է սցենար → տեսնում է hook, 6 կադր storyboard, caption-ներ։
3. Save, հետո նկարահանման ժամանակ բացում է Saved-ից (offline էլ աշխատում է)։

### Journey C — «Ծննդյան օր» (Մարիամ)
1. Home → «Find my outfit» → occasion «Birthday»։
2. Ընտրում է look → detail-ում տեսնում է գույներ, accessories, «Pose this look» կապված պոզեր։
3. Save look-ը և պոզերը նույն collection-ում։

### Journey D — Նոր օգտատեր
1. Splash → onboarding (3 էկրան) → interests → goal։
2. Կարող է դիտել որպես guest, Save-ի պահին՝ գրանցում (Apple/Google/email)։

## 8. Feature prioritization (MoSCoW)

| Must (MVP) | Should (v1.1) | Could (v2) | Won't (հիմա) |
| --- | --- | --- | --- |
| Auth, onboarding, Home | GLOW beauty | AI pose matching | Social feed |
| POSE library | AI Reel generator | Wardrobe upload | Chat |
| Reel ideas | Moodboards + tags | Shared moodboards | Video editor |
| Style (limited) | Subscription | Content calendar | Marketplace |
| Save + collections | Push notifications | Affiliate links | AI photo generation |
| Feedback, Share | Admin stats | Brand partnerships | |
| Admin content CRUD | Personalization | | |

## 9. MVP scope

Տես [MVP_SCOPE.md](MVP_SCOPE.md)։

## 10. Future features

Տես [PRODUCT_ROADMAP.md](PRODUCT_ROADMAP.md)։

## 11. Success metrics (MVP pilot)

| Metric | Թիրախ (pilot, առաջին 4 շաբաթ) |
| --- | --- |
| Onboarding completion | ≥ 70% |
| Users who save ≥ 1 idea | ≥ 40% |
| Day-7 retention | ≥ 20% |
| Day-30 retention | ≥ 10% |
| 👍 ratio | ≥ 75% |
| Crash-free sessions | ≥ 99.5% |

Թիրախները նախնական են և պետք է վերանայվեն pilot-ից հետո։

## 12. Business assumptions

1. 16–30 տարեկանները պատրաստ են բացել առանձին app պոզերի/Reel-ի համար, եթե այն ավելի արագ է, քան Pinterest-ը։
2. Curated, քայլ առ քայլ content-ը բավական արժեք է տալիս առանց AI-ի՝ MVP-ում։
3. Օգտատերերի մի մասը կվճարի premium content-ի և AI feature-ների համար (ստուգել v1.1-ում)։
4. Content-ի թիմը կարող է ամսական ավելացնել առնվազն 20–30 նոր գաղափար։
5. Կարող ենք օրինական ձևով ձեռք բերել կամ ստեղծել պոզերի և outfit-ների պատկերներ։

## 13. Risks

| Ռիսկ | Ազդեցություն | Նվազեցում |
| --- | --- | --- |
| Copyright՝ ուրիշի նկարներ, դեմքեր | Բարձր | Միայն սեփական/լիցենզավորված/illustration content, license դաշտ DB-ում |
| Content-ի որակ և ծավալ | Բարձր | Admin panel, content plan, MVP-ն սկսել 100+ միավորով |
| Ցածր retention | Բարձր | Save/collections, daily idea (v1.1), metrics |
| Scope creep | Միջին | Խիստ MVP_SCOPE, change request-ները՝ roadmap-ի միջոցով |
| Մրցակցություն | Միջին | Focus «ինչպես ստեղծել» քայլերի վրա |
| AI ծախս | Միջին | AI-ն միայն v1.1-ից, limits, caching |
| Անչափահասներ (16–17) | Միջին | 16+, minimal data, առանց user photo upload MVP-ում |
| App Store review | Միջին | Account deletion, Sign in with Apple, privacy labels սկզբից |

## 14. Open questions (Product Owner-ի համար)

1. Առաջին շուկան Հայաստա՞նն է, թե՞ միջազգային։
2. Ո՞վ է ստեղծելու content-ը և ինչ բյուջեով։
3. Ո՞րն է ամսական բյուջեն hosting-ի և service-ների համար։
4. Արդեն կա՞ն Apple Developer և Google Play account-ներ։
5. Արդեն անցկացվե՞լ են user interview-ներ (15–25 մարդ)։
