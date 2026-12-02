# VIBE — System Diagrams (Phase 3)

**Տարբերակ.** 0.1 · 2026-12-02
Դիագրամները Mermaid ձևաչափով են։ GitHub-ը դրանք ավտոմատ ցուցադրում է որպես նկար։ Կարելի է նաև դիտել https://mermaid.live-ում՝ copy/paste անելով։

Բովանդակություն.
1. High-level architecture
2. Component diagram (backend modules)
3. Database ERD (նախնական)
4. Authentication flow
5. API request flow
6. Media upload flow
7. AI request flow (v1.1)
8. Deployment / CI-CD flow

---

## 1. High-level architecture

```mermaid
flowchart LR
    subgraph Clients
        M[Mobile app<br/>Expo / React Native]
        A[Admin panel<br/>Next.js]
    end

    subgraph Backend["VIBE backend (Render)"]
        API[VIBE API<br/>NestJS]
    end

    subgraph Data
        DB[(PostgreSQL<br/>Neon)]
        R2[(Cloudflare R2<br/>media)]
    end

    CDN[Cloudflare CDN]
    MAIL[Resend<br/>email]
    AI[Claude API<br/>v1.1]
    RC[RevenueCat<br/>v1.1]
    PUSH[Expo Push<br/>v1.1]
    OBS[Sentry + PostHog]

    M -- HTTPS / JSON --> API
    A -- HTTPS / JSON --> API
    M -- images --> CDN
    A -- presigned upload --> R2
    CDN --> R2
    API --> DB
    API -- presigned URLs --> R2
    API --> MAIL
    API -.->|v1.1| AI
    RC -.->|webhooks| API
    API -.->|v1.1| PUSH
    M --> OBS
    API --> OBS
```

**Բացատրություն.** Mobile app-ը տվյալները ստանում է API-ից, իսկ նկարները՝ ուղիղ CDN-ից (արագ և էժան)։ Admin-ը նկարները բեռնում է ուղիղ R2, բայց միայն API-ի տված ժամանակավոր (presigned) հղումով։ Կետագծով կապերը v1.1-ի համար են։

## 2. Component diagram (backend modules)

```mermaid
flowchart TB
    subgraph API["VIBE API (NestJS)"]
        direction TB
        subgraph Cross["Cross-cutting"]
            G[JwtAuthGuard / RolesGuard]
            T[Throttler]
            V[Validation pipe]
            E[Exception filter]
            L[Logger / request-id]
        end
        AUTH[auth]
        USERS[users]
        PREF[preferences]
        CAT[categories]
        CONT[content<br/>poses · reels · outfits]
        SRCH[search]
        SAVES[saves + collections]
        FB[feedback]
        MEDIA[media]
        ADMIN[admin]
        AUDIT[audit]
        HEALTH[health]
        NOTIF[notifications v1.1]
        SUBS[subscriptions v1.1]
        AIM[ai v1.1]
        PRISMA[PrismaService]
    end

    AUTH --> USERS
    ADMIN --> CONT
    ADMIN --> MEDIA
    ADMIN --> AUDIT
    SRCH --> CONT
    SAVES --> CONT
    FB --> CONT
    AIM --> CONT
    AUTH & USERS & PREF & CAT & CONT & SAVES & FB & MEDIA & AUDIT & SUBS & NOTIF & AIM --> PRISMA
    PRISMA --> DB[(PostgreSQL)]
```

**Բացատրություն.** Ամեն module-ը իր գործն է անում և տվյալներին դիմում է PrismaService-ի միջոցով։ Cross-cutting մասերը (guards, validation, errors) աշխատում են բոլոր request-ների վրա։

## 3. Database ERD (նախնական, մանրամասնը՝ Phase 4)

