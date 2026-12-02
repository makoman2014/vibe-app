# VIBE — User Stories

**Տարբերակ.** 0.1 · 2026-12-02
Ձևաչափ. «Որպես <ով>, ուզում եմ <ինչ>, որպեսզի <ինչու>»։ Յուրաքանչյուր story ունի acceptance criteria (AC) և priority (P0 = MVP, P1 = v1.1, P2 = ավելի ուշ)։ ID-ները կապված են PRD-ի FR-ների հետ։

---

## Epic 1 — Account և Authentication

**US-1.1 (P0) Գրանցում email-ով** · FR-AUTH-1, FR-AUTH-7
Որպես նոր օգտատեր, ուզում եմ գրանցվել email-ով և password-ով, որպեսզի պահեմ իմ գաղափարները։
- AC1. Email-ը պետք է լինի վավեր ձևաչափով, password-ը՝ առնվազն 8 նիշ։
- AC2. Պետք է նշել, որ 16 տարեկան կամ մեծ եմ, և ընդունել Terms/Privacy-ն։
- AC3. Եթե email-ն արդեն գրանցված է, տեսնում եմ հստակ սխալ։
- AC4. Հաջող գրանցումից հետո մուտք եմ գործում ավտոմատ։

**US-1.2 (P0) Մուտք Apple/Google-ով** · FR-AUTH-2, FR-AUTH-3
Որպես օգտատեր, ուզում եմ մուտք գործել Apple կամ Google account-ով, որպեսզի չհիշեմ նոր password։
- AC1. iOS-ում Apple կոճակը ցուցադրվում է, Android-ում՝ Google-ը (iOS-ում երկուսն էլ)։
- AC2. Առաջին մուտքը ստեղծում է account, հաջորդները՝ մուտք են գործում նույն account-ով։

**US-1.3 (P0) Մուտք email-ով** · FR-AUTH-1
- AC1. Սխալ password-ի դեպքում տեսնում եմ ընդհանուր սխալ (առանց նշելու՝ email-ն է սխալ, թե password-ը)։
- AC2. 5 սխալ փորձից հետո մուտքը ժամանակավոր սահմանափակվում է (rate limit)։
- AC3. Session-ը պահպանվում է app-ը փակելուց հետո։

**US-1.4 (P0) Password recovery** · FR-AUTH-4
Որպես օգտատեր, որը մոռացել է password-ը, ուզում եմ վերականգնել այն email-ով։
- AC1. Reset link-ը գործում է 1 ժամ և միայն մեկ անգամ։
- AC2. Պատասխանը նույնն է՝ անկախ նրանից, email-ը գրանցված է, թե ոչ։

**US-1.5 (P0) Guest mode** · FR-AUTH-5
Որպես նոր այցելու, ուզում եմ դիտել content-ը առանց գրանցման, որպեսզի նախ հասկանամ app-ի արժեքը։
- AC1. Guest-ը կարող է դիտել Home, Pose, Reel, Style։
- AC2. Save սեղմելիս բացվում է գրանցման էկրան, գրանցումից հետո գաղափարը պահվում է։

**US-1.6 (P0) Logout և account deletion** · FR-AUTH-6
- AC1. Settings-ում կա Log out։
- AC2. Settings-ում կա Delete account՝ հաստատմամբ, որը ջնջում է անձնական տվյալները 30 օրվա ընթացքում։

## Epic 2 — Onboarding և Preferences

**US-2.1 (P0) Onboarding** · FR-ONB-1
Որպես նոր օգտատեր, ուզում եմ արագ հասկանալ՝ ինչ է անում VIBE-ը։
- AC1. Մինչև 3 intro էկրան, կարելի է Skip անել։

**US-2.2 (P0) Հետաքրքրությունների ընտրություն** · FR-ONB-2
- AC1. Կարող եմ ընտրել 1–5 հետաքրքրություն (photos, fashion, beauty, video, travel)։
- AC2. Ընտրությունը պահվում է և ազդում է «For you» բաժնի վրա։

**US-2.3 (P0) Նպատակի ընտրություն** · FR-ONB-3
- AC1. Ընտրում եմ «Ուզում եմ նկարվել», «Ուզում եմ Reel անել» կամ «Ուզում եմ outfit ընտրել»։
- AC2. Onboarding-ից հետո բացվում է այդ նպատակին համապատասխան էկրանը։

**US-2.4 (P0) Preferences-ի փոփոխություն** · FR-ONB-4
- AC1. Profile → Preferences-ից կարող եմ փոխել հետաքրքրությունները ցանկացած պահի։

## Epic 3 — Home

**US-3.1 (P0) Արագ սկիզբ** · FR-HOME-1, FR-HOME-2
Որպես օգտատեր, ուզում եմ Home-ից 1–2 tap-ով հասնել իմ նպատակին։
- AC1. Home-ում կա «What are you creating today?» և 3 մեծ shortcut card։
- AC2. Յուրաքանչյուր card բացում է համապատասխան բաժինը՝ մեկ tap-ով։

**US-3.2 (P0) For you** · FR-HOME-3
- AC1. Ցուցադրվում է 6–10 գաղափար՝ ընտրված preferences-ով։
- AC2. Եթե preferences չկան, ցուցադրվում են featured գաղափարներ։

## Epic 4 — POSE

**US-4.1 (P0) Պոզերի դիտում կատեգորիայով** · FR-POSE-1
Որպես օգտատեր, ուզում եմ տեսնել պոզեր կատեգորիաներով, որպեսզի արագ գտնեմ անհրաժեշտը։
- AC1. Կատեգորիաներ՝ selfie, full-body, mirror, seated, walking, candid։
- AC2. Grid-ը բեռնվում է pagination-ով, նկարները՝ placeholder-ով մինչև բեռնվելը։

