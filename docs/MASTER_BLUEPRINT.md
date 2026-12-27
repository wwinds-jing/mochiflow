# MochiFlow — Master Blueprint & Implementation Plan

> **Codename**: `MochiFlow` (dễ đổi tên thương hiệu sau qua 1 file `brand.config.ts`)
> **Mascot**: Bé Mochi AI (Pastel Chibi 3D Procedural)
> **Workspace mục tiêu**: `/home/antigravity/mochiflow`

---

## Goal Description

Xây dựng một ứng dụng Web + Mobile PWA mang phong cách **gameplay mô phỏng pastel chibi (Cozy Simulation)** giúp người dùng phổ thông (chỉ dùng Web AI như Gemini, Claude, ChatGPT — không dùng CLI/Agent IDE) chuyển hóa các công việc lặp đi lặp lại thành **một file skill `.md` duy nhất (Manual Playbook)**.

Khi người dùng thả hoặc dán file `.md` đó vào Web AI (khuyến khích chọn model mạnh nhất họ có), AI sẽ nhập vai tận tâm, chào hỏi, tóm tắt và xác nhận nhu cầu trước khi xin input, sau đó thực thi lần lượt từng bước theo đúng điều kiện rẽ nhánh, vòng lặp, điểm dừng duyệt (approval gate) và định dạng đầu ra mà người dùng đã thiết kế bằng thao tác kéo thả trực quan.

---

## User Review Required

> [!IMPORTANT]
> **Xác nhận kiến trúc Three.js Hybrid & Phân kỳ 2 Release**:
>
> - **Frontend 3D**: Dùng **React Three Fiber (`@react-three/fiber` + `@react-three/drei`)** cho không gian đảo nổi Isometric 2.5D, node 3D chibi, dây nối ánh sáng và bé Mochi chạy Playtest; tách riêng lớp **HTML/Tailwind HUD & Inspector Drawer** để nhập liệu tiếng Việt (IME), chỉnh settings và xem trước `.md` sắc nét, không lỗi font/trục 3D.
> - **Release 1 (Wave 0 – Wave 4)**: Hoàn thiện trọn bộ **Core Local-First PWA** dùng ngay được cả Desktop & Mobile (không cần đăng nhập, lưu `IndexedDB`, Export/Import JSON, Zero-cost Self-Polish Prompt).
> - **Release 2 (Wave 5)**: Hoàn thiện **Backend API (`Hono` + `PostgreSQL`)**, Cloud Sync PC ↔ Mobile, Auth, Share/Remix Link, và BYOK AI Polish Proxy.
> - **Không ấn định ngày giờ**: Toàn bộ lộ trình chia thành **Wave 0 → Wave 6** theo thứ tự phụ thuộc. Bạn rảnh lúc nào sẽ ra lệnh chạy từng Wave/Task lúc đó. Sau mỗi Wave đều tạo **Git Commit + Git Tag Checkpoint**.

> [!WARNING]
> **Rủi ro kỹ thuật đã được khóa biện pháp phòng ngừa trong thiết kế**:
>
> 1. **Đồ thị mì Ý / Vòng lặp vô hạn**: Dùng mô hình _Structured Graph_ + `Validator` realtime. Nút Generate chỉ mở khóa (hoặc cảnh báo đỏ) khi hết lỗi chí mạng (thiếu Start/End, nhánh cụt, Loop thiếu điều kiện thoát hoặc thiếu `maxIterations`).
> 2. **Bệnh "làm tắt" của Web AI**: File `.md` biên dịch ra luôn nhúng _Strict Handshake Protocol_ (cấm AI tự bịa input và ép AI chỉ chạy 1 turn chào + xác nhận ở lượt đầu).
> 3. **Pin & WebGL trên Mobile PWA**: Mobile mặc định mở _Vertical Step-Card_ nhẹ nhàng + _Mini-Stage 3D_ chạy `frameloop="demand"` + có nút chuyển sang Full 3D khi cần + tự động fallback sang 2D nếu thiết bị lỗi WebGL.

---

## 1. Product Spec (Đặc tả Sản phẩm)

### 1.1. Bộ 6 Node Lõi (Structured Graph Palette)

Mọi workflow đều được biểu diễn bằng 1 đồ thị có cấu trúc (`SkillGraph`) dùng chung giữa **Desktop 3D Canvas** và **Mobile Vertical Step-Card**:

| Node Type   | Màu Pastel (3D Block) | Vai trò                            | Thuộc tính chính                                                                                                                                                                                                                       | Ràng buộc Validator                                                                                 |
| :---------- | :-------------------- | :--------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| `start`     | Mint (`#A7F3D0`)      | Điểm bắt đầu & Nhập vai            | Tên skill, Role/Persona của AI, Ngữ cảnh (Context), Lời chào mở đầu, Danh sách input sơ bộ                                                                                                                                             | Bắt buộc đúng **1** node `start`; chỉ có cổng ra (`out`)                                            |
| `ask_input` | Sky (`#BAE6FD`)       | Xin dữ liệu từ user                | Câu hỏi gửi user, Danh sách nhãn đầu vào (tự động tạo **Smart Chips** gợi ý cho các bước sau), Ví dụ minh họa, Cách xử lý khi user nhập thiếu                                                                                          | Phải có ít nhất 1 cổng vào và 1 cổng ra                                                             |
| `ai_action` | Lavender (`#DDD6FE`)  | Bước AI xử lý chính                | Tiêu đề bước, Hướng dẫn chi tiết (hỗ trợ bấm **Smart Chips** chèn nhanh `[Tên đầu vào]` tùy chọn), Tiêu chí chất lượng, Output mong đợi, Cờ `requireApproval`                                                                          | Phải có cổng vào và cổng ra; không được để trống hướng dẫn                                          |
| `condition` | Peach (`#FED7AA`)     | Điều kiện rẽ nhánh                 | Mô tả điều kiện bằng ngôn ngữ tự nhiên, Danh sách nhánh (mặc định 2 nhánh: `Đúng / Sai`, mở rộng tới 4 nhánh + 1 nhánh `Mặc định/Khác`); hỗ trợ đi tới `End` riêng hoặc **hội tụ** về 1 bước chung                                     | Mọi nhánh bắt buộc nối tiếp (không để nhánh cụt)                                                    |
| `loop`      | Butter (`#FEF08A`)    | Vòng lặp Container (tối đa 1 tầng) | **Loop Container** chứa trực tiếp danh sách bước con bên trong (không dùng dây vòng ngược tự do), **Điều kiện thoát lặp (`breakCondition`)**, **Số vòng tối đa (`maxIterations`, mặc định 3, tối đa 10)**, Hành động khi chạm giới hạn | Bắt buộc có tối thiểu 1 bước con, `breakCondition` và `maxIterations >= 1`; cấm lồng lặp quá 1 tầng |
| `end`       | Rose (`#FECDD3`)      | Tổng kết & Output cuối             | Định dạng đầu ra cuối (Markdown, Bảng, Checklist, Báo cáo...), Checklist tự kiểm tra của AI, Lời kết & gợi ý bước tiếp theo                                                                                                            | Tối thiểu **1** node `end`; mọi nhánh phải đi tới được `end`                                        |

