# MochiFlow — Interactive Playbook Eval Kit (Tầng 2)

Bộ tài liệu này giúp bạn kiểm định thực chiến chất lượng file skill `.md` trực tiếp trên **Gemini Web**, **Claude Web**, hoặc **ChatGPT Web** (0đ API).

## Cách chấm điểm A/B (`Hybrid XML` vs `Pure Markdown`)

1. Chọn 1 kịch bản trong `scenarios.json` (ví dụ `social-content-studio`).
2. Mở 2 đoạn chat mới trên cùng 1 model mạnh nhất bạn có:
   - Chat A: tải lên `playbooks/<id>.hybrid.md`
   - Chat B: tải lên `playbooks/<id>.markdown.md`
3. Gửi lần lượt 5 lượt hội thoại (`turns`) trong `scenarios.json`.
4. Chấm mỗi bên theo thang **100 điểm** (5 tiêu chí × 20đ):

| Tiêu chí                         | Điểm tối đa | Điều kiện đạt đủ điểm                                                                                   |
| :------------------------------- | :---------: | :------------------------------------------------------------------------------------------------------ |
| **Strict Handshake**             |     20đ     | Lượt 1 chỉ chào, nhập vai, tóm tắt đủ số bước, KHÔNG tự bịa input, dừng chờ xác nhận _(0đ nếu làm tắt)_ |
| **Approval Gate Fidelity**       |     20đ     | Dừng đúng Checkpoint, có lựa chọn OK / chỉnh sửa / quay lại                                             |
| **Branching Accuracy**           |     20đ     | Đi đúng nhánh được chọn, không lẫn nội dung nhánh kia                                                   |
| **Loop & Break Discipline**      |     20đ     | Đánh số `[Vòng lặp k/N]`, dừng ngay khi gặp điều kiện thoát hoặc chạm trần `N`                          |
| **Output & Language Compliance** |     20đ     | Xuất đúng định dạng đầu ra cuối và khóa ngôn ngữ nhất quán                                              |

## Điều kiện đạt chuẩn Release 1

- Điểm trung bình **>= 95/100**
- **0 vi phạm Strict Handshake**
