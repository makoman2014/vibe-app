# VIBE — UI/UX Design (Phase 5)

**Տարբերակ.** 0.2 · 2026-12-02 · հաստատված, գունավոր palette-ով
**Clickable prototype (canvas).** https://claude.ai/artifact/SbPAT7aneUB6F7UgGKqZ9R — design system + 10 MVP էկրան։ Play կոճակով կարելի է անցնել էկրանից էկրան։
**Source ֆայլեր.** `/mnt/project-files/vibe/design/project/` (`.dc.html` յուրաքանչյուր էկրանի համար)

> Պարզ բացատրություն. **Design system**-ը կանոնների հավաքածու է (գույներ, տառատեսակներ, կոճակներ, հեռավորություններ), որը օգտագործվում է բոլոր էկրաններում, որպեսզի app-ը լինի միատեսակ և արագ մշակվի։ **Prototype**-ը սեղմվող նախատիպ է՝ ոչ իրական app, բայց ցույց է տալիս, թե ինչպես է այն աշխատելու։

---

## 1. Դիզայնի ուղղություն

**Mood.** playful, modern, clean, confident (կոնցեպտից)։ Մեծ visual card-եր, կարճ տեքստեր, 1–2 tap ցանկացած նպատակին։
**Նկարներ.** Prototype-ում placeholder-ներ են (գունավոր card + պարզ icon)։ Իրական app-ում՝ սեփական կամ լիցենզավորված լուսանկարներ/illustration-ներ (`media_assets.license` պարտադիր)։

## 2. Design system

### 2.1 Գույներ (tokens) — v0.2, ավելի գունավոր (2026-12-02)

Product Owner-ի խնդրանքով palette-ը դարձել է ավելի վառ։ Սկզբունքը. **յուրաքանչյուր բաժին ունի իր վառ գույնը**, տեքստը վառ գույների վրա միշտ charcoal է (կարդացվում է լավ), իսկ cream ֆոնը պահում է հանգիստ ընդհանուր տեսքը։

**Core**
| Token | Hex | Օգտագործում |
| --- | --- | --- |
| `color.bg` | #FFF8F0 (cream) | Էկրանի ֆոն |
| `color.surface` | #FFFFFF | Card-եր, input-ներ, tab bar |
| `color.text` | #1F1B24 (charcoal) | Հիմնական տեքստ |
| `color.textMuted` | #5E5866 | Երկրորդական տեքստ |
| `color.primary` | #6B3FD4 (violet) | Primary կոճակ, selected chip, active tab, hook card |
| `color.primaryPressed` | #4A2A9E | Pressed/hover |
| `color.saved` | #C2185B (berry) | Save վիճակ |
| `color.border` | #E9E2DA | Սահմաններ |
| `color.error` | #B3261E | Սխալներ |

**Vivid (բաժինների գույներ)**
| Token | Hex | Բաժին |
| --- | --- | --- |
| `color.pose` | #B8A4FF (lilac) | POSE |
| `color.reel` | #FF6FA8 (bubblegum) | CREATE / Reels |
| `color.style` | #FF9F43 (tangerine) | STYLE |
| `color.beauty` | #4FD1A5 (mint) | GLOW (v1.1) |
| `color.travel` | #5AB8FF (sky) | Travel interest |
| `color.highlight` | #FFD84D (sunshine) | Avatar, collections, caption |

**Tints (card-երի և նկարների ֆոն)**
| Token | Hex |
| --- | --- |
| `color.tint.lilac` | #E3D7FF |
| `color.tint.pink` | #FFD6E6 |
| `color.tint.peach` | #FFE1CC |
| `color.tint.mint` | #D4F5E9 |
| `color.tint.sky` | #D9EEFF |
| `color.tint.butter` | #FFF1B8 |
| `color.surfaceAlt` | #FFE9D6 (segment control, skeleton, divider) |

**Contrast (հաշվարկված WCAG բանաձևով script-ով).** charcoal-ը բոլոր vivid և tint գույների վրա՝ 6.5–14.9:1 · white/violet 6.4:1 · white/berry 5.9:1 · muted/tints ≥ 5.0:1 · sunshine/violet (hook label) 4.6:1։ Բոլորը ≥ 4.5:1 (AA)։
**Dark mode.** MVP-ում ոչ (P1)։ Token-ները անվանված են այնպես, որ dark theme-ը ավելացվի առանց կոդը փոխելու։

