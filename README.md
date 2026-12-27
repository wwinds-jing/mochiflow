# MochiFlow

Biến những công việc lặp đi lặp lại thành **một file skill `.md` duy nhất (AI Manual Playbook)** để thả vào Web AI (Gemini, Claude, ChatGPT) đọc và dẫn dắt người dùng từng bước.

## Kiến trúc Monorepo

```text
mochiflow/
├── packages/
│   └── skill-engine/   # Pure TypeScript engine dùng chung FE & BE (schema, validator, compiler, playtest, templates)
├── apps/
│   ├── web/            # Vite + React + Tailwind + Three.js (R3F) + PWA (Warm Cream Milk Pastel)
│   └── api/            # Node.js Hono API skeleton (dành cho Release 2: Auth, Sync, Share, BYOK Polish)
└── docs/
    └── ARCHITECTURE.md # Tài liệu đặc tả, kiến trúc, DAG triển khai và bản đồ checkpoint
```

## Lệnh phát triển cục bộ

```bash
pnpm install        # Cài đặt phụ thuộc toàn workspace
pnpm dev:web        # Chạy Frontend PWA (Release 1 không cần bật DB)
pnpm dev:api        # Chạy Backend Hono API
pnpm build          # Build tuần tự skill-engine -> web & api
pnpm typecheck      # Kiểm tra TypeScript toàn monorepo
pnpm lint           # Kiểm tra ESLint
pnpm test           # Chạy Vitest toàn monorepo
pnpm format:check   # Kiểm tra định dạng Prettier
```

## Bản đồ Git Checkpoint

| Tag                 | Mốc hoàn thành                                                             |
| :------------------ | :------------------------------------------------------------------------- |
| `cp-01-bootstrap`   | Wave 0 — Monorepo skeleton, brand tokens, Docker Compose, CI workflow      |
| `cp-02-engine`      | Wave 1 — `packages/skill-engine` hoàn chỉnh + templates VI/EN              |
| `cp-03-studio-3d`   | Wave 2 — Desktop 3D Isometric Studio + HUD Inspector + IndexedDB           |
| `cp-04-mobile-pwa`  | Wave 3 — Mobile Vertical Step-Card + Mini-Stage 3D + Offline PWA + Handoff |
| `cp-05-r1-verified` | Wave 4 — Hoàn tất Release 1 sau Testing Loop 2 tầng                        |
| `cp-06-r2-backend`  | Wave 5 — Release 2 Backend Auth + Cloud Sync + Share + BYOK Proxy          |
| `cp-07-r2-verified` | Wave 6 — Kiểm định toàn hệ thống Release 2                                 |