```mermaid
erDiagram
    users ||--o{ auth_identities : has
    users ||--o{ refresh_tokens : has
    users ||--|| user_preferences : has
    users ||--o{ saved_items : saves
    users ||--o{ collections : owns
    users ||--o{ content_reactions : rates
    users ||--o{ feedback : sends
    users ||--o{ audit_logs : "acts (admin)"

    categories ||--o{ content_items : groups
    content_items ||--o| pose_details : "type=pose"
    content_items ||--o| reel_details : "type=reel"
    content_items ||--o| outfit_details : "type=outfit"
    reel_details ||--o{ reel_shots : contains
    content_items }o--o{ tags : "content_tags"
    content_items ||--o{ content_media : shows
    media_assets ||--o{ content_media : used_in
    content_items ||--o{ saved_items : saved_as
    collections ||--o{ collection_items : contains
    content_items ||--o{ collection_items : in
    content_items ||--o{ content_reactions : receives

    users {
        uuid id PK
        citext email UK
        text password_hash
        text display_name
        user_role role
        boolean age_confirmed
        timestamptz deleted_at
        timestamptz created_at
    }
    content_items {
        uuid id PK
        content_type type
        text slug UK
        text title
        text summary
        uuid category_id FK
        content_status status
        boolean is_premium
        tsvector search_vector
        timestamptz published_at
    }
    reel_shots {
        uuid id PK
        uuid reel_id FK
        int position
        text description
        text camera_angle
        text movement
        int duration_sec
    }
    media_assets {
        uuid id PK
        text storage_key
        text source
        text license
        text credit
        int width
        int height
    }
    saved_items {
        uuid user_id PK
        uuid content_id PK
        timestamptz created_at
    }
```

## 4. Authentication flow

### 4a. Email login + token refresh

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant M as Mobile app
    participant API as VIBE API
    participant DB as PostgreSQL

    U->>M: email + password
    M->>API: POST /v1/auth/login
    API->>API: rate limit check
    API->>DB: find user by email
    API->>API: argon2.verify(password, hash)
    alt valid
        API->>DB: store hash(refresh token), family id
        API-->>M: 200 {accessToken (15 min), refreshToken (30 d)}
        M->>M: refreshToken → SecureStore, accessToken → memory
    else invalid
        API-->>M: 401 INVALID_CREDENTIALS (generic)
    end

    Note over M,API: Later — access token expired
    M->>API: GET /v1/me/saves (expired token)
    API-->>M: 401 TOKEN_EXPIRED
    M->>API: POST /v1/auth/refresh {refreshToken}
    API->>DB: find hash, check not revoked
    alt token valid
        API->>DB: revoke old, store new (rotation)
        API-->>M: 200 {new accessToken, new refreshToken}
        M->>API: retry GET /v1/me/saves
    else token reused / revoked
        API->>DB: revoke whole token family
        API-->>M: 401 → user logged out
    end
```

### 4b. Sign in with Apple / Google

```mermaid
sequenceDiagram
    autonumber
    participant M as Mobile app
    participant P as Apple / Google
    participant API as VIBE API
    participant DB as PostgreSQL

    M->>P: native sign-in
    P-->>M: ID token (signed JWT)
    M->>API: POST /v1/auth/oauth/apple {idToken}
    API->>P: fetch public keys (cached)
    API->>API: verify signature, audience, expiry
    API->>DB: find auth_identity (provider, subject)
    alt exists
        API->>DB: load user
    else new
        API->>DB: create user + auth_identity (transaction)
    end
    API-->>M: 200 {accessToken, refreshToken, isNewUser}
