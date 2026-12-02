# Աշխատանքի կանոններ (Git workflow)

## Branch-ներ

- `main`-ը միշտ աշխատող վիճակում է։ Ուղղակի push `main`-ին չի արվում, միայն Pull Request-ով։
- Նոր աշխատանքը՝ առանձին branch-ում.
  - `feat/<կարճ-նկարագիր>` նոր հնարավորություն (օր.՝ `feat/auth-register`)
  - `fix/<...>` սխալի ուղղում
  - `chore/<...>` կարգավորումներ, կախվածություններ
  - `docs/<...>` միայն փաստաթղթեր

## Commit-ներ

[Conventional Commits](https://www.conventionalcommits.org/) ձևաչափով, անգլերեն.

```
feat(api): add email registration endpoint
fix(mobile): keep saved tab state after reload
chore(deps): bump prisma to 6.19.0
```

Scope-ը՝ `api`, `mobile`, `admin`, `shared`, `db`, `ci`, `docs`։

## Pull Request

1. PR-ը փոքր է և մեկ նպատակով։
2. Նկարագրության մեջ՝ ինչ է փոխվել, ինչու, ինչպես է ստուգվել։
3. CI-ը պետք է կանաչ լինի։ Թեստերը չեն անջատվում կամ բաց չեն թողնվում՝ CI-ը կանաչեցնելու համար։
4. Merge-ը՝ squash-ով, Product Owner-ի հաստատումից հետո։

## Database-ի փոփոխություններ

1. Փոխել `apps/api/prisma/schema.prisma`
2. `pnpm --filter @vibe/api exec prisma migrate dev --create-only --name <անուն>`
3. Ստուգել ստեղծված SQL-ը, անհրաժեշտության դեպքում ավելացնել `-- custom` բլոկներ
4. CI-ի drift check-ը կստուգի, որ schema-ն և migration-ները համընկնում են

Production-ում migration-ները կիրառվում են միայն `prisma migrate deploy`-ով՝ deployment pipeline-ից։

## Անվտանգություն

- Գաղտնիքներ չեն commit-վում։ Եթե պատահաբար commit-վել է, բանալին **անմիջապես փոխվում է** (rotate), միայն ջնջելը բավարար չէ։
- Նոր կախվածություն ավելացնելուց առաջ ստուգվում է դրա վիճակը (պահպանվո՞ւմ է, լիցենզիա)։