### 2.2 Typography

| Style | Font | Size/line | Weight |
| --- | --- | --- | --- |
| Display | Bricolage Grotesque | 32/38 | 700 |
| Title | Bricolage Grotesque | 22–26 | 600–700 |
| Section | Bricolage Grotesque | 18–20 | 600 |
| Body | Inter | 16/24 | 400 |
| Label | Inter | 14 | 600 |
| Caption | Inter | 12–13 | 500 |

Երկու font-երն էլ Google Fonts-ից են (OFL լիցենզիա, անվճար), աջակցում են լատինական և կիրիլիցայի տառերին։ **Հայերենի համար** (v1.1) պետք է ավելացնել fallback՝ օր. Noto Sans Armenian։ Dynamic Type՝ մինչև 200%։

### 2.3 Spacing, radius, motion

- Spacing scale՝ 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48։ Էկրանի կողային padding՝ 20։
- Radius՝ մեծ card 24, card 20, input 14, կոճակ/chip՝ pill (999)։
- Touch target ≥ 44×44։
- Motion՝ 200 ms ease-out, card press scale 0.98, save-ի «pop» animation։ «Reduce Motion»-ի դեպքում animation-ները անջատվում են։

### 2.4 Components

| Component | Variants / states |
| --- | --- |
| `Button` | primary, secondary (outline), text, social (Apple/Google), destructive · default, pressed, disabled, loading (spinner) |
| `IconButton` | 44×44 կլոր, պարտադիր `accessibilityLabel` |
| `Chip` | filter (selected/default), tag (static) |
| `SegmentedControl` | 2–4 segment |
| `TextField` | default, focus, error (կարմիր սահման + հաղորդագրություն), disabled · password show/hide |
| `IdeaCard` | pose/reel/outfit · save կոճակով · grid (2 սյուն) և carousel |
| `ShortcutCard` | Home-ի մեծ card-եր |
| `StepList` | Համարակալված քայլեր (pose), shot list (reel) |
| `ShotRow` | Storyboard կադր՝ համար, վայրկյան, նկարագրություն, camera |
| `Palette` | Գունային շրջանակներ |
| `ReactionBar` | 👍/👎 «Was this useful?» |
| `Switch` | Settings toggle |
| `ListRow` | Settings և profile ցանկեր |
| `TabBar` | Home, Explore, Saved, Profile |
| `Skeleton` | Card, list row, detail (loading) |
| `EmptyState` | icon + վերնագիր + նկարագրություն + action |
| `ErrorBanner` | inline սխալ + «Try again» |
| `Toast` | «Saved to Café shoot», «Copied» |
| `BottomSheet` | Save to collection, filters, share |

## 3. Navigation

```
Splash ─┬─ Get started → Onboarding (intro × 3 → Interests → Goal) → Home
        └─ I have an account → Sign in → Home
Tab bar: Home · Explore · Saved · Profile
Home → Create a photo → Explore/Poses → Pose detail
Home → Make a Reel → Explore/Reels → Reel detail
Home → Find my outfit → Explore/Style → Outfit detail → Pose this look → Pose detail
Save (guest) → Sign-in sheet → վերադառնում է նույն էկրանին, item-ը պահված
Profile → Account · Preferences · Feedback · Privacy · Log out · Delete account
```

Deep link-եր (share-ի համար)՝ `vibe://pose/<slug>`, `https://vibe.app/p/<slug>` (domain-ը՝ ենթադրություն)։

## 4. Էկրանների spec-եր

Ամեն էկրանի համար բոլոր վիճակները.
- **Loading.** skeleton-ներ (ոչ spinner ամբողջ էկրանով)։ Cache-ից տվյալներ լինելու դեպքում՝ անմիջապես ցուցադրել, թարմացնել ֆոնում։
- **Empty.** բացատրություն + մեկ action։
- **Error.** ցանց չկա → banner «You’re offline. Showing saved ideas.»; server error → «Couldn’t load ideas. Try again»։
Ստորև նշված են միայն էկրանին հատուկ տարբերությունները։

### 4.1 Splash / Welcome ✅ prototype
- **Layout.** Visual collage, logo, tagline, «Get started» (primary), «I already have an account» (text)։
- **Logic.** Եթե user-ը արդեն login է → անմիջապես Home։ Native splash-ը՝ cream ֆոն + logo (≤ 1 վ)։