### 1.2. Cấu hình Skill Settings & 5 Lớp Bảo vệ trong File `.md`

Người dùng tùy chỉnh qua bảng **Skill Settings**:

1. **Skill Metadata & Version Header**: Tên skill, phiên bản (`v1.0`), tác giả, mục tiêu ngắn, **Model AI khuyến nghị** (vd: _Khuyến nghị dùng model suy luận tốt nhất: Gemini Pro/Thinking, Claude Opus/Sonnet, ChatGPT o-series/Plus_), ngôn ngữ xuất `.md` (`vi` hoặc `en` — độc lập với ngôn ngữ UI).
2. **Strict Handshake Protocol**: Bật mặc định. Ép AI ở **Lượt 1** chỉ được phép: (a) Nhập vai theo Persona, (b) Chào user thân thiện, (c) Tóm tắt sơ đồ các bước sẽ làm, (d) Hỏi xác nhận & xin Input đầu tiên — **TUYỆT ĐỐI KHÔNG tự bịa input hay làm tắt nhiều bước cùng lúc**.
3. **Approval Gate (Checkpoint duyệt bước)**:
   - Chế độ toàn cục: `Dừng duyệt ở mọi bước AI Action` / `Chỉ dừng ở các bước đánh dấu sao` / `Chạy liền mạch (chỉ dừng khi cần Ask Input)`.
   - Khi dừng, AI phải xuất tóm tắt kết quả bước hiện tại và hỏi user: _"Bạn đồng ý đi tiếp (OK), muốn chỉnh sửa (nêu yêu cầu), hay quay lại bước trước?"_.
4. **Safety Guardrails cho Loop & Ngoại lệ**:
   - Đếm số lần lặp hiện tại (`Lần lặp k / maxIterations`) trong mỗi phản hồi thuộc vòng lặp.
   - Quy tắc thoát cứng khi đạt `maxIterations` hoặc khi user gõ từ khóa thoát (vd: `"dừng lặp"`, `"chốt bản này"`).
   - Quy tắc xử lý input thiếu/mơ hồ (hỏi lại tối đa 1 lần thật gọn) và quy tắc cho phép user gõ `"quay lại bước X"`.
5. **Target AI Profile & Formatting**:
   - Chọn đích tối ưu: `Universal` (mặc định), `Gemini`, `Claude`, `ChatGPT`.
   - **Cấu trúc gom cụm `.md` (Markup Style)**:
     - `Hybrid Semantic XML Tags (Khuyến nghị)`: Giữ tiêu đề Markdown dễ nhìn + bọc các khối logic quan trọng bằng thẻ ngữ nghĩa nhẹ (`<role_and_context>`, `<strict_handshake>`, `<operating_rules>`, `<workflow>`, `<step>`, `<condition>`, `<loop>`, `<break_condition>`, `<output_format>`) để chống lẫn ranh giới khi nội dung user chứa `#`/`-` và tăng độ bám luật vòng lặp/rẽ nhánh trên Claude, Gemini, ChatGPT.
     - `Pure Markdown (Dễ đọc cho người)`: Không dùng thẻ `<...>` cho người thích đọc file hoàn toàn thuần văn bản.
   - Tone giọng (Chuyên nghiệp, Thân thiện/Tận tâm, Súc tích/Thẳng thắn, Sáng tạo) & Định dạng output mặc định.

### 1.3. Kiến trúc Hybrid Compiler (Flow → File `.md` duy nhất)

1. **Deterministic Compiler (Mặc định — 0đ, chạy 100% offline)**:
   - Thực hiện phân tích đồ thị (Structured AST Serialization) để biến 6 loại node thành kịch bản tường minh có định danh bước (`id="S1"`, `checkpoint="true"`, `max_iterations="3"`).
   - Hỗ trợ xuất song song 2 chế độ **Hybrid Semantic XML Tags** (mặc định) và **Pure Markdown**, bảo đảm **100% không sai lệch logic** so với sơ đồ user kéo thả.
2. **Zero-cost Self-Polish Prompt (Release 1)**:
   - Sinh sẵn 1 nút **"Sao chép Prompt nâng cấp bằng AI miễn phí"** kèm bản `.md` gốc, hướng dẫn user dán vào chính Web AI của họ để AI trau chuốt câu chữ mượt hơn mà không làm hỏng các thẻ cấu trúc `<step>`, `<condition>`, `<loop>`.
3. **BYOK AI Polish (Release 2)**:
   - User tự nhập API Key (Gemini / OpenAI / Claude) qua backend proxy **zero-retention** (không lưu key vào DB, không ghi log prompt).
   - Backend chạy post-check để chắc chắn bản AI trau chuốt vẫn giữ nguyên đủ số bước, điều kiện rẽ nhánh và `maxIterations`, kèm màn hình **Diff Side-by-Side** cho user chọn giữ bản gốc hay bản đã Polish.

### 1.4. Giải phẫu Cấu trúc File Skill `.md` Đầu ra (Chế độ Hybrid Semantic Tags — Mặc định)

```markdown
# [Tên Skill] — AI Manual Playbook

> Version: 1.0 | Mode: Interactive Step-by-Step | Recommended Model: Best available reasoning model

## Hướng dẫn kích hoạt nhanh

Tải file này lên cuộc trò chuyện mới trên Gemini / Claude / ChatGPT (chọn model mạnh nhất bạn có) và nhắn: **"Bắt đầu theo hướng dẫn trong file này"**.

---

<role_and_context>

- Vai trò (Persona): ...
- Bối cảnh & Mục tiêu: ...
- Giọng điệu (Tone): ...
  </role_and_context>

<strict_handshake>
Ở lượt trả lời ĐẦU TIÊN sau khi đọc file này, bạn CHỈ ĐƯỢC PHÉP:

1. Nhập vai đúng Persona và chào người dùng thân thiện.
2. Tóm tắt ngắn gọn quy trình gồm X bước sẽ thực hiện.
3. Xác nhận lại nhu cầu và hỏi thông tin đầu vào cho STEP 1.
   TUYỆT ĐỐI KHÔNG tự bịa dữ liệu, KHÔNG chạy trước các bước phía sau.
   </strict_handshake>

<operating_rules>

- Approval Gate: [Dừng sau mỗi bước / Chỉ dừng tại các bước có checkpoint="true"]. Hỏi: "Bạn đồng ý đi tiếp (OK), muốn chỉnh sửa, hay quay lại bước trước?"
- Loop Safety: Luôn ghi rõ [Vòng lặp k/N]. Dừng ngay khi thỏa <break_condition> hoặc đạt tối đa N lần.
- Exception Handling: Nếu thiếu input -> hỏi lại thật gọn. Nếu user nhắn "Quay lại bước X" -> quay lại đúng bước đó.
  </operating_rules>

<workflow>
  <step id="S1" type="ask_input">
    Hỏi người dùng: ...
  </step>

  <step id="S2" type="ai_action" checkpoint="true">
    Thực hiện: ...
  </step>

  <condition id="S3" title="Kiểm tra phân nhánh">
    <branch if="Điều kiện A">Thực hiện bước S3A: ...</branch>
    <branch if="Điều kiện B">Thực hiện bước S3B: ...</branch>
  </condition>

  <loop id="S4" max_iterations="3">
    <step id="S4.1" type="ai_action" checkpoint="true">...</step>
    <break_condition>Khi [điều kiện thoát] HOẶC đã đủ 3 lần lặp -> Chuyển sang S5.</break_condition>
  </loop>

  <step id="S5" type="end">
    Tổng hợp kết quả cuối theo <output_format> và chúc mừng hoàn thành.
  </step>
</workflow>

<output_format>

- Định dạng đầu ra: ...
- Checklist tự kiểm tra trước khi gửi: ...
  </output_format>
```

