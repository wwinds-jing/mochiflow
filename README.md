# MochiFlow

[![CI](https://github.com/wwinds-jing/mochiflow/actions/workflows/ci.yml/badge.svg)](https://github.com/wwinds-jing/mochiflow/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Biến những công việc lặp đi lặp lại thành **một file skill `.md` duy nhất (AI Manual Playbook)** để thả vào Web AI (Gemini, Claude, ChatGPT) đọc và dẫn dắt người dùng từng bước.

- **Live App (Desktop & Mobile PWA)**: https://mochiflow-studio.cloud.run _(URL dự phòng mặc định: https://mochiflow-5ki7t76ryq-as.a.run.app)_
- **Trạng thái hiện tại**: ✅ **Release 1 Verified (`cp-05-r1-verified`)** — Local-First 3D Studio & Offline Mobile PWA hoàn chỉnh.

## Kiến trúc Monorepo

```text
mochiflow/
├── packages/
│   └── skill-engine/   # Pure TypeScript engine dùng chung FE & BE (schema, validator, compiler, eval auditor, playtest, 7 templates VI/EN)
├── apps/
│   ├── web/            # Vite + React + Tailwind + Three.js (R3F) + PWA (Warm Cream Milk Pastel) + Playwright E2E
│   └── api/            # Node.js Hono API skeleton (dành cho Release 2: Auth, Sync, Share, BYOK Polish)
├── deploy/
│   └── web/            # Zero-dependency Node.js 22 static PWA server cho Cloud Run (--no-build)
├── scripts/
│   └── eval/           # Hybrid Playbook Eval Harness (Eval Kit generator + BYOK multi-turn CLI)
└── docs/               # Toàn bộ đặc tả, kiến trúc, báo cáo QA/Eval, ảnh preview và bộ Eval Kit 14 file .md
```

## Kho Tài liệu (`docs/`)

- [MASTER_BLUEPRINT.md](./docs/MASTER_BLUEPRINT.md) — Đặc tả sản phẩm, Scope R1/R2, Kiến trúc BE/FE, ERD, WBS, User Stories, Execution DAG & Testing Loop
- [ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Tổng quan kiến trúc, 6 node lõi & 5 lớp bảo vệ `.md`
- [CHECKPOINTS_AND_HANDOFF.md](./docs/CHECKPOINTS_AND_HANDOFF.md) — Nhật ký toàn bộ Git Checkpoints, hướng dẫn redeploy & điểm nối sang Wave 5
- [RELEASE_1_QA_REPORT.md](./docs/RELEASE_1_QA_REPORT.md) — Báo cáo kiểm định Release 1 (56/56 unit & golden, 5/5 Playwright E2E, Mobile Lighthouse A11y/BP/SEO 100) kèm ảnh chụp thật
- [PLAYBOOK_EVAL_REPORT.md](./docs/PLAYBOOK_EVAL_REPORT.md) — Báo cáo chi tiết 28 kịch bản Eval + A/B `hybrid_xml` vs `pure_markdown`
- [eval-kit/README.md](./docs/eval-kit/README.md) — Bộ 14 file `.md` + 7 kịch bản 5 lượt để test thực chiến 0đ trên Gemini / Claude / ChatGPT

## Lệnh phát triển cục bộ

```bash
pnpm install        # Cài đặt phụ thuộc toàn workspace
pnpm dev:web        # Chạy Frontend PWA (Release 1 không cần bật DB)
pnpm dev:api        # Chạy Backend Hono API
pnpm build          # Build tuần tự skill-engine -> web & api
pnpm build:deploy   # Build toàn workspace và đóng gói apps/web/dist -> deploy/web/dist
pnpm typecheck      # Kiểm tra TypeScript toàn monorepo
pnpm lint           # Kiểm tra ESLint
pnpm test           # Chạy Vitest toàn monorepo (56/56 unit & golden tests)
pnpm test:e2e       # Chạy Playwright E2E (5 kịch bản Desktop, Mobile round-trip, WebGL fallback, Offline PWA, 3D/2D stress)
pnpm eval:kit       # Chạy A/B Playbook Benchmark & xuất bộ docs/eval-kit/
pnpm eval:byok      # Chạy multi-turn eval tự động bằng GEMINI_API_KEY / OPENAI_API_KEY / ANTHROPIC_API_KEY (zero-retention)
pnpm format:check   # Kiểm tra định dạng Prettier
```

## Bản đồ Git Checkpoint

| Tag                 | Trạng thái | Mốc hoàn thành                                                                 |
| :------------------ | :--------: | :----------------------------------------------------------------------------- |
| `cp-01-bootstrap`   |     ✅     | Wave 0 — Monorepo skeleton, brand tokens, Docker Compose, CI workflow          |
| `cp-02-engine`      |     ✅     | Wave 1 — `packages/skill-engine` hoàn chỉnh + 7 templates song ngữ VI/EN       |
| `cp-03-studio-3d`   |     ✅     | Wave 2 — Desktop 3D Isometric Studio + HUD Inspector + IndexedDB + 2D Fallback |
| `cp-04-mobile-pwa`  |     ✅     | Wave 3 — Mobile Vertical Step-Card + Mini-Stage 3D + Offline PWA + Handoff     |
| `cp-05-r1-verified` |     ✅     | Wave 4 — Hoàn tất Release 1 sau Testing Loop 2 tầng (100/100 Eval, 5/5 E2E)    |
| `cp-05-r1-docs`     |     ✅     | Wave 4 — Lưu trữ trọn bộ tài liệu, báo cáo QA/Eval & ảnh chụp Release 1        |
| `cp-06-r2-backend`  |     ⏳     | Wave 5 — Release 2 Backend Auth + Cloud Sync + Share/Remix + BYOK Proxy        |
| `cp-07-r2-verified` |     ⏳     | Wave 6 — Kiểm định toàn hệ thống Release 2                                     |

## Giấy phép

Phát hành theo [MIT License](./LICENSE).
