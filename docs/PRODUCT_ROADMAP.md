# VIBE — Product Roadmap

**Տարբերակ.** 0.1 · 2026-12-02
Ժամկետները նախնական են (1–2 ծրագրավորող, content-ը զուգահեռ), ոչ թե երաշխիք։ Յուրաքանչյուր փուլ ավարտվում է Product Owner-ի հաստատմամբ։

## Release-ներ

```mermaid
timeline
    title VIBE releases
    v1.0 MVP (շաբաթ 1–12) : Auth + onboarding : POSE, CREATE, STYLE (limited) : Save + collections : Admin (content CRUD)
    v1.1 (pilot-ից հետո, ~1–2 ամիս) : GLOW beauty : AI Reel generator : Subscription (RevenueCat) : Push notifications : Moodboards : Հայերեն/ռուսերեն
    v2.0 (ըստ metrics-ի) : AI pose matching : Wardrobe upload : Shared moodboards : Content calendar : Affiliate links
```

## v1.0 MVP — Development phases

| Շաբաթ | Master Prompt phase | Արդյունք | Gate (հաստատում) |
| --- | --- | --- | --- |
| 1 | Phase 1 — PRD | PRD, User stories, MVP scope, Roadmap | ✅ PO-ի հաստատում |
| 1 | Phase 2 — Tech stack | TECH_STACK_EVALUATION.md | ✅ PO-ի հաստատում |
| 2 | Phase 3 — Architecture | ARCHITECTURE.md, SYSTEM_DIAGRAM.md, TECH_STACK.md | ✅ |
| 2 | Phase 4 — Database | ERD, SQL schema, migrations, seed | ✅ |
| 3 | Phase 5 — UI/UX | Design system, բոլոր MVP էկրանները, prototype | ✅ |
| 4 | Phase 6 — Project init | GitHub monorepo, lint, CI, README | ✅ |
| 5–7 | Phase 7 — Backend | API modules, tests, Swagger | ✅ ամեն module-ից հետո |
| 6–9 | Phase 8 — Mobile | Expo app, բոլոր P0 էկրանները | ✅ |
| 9 | Phase 10 — Admin (պարզ) | Content CRUD, uploads | ✅ |
| 10 | Phase 11 — QA | Test plan, automated suites, coverage | ✅ |
| 10 | Phase 12 — Security | Security/privacy checklists | ✅ |
| 10–11 | Phase 13 — DevOps | dev/staging/prod, CI/CD, monitoring | ✅ |
| 11–12 | Phase 14 — Release | TestFlight, Play internal test, store listing | ✅ publish-ը միայն PO-ի որոշմամբ |
| 12+ | Phase 15 — Maintenance | Monitoring, metrics dashboard | ✅ |

**Phase 9 (AI)**-ը տեղափոխված է v1.1, ինչպես Master Prompt-ն է առաջարկում («Do not implement expensive AI features until the MVP and business case are approved»)։ Ճարտարապետությունը (Phase 3) կներառի AI service-ի տեղը, որպեսզի հետո չփոխենք կառուցվածքը։

## Զուգահեռ ոչ-տեխնիկական աշխատանքներ

| Շաբաթ | Աշխատանք | Պատասխանատու |
| --- | --- | --- |
| 1–2 | 15–25 user interview (կոնցեպտի §15 հարցերով) | PO |
| 3–4 | Clickable prototype-ի test 5–10 մարդու հետ | PO + design |
| 3–9 | Content production՝ ≥ 120 միավոր (poses, reels, outfits) | Content team |
| 8–10 | Privacy policy, Terms (իրավաբանի ստուգում) | PO |
| 10–12 | Store screenshots, descriptions, pilot օգտատերերի հավաքագրում | PO |

## v1.1 — Pilot-ից հետո (նախնական priority)

1. GLOW բաժին (makeup, hair) disclaimer-ներով։
2. AI Reel script generator (Claude API, server-side, օրական limits)։
3. Freemium + subscription (RevenueCat)։
4. Push «Daily idea» opt-in։
5. Moodboards tag-երով։
6. Հայերեն և ռուսերեն լեզուներ։
7. Admin statistics, user management։

Վերջնական հերթականությունը կորոշվի pilot-ի metrics-ով։

## v2.0 — Ուսումնասիրության փուլ

- AI pose matching (միայն privacy review-ից և օրինական գնահատականից հետո)։
- Wardrobe upload և outfit համադրություններ։
- Shared moodboards, content calendar։
- Affiliate և brand partnership-ներ՝ թափանցիկ disclosure-ով։