### 4.2 Onboarding ✅ prototype (Interests)
- **Քայլեր.** 1) 2 intro card (կարող է skip), 2) Interests (multi-select grid, 1–5), 3) Goal (single-select՝ նկարվել / Reel / outfit)։
- **Components.** Progress dots, Skip, selectable card-եր (`aria-pressed`), Continue (disabled, եթե ոչինչ ընտրված չէ goal քայլում)։
- **Պահպանում.** Guest-ի դեպքում՝ local, գրանցվելուց հետո ուղարկվում է API (`PUT /v1/me/preferences`)։

### 4.3 Sign in / Register ✅ prototype (Sign in)
- **Layout.** Apple (iOS-ում առաջինը), Google, «or with email», Email, Password (show/hide), Forgot password, Sign in։
- **Register.** + Display name (ընտրովի), «I’m 16 or older» checkbox, «I agree to Terms and Privacy» checkbox (երկուսն էլ պարտադիր)։
- **Validation.** Inline, blur-ի ժամանակ, server error-ը ընդհանուր («Email or password is incorrect»)։
- **Loading.** Կոճակը ցույց է տալիս spinner, form-ը disabled։ Rate limit → «Too many attempts. Try again in 15 minutes.»

### 4.4 Password recovery (spec only)
- **Էկրան 1.** Email դաշտ + «Send link» → հաջողության էկրան՝ «If an account exists, we sent a link» (միշտ նույն տեքստը)։
- **Էկրան 2 (deep link-ից).** New password + confirm + «Save» → «Password updated» → Sign in։
- **Error.** Link-ի ժամկետը անցել է → «This link expired» + «Send a new link»։

### 4.5 Home ✅ prototype
- **Layout.** Header (logo + search), «Hi {name}, what are you creating today?», 3 shortcut card (Create a photo — լայն, Make a Reel, Find my outfit), «For you» carousel, (P1) «Try a beauty look»։
- **Guest.** «Hi there»։ For you = featured content։
- **Empty For you.** Չի լինում (fallback՝ featured)։
- **Pull to refresh.** ✅

### 4.6 Explore / Pose library ✅ prototype
- **Layout.** Search, segment (Poses · Reels · Style), filter chips (location), «More filters» sheet (people, category, difficulty), արդյունքների քանակ, 2-սյուն grid, infinite scroll (20 հատ մեկ անգամ)։
- **Empty (filter).** «No poses here yet» + «Clear filters»։ Prototype-ում «Travel» chip-ը ցույց է տալիս այս վիճակը։
- **Search.** Debounce 300 ms, վերջին որոնումները, «No results for “x”» + առաջարկվող tag-եր։

### 4.7 Pose detail ✅ prototype
- **Layout.** Hero նկար (swipe, եթե մի քանիսն են), Back, Share, Save (toggle, optimistic)։ Tag-եր, title, 4 քայլ (Hands, Body, Gaze, Camera), tip, «Was this useful?» 👍/👎, «Similar poses» carousel։
- **Save long-press.** Բացում է «Save to collection» sheet։
- **Guest Save.** Sign-in sheet։

### 4.8 Reel ideas / storyboard ✅ prototype
- **List.** Նույն կառուցվածքը, ինչ Pose library-ը՝ filter ըստ նպատակի (outfit, beauty, travel, day-in-my-life, product)։
- **Detail.** Meta (type, goal, տևողություն, դժվարություն), Hook card (մուգ), Storyboard (3–8 ShotRow), Audio tip, Caption + Copy (toast «Copied»), Hashtags (copy all), Save, 👍/👎։
- **«Shooting mode» (P1).** Մեծ տառերով մեկ կադր էկրանին, swipe հաջորդին, էկրանը չի անջատվում։

### 4.9 Style library / Outfit detail ✅ prototype (detail)
- **List.** Filter ըստ style և occasion, grid (3:4 նկարներ)։
- **Detail.** Hero, meta, Palette, The pieces (list), Accessories, Styling tip, «Pose this look» (կապված պոզեր), Save, 👍/👎։

### 4.10 Beauty library / detail — v1.1 (spec only)
- Նույն կառուցվածքը, ինչ Style-ը՝ filter ըստ look-ի (natural, evening, soft glam, trend) և մազերի երկարության։
- Detail-ում՝ քայլեր, products-ի ընդհանուր անուններ (առանց բրենդների MVP-ում), **disclaimer**՝ «Tips are for inspiration, not medical or skin-care advice»։

