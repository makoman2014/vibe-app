# VIBE — MVP Scope (v1.0)

**Տարբերակ.** 0.1 · 2026-12-02 · սպասում է հաստատման

## Նպատակ

Ստուգել մեկ հիմնական վարկած. **16–30 տարեկանները կօգտագործեն և կվերադառնան app, որը տալիս է կոնկրետ, քայլ առ քայլ pose և Reel գաղափարներ։** MVP-ն պետք է լինի փոքր, բայց որակյալ, և չափի՝ արդյոք մարդիկ պահում են գաղափարները և վերադառնում։

## Ներառված է (IN)

| Բաժին | Ինչ է ներառված | Content-ի ծավալ մեկնարկին |
| --- | --- | --- |
| Auth | Email/password, Apple, Google, password reset, guest mode, account deletion, 16+ | — |
| Onboarding | 3 intro, interests, goal | — |
| Home | «What are you creating today?», 3 shortcut, For you (rule-based), Saved shortcut | — |
| POSE | Library, categories, location/people filters, detail, similar poses | 60–100 պոզ |
| CREATE | Reel ideas ըստ նպատակի, storyboard 3–8 կադր, hook, caption copy | 30–50 սցենար |
| STYLE | Outfit-ներ ըստ style/occasion, detail, palette, accessories, related poses | 30–50 look |
| Search | Տեքստային search բոլոր content-ի վրա + filters | — |
| Save | Save/unsave, Saved էկրան, collections, offline հասանելիություն | — |
| Feedback | 👍/👎, ընդհանուր feedback ձև | — |
| Share | Native share sheet | — |
| Profile/Settings | Preferences, account, privacy policy, terms, log out, delete account | — |
| Admin (պարզ) | Login, roles (admin/editor), content CRUD, image upload, draft/publish, license դաշտ | — |
| Platform | iOS + Android (Expo), backend API, staging + production | — |
| Quality | Unit/integration tests, CI, Sentry, PostHog analytics | — |

## Ներառված ՉԷ (OUT) MVP-ում

| Feature | Երբ | Պատճառ |
| --- | --- | --- |
| GLOW (beauty/makeup/hair) | v1.1 | Content-ի լրացուցիչ ծավալ, պահանջում է disclaimer-ներ |
| AI Reel generator, AI recommendations | v1.1 | Ծախս, նախ ստուգել curated content-ի արժեքը |
| Subscription/payments | v1.1 | Նախ retention, հետո monetization |
| Push notifications | v1.1 | Պահանջում է content cadence |
| Moodboards tag-երով | v1.1 | Collections-ը բավական է MVP-ում |
| Admin statistics, user management | v1.1 | PostHog-ը փոխարինում է սկզբում |
| Լեզուներ (հայերեն/ռուսերեն) | v1.1 | i18n կառուցվածքը պատրաստ է սկզբից |
| AI pose matching, wardrobe upload | v2+ | Privacy (դեմքեր) և բարդություն |
| Shared moodboards, content calendar | v2+ | — |
| Social feed, chat, video editor, marketplace, AI photo generation | Չի պլանավորված | Կոնցեպտը հստակ բացառում է |
| User photo uploads | Չկա MVP-ում → **v2-ում ավելացվեց** (գաղտնի, միայն տիրոջ համար, տե՛ս PRIVACY.md §7) | Privacy, անչափահասներ |

## Ենթադրություններ (փոխելի)

1. UI-ը անգլերեն է, i18n-ով պատրաստ։
2. Content-ը՝ սեփական/լիցենզավորված լուսանկարներ կամ illustration-ներ, ամեն մեկը license դաշտով։
3. Մեկնարկային content-ը (≥ 120 միավոր) պատրաստվում է Phase 7–8-ի զուգահեռ, ոչ թե ծրագրավորողների կողմից։
4. Admin panel-ը web է (Next.js) և օգտագործվում է միայն թիմի կողմից։

## Definition of Done (MVP)

- [ ] Բոլոր P0 user stories-ը իրականացված են և անցել են acceptance criteria-ն։
- [ ] Backend unit + integration tests անցնում են CI-ում (իրական run-ով)։
- [ ] Mobile-ի հիմնական flow-ները ստուգված են իրական iOS և Android սարքերի վրա։
- [ ] Security checklist (Phase 12) լրացված է։
- [ ] Staging և production առանձին են, backup-ը ստուգված է։
- [ ] Privacy policy և Terms հրապարակված են։
- [ ] TestFlight և Google Play internal testing build-եր կան։
- [ ] Ոչ մի fake կոճակ կամ չաշխատող navigation։

## Pilot

- 50–200 pilot օգտատեր, 4 շաբաթ։
- Metrics-ը՝ PRD-ի §11-ում։
- Արդյունքներից հետո որոշում v1.1-ի priority-ների մասին։