**US-4.2 (P0) Filter ըստ իրավիճակի** · FR-POSE-2
- AC1. Filter՝ location (café, street, nature, event, travel) և people (solo, couple, friends)։
- AC2. Filter-ները կարելի է համադրել, արդյունք չլինելու դեպքում ցուցադրվում է empty state։

**US-4.3 (P0) Pose detail** · FR-POSE-3
Որպես օգտատեր, ուզում եմ տեսնել պոզի հստակ հրահանգը, որպեսզի կարողանամ կրկնել այն։
- AC1. Ցուցադրվում են՝ նկար, ձեռքեր, մարմնի անկյուն, հայացք, camera placement, tip-եր։
- AC2. Կան Save, Share, 👍/👎 կոճակներ։
- AC3. Ցուցադրվում են 3–6 նման պոզ։

## Epic 5 — CREATE (Reel ideas)

**US-5.1 (P0) Reel գաղափարներ ըստ նպատակի** · FR-REEL-1
Որպես creator, ուզում եմ գտնել Reel գաղափար ըստ իմ նպատակի։
- AC1. Նպատակներ՝ outfit, beauty, travel, day-in-my-life, product showcase։

**US-5.2 (P0) Storyboard** · FR-REEL-2, FR-REEL-3
Որպես creator, ուզում եմ քայլ առ քայլ storyboard, որպեսզի նկարահանեմ առանց մտածելու։
- AC1. Ցուցադրվում են hook, 3–8 կադր (ամեն մեկը՝ նկարագրություն, camera angle, շարժում, լույս, վայրկյաններ), caption և hashtag առաջարկներ։
- AC2. Ընդհանուր տևողությունը և դժվարության մակարդակը ցուցադրվում են վերևում։
- AC3. Caption-ը կարելի է copy անել մեկ tap-ով։

**US-5.3 (P1) AI Reel generator** · FR-REEL-4
- AC1. Օգտատերը նշում է թեմա և տրամադրություն, ստանում է նոր սցենար ≤ 15 վայրկյանում։
- AC2. Օրական limit կա, սխալի դեպքում ցուցադրվում են curated այլընտրանքներ։

## Epic 6 — STYLE

**US-6.1 (P0) Outfit-ներ ըստ occasion-ի** · FR-STYLE-1, FR-STYLE-2
- AC1. Filter՝ style (casual, elegant, streetwear, minimalist, party) և occasion։

**US-6.2 (P0) Outfit detail** · FR-STYLE-3
- AC1. Ցուցադրվում են՝ նկար, items-ի ցանկ, գունային palette, accessories, «Pose this look» կապված պոզեր։

## Epic 7 — Save և Collections

**US-7.1 (P0) Save** · FR-SAVE-1
Որպես օգտատեր, ուզում եմ պահել գաղափարը 1 tap-ով։
- AC1. Save կոճակը փոխում է վիճակը անմիջապես (optimistic update), սխալի դեպքում վերադառնում է։

**US-7.2 (P0) Saved էկրան** · FR-SAVE-2
- AC1. Filter ըստ տեսակի (pose, reel, outfit)։
- AC2. Saved items-ը հասանելի են offline։
- AC3. Empty state՝ հրավեր Explore անելու։

**US-7.3 (P0) Collections** · FR-SAVE-3
- AC1. Կարող եմ ստեղծել, վերանվանել, ջնջել collection։
- AC2. Մեկ item-ը կարող է լինել մի քանի collection-ում։

## Epic 8 — Feedback և Share

**US-8.1 (P0) 👍/👎** · FR-FB-1
- AC1. Մեկ օգտատեր՝ մեկ գնահատական մեկ item-ի համար, կարելի է փոխել։

**US-8.2 (P0) Ընդհանուր feedback** · FR-FB-2
- AC1. Settings → Send feedback՝ տեքստ (մինչև 1000 նիշ) և կատեգորիա։

**US-8.3 (P0) Share** · FR-SHARE-1
- AC1. Share-ը բացում է native share sheet՝ link-ով դեպի գաղափարը։

## Epic 9 — Admin

**US-9.1 (P0) Admin login** · FR-ADM-1
Որպես admin, ուզում եմ մուտք գործել առանձին panel, որը հասանելի չէ սովորական օգտատերերին։
- AC1. Միայն admin/editor role-ով account-ները կարող են մուտք գործել։

**US-9.2 (P0) Content CRUD** · FR-ADM-2, FR-ADM-3, FR-ADM-4
Որպես editor, ուզում եմ ավելացնել և խմբագրել պոզեր, Reel-եր, outfit-ներ։
- AC1. Ձևը պահանջում է title, category, image, steps, license/source։
- AC2. Content-ը ունի draft/published status, mobile-ում երևում է միայն published-ը։
- AC3. Image upload-ը ընդունում է JPG/PNG/WebP մինչև 10 MB։

**US-9.3 (P1) Statistics և feedback** · FR-ADM-5
- AC1. Dashboard-ը ցույց է տալիս users, saves, top content, 👍 ratio։

## Epic 10 — v1.1 և ավելի ուշ (ամփոփ)

- **US-10.1 (P1)** GLOW՝ makeup looks և hairstyles disclaimer-ով։
- **US-10.2 (P1)** Moodboards tag-երով։
- **US-10.3 (P1)** Premium subscription (monthly/yearly), restore purchases։
- **US-10.4 (P1)** Push «Daily idea» opt-in-ով։
- **US-10.5 (P2)** AI pose matching, wardrobe upload, shared moodboards, content calendar։
