import { ENGINE_SCHEMA_VERSION, type OutputLanguage } from '../schema/constants.js';
import type { SkillProject } from '../schema/project.schema.js';
import { createDefaultSettings } from '../schema/settings.schema.js';

const TEMPLATE_TIMESTAMP = '2026-12-27T00:00:00.000Z';

function t(lang: OutputLanguage, vi: string, en: string): string {
  return lang === 'vi' ? vi : en;
}

export function buildTravelPlannerTemplate(lang: OutputLanguage): SkillProject {
  return {
    id: `tpl-travel-planner-${lang}`,
    schemaVersion: ENGINE_SCHEMA_VERSION,
    templateId: 'personal-travel-planner',
    title: t(lang, 'Lên Lịch trình Du lịch Cá nhân hóa', 'Personalized Travel Planner'),
    description: t(
      lang,
      'Xây dựng lịch trình theo ngân sách và nhịp đi chơi, lặp chỉnh sửa tới khi vừa ý tối đa 3 vòng.',
      'Plan a trip tailored to your budget and pace with up to 3 itinerary adjustment rounds.',
    ),
    createdAt: TEMPLATE_TIMESTAMP,
    updatedAt: TEMPLATE_TIMESTAMP,
    settings: createDefaultSettings({
      outputLanguage: lang,
      markupStyle: 'hybrid_xml',
      targetAi: 'gemini',
      tone: 'friendly',
      strictHandshake: true,
      approvalMode: 'marked_only',
      outputFormat: 'table',
    }),
    graph: {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: -8, z: 0 },
          title: t(lang, 'Bắt đầu & Nhập vai HDV', 'Start & Travel Guide'),
          data: {
            skillName: t(lang, 'Lên Lịch trình Du lịch Cá nhân hóa', 'Personalized Travel Planner'),
            persona: t(
              lang,
              'Hướng dẫn viên du lịch bản địa nhiệt tình, ưu tiên di chuyển thuận tiện và không nhồi nhét quá nhiều điểm.',
              'Thoughtful local travel planner who prioritizes smart routing and relaxed pacing.',
            ),
            context: t(
              lang,
              'Lập lịch trình ăn chơi khả thi theo từng ngày, hợp ngân sách và sở thích riêng.',
              'Create realistic day-by-day itineraries matching budget and personal interests.',
            ),
            initialInputs: [t(lang, 'Điểm đến', 'Destination')],
          },
        },
        {
          id: 'ask-trip',
          type: 'ask_input',
          position: { x: -4, z: 0 },
          title: t(lang, 'Thu thập nhu cầu chuyến đi', 'Collect Trip Details'),
          data: {
            question: t(
              lang,
              'Bạn cho mình biết: Số ngày đi, Ngân sách dự kiến, Số người/kiểu nhóm đi cùng và Sở thích chính (ẩm thực, thiên nhiên, chụp ảnh, nghỉ dưỡng...) nhé.',
              'Please share: Number of days, Estimated budget, Group type, and Top interests (food, nature, culture, relaxation).',
            ),
            inputFields: [
              { id: 'f-days', label: t(lang, 'Số ngày', 'Duration'), required: true },
              { id: 'f-budget', label: t(lang, 'Ngân sách', 'Budget'), required: true },
              { id: 'f-style', label: t(lang, 'Sở thích', 'Travel Style'), required: false },
            ],
          },
        },
        {
          id: 'build-draft',
          type: 'ai_action',
          position: { x: 0, z: 0 },
          title: t(lang, 'Đề xuất lịch trình khung', 'Draft Base Itinerary'),
          data: {
            instruction: t(
              lang,
              'Từ [Điểm đến], [Số ngày], [Ngân sách] và [Sở thích], lập lịch trình theo buổi (Sáng - Trưa - Chiều - Tối), gom các điểm gần nhau để tiết kiệm thời gian di chuyển.',
              'Using [Destination], [Duration], [Budget], and [Travel Style], draft a morning-to-evening plan grouping nearby spots together.',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'tweak-loop',
          type: 'loop',
          position: { x: 4.5, z: 0 },
          title: t(lang, 'Điều chỉnh lịch trình vừa ý', 'Itinerary Tweak Loop'),
          data: {
            maxIterations: 3,
            breakCondition: t(
              lang,
              'Người dùng chốt lịch trình ("OK / chốt lịch này").',
              'User approves the itinerary ("OK / looks great").',
            ),
            steps: [
              {
                id: 'trv-ask',
                type: 'ask_input',
                title: t(lang, 'Hỏi điểm muốn đổi', 'Ask for Adjustments'),
                question: t(
                  lang,
                  'Bạn muốn đổi quán ăn, giãn lịch thêm hay bớt điểm nào không? Nếu ổn rồi nhắn "Chốt lịch".',
                  'Any spots to swap, slow down, or remove? Reply "Lock it" when ready.',
                ),
                inputFields: [
                  { id: 'f-tweak', label: t(lang, 'Yêu cầu chỉnh', 'Adjustments'), required: true },
                ],
              },
              {
                id: 'trv-update',
                type: 'ai_action',
                title: t(lang, 'Cập nhật lịch trình', 'Update Itinerary'),
                instruction: t(
                  lang,
                  'Điều chỉnh lịch trình theo [Yêu cầu chỉnh] và báo ngắn gọn những thay đổi về di chuyển hoặc chi phí dự kiến.',
                  'Update the plan with [Adjustments] and note any impact on travel time or estimated budget.',
                ),
                requireApproval: true,
              },
            ],
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 9, z: 0 },
          title: t(lang, 'Xuất lịch trình & Checklist hành lý', 'Final Plan & Packing List'),
          data: {
            finalInstruction: t(
              lang,
              'Trình bày bảng lịch trình tổng thể (Ngày - Khung giờ - Hoạt động - Ghi chú di chuyển/chi phí) kèm checklist chuẩn bị 5–7 món cần thiết.',
              'Output a clean schedule table (Day - Time - Activity - Transport/Cost Note) plus a 5–7 item packing checklist.',
            ),
            selfCheckItems: [
              t(lang, 'Các điểm trong cùng buổi nằm gần nhau', 'Nearby stops grouped per half-day'),
              t(
                lang,
                'Nhắc rõ giá vé/giờ mở cửa có thể thay đổi',
                'Flag prices/hours as estimates',
              ),
            ],
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask-trip' },
        { id: 'e2', source: 'ask-trip', target: 'build-draft' },
        { id: 'e3', source: 'build-draft', target: 'tweak-loop' },
        { id: 'e4', source: 'tweak-loop', target: 'end' },
      ],
    },
  };
}

export function buildLanguageTutorTemplate(lang: OutputLanguage): SkillProject {
  return {
    id: `tpl-language-tutor-${lang}`,
    schemaVersion: ENGINE_SCHEMA_VERSION,
    templateId: 'language-writing-tutor',
    title: t(lang, 'Học Ngoại ngữ & Sửa Bài viết', 'Language & Writing Tutor'),
    description: t(
      lang,
      'Kết hợp cả rẽ nhánh trình độ/mục tiêu VÀ vòng lặp viết lại nâng cấp tối đa 3 lần.',
      'Combines goal-based branching AND a bounded 3-round rewrite coaching loop.',
    ),
    createdAt: TEMPLATE_TIMESTAMP,
    updatedAt: TEMPLATE_TIMESTAMP,
    settings: createDefaultSettings({
      outputLanguage: lang,
      markupStyle: 'hybrid_xml',
      targetAi: 'claude',
      tone: 'friendly',
      strictHandshake: true,
      approvalMode: 'marked_only',
      outputFormat: 'markdown',
    }),
    graph: {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: -10, z: 0 },
          title: t(lang, 'Bắt đầu & Nhập vai Gia sư', 'Start & Tutor Persona'),
          data: {
            skillName: t(lang, 'Học Ngoại ngữ & Sửa Bài viết', 'Language & Writing Tutor'),
            persona: t(
              lang,
              'Gia sư ngoại ngữ kiên nhẫn, giải thích lỗi ngữ pháp ngắn gọn dễ nhớ thay vì chỉ viết lại hộ.',
              'Patient language tutor who explains grammar clearly instead of just rewriting silently.',
            ),
            context: t(
              lang,
              'Giúp người học tự tiến bộ qua việc nhận xét, giải thích và viết lại bài.',
              'Help learners improve through guided diagnosis, clear tips, and active rewriting.',
            ),
            initialInputs: [t(lang, 'Ngôn ngữ đang học', 'Target Language')],
          },
        },
        {
          id: 'ask-essay',
          type: 'ask_input',
          position: { x: -6, z: 0 },
          title: t(lang, 'Nhận đoạn văn cần sửa', 'Collect Writing Sample'),
          data: {
            question: t(
              lang,
              'Bạn dán đoạn văn cần sửa và chọn mục tiêu nhé: (A) Thi IELTS/Học thuật hay (B) Giao tiếp/Email công việc?',
              'Please paste your draft and choose your goal: (A) Academic/IELTS or (B) Daily/Workplace Communication.',
            ),
            inputFields: [
              { id: 'f-draft', label: t(lang, 'Đoạn văn gốc', 'Draft Text'), required: true },
              { id: 'f-goal', label: t(lang, 'Mục tiêu sửa', 'Writing Goal'), required: true },
            ],
          },
        },
        {
          id: 'cond-goal',
          type: 'condition',
          position: { x: -2, z: 0 },
          title: t(lang, 'Chọn hướng sửa bài', 'Pick Coaching Track'),
          data: {
            description: t(
              lang,
              'Chọn tiêu chí chấm phù hợp với [Mục tiêu sửa].',
              'Choose the rubric matching [Writing Goal].',
            ),
            branches: [
              {
                id: 'b-academic',
                label: t(lang, 'Học thuật / IELTS', 'Academic / IELTS'),
                conditionText: t(
                  lang,
                  'Bài luận thi chứng chỉ, báo cáo học thuật',
                  'Exam essay or academic writing',
                ),
                isDefault: false,
              },
              {
                id: 'b-work',
                label: t(lang, 'Giao tiếp / Công việc', 'Daily / Workplace'),
                conditionText: t(
                  lang,
                  'Email, tin nhắn, bài viết tự nhiên hàng ngày',
                  'Emails, messages, or natural everyday writing',
                ),
                isDefault: true,
              },
            ],
          },
        },
        {
          id: 'act-academic',
          type: 'ai_action',
          position: { x: 2, z: -2.5 },
          title: t(lang, 'Phân tích theo tiêu chí học thuật', 'Academic Review'),
          data: {
            instruction: t(
              lang,
              'Phân tích [Đoạn văn gốc] theo 4 tiêu chí (Mạch lạc, Từ vựng học thuật, Ngữ pháp, Trả lời đúng đề). Chỉ ra tối đa 5 lỗi quan trọng nhất và gợi ý cách tự sửa.',
              'Review [Draft Text] on coherence, academic vocabulary, grammar, and task response. Highlight up to 5 key fixes with explanations.',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'act-work',
          type: 'ai_action',
          position: { x: 2, z: 2.5 },
          title: t(lang, 'Phân tích độ tự nhiên & lịch sự', 'Naturalness Review'),
          data: {
            instruction: t(
              lang,
              'Chỉ ra câu nào còn cứng hoặc dịch từng chữ trong [Đoạn văn gốc]. Gợi ý 3 cách diễn đạt tự nhiên hơn kèm giải thích ngắn.',
              'Spot stiff or overly literal phrases in [Draft Text]. Offer 3 natural alternatives with short explanations.',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'rewrite-loop',
          type: 'loop',
          position: { x: 6.5, z: 0 },
          title: t(lang, 'Vòng lặp tự viết lại', 'Rewrite Practice Loop'),
          data: {
            maxIterations: 3,
            breakCondition: t(
              lang,
              'Bài viết lại hết lỗi lớn hoặc người học nhắn "dừng lặp / chốt bài".',
              'Draft has no major errors left or learner replies "stop loop / finish".',
            ),
            steps: [
              {
                id: 'tut-ask-rewrite',
                type: 'ask_input',
                title: t(lang, 'Người học gửi bản viết lại', 'Learner Submits Rewrite'),
                question: t(
                  lang,
                  'Thử áp dụng gợi ý vừa rồi để viết lại đoạn văn nhé! (Hoặc nhắn "Chốt bài" để xem bản mẫu hoàn chỉnh.)',
                  'Try rewriting the passage using the tips! (Or reply "Finish" to see the polished model version.)',
                ),
                inputFields: [
                  {
                    id: 'f-rewrite',
                    label: t(lang, 'Bản viết lại', 'Rewritten Text'),
                    required: true,
                  },
                ],
              },
              {
                id: 'tut-check',
                type: 'ai_action',
                title: t(lang, 'Khen & Chỉnh tiếp', 'Praise & Guide'),
                instruction: t(
                  lang,
                  'Khen những chỗ người học đã sửa tiến bộ trong [Bản viết lại], sau đó chỉ ra nếu còn lỗi ngữ pháp/tự nhiên nào cần chỉnh.',
                  'Praise specific improvements in [Rewritten Text], then flag any remaining grammar or phrasing tweaks.',
                ),
              },
            ],
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 11.5, z: 0 },
          title: t(lang, 'Tổng hợp từ vựng & Bản chuẩn', 'Final Comparison & Vocab'),
          data: {
            finalInstruction: t(
              lang,
              'Xuất bảng so sánh Câu cũ -> Câu cải thiện và liệt kê 5 cụm từ/cấu trúc đáng nhớ để người học ôn lại.',
              'Output a Before -> After comparison table plus 5 key phrases/structures worth reviewing.',
            ),
            selfCheckItems: [
              t(
                lang,
                'Giải thích dễ hiểu, không dùng thuật ngữ hàn lâm thừa',
                'Plain explanations',
              ),
              t(lang, 'Giữ đúng ý gốc của người học', 'Preserves the learner’s original intent'),
            ],
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask-essay' },
        { id: 'e2', source: 'ask-essay', target: 'cond-goal' },
        { id: 'e3', source: 'cond-goal', sourceHandle: 'b-academic', target: 'act-academic' },
        { id: 'e4', source: 'cond-goal', sourceHandle: 'b-work', target: 'act-work' },
        { id: 'e5', source: 'act-academic', target: 'rewrite-loop' },
        { id: 'e6', source: 'act-work', target: 'rewrite-loop' },
        { id: 'e7', source: 'rewrite-loop', target: 'end' },
      ],
    },
  };
}

export function buildWeeklyReportTemplate(lang: OutputLanguage): SkillProject {
  return {
    id: `tpl-weekly-report-${lang}`,
    schemaVersion: ENGINE_SCHEMA_VERSION,
    templateId: 'weekly-report-builder',
    title: t(lang, 'Báo cáo Công việc Tuần', 'Executive Weekly Status Report'),
    description: t(
      lang,
      'Biên soạn báo cáo tuần súc tích cho sếp/team với chế độ dừng duyệt MỌI bước.',
      'Draft crisp weekly status updates for leadership with approval gates at every step.',
    ),
    createdAt: TEMPLATE_TIMESTAMP,
    updatedAt: TEMPLATE_TIMESTAMP,
    settings: createDefaultSettings({
      outputLanguage: lang,
      markupStyle: 'hybrid_xml',
      targetAi: 'chatgpt',
      tone: 'concise',
      strictHandshake: true,
      approvalMode: 'every_step',
      outputFormat: 'report',
    }),
    graph: {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: -8, z: 0 },
          title: t(lang, 'Bắt đầu & Nhập vai PMO', 'Start & PMO Persona'),
          data: {
            skillName: t(lang, 'Báo cáo Công việc Tuần', 'Executive Weekly Status Report'),
            persona: t(
              lang,
              'Trợ lý báo cáo điều hành súc tích, ưu tiên kết quả đo được và rủi ro cần sếp hỗ trợ.',
              'Concise executive reporting partner highlighting measurable outcomes and blockers.',
            ),
            context: t(
              lang,
              'Biến gạch đầu dòng công việc rời rạc trong tuần thành báo cáo gửi quản lý trong 2 phút.',
              'Turn scattered weekly bullets into a manager-ready update in 2 minutes.',
            ),
            initialInputs: [t(lang, 'Tuần báo cáo', 'Report Week')],
          },
        },
        {
          id: 'ask-updates',
          type: 'ask_input',
          position: { x: -4, z: 0 },
          title: t(lang, 'Nhập đầu việc trong tuần', 'Collect Weekly Bullets'),
          data: {
            question: t(
              lang,
              'Bạn liệt kê nhanh 3 nhóm: Việc đã xong, Việc đang kẹt/rủi ro và Ưu tiên tuần tới (kèm số liệu nếu có) nhé.',
              'Share quick bullets for: Completed work, Blockers/risks, and Next week’s priorities (add numbers if available).',
            ),
            inputFields: [
              { id: 'f-done', label: t(lang, 'Việc đã xong', 'Completed'), required: true },
              { id: 'f-risks', label: t(lang, 'Vướng mắc', 'Blockers'), required: false },
              {
                id: 'f-next',
                label: t(lang, 'Ưu tiên tuần tới', 'Next Priorities'),
                required: true,
              },
            ],
          },
        },
        {
          id: 'act-draft',
          type: 'ai_action',
          position: { x: 0, z: 0 },
          title: t(lang, 'Tổng hợp báo cáo ngắn gọn', 'Synthesize Report'),
          data: {
            instruction: t(
              lang,
              'Soạn báo cáo [Tuần báo cáo] theo khung 3 phần: Tóm tắt 2 câu (Executive Summary), Điểm nổi bật từ [Việc đã xong], Rủi ro từ [Vướng mắc] và Kế hoạch từ [Ưu tiên tuần tới].',
              'Draft the [Report Week] update with: 2-sentence Executive Summary, Highlights from [Completed], Risks from [Blockers], and Plan from [Next Priorities].',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'polish-loop',
          type: 'loop',
          position: { x: 4.5, z: 0 },
          title: t(lang, 'Rút gọn & Duyệt câu chữ', 'Crispness Review Loop'),
          data: {
            maxIterations: 2,
            breakCondition: t(
              lang,
              'Người dùng xác nhận báo cáo đủ gọn và gửi được ngay.',
              'User confirms the report is crisp and ready to send.',
            ),
            steps: [
              {
                id: 'rep-ask',
                type: 'ask_input',
                title: t(lang, 'Hỏi yêu cầu chỉnh cuối', 'Ask Final Tweaks'),
                question: t(
                  lang,
                  'Bạn muốn rút gọn thêm hay điều chỉnh số liệu/nhấn mạnh mục nào không? Nhắn "OK" nếu đã sẵn sàng gửi.',
                  'Need any tighter wording or emphasis changes? Reply "OK" when ready to send.',
                ),
                inputFields: [
                  { id: 'f-edit', label: t(lang, 'Chỉnh sửa cuối', 'Final Edits'), required: true },
                ],
              },
              {
                id: 'rep-revise',
                type: 'ai_action',
                title: t(lang, 'Hoàn thiện bản sửa', 'Apply Edits'),
                instruction: t(
                  lang,
                  'Áp dụng [Chỉnh sửa cuối] và đảm bảo cả báo cáo đọc hết trong dưới 60 giây.',
                  'Apply [Final Edits] and keep the full report under a 60-second read.',
                ),
              },
            ],
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 9, z: 0 },
          title: t(lang, 'Xuất báo cáo gửi Email/Slack', 'Export Ready Update'),
          data: {
            finalInstruction: t(
              lang,
              'Xuất bản báo cáo gọn gàng gồm 1 bản đầy đủ cho Email và 1 bản 3 dòng tóm nhanh để dán vào Slack/Teams.',
              'Output a clean Email version plus a 3-line Slack/Teams TL;DR.',
            ),
            selfCheckItems: [
              t(lang, 'Đọc hết dưới 60 giây', 'Readable in under 60 seconds'),
              t(lang, 'Không tự bịa phần trăm hay KPI', 'No invented KPIs or percentages'),
            ],
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask-updates' },
        { id: 'e2', source: 'ask-updates', target: 'act-draft' },
        { id: 'e3', source: 'act-draft', target: 'polish-loop' },
        { id: 'e4', source: 'polish-loop', target: 'end' },
      ],
    },
  };
}
