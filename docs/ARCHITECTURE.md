# MochiFlow — Kiến trúc & Đặc tả Hệ thống

> **Codename**: `MochiFlow` (cấu hình tập trung tại `apps/web/src/config/brand.config.ts`)
> **Mascot**: Bé Mochi AI (Pastel Chibi 3D Procedural)
> **Hệ màu**: Warm Cream Milk Pastel (Light-first, đạt tương phản WCAG 2.1 AA >= 4.5:1)

## 1. Mục tiêu Sản phẩm

MochiFlow là ứng dụng Web + Mobile PWA phong cách **gameplay mô phỏng pastel chibi (Cozy Simulation)** giúp người dùng Web AI phổ thông (Gemini, Claude, ChatGPT) biến công việc lặp đi lặp lại thành **một file skill `.md` duy nhất (AI Manual Playbook)**.

### 6 Node Lõi (Structured Graph)

| Node Type   | Màu Pastel           | Vai trò                                  | Ràng buộc chính                                           |
| :---------- | :------------------- | :--------------------------------------- | :-------------------------------------------------------- |
| `start`     | Mint (`#A7F3D0`)     | Điểm bắt đầu & Nhập vai                  | Đúng 1 node `start`, chỉ có cổng ra                       |
| `ask_input` | Sky (`#BAE6FD`)      | Xin dữ liệu từ user & tạo Smart Chips    | Có cổng vào và cổng ra                                    |
| `ai_action` | Lavender (`#DDD6FE`) | Bước AI xử lý chính                      | Có cổng vào/ra, hỗ trợ cờ `requireApproval`               |
| `condition` | Peach (`#FED7AA`)    | Điều kiện rẽ nhánh (tối đa 4 + Mặc định) | Mọi nhánh bắt buộc nối tiếp, hỗ trợ hội tụ                |
| `loop`      | Butter (`#FEF08A`)   | **Loop Container** (tối đa 1 tầng)       | Bắt buộc >= 1 bước con, `breakCondition`, `maxIterations` |
| `end`       | Rose (`#FECDD3`)     | Tổng kết & Output cuối                   | Tối thiểu 1 node `end`, mọi nhánh đi tới `end`            |

### 5 Lớp Bảo vệ trong File `.md`

1. **Skill Metadata & Version Header** (tên, version, model khuyến nghị, ngôn ngữ xuất VI/EN độc lập UI).
2. **Strict Handshake Protocol** (lượt 1 chỉ chào, tóm tắt, xác nhận & xin input; cấm tự bịa dữ liệu chạy tắt).
3. **Approval Gate** (dừng duyệt toàn cục hoặc theo node đánh dấu).
4. **Loop & Exception Guardrails** (đếm `[k/N]`, thoát cứng khi chạm `maxIterations`, hỗ trợ quay lại bước trước).
5. **Target AI Profile & Markup Style** (`Universal`/`Gemini`/`Claude`/`ChatGPT`; hỗ trợ `hybrid_xml` mặc định và `pure_markdown`).

## 2. Sơ đồ Kiến trúc Tổng thể

```mermaid
flowchart TD
    subgraph Client["apps/web - Vite React TypeScript PWA"]
        HUD["HTML/Tailwind HUD, Inspector Drawer, Settings, Handoff Modal"]
        Desktop3D["Desktop 3D Canvas - Three.js / React Three Fiber"]
        MobileUI["Mobile PWA - Vertical Step-Card + Mini-Stage 3D + 2D Fallback"]
        Store["Zustand Store - Single Source of Truth + Undo/Redo"]
        LocalDB["IndexedDB Local Persistence + Service Worker Offline"]
    end

    subgraph Shared["packages/skill-engine - Shared Pure TypeScript"]
        Schema["Zod SkillGraph Schema"]
        Validator["Structured Graph Validator"]
        Compiler["Deterministic Markdown Compiler VI/EN"]
        Playtest["Playtest State Machine Simulator"]
        Templates["6-8 Bilingual Starter Templates"]
    end

    subgraph Backend["apps/api - Node.js Hono TypeScript - Release 2"]
        AuthAPI["Passwordless Auth - Google OAuth + Magic Link"]
        SyncAPI["Merge-first Cloud Sync & Share/Remix API"]
        PolishProxy["BYOK AI Polish Proxy - Zero Retention"]
        DB["PostgreSQL via Prisma ORM"]
    end

    HUD --> Store
    Desktop3D --> Store
    MobileUI --> Store
    Store --> LocalDB
    Store --> Shared
    LocalDB -.->|"Sync (R2)"| SyncAPI
    HUD -.->|"BYOK Polish (R2)"| PolishProxy
    SyncAPI --> Shared
    PolishProxy --> Shared
    AuthAPI --> DB
    SyncAPI --> DB
```

## 3. Lộ trình Wave (Execution DAG)

```mermaid
flowchart LR
    W0["Wave 0: Bootstrap cp-01"] --> W1["Wave 1: Skill Engine cp-02"]
    W1 --> W2A["Wave 2A: FE Core, Store, HUD"]
    W1 --> W2B["Wave 2B: Three.js 3D Stage & Nodes"]
    W2A --> W3A["Wave 3A: Playtest 3D, Handoff, Onboarding"]
    W2B --> W3A
    W2A --> W3B["Wave 3B: Mobile Step-Card & PWA Offline"]
    W3A --> W4["Wave 4: R1 Testing Loop cp-05"]
    W3B --> W4
    W4 --> W5A["Wave 5A: BE Hono Auth, Sync, Share, BYOK"]
    W4 --> W5B["Wave 5B: FE Sync, Login, Diff UI"]
    W5A --> W6["Wave 6: R2 Integration & QA cp-07"]
    W5B --> W6
```

## 4. Bản đồ Git Checkpoint Tags

- `cp-01-bootstrap`: Monorepo skeleton, brand tokens, Docker Compose, CI workflow.
- `cp-02-engine`: `packages/skill-engine` hoàn chỉnh với 6–8 templates VI/EN & pass 100% unit/snapshot tests.
- `cp-03-studio-3d`: Desktop 3D Isometric Studio + HUD Inspector + `IndexedDB` + 2D Fallback.
- `cp-04-mobile-pwa`: Mobile Vertical Step-Card + Mini-Stage 3D + Offline PWA + Handoff + Templates + Onboarding.
- `cp-05-r1-verified`: Hoàn tất Release 1 sau Testing Loop 2 tầng (Playbook Eval >= 95%).
- `cp-06-r2-backend`: Hoàn tất Release 2 (Passwordless Auth + Merge-first Sync + Share/Remix + BYOK Proxy).
- `cp-07-r2-verified`: Hoàn tất kiểm định toàn hệ thống Release 2.