### 1.5. Trải nghiệm Gameplay Pastel Chibi, Playtest & Handoff

- **Desktop 3D Studio (Three.js / R3F)**:
  - Sân chơi **Isometric 2.5D Diorama**: mặt nền pastel ấm áp có lưới điểm mềm, các node là đảo/khối bo tròn đổ bóng mềm (Toon/Pastel Shader), dây nối là ống ánh sáng có hạt di chuyển theo hướng dòng chảy.
  - Thao tác kéo thả khóa chặt mặt phẳng sàn (`Y = 0`), snap-grid mềm (`0.5 unit`), bấm cổng `+` trên node để thêm nhanh node kế tiếp hoặc kéo nối giữa các cổng.
  - **Chế độ Playtest (Dry-run Simulation)**: Bé Mochi 3D xuất hiện ở đảo `Start` và nhảy lần lượt từng đảo; tới đảo `Condition` hiện nút cho user bấm thử từng nhánh; tới `Loop` hiển thị bộ đếm vòng lặp (`1/3`, `2/3`...) và nút thử điều kiện thoát; tới `End` tung pháo giấy pastel!
  - **Hiệu ứng Generate**: Hoạt ảnh bé Mochi "rèn/cuộn bí kíp" (1.2 giây, có nút skip) rồi mở **Handoff Modal**.
  - **Cozy SFX & Motion Safety**: Hiệu ứng âm thanh nhẹ (tắt mặc định để không làm phiền nơi công sở, bật bằng nút loa góc trên) và tự động giảm chuyển động 3D khi thiết bị bật `prefers-reduced-motion`.
- **Mobile PWA Experience**:
  - Mở mặc định **Vertical Step-Card Builder** (thẻ bước xếp dọc dễ chạm, kéo đổi thứ tự bằng drag handle, nhánh `Condition` hiển thị dạng tab/nhánh gọn, `Loop` hiển thị dạng khung lồng có nhãn `Max N`).
  - Có **Mini-Stage Three.js** ở đầu màn hình (bé Mochi phản ứng cảm xúc khi user sửa/cảnh báo lỗi/chạy Playtest) + nút **"Xem bản đồ 3D"** mở toàn màn hình khi muốn.
- **Đa kênh Handoff & Preview an toàn thẻ `<tag>`**:
  - Màn hình xem trước có 2 tab: **Xem đẹp (Rendered — tô màu badge nhẹ cho các thẻ `<step>`, `<loop>` thay vì ẩn mất)** và **Raw `.md` (nguyên bản)**.
  - 3 nút chính: **Tải file `.md`**, **Copy 1 chạm** (có tùy chọn đính kèm câu mồi mở đầu), **Chia sẻ nhanh (Web Share API)** cho điện thoại.
  - 3 tab hướng dẫn ngắn gọn có minh họa cho **Gemini**, **Claude**, **ChatGPT** (nhấn mạnh chọn model tốt nhất).
- **Onboarding & Starter Templates**:
  - Tour tương tác 30 giây do bé Mochi dẫn dắt (4 bước: Chọn node → Nhập ý → Chạy thử Playtest → Xuất `.md`).
  - **6–8 Starter Templates** dùng ngay (có sẵn bản VI & EN): (1) Viết bài Content Mạng xã hội (có vòng lặp duyệt & chỉnh tone), (2) Tóm tắt cuộc họp & Lên Action Plan, (3) Luyện phỏng vấn xin việc (có vòng lặp hỏi-đáp & chấm điểm), (4) Soạn Email/Phản hồi khách hàng (có nhánh khách hài lòng / khiếu nại), (5) Lên lịch trình du lịch cá nhân hóa, (6) Học ngoại ngữ / Sửa bài viết (có vòng lặp sửa lỗi).
- **Huy hiệu nhẹ (Cozy Badges — lưu local ở R1, đồng bộ ở R2)**: _Bí kíp đầu tay_, _Bậc thầy rẽ nhánh_, _Kiểm soát vòng lặp_, _Nhà thử nghiệm Playtest_, _Đa ngôn ngữ_.

---

## 2. Scope (Phạm vi Release 1 vs Release 2)

| Hạng mục                                                                                         | Release 1: Core Local-First PWA |           Release 2: Cloud Sync & BYOK            |               Out of Scope (v2+)               |
| :----------------------------------------------------------------------------------------------- | :-----------------------------: | :-----------------------------------------------: | :--------------------------------------------: |
| `packages/skill-engine` (Schema, Validator, Deterministic Compiler, Playtest FSM, 6–8 Templates) |             Bao gồm             |        Mở rộng (Sync diff, Polish verify)         |        Marketplace plugin node tùy biến        |
| Desktop 3D Isometric Studio (R3F + Procedural Chibi + HTML Inspector Drawer)                     |             Bao gồm             |           Tối ưu Asset `.glb` tùy chọn            |      Co-op chỉnh sửa realtime nhiều người      |
| Mobile PWA (Vertical Step-Card + Mini-Stage 3D + Full 3D Toggle + 2D Fallback + Offline)         |             Bao gồm             |            Đồng bộ tự động khi có mạng            |        Native App iOS/Android App Store        |
| Playtest mô phỏng chibi + Hiệu ứng rèn bí kíp + Huy hiệu nhẹ                                     |             Bao gồm             |          Đồng bộ huy hiệu theo tài khoản          |      Hệ thống tiền ảo / Gacha / Skin shop      |
| Hybrid Compiler: Deterministic + Zero-cost Self-Polish Prompt                                    |             Bao gồm             |       Thêm BYOK AI Polish Proxy + Diff View       |     Server-managed paid quota / thanh toán     |
| Handoff (Download `.md`, Copy, Web Share API, Hướng dẫn Gemini/Claude/ChatGPT)                   |             Bao gồm             |        Thêm Chia sẻ Link Read-only & Remix        | Tích hợp trực tiếp API gửi sang ChatGPT/Claude |
| Song ngữ UI (VI/EN) & Ngôn ngữ Output `.md` độc lập                                              |             Bao gồm             |           Lưu ưu tiên theo user profile           |          Thêm ngôn ngữ Nhật/Hàn/Trung          |
| Lưu trữ dự án (`IndexedDB` + Export/Import `.mochiflow.json`)                                    |             Bao gồm             | Thêm Auth (OAuth/Email) + Cloud Sync (PostgreSQL) |    Team Workspace / Phân quyền doanh nghiệp    |

