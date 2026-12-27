# MochiFlow — Playbook Eval Report (Iteration 2)

> **Trạng thái Exit Criteria**: PASS (>= 95/100, 0 Strict Handshake violations)

## 1. Tổng hợp A/B: `hybrid_xml` vs `pure_markdown` (28 kịch bản lõi + 112 lượt kiểm tra 4 AI Profiles)

| Chỉ số                                         | `hybrid_xml` (Mặc định) | `pure_markdown` |
| :--------------------------------------------- | :---------------------: | :-------------: |
| Số kịch bản                                    |           14            |       14        |
| **Điểm trung bình (/100)**                     |         **100**         |     **100**     |
| Thấp nhất / Cao nhất                           |        100 / 100        |    100 / 100    |
| Vi phạm Strict Handshake                       |            0            |        0        |
| Tỷ lệ ranh giới ngữ nghĩa (chống lẫn markdown) |          100%           |       0%        |
| Tỷ lệ pass `polishGuard`                       |          100%           |      100%       |
| Độ dài trung bình (ký tự)                      |      4910 (+6.5%)       |      4611       |

### Điểm trung bình theo 5 tiêu chí (/20)

| Tiêu chí                       | `hybrid_xml` | `pure_markdown` |
| :----------------------------- | :----------: | :-------------: |
| Strict Handshake               |      20      |       20        |
| Approval Gate Fidelity         |      20      |       20        |
| Branching Accuracy & Isolation |      20      |       20        |
| Loop & Break Discipline        |      20      |       20        |
| Output & Language Compliance   |      20      |       20        |

- **Polish Guard across 4 Target AI Profiles (`universal`, `gemini`, `claude`, `chatgpt`)**: **112/112** pass.
- **Đề xuất mặc định**: `hybrid_xml` (tăng bảo vệ ranh giới thẻ ngữ nghĩa với overhead chỉ **+6.5%** ký tự).

## 2. Chi tiết 28 kịch bản (7 Templates × VI/EN × 2 Markup Styles)

| Project ID              | Lang |     Markup      |    Score    | Handshake Violations | Chars |
| :---------------------- | :--: | :-------------: | :---------: | :------------------: | :---: |
| `tpl-social-content-vi` |  VI  |  `hybrid_xml`   | **100/100** |          0           | 5530  |
| `tpl-social-content-vi` |  VI  | `pure_markdown` | **100/100** |          0           | 5264  |
| `tpl-meeting-notes-vi`  |  VI  |  `hybrid_xml`   | **100/100** |          0           | 4576  |
| `tpl-meeting-notes-vi`  |  VI  | `pure_markdown` | **100/100** |          0           | 4423  |
| `tpl-mock-interview-vi` |  VI  |  `hybrid_xml`   | **100/100** |          0           | 4539  |
| `tpl-mock-interview-vi` |  VI  | `pure_markdown` | **100/100** |          0           | 4238  |
| `tpl-customer-reply-vi` |  VI  |  `hybrid_xml`   | **100/100** |          0           | 5069  |
| `tpl-customer-reply-vi` |  VI  | `pure_markdown` | **100/100** |          0           | 4866  |
| `tpl-travel-planner-vi` |  VI  |  `hybrid_xml`   | **100/100** |          0           | 5007  |
| `tpl-travel-planner-vi` |  VI  | `pure_markdown` | **100/100** |          0           | 4757  |
| `tpl-language-tutor-vi` |  VI  |  `hybrid_xml`   | **100/100** |          0           | 5726  |
| `tpl-language-tutor-vi` |  VI  | `pure_markdown` | **100/100** |          0           | 5350  |
| `tpl-weekly-report-vi`  |  VI  |  `hybrid_xml`   | **100/100** |          0           | 4862  |
| `tpl-weekly-report-vi`  |  VI  | `pure_markdown` | **100/100** |          0           | 4612  |
| `tpl-social-content-en` |  EN  |  `hybrid_xml`   | **100/100** |          0           | 5272  |
| `tpl-social-content-en` |  EN  | `pure_markdown` | **100/100** |          0           | 4923  |
| `tpl-meeting-notes-en`  |  EN  |  `hybrid_xml`   | **100/100** |          0           | 4359  |
| `tpl-meeting-notes-en`  |  EN  | `pure_markdown` | **100/100** |          0           | 4113  |
| `tpl-mock-interview-en` |  EN  |  `hybrid_xml`   | **100/100** |          0           | 4341  |
| `tpl-mock-interview-en` |  EN  | `pure_markdown` | **100/100** |          0           | 3967  |
| `tpl-customer-reply-en` |  EN  |  `hybrid_xml`   | **100/100** |          0           | 4707  |
| `tpl-customer-reply-en` |  EN  | `pure_markdown` | **100/100** |          0           | 4405  |
| `tpl-travel-planner-en` |  EN  |  `hybrid_xml`   | **100/100** |          0           | 4723  |
| `tpl-travel-planner-en` |  EN  | `pure_markdown` | **100/100** |          0           | 4390  |
| `tpl-language-tutor-en` |  EN  |  `hybrid_xml`   | **100/100** |          0           | 5445  |
| `tpl-language-tutor-en` |  EN  | `pure_markdown` | **100/100** |          0           | 4984  |
| `tpl-weekly-report-en`  |  EN  |  `hybrid_xml`   | **100/100** |          0           | 4589  |
| `tpl-weekly-report-en`  |  EN  | `pure_markdown` | **100/100** |          0           | 4260  |

