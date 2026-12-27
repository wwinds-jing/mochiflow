# MochiFlow — Nhật ký Checkpoint & Bàn giao Tiếp tục (Release 1 → Release 2)

Tài liệu này lưu toàn bộ lịch sử các mốc checkpoint đã hoàn thành, trạng thái triển khai live và điểm khởi động lại khi bạn muốn chạy tiếp **Wave 5 (Release 2)**.

---

## 1. Bản đồ Git Checkpoints & Nhánh

Tất cả các Wave của **Release 1** đã được kiểm định, merge `--no-ff` vào `main`, gắn tag bất biến và đẩy lên GitHub (`https://github.com/wwinds-jing/mochiflow`).

| Checkpoint Tag      | Wave                 |  Trạng thái   | Nhánh làm việc                     | Nội dung bàn giao & Kiểm định                                                                                                                                                                                                                                                                                                                                                 |
| :------------------ | :------------------- | :-----------: | :--------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cp-01-bootstrap`   | **Wave 0**           | ✅ Hoàn thành | `feat/bootstrap`                   | Monorepo `pnpm` (`skill-engine`, `web`, `api`), TypeScript strict, ESLint v9, Prettier, Vitest, Warm Cream Milk Pastel tokens (`brand.config.ts`), `docker-compose.yml`, GitHub Actions CI.                                                                                                                                                                                   |
| `cp-02-engine`      | **Wave 1**           | ✅ Hoàn thành | `feat/skill-engine`                | `@mochiflow/skill-engine`: Zod schemas 6 node lõi (Loop Container 1 tầng, Smart Chips), Validator $O(V+E)$ song ngữ, Deterministic Compiler (`hybrid_xml` & `pure_markdown`, VI/EN, 4 Target AI Profiles), `polishGuard`, Playtest FSM, 7 templates × VI/EN (14 dự án). Pass 28/28 unit tests.                                                                                |
| `cp-03-studio-3d`   | **Wave 2**           | ✅ Hoàn thành | `feat/studio-3d`                   | Desktop 3D Isometric Studio (React Three Fiber, 6 đảo chibi procedural, kéo thả khóa trục `Y=0` snap-grid 0.5, dây ánh sáng `FlowConnector3D`), Zustand Store (50-step Undo/Redo), `IndexedDB` + JSON Import/Export, i18n VI/EN, Inspector Drawer tiếng Việt + Smart Chips, `WebGLFallback2D`.                                                                                |
| `cp-04-mobile-pwa`  | **Wave 3**           | ✅ Hoàn thành | `feat/mobile-pwa`                  | Bé Mochi 3D procedural (5 biểu cảm, nhảy parabol, pháo giấy), Playtest 3D + `ForgeEffect3D`, Handoff Modal (Xem đẹp/Raw/Self-Polish, Download/Copy/Web Share, hướng dẫn 3 bước Gemini/Claude/ChatGPT), Onboarding 30s, Template Gallery, 5 Cozy Badges, Mobile Vertical Step-Card + Mini-Stage 3D, Offline PWA (Workbox + 3 PNG icons). Pass 52/52 tests.                     |
| `cp-05-r1-verified` | **Wave 4**           | ✅ Hoàn thành | `feat/r1-verification`             | **Release 1 Testing Loop 2 tầng**: 5/5 Playwright E2E (Desktop, Round-trip PC↔Mobile, WebGL Fallback, Offline PWA, 3D↔2D stress), Mobile Lighthouse (**Perf 80, A11y 100, BP 100, SEO 100**), Hybrid Playbook Eval Harness + A/B Benchmark (**78.1 → 100.0/100**, 0 vi phạm Strict Handshake, 112/112 `polishGuard`), 14 file `.md` trong `docs/eval-kit/`. Pass 56/56 tests. |
| `cp-05-r1-docs`     | **Wave 4 (Archive)** | ✅ Hoàn thành | `main`                             | Lưu trữ toàn bộ tài liệu gốc (`MASTER_BLUEPRINT.md`, `RELEASE_1_QA_REPORT.md`, `CHECKPOINTS_AND_HANDOFF.md`, ảnh chụp Desktop/Mobile) và cập nhật `README.md`.                                                                                                                                                                                                                |
| `cp-06-r2-backend`  | **Wave 5**           | ⏳ Chưa chạy  | _(dự kiến `feat/backend-sync`)_    | Release 2: Đăng nhập không mật khẩu, Đồng bộ Cloud Merge-first (PC ↔ Mobile), Share/Remix Link, BYOK AI Polish Proxy (zero-retention) + Diff Side-by-Side.                                                                                                                                                                                                                    |
| `cp-07-r2-verified` | **Wave 6**           | ⏳ Chưa chạy  | _(dự kiến `feat/r2-verification`)_ | Kiểm định toàn hệ thống Release 2 (E2E sync conflict, bảo mật BYOK, audit cuối).                                                                                                                                                                                                                                                                                              |

---

## 2. Trạng thái Triển khai Live (Google Cloud Run)

- **URL tùy chỉnh (khuyến nghị)**: https://mochiflow-studio.cloud.run
- **URL mặc định (vẫn hoạt động song song)**: https://mochiflow-5ki7t76ryq-as.a.run.app
- **Service Cloud Run**: `mochiflow` (`asia-southeast1`, Node.js 22 zero-dependency static PWA server tại `deploy/web/server.js`, chạy `--no-build --run-upload`).
- **Cấu hình cục bộ**: File `.firebaserc` được giữ trong `.gitignore` (không đẩy lên repo công khai).

### Quy trình Build & Redeploy khi cập nhật Frontend

```bash
pnpm format && pnpm build:deploy
pnpm typecheck && pnpm lint && pnpm test && pnpm test:e2e
# Sau đó deploy thư mục deploy/web/ lên Cloud Run service mochiflow
```

---

## 3. Kho Tài liệu trong Repository (`docs/`)

| File                                                       | Mục đích                                                                                                   |
| :--------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| [MASTER_BLUEPRINT.md](./MASTER_BLUEPRINT.md)               | Đặc tả sản phẩm đầy đủ, Scope R1/R2, Kiến trúc BE/FE, ERD, WBS, User Stories, Execution DAG & Testing Loop |
| [ARCHITECTURE.md](./ARCHITECTURE.md)                       | Tóm tắt nhanh kiến trúc monorepo, 6 node lõi, 5 lớp bảo vệ `.md` và bản đồ checkpoint                      |
| [RELEASE_1_QA_REPORT.md](./RELEASE_1_QA_REPORT.md)         | Báo cáo kiểm định Release 1 kèm ảnh chụp thực tế Desktop/Mobile và các lỗi đã khắc phục                    |
| [PLAYBOOK_EVAL_REPORT.md](./PLAYBOOK_EVAL_REPORT.md)       | Báo cáo chi tiết 28 kịch bản Eval + A/B `hybrid_xml` vs `pure_markdown`                                    |
| [eval-kit/README.md](./eval-kit/README.md)                 | Bộ kit 0đ gồm 14 file `.md` & 7 kịch bản hội thoại 5 lượt để test trực tiếp trên Gemini / Claude / ChatGPT |
| [CHECKPOINTS_AND_HANDOFF.md](./CHECKPOINTS_AND_HANDOFF.md) | Tài liệu hiện tại — nhật ký checkpoint & điểm nối sang Wave 5                                              |

---

## 4. Điểm nối tiếp cho Wave 5 (Release 2)

Khi bạn sẵn sàng tiếp tục **Wave 5**, chỉ cần quyết định 1 lựa chọn hạ tầng trước khi bắt đầu `/grill-me` và triển khai:

1. **Phương án A — Firebase Auth (Google Sign-In) + Firestore**: Có sẵn miễn phí trong Google Cloud Starter Tier đang gắn với workspace, không cần vận hành DB riêng, tích hợp nhanh với Cloud Run hiện tại.
2. **Phương án B — Hono + PostgreSQL (`apps/api`)**: Triển khai đúng backend độc lập đã phác thảo trong `MASTER_BLUEPRINT.md` (Prisma + PostgreSQL + Google OAuth / Magic Link + Docker Compose).

Các quyết định kiến trúc đã khóa sẵn cho Release 2 (không cần chốt lại):

- **Passwordless Auth**: Không lưu mật khẩu.
- **Merge-first Guest → Cloud Sync**: Tuyệt đối không ghi đè mất dự án local; khi xung đột sửa offline giữa 2 thiết bị sẽ tạo bản sao an toàn `"(Bản sao từ thiết bị khác)"`.
- **Zero-retention BYOK Polish**: API key chỉ giữ trong bộ nhớ trình duyệt, gửi qua header HTTPS, backend không lưu DB và không ghi log, bắt buộc qua `verifyPolishedMarkdown()` kèm giao diện Diff Side-by-Side.
