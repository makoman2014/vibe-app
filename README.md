# VIBE✦

> Your daily visual playground. Պոզեր, Reels-ի գաղափարներ և outfit-ներ մեկ հավելվածում։

Այս repo-ն monorepo է (մի քանի հավելված մեկ տեղում), որ կիսում են նույն տիպերը, validation-ը և դիզայնի token-ները։

| Թղթապանակ           | Ինչ է                                                | Տեխնոլոգիա                             |
| ------------------- | ---------------------------------------------------- | -------------------------------------- |
| `apps/mobile`       | iOS/Android հավելված                                 | Expo SDK 54, React Native, expo-router |
| `apps/api`          | Backend API (`/v1`)                                  | NestJS 11, Prisma 6, PostgreSQL 16     |
| `apps/admin`        | Կոնտենտի կառավարման վահանակ                          | Next.js 15                             |
| `packages/shared`   | Ընդհանուր enum-ներ, Zod schema-ներ, design token-ներ | TypeScript, Zod                        |
| `packages/config`   | Ընդհանուր TypeScript կարգավորումներ                  |                                        |
| `docs/`             | PRD, ճարտարապետություն, database, UI/UX              |                                        |
| `design/prototype/` | Էկրանների interactive prototype                      |                                        |

## Ինչ է պետք համակարգչում

- **Node.js 22** (`.nvmrc`-ում է։ `nvm use`)
- **pnpm 10** (`corepack enable` բավական է, տարբերակը վերցվում է `package.json`-ից)
- **Docker** (տեղական PostgreSQL-ի և email-ի փորձարկման համար)
- Mobile-ի համար՝ **Xcode** (iOS Simulator) կամ Android Studio (Emulator)։ Expo Go-ն չի բավարարում, քանի որ հավելվածն ունի native կարգավորումներ (config plugin-ներ)

## Առաջին գործարկում

```bash
# 1. Կախվածությունների տեղադրում
corepack enable
pnpm install

# 2. Տեղական database (PostgreSQL 16) և Mailpit (email-ների դիտում՝ http://localhost:8025)
pnpm db:up

# 3. Environment ֆայլեր։ .env.example-ը պատճենում ենք, իրական ֆայլը Git չի մտնում
cp apps/api/.env.example apps/api/.env
cp apps/admin/.env.example apps/admin/.env.local
cp apps/mobile/.env.example apps/mobile/.env

# 4. Database-ի կառուցվածք և փորձնական տվյալներ
pnpm db:migrate
pnpm db:seed          # նաև ստեղծում է նկարները (apps/api/.local-media)

# 5. Բոլոր հավելվածները միասին
pnpm dev
```

Գործարկելուց հետո՝

- API: http://localhost:3000/v1/health (API փաստաթղթերը՝ http://localhost:3000/docs, միայն ոչ production միջավայրում)
- Admin: http://localhost:3001
- Mobile (iOS Simulator): `pnpm --filter @vibe/mobile ios`։ Առաջին անգամ build-ը տևում է մի քանի րոպե, հետո JS-ի փոփոխությունները երևում են անմիջապես։ Եթե API-ն այլ port-ի վրա է, փոխեք `EXPO_PUBLIC_API_URL`-ը `apps/mobile/.env`-ում
- **Նկարներ.** տեղական միջավայրում նկարները պահվում են `apps/api/.local-media`-ում, API-ն ինքն է դրանք տալիս (`STORAGE_DRIVER=local`)։ Իրական iPhone-ի վրա `apps/api/.env`-ում `CDN_BASE_URL`-ը և `apps/mobile/.env`-ում `EXPO_PUBLIC_API_URL`-ը պետք է օգտագործեն Mac-ի LAN IP-ն (օր.՝ `http://192.168.1.20:3000/...`), ոչ `localhost`։ `pnpm db:images --photos`-ը փոխարինում է նկարները իրական լուսանկարներով Openverse-ից (միայն Public Domain / CC0, հեղինակը և աղբյուրը պահվում են)
- `ios/` և `android/` թղթապանակները ստեղծվում են ավտոմատ (`expo prebuild`) և Git չեն մտնում։ Native փոփոխությունները արվում են config plugin-ներով (`apps/mobile/plugins/`), օրինակ iOS 27-ի UIScene ուղղումը

## Հիմնական հրամաններ

| Հրաման                             | Ինչ է անում                                |
| ---------------------------------- | ------------------------------------------ |
| `pnpm dev`                         | Գործարկում է բոլոր հավելվածները            |
| `pnpm build`                       | Build բոլոր package-ների համար             |
| `pnpm lint`                        | Կոդի ոճի և սխալների ստուգում               |
| `pnpm typecheck`                   | TypeScript տիպերի ստուգում                 |
| `pnpm test`                        | Unit թեստեր                                |
| `pnpm --filter @vibe/api test:e2e` | API-ի e2e թեստեր (պահանջում է database)    |
| `pnpm format`                      | Կոդի ավտոմատ ձևաչափում (Prettier)          |
| `pnpm db:up` / `pnpm db:down`      | Տեղական database-ի միացում/անջատում        |
| `pnpm db:images [--photos]`        | Seed-ի նկարները (illustration / լուսանկար) |

## Գաղտնիքներ (secrets)

- Իրական բանալիներ, գաղտնաբառեր և token-ներ **երբեք** չեն գրվում կոդում և չեն մտնում Git։ `.gitignore`-ը արգելափակում է բոլոր `.env*` ֆայլերը, բացի `.env.example`-ից։
- `.env.example` ֆայլերում միայն փոփոխականների անուններն են և տեղական, անվտանգ արժեքներ։
- Staging/production գաղտնիքները պահվում են hosting-ի (Render, Expo EAS) և GitHub Actions-ի secrets-ում։ Կարգավորվում են Փուլ 7-ում։
- Mobile-ում `EXPO_PUBLIC_*` փոփոխականները մտնում են հավելվածի մեջ և տեսանելի են բոլորին, ուստի դրանցում գաղտնիք չի լինում։

## Որակի ստուգում (CI)

Յուրաքանչյուր Pull Request-ի վրա GitHub Actions-ը (`.github/workflows/ci.yml`) ավտոմատ ստուգում է՝

1. Ձևաչափը, lint-ը, տիպերը, unit թեստերը և build-ը
2. Migration-ները մաքուր PostgreSQL-ի վրա, schema-ի և migration-ների համապատասխանությունը (drift check)
3. Seed-ը երկու անգամ (պետք է կրկնվի առանց սխալի)
4. API-ի e2e թեստերը իրական database-ի հետ

Աշխատանքի կանոնները (branch-ներ, commit-ներ, PR)՝ [CONTRIBUTING.md](CONTRIBUTING.md)։

## Փաստաթղթեր

- [PRD](docs/PRD.md), [User stories](docs/USER_STORIES.md), [MVP scope](docs/MVP_SCOPE.md), [Roadmap](docs/PRODUCT_ROADMAP.md)
- [Ճարտարապետություն](docs/ARCHITECTURE.md), [System diagram](docs/SYSTEM_DIAGRAM.md), [Tech stack](docs/TECH_STACK.md)
- [Database](docs/DATABASE.md), [UI/UX](docs/UI_UX_DESIGN.md)