```

## 5. API request flow

```mermaid
sequenceDiagram
    autonumber
    participant M as Mobile app
    participant CF as Cloudflare (TLS)
    participant API as NestJS
    participant G as Guards / Pipes
    participant S as Service
    participant DB as PostgreSQL

    M->>CF: GET /v1/poses?location=cafe (HTTPS, Bearer token)
    CF->>API: forward
    API->>API: request-id, logger
    API->>G: Throttler → JwtAuthGuard (optional) → ValidationPipe
    alt invalid input
        G-->>M: 400 VALIDATION_ERROR {details}
    else ok
        G->>S: PosesService.list(filters, cursor, userId?)
        S->>DB: SELECT ... WHERE status='published' LIMIT 21
        DB-->>S: rows
        S->>S: map to DTO + CDN image URLs + isSaved
        S-->>API: {items, nextCursor}
        API-->>M: 200 JSON + Cache-Control / ETag
    end
    Note over API: Errors → Exception filter → {error:{code,message}} + Sentry
```

## 6. Media upload flow (admin)

```mermaid
sequenceDiagram
    autonumber
    participant AD as Admin panel
    participant API as VIBE API
    participant R2 as Cloudflare R2
    participant DB as PostgreSQL
    participant CDN as Cloudflare CDN

    AD->>API: POST /v1/admin/media/upload-url {fileName, mimeType, size}
    API->>API: RolesGuard (editor/admin), check type ∈ jpg/png/webp, size ≤ 10 MB
    API-->>AD: {uploadUrl (presigned, 10 min), storageKey}
    AD->>R2: PUT file → uploadUrl
    R2-->>AD: 200
    AD->>API: POST /v1/admin/media {storageKey, source, license, credit}
    API->>R2: HEAD object (verify exists, real size/type)
    API->>DB: insert media_assets + audit_log
    API-->>AD: 201 {mediaId, previewUrl}
    Note over CDN,R2: Mobile later loads<br/>cdn.vibe.app/<key>?w=400&format=webp
```

## 7. AI request flow (v1.1)

```mermaid
sequenceDiagram
    autonumber
    participant M as Mobile app
    participant API as VIBE API (ai module)
    participant DB as PostgreSQL
    participant C as Claude API

    M->>API: POST /v1/ai/reel-script {topic, mood, durationSec}
    API->>API: auth + validate input (length, allowed topics)
    API->>DB: check daily quota (ai_usage)
    alt quota exceeded
        API-->>M: 429 AI_QUOTA_EXCEEDED + curated suggestions
    else ok
        API->>DB: cache lookup (hash of normalized input)
        alt cache hit
            API-->>M: 200 cached script
        else cache miss
            API->>C: messages request (server-side key, timeout 20s)
            alt success
                C-->>API: JSON script
                API->>API: validate against schema
                API->>DB: save ai_usage (tokens, cost) + cache
                API-->>M: 200 script
            else error / timeout / invalid
                API->>DB: log failure
                API-->>M: 200 fallback curated scripts (flag: fallback=true)
            end
        end
    end
```

## 8. Deployment / CI-CD flow

```mermaid
flowchart LR
    DEV[Developer<br/>feature branch] -->|pull request| GH[GitHub]
    GH --> CI{GitHub Actions<br/>lint · typecheck · tests · build}
    CI -->|fail| DEV
    CI -->|pass + review| MAIN[merge to main]
    MAIN --> STG[Auto deploy<br/>API + admin → staging]
    STG --> MIG1[prisma migrate deploy<br/>staging DB]
    MAIN --> EASP[EAS build<br/>preview → TestFlight / Play internal]
    STG --> QA[QA / smoke tests]
    QA -->|PO approval| TAG[release tag vX.Y.Z]
    TAG --> PROD[Deploy API + admin<br/>→ production]
    PROD --> MIG2[prisma migrate deploy<br/>production DB]
    TAG --> EASR[EAS production build<br/>→ store review]
    PROD --> MON[Sentry · uptime · PostHog]
```

**Rollback.** API-ի համար՝ Render-ում նախորդ deploy-ին վերադարձ (1 click)։ Database migrations-ը գրվում են backward-compatible (նախ ավելացնել, հետո ջնջել հաջորդ release-ում)։ Mobile JS bug-երի համար՝ EAS Update-ով նախորդ bundle-ին վերադարձ։