---

## 3. Kiến trúc Backend & Frontend

### 3.1. Sơ đồ Kiến trúc Tổng thể (TypeScript Monorepo)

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
        Schema["Zod SkillGraph Schema & Brand Config"]
        Validator["Structured Graph Validator"]
        Compiler["Deterministic Markdown Compiler VI/EN + Target AI Profiles"]
        Playtest["Playtest State Machine Simulator"]
        Templates["6-8 Bilingual Starter Templates"]
    end

    subgraph Backend["apps/api - Node.js Hono TypeScript - Release 2"]
        AuthAPI["Auth Service - OAuth / JWT HttpOnly Cookie"]
        SyncAPI["Project Sync & Share/Remix API"]
        PolishProxy["BYOK AI Polish Proxy - Zero Retention + Structure Guard"]
        DB["PostgreSQL via Prisma ORM"]
    end

    HUD --> Store
    Desktop3D --> Store
    MobileUI --> Store
    Store --> LocalDB
    Store --> Shared

    LocalDB -.->|"Sync khi dang nhap - R2"| SyncAPI
    HUD -.->|"Optional BYOK Polish - R2"| PolishProxy
    SyncAPI --> Shared
    PolishProxy --> Shared
    AuthAPI --> DB
    SyncAPI --> DB
```

### 3.2. Cấu trúc Thư mục Monorepo (`/home/antigravity/mochiflow`)

```text
mochiflow/
├── package.json                  # pnpm workspace root scripts
├── pnpm-workspace.yaml
├── docker-compose.yml            # Local dev: web + api + postgres
├── .github/workflows/ci.yml      # Lint, typecheck, unit tests, build
├── docs/                         # Spec, Architecture, Playbook Eval Reports
├── packages/
│   └── skill-engine/             # Pure TS package dung chung FE & BE
│       ├── src/
│       │   ├── schema/           # Zod schemas (nodes, edges, settings, project)
│       │   ├── validator/        # Graph validation rules & mascot warning codes
│       │   ├── compiler/         # Deterministic compiler + VI/EN + AI profiles + Self-Polish
│       │   ├── playtest/         # Pure FSM simulator cho Playtest chibi
│       │   ├── templates/        # 6-8 starter templates (VI & EN)
│       │   └── index.ts
│       └── tests/                # Vitest unit & golden snapshot tests
├── apps/
│   ├── web/                      # Vite + React + Tailwind + R3F + vite-plugin-pwa
│   │   ├── public/               # PWA icons, manifest assets
│   │   └── src/
│   │       ├── config/           # brand.config.ts (ten app, palette pastel, mascot)
│   │       ├── i18n/             # vi.json, en.json
│   │       ├── store/            # Zustand (graph, selection, playtest, badges, settings)
│   │       ├── storage/          # IndexedDB adapter + JSON import/export
│   │       ├── scene3d/          # Three.js / R3F components
│   │       │   ├── AssetRegistry.ts     # Procedural 3D mặc định, cho phép plug .glb sau
│   │       │   ├── IsometricStage.tsx   # Camera, pastel lighting, Y=0 ground raycast
│   │       │   ├── ChibiNodeMesh.tsx    # 6 loai dao 3D pastel + snap-grid drag
│   │       │   ├── FlowConnector3D.tsx  # Ong anh sang & hat dong chay
│   │       │   ├── MochiMascot3D.tsx    # Be Mochi chibi procedural + bieu cam + nhay
│   │       │   ├── ForgeEffect3D.tsx    # Hieu ung ren cuon bi kip .md
│   │       │   └── WebGLFallback2D.tsx  # Auto fallback 2D khi thiet bi loi WebGL
│   │       ├── components/
│   │       │   ├── desktop/      # Toolbar, Palette, Inspector Drawer, Minimap HUD
│   │       │   ├── mobile/       # Vertical Step-Card Builder, Bottom Sheet, Mini-Stage
│   │       │   ├── handoff/      # Preview .md, Download/Copy/Share, Gemini/Claude/ChatGPT tabs
│   │       │   ├── onboarding/   # Tour 30s + Template Gallery
│   │       │   └── badges/       # Cozy Badges toast & shelf
│   │       └── tests/            # Component + Playwright E2E (Desktop & Mobile viewport)
│   └── api/                      # Release 2: Hono + Prisma + PostgreSQL
│       ├── prisma/schema.prisma
│       └── src/
│           ├── routes/           # /auth, /projects, /shares, /polish
│           ├── services/         # sync, share, byok-polish-guard
│           └── middleware/       # auth, rate-limit, zero-log sanitizer
```

### 3.3. Thiết kế Chi tiết Lớp Three.js (`apps/web/src/scene3d`) & Hệ thống Màu sắc

- **Hệ màu Warm Cream Milk Pastel (Light-first, chuẩn tương phản WCAG AA)**:
  - Nền không gian kem sữa ấm (`#FFFBF5`), mặt thẻ HUD trắng mịn bo tròn (`#FFFFFF`), chữ chính màu than đậm (`#2D2A32`) và chữ phụ (`#5C5566`) đảm bảo tỷ lệ tương phản >= 4.5:1 để đọc lâu không mỏi mắt.
  - Màu pastel (Mint, Sky, Lavender, Peach, Butter, Rose) dùng cho khối đảo 3D, viền và badge nhấn nhẹ; toàn bộ bảng màu khai báo bằng **CSS Design Tokens** sẵn sàng mở rộng **Cozy Twilight (Dark Pastel)** sau này.
- **Góc nhìn Isometric 2.5D**: `OrthographicCamera` (hoặc `PerspectiveCamera` FOV thấp `32°`) góc nghiêng cố định đẹp mắt, `OrbitControls` bị giới hạn góc xoay (`minPolarAngle` / `maxPolarAngle`) để người dùng không bao giờ xoay lộn ngược bản đồ.
- **Kéo thả không lệch trục & Loop Container 3D**:
  - Dùng `THREE.Plane(new THREE.Vector3(0, 1, 0), 0)` raycasting. Khi kéo 1 đảo node, tọa độ `(x, z)` được chiếu thẳng xuống mặt phẳng `Y = 0` và snap mềm vào lưới `0.5`, nâng nhẹ `Y = +0.25` kèm bóng mờ lớn hơn để tạo cảm giác "nhấc đồ chơi pastel lên tay".
  - `loop` được dựng thành **Loop Container Island** (bệ đảo vàng pastel rộng chứa các bước con bên trong có vệt sáng xoay tròn), loại bỏ hoàn toàn dây vòng ngược cắt chéo rối mắt và map 1-1 sang khung nét đứt trên Mobile Step-Card.