### 4.11 Saved ✅ prototype
- **Layout.** Title + «New collection» (+), collections carousel, filter tabs (All · Poses · Reels · Outfits), grid։
- **Empty.** «Nothing saved yet. Tap the bookmark on any idea.» + «Explore ideas»։
- **Offline.** Saved-ը աշխատում է cache-ից, banner «Offline»։
- **Collection detail.** Վերանվանել, ջնջել (հաստատմամբ), item-ները հեռացնել swipe-ով։
- **Guest.** «Sign in to save ideas» + կոճակներ։

### 4.12 Moodboard — v1.1 (spec only)
- MVP-ում collections-ը փոխարինում է moodboard-ին։ v1.1՝ masonry layout, tag-եր (color, vibe, location, style, season, occasion), cover, share link։

### 4.13 Profile ✅ prototype
- **Layout.** Avatar (սկզբնատառ, առանց photo upload MVP-ում), անուն, email, stats (Saved, Collections, Rated), My vibe chips + Edit, Settings list, Log out, Delete account։

### 4.14 Settings (Profile-ի մեջ)
- Account (name, email, change password), Preferences, Share usage analytics (switch ✅ prototype), Notifications (P1), Language (P1), Send feedback (category + տեքստ ≤ 1000), Privacy policy, Terms, App version։
- **Delete account.** 2 քայլ՝ բացատրություն («Your saved ideas will be deleted within 30 days») → type «DELETE» կամ Face ID → հաստատում → logout։

### 4.15 Subscription / paywall — v1.1 (spec only)
- Մեծ վերնագիր, 3 premium առավելություն, Monthly/Yearly ընտրություն (yearly՝ «best value»), «Start free trial» (եթե լինի), Restore purchases, Terms/Privacy link-եր (store-ի պահանջ), Close (X) միշտ տեսանելի։ Գները գալիս են store-ից (ոչ hardcoded)։

### 4.16 Notifications — v1.1 (spec only)
- **Permission.** Ոչ առաջին բացման ժամանակ, այլ 3-րդ save-ից հետո, մեր սեփական բացատրող էկրանով, հետո system prompt։
- **Inbox.** «Daily idea», «New poses for Café»՝ ցանկ, կարդացված/չկարդացված, empty state։

## 5. Accessibility checklist

- [x] Բոլոր գույնային զույգերը ≥ 4.5:1 (հաշվարկված)
- [x] Touch target-ներ ≥ 44 px
- [x] Icon-only կոճակներ՝ `aria-label` / `accessibilityLabel`
- [x] Ընտրված վիճակը ոչ միայն գույնով (filled background + `aria-pressed`)
- [ ] Dynamic Type 200%-ով ստուգում (Phase 8, իրական սարքի վրա)
- [ ] VoiceOver/TalkBack flow ստուգում (Phase 11)
- [ ] Նկարների alt text (`media_assets.alt_text`)՝ պարտադիր publish-ի համար (admin-ում)

## 6. Ինչ է ստուգվել և ինչ ոչ

- Prototype-ը հրապարակված է և բաղկացած է 11 artboard-ից (design system + 10 էկրան)։ Interactive տարրեր. interests ընտրություն, Saved filter-ներ, location filter-ներ (ներառյալ empty state), Save toggle, 👍/👎, Copy caption, analytics switch, էկրանների միջև link-եր։
- Գույների contrast-ը հաշվարկվել է WCAG բանաձևով (script-ով)։
- **Չի ստուգվել.** օգտատերերի հետ usability test (առաջարկում եմ 5–10 մարդու հետ, ինչպես կոնցեպտն է ասում), իրական սարքի վրա տեսքը։

## 7. Որոշումներ (Product Owner, 2026-12-02)

1. **Logo.** «VIBE✦» wordmark-ը ժամանակավոր է. վերջնական logo-ի համար կներգրավվի դիզայներ (մինչև Phase 14)։
2. **Լուսանկարներ.** իրական լուսանկարներ՝ միասնական warm, soft լույսով (ոչ illustration)։
3. **Գույներ.** violet-ը մնում է հիմնական, palette-ը դարձել է ավելի գունավոր (տես §2.1)։