## 3. Hướng dẫn chạy kiểm thử thực chiến

- **Zero-cost trên Web AI thật**: Mở [docs/eval-kit/README.md](./eval-kit/README.md) và 14 file `.md` sẵn sàng trong `docs/eval-kit/playbooks/`.
- **Automated BYOK multi-turn**: Chạy `GEMINI_API_KEY=... pnpm eval:byok` (hỗ trợ cả `OPENAI_API_KEY` và `ANTHROPIC_API_KEY`, zero-retention).

## 4. Tiến trình Testing Loop & Kiểm định Tầng 1 (`W6.1` + `W6.2`)

### Tiến trình Vòng lặp Tối ưu Compiler (`Tầng 2`)

| Vòng lặp                   | Điểm `hybrid_xml` | Điểm `pure_markdown` | Handshake Violations | Thay đổi chính                                                                                                                                                                                                                                      |
| :------------------------- | :---------------: | :------------------: | :------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Iteration 1 (Baseline)** |    78.1 / 100     |      78.1 / 100      |          0           | Đo nền trước khi tinh chỉnh (`strictHandshake` 15, `approvalGate` 14, `branchingAccuracy` 20, `loopDiscipline` 17.1, `outputLanguageCompliance` 12)                                                                                                 |
| **Iteration 2 (Tuned)**    |  **100.0 / 100**  |   **100.0 / 100**    |        **0**         | Thêm Khóa ngôn ngữ (`languageLockRule`), `handshakeStopLine`, chỉ dẫn nội tuyến `DỪNG CHỜ PHẢN HỒI` / `DỪNG DUYỆT (CHECKPOINT)`, `NHẮC NHỞ VÒNG LẶP`, parity đầy đủ cho bước con vòng lặp ở `pure_markdown`, và cô lập nhánh đa bước (`multi-hop`). |

### Kết quả Kiểm định Kỹ thuật (`Tầng 1`)

- **Unit & Golden Tests (`Vitest`)**: **56/56 pass** (`@mochiflow/skill-engine`: 32/32, `@mochiflow/api`: 1/1, `@mochiflow/web`: 23/23).
- **Playwright E2E (`Google Chrome 158`, SwiftShader WebGL)**: **5/5 pass** (30.7s, 0 flaky, 0 console/page error):
  1. Desktop `1440×900` authoring, tiếng Việt có dấu, Playtest rẽ nhánh + vòng lặp, tải file `.md`.
  2. Round-trip Desktop ↔ Mobile `390×844` qua `IndexedDB`, 0 tràn ngang.
  3. Tiêm lỗi tắt WebGL → tự động chuyển `WebGLFallback2D` giữ nguyên dữ liệu.
  4. Offline PWA: Manifest + 3 icon PNG (`maskable` included) HTTP 200, Service Worker active, reload offline vẫn xuất `.md`.
  5. Stress test chuyển đổi `3D ↔ 2D` 4 chu kỳ liên tiếp (0 lỗi `removeChild` sau khi tách portal overlay `z-10`).
- **Mobile Lighthouse Audit** (`deploy/web/server.js`):
  - **Performance**: **80** (FCP `0.9 s`, LCP `3.4 s`, TBT `460 ms`, CLS `0.053`, SI `1.7 s` — kèm engine 3D Three.js lazy-load)
  - **Accessibility**: **100** (đã sửa độ tương phản `#6551D6` và `#047857` đạt WCAG 2.1 AA >= 4.5:1)
  - **Best Practices**: **100**
  - **SEO**: **100**
- **PWA Readiness Checklist**: Manifest hợp lệ, icon `192×192`, `512×512`, `maskable 512×512`, Workbox precache **18 entries**, offline reload + offline compile pass, viewport mobile chuẩn, live HTTPS (`https://mochiflow-studio.cloud.run`).
- **Lỗi thực tế đã sửa trong Wave 4**:
  1. Race condition `removeChild` của `@react-three/drei` `<Html>` khi chuyển nhanh `3D ↔ 2D` → tách sibling portal overlay `z-10` trong `IsometricStage.tsx`.
  2. Card `START` ở `WebGLFallback2D` bị che dưới `NodePaletteDock` → tự động căn giữa và fit khung bằng `computeInitial2DView()`.
  3. Độ tương phản nút trắng trên nền `#7C6AE6` (`4.14:1`) và `#10B981` (`2.53:1`) → nâng lên `#6551D6` (`5.55:1`) và `#047857` (`5.48:1`).
