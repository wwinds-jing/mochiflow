# MochiFlow — Báo cáo Kiểm định Release 1 (`cp-05-r1-verified`)

> **Trạng thái**: ĐẠT CHUẨN RELEASE 1 (Pass Exit Criteria 2 tầng)  
> **Git Checkpoint**: `cp-05-r1-verified` (merged `--no-ff` vào `main` commit `308a796`)  
> **Live Custom URL**: https://mochiflow-studio.cloud.run  
> **Live Default URL**: https://mochiflow-5ki7t76ryq-as.a.run.app

---

## 1. Ảnh chụp Thực tế Release 1

### Desktop 3D Isometric Studio (`1440×900`)

![MochiFlow Desktop 3D Studio](./assets/desktop-preview.png)

### Mobile PWA — Vertical Step-Card Builder (`390×844`)

![MochiFlow Mobile PWA](./assets/mobile-preview.png)

---

## 2. Kết quả Kiểm định Tầng 1 — Kỹ thuật Phần mềm (`W6.1`)

| Hạng mục                 | Công cụ                                     |                  Kết quả                  | Chi tiết chính                                                                                                                                                                                                 |
| :----------------------- | :------------------------------------------ | :---------------------------------------: | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Unit & Golden Tests**  | Vitest                                      |             **56 / 56 pass**              | `skill-engine`: 32/32 (golden byte-identical, 28-playbook `polishGuard`, multi-hop branch isolation), `web`: 23/23 (gồm WCAG AA contrast white-on-accent), `api`: 1/1                                          |
| **E2E Desktop & Mobile** | Playwright + Chrome 158 (SwiftShader WebGL) |              **5 / 5 pass**               | 30.7s, 0 flaky, 0 console/page error: Desktop authoring + Playtest + tải `.md`; Round-trip PC ↔ Mobile qua `IndexedDB`; WebGL fault injection → `WebGLFallback2D`; Offline PWA; Stress test `3D ↔ 2D` 4 chu kỳ |
| **Mobile Lighthouse**    | Lighthouse (Mobile)                         | **Perf 80 · A11y 100 · BP 100 · SEO 100** | FCP `0.9 s`, LCP `3.4 s`, TBT `460 ms`, CLS `0.053`, SI `1.7 s` (kèm lazy-loaded Three.js 3D)                                                                                                                  |
| **PWA Readiness**        | Workbox + Manifest                          |               **Đạt chuẩn**               | Manifest hợp lệ, 3 icon PNG (`192×192`, `512×512`, `maskable 512×512`) HTTP 200, Service Worker precache **18 entries**, reload offline & compile `.md` offline thành công                                     |
| **Code Quality Gate**    | TypeScript + ESLint + Prettier              |           **0 lỗi / 0 warning**           | Đã tích hợp `Playbook Eval Gate` & `Format Check` vào `.github/workflows/ci.yml`                                                                                                                               |

### Lỗi thật phát hiện và khắc phục trong Wave 4

1. **Nhãn HTML 3D đè lên Modal/Drawer**: Giới hạn `zIndexRange={[10, 0]}` trong `apps/web/src/scene3d/ChibiNodeMesh.tsx` và `apps/web/src/scene3d/FlowConnector3D.tsx`.
2. **Race condition `removeChild` khi chuyển nhanh `3D ↔ 2D`**: Tách sibling portal overlay `z-10` trong `apps/web/src/scene3d/IsometricStage.tsx` để `@react-three/drei` `<Html>` unmount sạch sẽ.
3. **Thẻ `START` bị khuất dưới `NodePaletteDock` ở `WebGLFallback2D`**: Thêm `computeInitial2DView()` trong `apps/web/src/scene3d/WebGLFallback2D.tsx` để tự động căn giữa và fit khung.
4. **Độ tương phản nút chữ trắng (WCAG 2.1 AA >= 4.5:1)**: Nâng `accentPrimary` từ `#7C6AE6` (`4.14:1`) → `#6551D6` (`5.55:1`) và nút xanh lá từ `#10B981` (`2.53:1`) → `#047857` (`5.48:1`), đưa Lighthouse Accessibility lên **100/100**.

---

## 3. Kết quả Kiểm định Tầng 2 — Playbook Eval Loop (`W6.2`)

| Vòng lặp                   |  `hybrid_xml`   | `pure_markdown` | Handshake Violations | Thay đổi chính                                                                                                                                                                                                                                                        |
| :------------------------- | :-------------: | :-------------: | :------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Iteration 1 (Baseline)** |   78.1 / 100    |   78.1 / 100    |          0           | Đo nền trước khi tinh chỉnh (`strictHandshake` 15, `approvalGate` 14, `branchingAccuracy` 20, `loopDiscipline` 17.1, `outputLanguageCompliance` 12)                                                                                                                   |
| **Iteration 2 (Tuned)**    | **100.0 / 100** | **100.0 / 100** |        **0**         | Thêm Khóa ngôn ngữ (`languageLockRule`), dòng dừng Lượt 1 (`handshakeStopLine`), chỉ dẫn nội tuyến `DỪNG CHỜ PHẢN HỒI` / `DỪNG DUYỆT (CHECKPOINT)`, `NHẮC NHỞ VÒNG LẶP`, parity đầy đủ cho bước con vòng lặp ở `pure_markdown`, và cô lập nhánh đa bước (`multi-hop`) |

### Kết luận A/B (`hybrid_xml` vs `pure_markdown` — 28 kịch bản lõi + 112 lượt kiểm tra 4 AI Profiles)

- **Bảo vệ ranh giới ngữ nghĩa chống lẫn markdown**: `hybrid_xml` **100%** vs `pure_markdown` **0%**.
- **Độ dài trung bình**: `hybrid_xml` `4910` ký tự vs `pure_markdown` `4611` ký tự (**+6.5%** overhead).
- **Polish Guard trên 4 AI Profiles (`universal`, `gemini`, `claude`, `chatgpt`)**: **112 / 112 pass**.
- **Mặc định khuyến nghị**: `hybrid_xml` (vẫn cho chuyển sang `pure_markdown` trong Cài đặt).

Xem chi tiết từng kịch bản tại [PLAYBOOK_EVAL_REPORT.md](./PLAYBOOK_EVAL_REPORT.md) và bộ 14 file `.md` kiểm thử thực chiến tại [eval-kit/README.md](./eval-kit/README.md).