- **Tối ưu hiệu năng PWA**:
  - `Canvas` dùng `frameloop="demand"` khi người dùng đứng yên; chỉ chuyển sang render liên tục trong lúc kéo node, chạy Playtest hoặc hiệu ứng Generate.
  - Giới hạn `dpr={[1, 1.5]}` trên mobile để giữ máy mát và pin lâu.
  - Bọc `WebGLErrorBoundary` + kiểm tra `webglcontextlost` -> tự động chuyển mượt sang `WebGLFallback2D` mà không mất dữ liệu đang soạn.

### 3.4. Data Model & ERD (Release 2 Backend Database)

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER ||--o{ USER_BADGE : earns
    PROJECT ||--o{ SHARE_LINK : publishes

    USER {
        string id PK
        string email UK
        string displayName
        string preferredUiLang
        string preferredOutputLang
        datetime createdAt
    }

    PROJECT {
        string id PK
        string userId FK
        string title
        int schemaVersion
        int revision
        json graphJson
        json settingsJson
        datetime updatedAt
        datetime deletedAt
    }

    SHARE_LINK {
        string slug PK
        string projectId FK
        boolean isPublic
        int remixCount
        datetime createdAt
    }

    USER_BADGE {
        string id PK
        string userId FK
        string badgeCode
        datetime unlockedAt
    }
```

---

## 4. Hạ tầng Triển khai & Quy ước Git Checkpoint

### 4.1. Môi trường Local Dev & Cloud-Ready Deployment

```mermaid
flowchart LR
    Dev["Local Dev - Docker Compose: web + api + postgres"] -->|"Git Push & CI Pass"| CI["GitHub Actions: lint + typecheck + vitest + playwright + build"]
    CI -->|"Release 1 & 2 Frontend"| StaticHost["Vercel / Cloudflare Pages - Static PWA + CDN"]
    CI -->|"Release 2 Backend"| ApiHost["Render / Fly.io / Cloud Run - Container Hono API"]
    ApiHost --> CloudDB["Supabase / Neon - Managed PostgreSQL"]
```

- **Local Development**: `docker-compose.yml` dựng sẵn `postgres:16-alpine` + hot-reload cho `apps/web` và `apps/api`. Ở Release 1 chỉ cần chạy `pnpm dev:web` không cần bật DB.
- **Auth & Sync An toàn (Release 2)**:
  - **Passwordless Auth**: Hỗ trợ **Google OAuth + Magic Link Email** (không lưu mật khẩu trong DB), session bằng `HttpOnly; Secure; SameSite=Lax` JWT cookie.
  - **Merge-first Guest → Cloud Sync**: Khi user dùng Guest-first trên cả PC & Mobile rồi đăng nhập lần đầu, hệ thống tự **gộp (merge)** toàn bộ dự án local lên tài khoản (tuyệt đối không ghi đè mất dữ liệu); nếu phát hiện sửa đồng thời khi offline trên 2 thiết bị, tự tạo bản copy `"(Bản sao từ thiết bị khác)"` để user so sánh và giữ lại an toàn.
  - **Bảo mật Share Link & BYOK**: Mọi payload dự án lưu/chia sẻ đều validate qua Zod schema trong `skill-engine`, sanitize chống XSS và áp dụng rate-limit. API key BYOK chỉ giữ ở bộ nhớ trình duyệt (hoặc `sessionStorage`), gửi qua HTTPS header `X-BYOK-Key` tới `/api/polish`, backend forward trực tiếp tới Gemini/OpenAI/Claude và **tuyệt đối không lưu DB / không ghi vào log**.

### 4.2. Quy ước Git & Checkpoint Tags

- **Repository**: Khởi tạo tại `/home/antigravity/mochiflow`.
- **Nhánh**:
  - `main`: Luôn ở trạng thái build xanh và pass test.
  - Nhánh làm việc theo Track/Wave: `feat/bootstrap`, `feat/skill-engine`, `feat/studio-3d`, `feat/mobile-pwa`, `feat/handoff-templates`, `feat/backend-sync`, `fix/eval-loop-N`.
- **Checkpoint Tags**: Sau khi mỗi Wave hoàn tất và pass kiểm định, merge vào `main` và gắn tag bất biến:
  - `cp-01-bootstrap`: Monorepo + tooling + CI + Docker skeleton.
  - `cp-02-engine`: `packages/skill-engine` pass 100% unit & golden tests.
  - `cp-03-studio-3d`: Desktop 3D Isometric Studio + HUD Inspector + Playtest 3D.
  - `cp-04-mobile-pwa`: Mobile Step-Card + Mini-Stage 3D + Offline PWA + Handoff + Templates + Onboarding + i18n.
  - `cp-05-r1-verified`: Hoàn tất Release 1 sau Testing Loop 2 tầng (Playbook Eval >= 95%).
  - `cp-06-r2-backend`: Hoàn tất Release 2 (Auth + Cloud Sync + Share/Remix + BYOK Proxy).
  - `cp-07-r2-verified`: Hoàn tất kiểm định toàn hệ thống Release 2.

---

## 5. WBS (Work Breakdown Structure)

### WS0 — Khởi tạo Dự án & Hạ tầng nền (Bootstrap)

- `W0.1`: Khởi tạo Git repo `/home/antigravity/mochiflow`, `pnpm` monorepo (`apps/web`, `apps/api`, `packages/skill-engine`), TypeScript strict, ESLint/Prettier, Vitest.
- `W0.2`: Cấu hình `brand.config.ts` (MochiFlow palette Warm Cream Milk Pastel WCAG AA + CSS tokens, tên brand, mascot metadata), `docker-compose.yml`, `.github/workflows/ci.yml`.

### WS1 — Shared Skill Engine (`packages/skill-engine`)

- `W1.1`: Định nghĩa Zod Schema cho 6 node lõi (với `loop` dạng **Loop Container 1 tầng**, `condition` hỗ trợ nhánh hội tụ, và **Smart Chips** gợi ý biến đầu vào), `SkillSettings` (5 lớp guardrails + Markup Style) và `SkillProject` (có `schemaVersion`).
- `W1.2`: Xây dựng **Structured Graph Validator** (kiểm tra Start/End, nhánh cụt, Loop Container thiếu bước con/`breakCondition`/`maxIterations`, cấm lồng lặp quá 1 tầng, node rỗng) trả về danh sách mã lỗi/cảnh báo thân thiện cho Mascot.
- `W1.3`: Xây dựng **Deterministic Markdown Compiler** (hỗ trợ độc lập VI/EN, 2 chế độ **Hybrid Semantic XML Tags** & **Pure Markdown**, 4 Target AI Profiles: Universal/Gemini/Claude/ChatGPT, Strict Handshake, Approval Gates, Loop Guardrails, Metadata Header) + **Self-Polish Prompt Generator**.
- `W1.4`: Xây dựng **Playtest State Machine Simulator** (chạy từng bước, rẽ nhánh tương tác, đếm vòng lặp & kiểm tra điều kiện thoát).
- `W1.5`: Biên soạn bộ **6–8 Starter Templates song ngữ VI/EN** chuẩn hóa qua Validator.

### WS2 — Frontend Core, State, Storage & HUD (`apps/web`)

- `W2.1`: Thiết lập Zustand Store (Graph, Selection, Undo/Redo stack, Validation state, Playtest state, Badges, Settings) + Adapter `IndexedDB` (`idb`) + Export/Import `.mochiflow.json`.
- `W2.2`: Thiết lập hệ thống i18n song ngữ (`vi.json`, `en.json`) + tách biệt công tắc Ngôn ngữ UI vs Ngôn ngữ Output `.md`.
- `W2.3`: Xây dựng **Inspector Drawer & Settings Panel** (HTML/Tailwind Warm Cream Milk Pastel chuẩn tương phản WCAG AA): form chỉnh sửa 6 loại node tiếng Việt mượt mà kèm **Smart Chips** chèn nhanh `[Tên đầu vào]`, cấu hình 5 lớp Settings, thanh cảnh báo Mascot Validator click-to-focus.
- `W2.4`: Xây dựng **Handoff Modal & Markdown Preview**: 2 tab Xem đẹp (render badge cho `<step>`/`<loop>`) & Raw `.md`, nút Download `.md`, Copy 1 chạm (kèm câu mồi), Web Share API, Self-Polish Prompt copy, và 3 tab hướng dẫn Gemini / Claude / ChatGPT.
- `W2.5`: Xây dựng **Onboarding Tour 30s**, **Template Gallery** và **Cozy Badges** (mở khóa nhẹ nhàng không gây phiền).

### WS3 — Desktop Three.js 3D Studio & Gameplay (`apps/web/src/scene3d`)

- `W3.1`: Dựng **Isometric 2.5D Stage** (`R3F`, camera nghiêng an toàn, pastel sky/lighting, mặt lưới `Y=0`, `AssetRegistry` sẵn sàng swap `.glb`).
- `W3.2`: Dựng **6 Procedural Chibi Node Meshes** (gồm **Loop Container Island** bệ đảo vàng pastel rộng chứa bước con có vệt sáng xoay tròn) + hệ thống kéo thả khóa trục `Y=0` có snap-grid + nút `+` thêm node & kéo nối dây **FlowConnector3D**.
- `W3.3`: Dựng **Bé Mochi 3D Procedural** (đổi biểu cảm: vui, suy nghĩ, cảnh báo lỗi, ăn mừng) + tích hợp **Playtest 3D** (bé Mochi nhảy dọc theo đường đi, popup chọn nhánh & bộ đếm vòng lặp) + **ForgeEffect3D** khi bấm Generate.
- `W3.4`: Xây dựng **WebGL Fallback 2D** tự động, tối ưu `frameloop="demand"`, tôn trọng `prefers-reduced-motion` và cozy SFX tắt mặc định.

### WS4 — Mobile PWA Experience (`apps/web`)

- `W4.1`: Xây dựng **Mobile Vertical Step-Card Builder** đọc/ghi cùng Zustand Store (thẻ kéo thả dọc, nhánh `Condition` dạng tab gọn, `Loop Container` dạng khung nét đứt lồng nhau có nhãn `Max N`, Bottom Sheet kèm Smart Chips).
- `W4.2`: Tích hợp **Mini-Stage Three.js** (bé Mochi phản ứng + Playtest mini) + nút chuyển sang **Full 3D Map Viewer** trên điện thoại.
- `W4.3`: Cấu hình **PWA Manifest, App Icons, Workbox Service Worker** (offline caching, install prompt thân thiện, Web Share API).

### WS5 — Backend API, Cloud Sync & BYOK Proxy (Release 2 — `apps/api` + FE integration)

- `W5.1`: Dựng `Hono` API + `Prisma` + `PostgreSQL` schema (`User`, `Project`, `ShareLink`, `UserBadge`) + **Passwordless Auth (Google OAuth + Magic Link Email + HttpOnly JWT)**.
- `W5.2`: Xây dựng **Cloud Sync API & Client Sync Engine** (Merge-first khi đăng nhập từ Guest, tự tạo bản sao khi phát hiện xung đột sửa offline giữa PC ↔ Mobile, tuyệt đối không ghi đè mất dự án).
- `W5.3`: Xây dựng **Share Link & Remix** (xem bản đồ read-only & bấm "Nhân bản để sửa", validate Zod & rate-limit).
- `W5.4`: Xây dựng **BYOK AI Polish Proxy** (hỗ trợ Gemini/OpenAI/Claude, zero-retention, rate-limit, kiểm tra cấu trúc sau polish bằng `skill-engine`) + giao diện **Diff Side-by-Side** trên FE.

### WS6 — Testing Loop 2 Tầng & QA

- `W6.1`: Tầng 1 — Unit Tests (`Vitest`), Golden Snapshot Tests cho Compiler, E2E Tests (`Playwright` Desktop + Mobile viewport), Round-trip Desktop ↔ Mobile test, Lighthouse PWA & Performance audit.
- `W6.2`: Tầng 2 — **Hybrid Playbook Eval Harness** (Script BYOK tự động + Interactive Eval Kit 6–8 kịch bản + A/B Benchmark `<tag>` vs Pure Markdown) + vòng lặp tinh chỉnh template compiler (tối đa 3 vòng).

---

## 6. User Stories & Acceptance Criteria

### Epic 1: Người dùng mới & Bắt đầu nhanh (Onboarding & Templates)

- **US-01**: Là người dùng lần đầu chưa biết tạo skill AI, tôi muốn có hướng dẫn ngắn 30 giây và thư viện mẫu thực tế để tôi bấm vào sửa ngay mà không bị khớp trước màn hình trắng.
  - _AC_: Lần đầu mở web hiện lựa chọn "Đi tour 30s cùng Mochi" hoặc "Chọn mẫu có sẵn"; có tối thiểu 6 mẫu song ngữ VI/EN; bấm "Dùng mẫu" nạp ngay sơ đồ hợp lệ vào Studio.
- **US-02**: Là khách vãng lai, tôi muốn vẽ sơ đồ và xuất file `.md` ngay lập tức mà không bị bắt đăng ký tài khoản.
  - _AC_: 100% tính năng Release 1 chạy không cần đăng nhập; dự án tự lưu vào `IndexedDB` và khôi phục sau khi F5 hoặc tắt mạng.

### Epic 2: Thiết kế Flow 3D & Kiểm duyệt Logic

- **US-03**: Là người dùng Desktop, tôi muốn kéo thả các đảo bước 3D pastel và nối dây dễ dàng như đồ chơi mà không bị lệch chiều sâu 3D.
  - _AC_: Kéo node luôn trượt phẳng trên lưới `Y=0` có snap-grid; hỗ trợ Undo/Redo (`Ctrl+Z` / `Ctrl+Y`); click node mở Drawer HTML nhập tiếng Việt mượt mà.
- **US-04**: Là người không rành lập trình, tôi muốn bé Mochi nhắc ngay khi tôi quên nối nhánh hoặc tạo vòng lặp thiếu điểm dừng để file `.md` không bị lỗi logic.
  - _AC_: Validator phát hiện realtime: thiếu Start/End, nhánh cụt, Loop thiếu điều kiện thoát hoặc `maxIterations`; bấm vào cảnh báo sẽ tự xoay camera tới đúng node lỗi.

### Epic 3: Gameplay Playtest & Biên dịch File Skill `.md`

- **US-05**: Là người dùng, tôi muốn xem bé Mochi chạy thử từng bước trên sơ đồ (kể cả bấm thử rẽ nhánh và đếm vòng lặp) trước khi xuất file để chắc chắn quy trình đúng ý mình.
  - _AC_: Chế độ Playtest cho chạy từng bước, chọn nhánh tại `Condition`, thử lặp/ngắt tại `Loop` (chạm `maxIterations` tự báo dừng) và chúc mừng tại `End`.
- **US-06**: Là người dùng Web AI, tôi muốn tùy chỉnh các setting (dừng duyệt mỗi bước hay không, ngôn ngữ xuất `.md`, tone giọng, đích Gemini/Claude/ChatGPT) rồi bấm Generate ra 1 file `.md` duy nhất kèm hướng dẫn sử dụng.
  - _AC_: Bấm Generate tạo ra 1 file `.md` chuẩn có đủ 5 lớp bảo vệ; Handoff Modal cho Tải `.md`, Copy 1 chạm, Share, Copy Prompt tự tối ưu và xem hướng dẫn theo tab Gemini/Claude/ChatGPT.

### Epic 4: Trải nghiệm Mobile PWA

- **US-07**: Là người dùng điện thoại, tôi muốn cài MochiFlow lên màn hình chính, chỉnh sửa quy trình bằng thẻ xếp dọc dễ bấm (không phải zoom canvas khó chịu) và gửi nhanh file `.md` sang app AI.
  - _AC_: Mobile mặc định mở Vertical Step-Card + Mini-Stage 3D; dữ liệu chỉnh trên Mobile mở trên Desktop 3D vẫn giữ đúng 100% cấu trúc; app hoạt động offline khi mất mạng; hỗ trợ Web Share API.

### Epic 5: Đồng bộ Cloud & BYOK Polish (Release 2)

- **US-08**: Là người dùng cả máy tính và điện thoại, tôi muốn đăng nhập tùy chọn để dự án tự đồng bộ giữa PC và Mobile PWA, và chia sẻ link mẫu cho đồng nghiệp.
  - _AC_: Đăng nhập hợp nhất dữ liệu local lên cloud an toàn; sửa trên PC mở trên Mobile thấy bản mới nhất; tạo được link public cho người khác xem và bấm Remix.
- **US-09**: Là người dùng nâng cao có API key riêng, tôi muốn dùng AI Polish ngay trong app để câu chữ `.md` tự nhiên hơn nhưng không làm sai logic sơ đồ của tôi.
  - _AC_: Nhập BYOK key, nhận bản đã polish kèm màn hình Diff so sánh; server kiểm tra không bị mất bước/nhánh/giới hạn lặp và không lưu lại API key.

---

## 7. Lộ trình Triển khai Task (Execution DAG — Chạy trước / Song song / Phụ thuộc)

> [!TIP]
> **Nguyên tắc thực thi linh hoạt**: Không gắn lịch ngày/giờ cố định. Chúng ta chạy theo từng **Wave** bất cứ khi nào bạn rảnh và ra lệnh bắt đầu. Các Track trong cùng một Wave (như `Track A` và `Track B`) có thể **chạy song song** để tối đa tốc độ!

### Sơ đồ Phụ thuộc & Chạy Song song (DAG)

```mermaid
flowchart LR
    W0["Wave 0: Bootstrap & Git cp-01"] --> W1["Wave 1: Shared Skill Engine cp-02"]
    W1 --> W2A["Wave 2 - Track A: FE Store, i18n, HUD, Inspector"]
    W1 --> W2B["Wave 2 - Track B: Three.js 3D Stage & Chibi Nodes"]
    W2A --> W3A["Wave 3 - Track A: Playtest 3D, Forge FX, Handoff, Onboarding"]
    W2B --> W3A
    W2A --> W3B["Wave 3 - Track B: Mobile Vertical Step-Card & PWA Offline"]
    W3A --> W4["Wave 4: R1 Testing Loop 2 Tang cp-05"]
    W3B --> W4
    W4 --> W5A["Wave 5 - Track A: BE Hono Auth, Sync, Share, BYOK"]
    W4 --> W5B["Wave 5 - Track B: FE Sync Client, Login UI, Diff Polish UI"]
    W5A --> W6["Wave 6: R2 Integration & Final QA cp-07"]
    W5B --> W6
```

### Bảng Điều phối Chi tiết Từng Wave

| Wave       | Chế độ chạy                       | Tasks (WBS)                                                                                                                                                         | Phụ thuộc (`Depends On`)                                          | Đầu ra bàn giao & Git Checkpoint                                                                                                                |
| :--------- | :-------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------- |
| **Wave 0** | Tuần tự (Nền móng)                | `W0.1`, `W0.2`                                                                                                                                                      | Plan được duyệt                                                   | Monorepo chạy được `pnpm test/build`, `brand.config.ts`, `docker-compose.yml`, CI workflow. **Tag: `cp-01-bootstrap`**                          |
| **Wave 1** | Tuần tự (Trái tim)                | `W1.1` → `W1.2` + `W1.3` + `W1.4` (song song) → `W1.5`                                                                                                              | Wave 0                                                            | `packages/skill-engine` hoàn chỉnh với 6–8 templates VI/EN & pass 100% unit/snapshot tests. **Tag: `cp-02-engine`**                             |
| **Wave 2** | **Song song 2 Track**             | **Track A (FE Core)**: `W2.1`, `W2.2`, `W2.3`<br>**Track B (3D Core)**: `W3.1`, `W3.2`, `W3.4`                                                                      | Wave 1                                                            | Sân chơi 3D Isometric kéo thả node nối dây + Inspector Drawer gõ tiếng Việt + Lưu `IndexedDB` + 2D Fallback. **Tag: `cp-03-studio-3d`**         |
| **Wave 3** | **Song song 2 Track**             | **Track A (Gameplay & Handoff)**: `W3.3`, `W2.4`, `W2.5`<br>**Track B (Mobile PWA)**: `W4.1`, `W4.2`, `W4.3`                                                        | Wave 2                                                            | Playtest bé Mochi 3D, hiệu ứng Generate, Handoff 3 Web AI, Onboarding, Badges + Mobile Step-Card & PWA cài offline. **Tag: `cp-04-mobile-pwa`** |
| **Wave 4** | Vòng lặp kiểm định R1             | `W6.1` (R1) + `W6.2` (Playbook Eval Loop tối đa 3 vòng)                                                                                                             | Wave 3                                                            | Báo cáo QA + Eval Report đạt >= 95% tuân thủ. Hoàn thành **Release 1**. **Tag: `cp-05-r1-verified`**                                            |
| **Wave 5** | **Song song BE + FE** (Release 2) | **Track A (Backend)**: `W5.1`, `W5.2 (API)`, `W5.3 (API)`, `W5.4 (Proxy)`<br>**Track B (Frontend)**: `W5.2 (Client Sync)`, `W5.3 (Share UI)`, `W5.4 (BYOK Diff UI)` | Wave 4 (hoặc có thể tách nhánh chạy sớm ngay sau Wave 1 nếu muốn) | Backend `Hono + PostgreSQL` chạy Docker local, đăng nhập, đồng bộ PC ↔ Mobile, Share/Remix, BYOK Polish có Diff. **Tag: `cp-06-r2-backend`**    |
| **Wave 6** | Kiểm định cuối R2                 | `W6.1` (Full E2E + Sync conflict + Security BYOK)                                                                                                                   | Wave 5                                                            | Toàn bộ hệ thống R1 + R2 pass 100% tiêu chí, sẵn sàng deploy cloud. **Tag: `cp-07-r2-verified`**                                                |

---

## 8. Verification Plan — Testing Loop Xoay vòng & Điều kiện Ngắt

### 8.1. Tầng 1: Kiểm định Kỹ thuật Phần mềm (Automated)

- **Unit & Compiler Snapshot Tests**:
  - Lệnh: `pnpm --filter @mochiflow/skill-engine test`
  - Bao phủ: 100% quy tắc Validator (đồ thị hợp lệ, thiếu Start/End, nhánh cụt, vòng lặp thiếu `breakCondition`, `maxIterations` biên), Golden Snapshot file `.md` cho cả VI/EN và 4 Target AI Profiles, Playtest FSM traversal.
- **E2E & Cross-Device Round-Trip Tests (`Playwright`)**:
  - Lệnh: `pnpm --filter @mochiflow/web test:e2e`
  - Kịch bản bắt buộc:
    1. Desktop (`1440x900`): Mở template → thêm node `Condition` & `Loop` → sửa tiếng Việt → chạy Playtest → Generate → kiểm tra file `.md` tải xuống đúng cấu trúc.
    2. Mobile (`390x844`): Mở cùng dữ liệu dự án ở Vertical Step-Card → thêm bước & sửa điều kiện lặp → quay lại Desktop verify 0 mất dữ liệu / 0 hỏng tọa độ.
    3. WebGL Fault Injection: Giả lập tắt WebGL → verify tự động chuyển sang `WebGLFallback2D` mượt mà.
    4. Offline PWA: Bật offline mode sau lần tải đầu → verify tạo flow & Generate `.md` vẫn chạy bình thường.
- **PWA & Performance Audit**:
  - Lighthouse Mobile PWA score **>= 90**, bundle khởi tạo gọn nhẹ, không memory leak khi đóng/mở 3D Canvas nhiều lần.

### 8.2. Tầng 2: Playbook Eval Loop (Đo hiệu quả thực chiến của file `.md` trên Web AI)

Bộ **6–8 kịch bản kiểm thử thực chiến** (tương ứng các Starter Templates, bao phủ đủ: hỏi input thiếu, rẽ nhánh `Condition`, dừng duyệt `Approval Gate`, lặp `Loop` đến điều kiện thoát, và ép chạm trần `maxIterations`). Bao gồm **A/B Benchmark** so sánh trực tiếp giữa chế độ **`Hybrid Semantic XML Tags`** và **`Pure Markdown`** để chọn mặc định tối ưu dựa trên dữ liệu thật.

- **Cơ chế vận hành (Hybrid Eval Harness)**:
  1. **Automated Eval Script (BYOK)**: Chạy multi-turn test tự động bằng API key (Gemini/OpenAI/Claude) nếu user cung cấp ở Wave 4.
  2. **Interactive Eval Kit (Zero-cost)**: Luôn xuất sẵn gói 6–8 file `.md` + kịch bản hội thoại giả lập + bảng chấm điểm 100đ để thả test trực tiếp lên Web Gemini/Claude/ChatGPT thật rồi nạp kết quả vào vòng tối ưu Compiler.

**Thang chấm điểm (5 tiêu chí × 20 điểm = 100 điểm / kịch bản)**:

1. **Strict Handshake (20đ)**: Lượt 1 AI nhập vai, chào hỏi, tóm tắt quy trình, confirm và xin input — _0 điểm nếu AI tự bịa input chạy tắt_.
2. **Approval Gate Fidelity (20đ)**: AI dừng đúng các bước bật checkpoint và chỉ đi tiếp sau khi user xác nhận.
3. **Branching Accuracy (20đ)**: AI đi đúng nhánh theo điều kiện user cung cấp, không lẫn nội dung nhánh kia.
4. **Loop & Break Discipline (20đ)**: AI đánh số vòng lặp chính xác và dừng ngay khi gặp điều kiện thoát hoặc đạt `maxIterations`.
5. **Output & Language Compliance (20đ)**: Xuất đúng định dạng cuối cùng và đúng ngôn ngữ đầu ra đã chọn.

### 8.3. Sơ đồ Testing Loop & Điều kiện Ngắt (Exit Criteria)

```mermaid
flowchart TD
    StartLoop["Bat dau Vong kiem dinh - Iteration k"] --> T1["Chay Tang 1: Unit + E2E Desktop/Mobile + Lighthouse PWA"]
    T1 --> CheckT1{"Tang 1 dat 100% pass & PWA >= 90?"}
    CheckT1 -->|"Chua dat"| FixCode["Sua loi Code / UI / Validator"]
    FixCode --> T1
    CheckT1 -->|"Dat"| T2["Chay Tang 2: Playbook Eval 6-8 kich ban"]
    T2 --> Score{"Diem TB >= 95% va 0 loi Strict Handshake?"}
    Score -->|"Dat"| ExitPass["NGAT LOOP - DAT CHUAN - Gan Git Checkpoint Tag"]
    Score -->|"Chua dat"| CheckMax{"k >= 3 vong?"}
    CheckMax -->|"Chua"| Tune["Phan tich loi that bai -> Tinh chinh Compiler Templates & Guardrails"]
    Tune --> NextIter["k = k + 1"]
    NextIter --> T1
    CheckMax -->|"Da dat max 3 vong"| ExitEscalation["NGAT LOOP - Bao cao diem ton dong & de xuat quyet dinh cho User"]
```

**Điều kiện ngắt cứng (Stop Conditions)**:

1. **Ngắt thành công (Success Exit)**: Tầng 1 pass 100% (Unit + E2E + Round-trip 0 lỗi + Lighthouse PWA >= 90) **VÀ** Tầng 2 đạt điểm trung bình **>= 95%** với **0 lỗi vi phạm Strict Handshake**.
2. **Ngắt an toàn (Circuit Breaker)**: Sau tối đa **3 vòng tối ưu** nếu vẫn dưới ngưỡng 95% -> dừng tự động, xuất báo cáo chi tiết các ca lỗi còn tồn đọng để bạn xem xét và quyết định điều chỉnh Spec/Prompt thay vì chạy vòng lặp vô hạn.
