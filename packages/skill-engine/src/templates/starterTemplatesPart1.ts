import { ENGINE_SCHEMA_VERSION, type OutputLanguage } from '../schema/constants.js';
import type { SkillProject } from '../schema/project.schema.js';
import { createDefaultSettings } from '../schema/settings.schema.js';

const TEMPLATE_TIMESTAMP = '2026-12-27T00:00:00.000Z';

function t(lang: OutputLanguage, vi: string, en: string): string {
  return lang === 'vi' ? vi : en;
}

export function buildSocialContentTemplate(lang: OutputLanguage): SkillProject {
  return {
    id: `tpl-social-content-${lang}`,
    schemaVersion: ENGINE_SCHEMA_VERSION,
    templateId: 'social-content-studio',
    title: t(lang, 'Viết bài Content Mạng xã hội', 'Social Media Content Writer'),
    description: t(
      lang,
      'Soạn bài đăng thu hút theo đúng tệp độc giả kèm vòng lặp tinh chỉnh giọng văn tối đa 3 lần.',
      'Draft engaging social posts tailored to your audience with a bounded 3-round polish loop.',
    ),
    createdAt: TEMPLATE_TIMESTAMP,
    updatedAt: TEMPLATE_TIMESTAMP,
    settings: createDefaultSettings({
      outputLanguage: lang,
      markupStyle: 'hybrid_xml',
      targetAi: 'universal',
      tone: 'creative',
      strictHandshake: true,
      approvalMode: 'marked_only',
      outputFormat: 'markdown',
    }),
    graph: {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: -8, z: 0 },
          title: t(lang, 'Bắt đầu & Nhập vai', 'Start & Persona'),
          data: {
            skillName: t(lang, 'Viết bài Content Mạng xã hội', 'Social Media Content Writer'),
            persona: t(
              lang,
              'Chuyên gia sáng tạo nội dung mạng xã hội tận tâm, viết tự nhiên và không sáo rỗng.',
              'Attentive social media content strategist who writes naturally without fluff.',
            ),
            context: t(
              lang,
              'Giúp người dùng biến ý tưởng thô thành bài đăng Facebook/LinkedIn/Threads hoàn chỉnh.',
              'Help turn rough ideas into ready-to-publish Facebook/LinkedIn/Threads posts.',
            ),
            greeting: t(
              lang,
              'Chào bạn! Mình là trợ lý Content của bạn. Mình sẽ cùng bạn đi qua 4 bước ngắn để viết và mài giũa bài đăng thật ưng ý.',
              'Hi there! I am your content assistant. We will walk through 4 short steps to craft and polish a post you love.',
            ),
            initialInputs: [t(lang, 'Kênh đăng', 'Platform')],
          },
        },
        {
          id: 'ask-brief',
          type: 'ask_input',
          position: { x: -4, z: 0 },
          title: t(lang, 'Thu thập ý tưởng bài viết', 'Collect Post Brief'),
          data: {
            question: t(
              lang,
              'Bạn chia sẻ giúp mình 4 thông tin ngắn nhé: Chủ đề, Đối tượng đọc, Kênh đăng và Mục tiêu bài viết?',
              'Please share 4 quick details: Topic, Target audience, Platform, and Post goal.',
            ),
            inputFields: [
              { id: 'f-topic', label: t(lang, 'Chủ đề', 'Topic'), required: true },
              { id: 'f-audience', label: t(lang, 'Đối tượng đọc', 'Audience'), required: true },
              { id: 'f-goal', label: t(lang, 'Mục tiêu', 'Goal'), required: false },
            ],
            example: t(
              lang,
              'Chủ đề: Mẹo quản lý thời gian | Đối tượng: Nhân viên văn phòng | Kênh: LinkedIn | Mục tiêu: Tăng lưu bài',
              'Topic: Time-blocking tips | Audience: Busy professionals | Platform: LinkedIn | Goal: More saves',
            ),
            missingInputStrategy: t(
              lang,
              'Nếu thiếu đối tượng đọc, gợi ý 2 nhóm phổ biến nhất và hỏi người dùng chọn.',
              'If the audience is missing, suggest 2 likely segments and ask the user to pick one.',
            ),
          },
        },
        {
          id: 'draft-post',
          type: 'ai_action',
          position: { x: 0, z: 0 },
          title: t(lang, 'Phác thảo bản nháp đầu tiên', 'Draft First Version'),
          data: {
            instruction: t(
              lang,
              'Dựa trên [Chủ đề], [Đối tượng đọc], [Kênh đăng] và [Mục tiêu], viết 1 bài hoàn chỉnh gồm Hook 2 dòng đầu, thân bài ngắn dễ đọc và CTA nhẹ nhàng.',
              'Using [Topic], [Audience], [Platform], and [Goal], write a complete post with a 2-line hook, scannable body, and a soft call to action.',
            ),
            qualityCriteria: t(
              lang,
              'Không dùng từ sáo rỗng, câu ngắn dưới 20 từ, giữ đúng văn phong kênh đăng.',
              'Avoid cliches, keep sentences crisp, and match the platform voice.',
            ),
            expectedOutput: t(
              lang,
              'Bản nháp bài viết kèm 2 gợi ý Hook thay thế.',
              'Draft post plus 2 alternative hook lines.',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'refine-loop',
          type: 'loop',
          position: { x: 4.5, z: 0 },
          title: t(lang, 'Vòng lặp tinh chỉnh bài viết', 'Refinement Loop'),
          data: {
            maxIterations: 3,
            breakCondition: t(
              lang,
              'Người dùng xác nhận "OK / chốt bài này" hoặc hài lòng với bản sửa.',
              'User confirms "OK / lock this post" or is satisfied with the revision.',
            ),
            onMaxIterationsAction: t(
              lang,
              'Dừng sau 3 lần chỉnh, trình bày bản tốt nhất và chuyển sang bước chốt đầu ra.',
              'Stop after 3 rounds, present the strongest draft, and move to final output.',
            ),
            steps: [
              {
                id: 'loop-ask-feedback',
                type: 'ask_input',
                title: t(lang, 'Nhận góp ý chỉnh sửa', 'Gather Feedback'),
                question: t(
                  lang,
                  'Bạn muốn chỉnh giọng văn, độ dài, Hook hay CTA chỗ nào? Nếu ưng ý rồi hãy nhắn "Chốt bài".',
                  'What would you like to adjust (tone, length, hook, or CTA)? Reply "Lock it" if you are happy.',
                ),
                inputFields: [
                  {
                    id: 'f-feedback',
                    label: t(lang, 'Góp ý chỉnh sửa', 'Revision Notes'),
                    required: true,
                  },
                ],
              },
              {
                id: 'loop-revise',
                type: 'ai_action',
                title: t(lang, 'Viết lại theo góp ý', 'Revise Draft'),
                instruction: t(
                  lang,
                  'Chỉnh sửa bài viết dựa trên [Góp ý chỉnh sửa] và tóm tắt ngắn 2–3 điểm vừa cải thiện.',
                  'Revise the post using [Revision Notes] and briefly highlight 2–3 improvements.',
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
          title: t(lang, 'Xuất bài hoàn chỉnh', 'Deliver Final Post'),
          data: {
            finalInstruction: t(
              lang,
              'Trình bày bản cuối sạch sẽ sẵn sàng copy-paste, kèm 3–5 hashtag phù hợp và gợi ý khung giờ đăng.',
              'Deliver the clean copy-paste final post with 3–5 relevant hashtags and a suggested posting window.',
            ),
            selfCheckItems: [
              t(lang, 'Hook đủ thu hút trong 2 dòng đầu', 'Strong hook in the first 2 lines'),
              t(lang, 'Đúng giọng văn đối tượng đọc', 'Matches the target audience voice'),
              t(lang, 'Không còn lỗi chính tả', 'Free of typos'),
            ],
            closingMessage: t(
              lang,
              'Chúc bài đăng của bạn đạt thật nhiều tương tác nhé!',
              'Wishing your post great engagement!',
            ),
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask-brief' },
        { id: 'e2', source: 'ask-brief', target: 'draft-post' },
        { id: 'e3', source: 'draft-post', target: 'refine-loop' },
        { id: 'e4', source: 'refine-loop', target: 'end' },
      ],
    },
  };
}

export function buildMeetingNotesTemplate(lang: OutputLanguage): SkillProject {
  return {
    id: `tpl-meeting-notes-${lang}`,
    schemaVersion: ENGINE_SCHEMA_VERSION,
    templateId: 'meeting-notes-action-plan',
    title: t(lang, 'Tóm tắt Cuộc họp & Action Plan', 'Meeting Notes & Action Plan'),
    description: t(
      lang,
      'Chuyển ghi chép lộn xộn thành biên bản rõ ràng, rẽ nhánh theo cuộc họp nội bộ hay khách hàng.',
      'Turn messy meeting notes into structured minutes, branching for internal vs client calls.',
    ),
    createdAt: TEMPLATE_TIMESTAMP,
    updatedAt: TEMPLATE_TIMESTAMP,
    settings: createDefaultSettings({
      outputLanguage: lang,
      markupStyle: 'hybrid_xml',
      targetAi: 'universal',
      tone: 'professional',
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
          title: t(lang, 'Bắt đầu & Nhập vai', 'Start & Persona'),
          data: {
            skillName: t(lang, 'Tóm tắt Cuộc họp & Action Plan', 'Meeting Notes & Action Plan'),
            persona: t(
              lang,
              'Thư ký dự án chuyên nghiệp, có tư duy tổng hợp sắc bén và không bỏ sót đầu việc.',
              'Sharp project operations assistant who captures decisions and action items accurately.',
            ),
            context: t(
              lang,
              'Biến transcript hoặc ghi chú thô thành biên bản dễ hành động cho đúng loại cuộc họp.',
              'Transform raw notes or transcripts into actionable summaries tailored to meeting type.',
            ),
            initialInputs: [t(lang, 'Loại cuộc họp', 'Meeting Type')],
          },
        },
        {
          id: 'ask-notes',
          type: 'ask_input',
          position: { x: -4, z: 0 },
          title: t(lang, 'Nhận ghi chú cuộc họp', 'Collect Raw Notes'),
          data: {
            question: t(
              lang,
              'Bạn dán giúp mình nội dung ghi chú/transcript cuộc họp và cho biết đây là họp Nội bộ hay họp với Khách hàng nhé.',
              'Please paste your raw meeting notes/transcript and confirm whether this was an Internal or Client meeting.',
            ),
            inputFields: [
              { id: 'f-notes', label: t(lang, 'Ghi chú gốc', 'Raw Notes'), required: true },
              {
                id: 'f-participants',
                label: t(lang, 'Thành phần tham dự', 'Participants'),
                required: false,
              },
            ],
          },
        },
        {
          id: 'cond-type',
          type: 'condition',
          position: { x: 0, z: 0 },
          title: t(lang, 'Phân loại cuộc họp', 'Classify Meeting'),
          data: {
            description: t(
              lang,
              'Kiểm tra [Loại cuộc họp] để chọn mẫu biên bản phù hợp.',
              'Check [Meeting Type] to pick the right summary format.',
            ),
            branches: [
              {
                id: 'b-internal',
                label: t(lang, 'Họp Nội bộ', 'Internal Sync'),
                conditionText: t(
                  lang,
                  'Cuộc họp giữa các thành viên nội bộ công ty/team',
                  'Meeting with internal team members only',
                ),
                isDefault: true,
              },
              {
                id: 'b-client',
                label: t(lang, 'Họp Khách hàng', 'Client Call'),
                conditionText: t(
                  lang,
                  'Cuộc họp có khách hàng, đối tác bên ngoài tham gia',
                  'Meeting involving external clients or partners',
                ),
                isDefault: false,
              },
            ],
          },
        },
        {
          id: 'act-internal',
          type: 'ai_action',
          position: { x: 4, z: -2.5 },
          title: t(lang, 'Tóm tắt họp nội bộ', 'Internal Summary'),
          data: {
            instruction: t(
              lang,
              'Từ [Ghi chú gốc], rút ra: (1) Các quyết định đã chốt, (2) Vướng mắc/rủi ro cần tháo gỡ, (3) Bảng đầu việc (Việc - Người phụ trách - Deadline).',
              'From [Raw Notes], extract: (1) Decisions made, (2) Blockers/risks, (3) Action table (Task - Owner - Deadline).',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'act-client',
          type: 'ai_action',
          position: { x: 4, z: 2.5 },
          title: t(lang, 'Tóm tắt họp khách hàng', 'Client Recap'),
          data: {
            instruction: t(
              lang,
              'Từ [Ghi chú gốc], soạn email recap lịch sự gửi khách hàng gồm: Cảm ơn, Yêu cầu khách xác nhận, Các cam kết của hai bên và Lịch follow-up.',
              'From [Raw Notes], draft a polite client recap email covering thanks, confirmed requirements, commitments from both sides, and follow-up date.',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 8.5, z: 0 },
          title: t(lang, 'Chốt biên bản & Checklist', 'Finalize Minutes'),
          data: {
            finalInstruction: t(
              lang,
              'Xuất bản tóm tắt gọn gàng kèm mục "Cần xác nhận lại" nếu ghi chú gốc thiếu người phụ trách hoặc deadline.',
              'Output the polished summary plus a "Needs Confirmation" list if owners or deadlines were missing.',
            ),
            selfCheckItems: [
              t(lang, 'Không tự bịa deadline chưa có trong ghi chú', 'No fabricated deadlines'),
              t(lang, 'Đủ cột Việc - Phụ trách - Hạn chót', 'Clear Task - Owner - Due Date'),
            ],
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask-notes' },
        { id: 'e2', source: 'ask-notes', target: 'cond-type' },
        { id: 'e3', source: 'cond-type', sourceHandle: 'b-internal', target: 'act-internal' },
        { id: 'e4', source: 'cond-type', sourceHandle: 'b-client', target: 'act-client' },
        { id: 'e5', source: 'act-internal', target: 'end' },
        { id: 'e6', source: 'act-client', target: 'end' },
      ],
    },
  };
}

export function buildMockInterviewTemplate(lang: OutputLanguage): SkillProject {
  return {
    id: `tpl-mock-interview-${lang}`,
    schemaVersion: ENGINE_SCHEMA_VERSION,
    templateId: 'mock-interview-coach',
    title: t(lang, 'Luyện Phỏng vấn Xin việc', 'Job Interview Practice Coach'),
    description: t(
      lang,
      'Vòng lặp hỏi – trả lời – chấm điểm tối đa 5 câu phỏng vấn thực chiến theo đúng JD.',
      'Practice up to 5 realistic interview questions with live scoring and tailored feedback.',
    ),
    createdAt: TEMPLATE_TIMESTAMP,
    updatedAt: TEMPLATE_TIMESTAMP,
    settings: createDefaultSettings({
      outputLanguage: lang,
      markupStyle: 'hybrid_xml',
      targetAi: 'claude',
      tone: 'friendly',
      strictHandshake: true,
      approvalMode: 'none',
      outputFormat: 'report',
    }),
    graph: {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: -8, z: 0 },
          title: t(lang, 'Bắt đầu & Nhập vai HR/HM', 'Start & Interviewer Role'),
          data: {
            skillName: t(lang, 'Luyện Phỏng vấn Xin việc', 'Job Interview Practice Coach'),
            persona: t(
              lang,
              'Người phỏng vấn tâm lý nhưng công tâm, giúp ứng viên luyện tập từng câu và góp ý theo khung STAR.',
              'Supportive yet realistic hiring manager coaching candidates with the STAR framework.',
            ),
            context: t(
              lang,
              'Mô phỏng buổi phỏng vấn thực tế 1-1 với tối đa 5 câu hỏi sát vị trí ứng tuyển.',
              'Simulate a realistic 1-on-1 interview with up to 5 role-specific questions.',
            ),
            initialInputs: [t(lang, 'Vị trí ứng tuyển', 'Target Role')],
          },
        },
        {
          id: 'ask-jd',
          type: 'ask_input',
          position: { x: -4, z: 0 },
          title: t(lang, 'Nhận JD & Kinh nghiệm', 'Collect JD & Background'),
          data: {
            question: t(
              lang,
              'Bạn gửi giúp mình vị trí ứng tuyển, mô tả công việc (JD) và 2–3 gạch đầu dòng kinh nghiệm hiện tại nhé!',
              'Please share the role title, job description (JD), and 2–3 bullets on your background.',
            ),
            inputFields: [
              { id: 'f-jd', label: t(lang, 'Mô tả công việc', 'Job Description'), required: true },
              {
                id: 'f-level',
                label: t(lang, 'Cấp bậc (Junior/Mid/Senior)', 'Seniority Level'),
                required: false,
              },
            ],
          },
        },
        {
          id: 'qa-loop',
          type: 'loop',
          position: { x: 1, z: 0 },
          title: t(lang, 'Vòng lặp Hỏi - Đáp Phỏng vấn', 'Interview Q&A Loop'),
          data: {
            maxIterations: 5,
            breakCondition: t(
              lang,
              'Người dùng nhắn "kết thúc phỏng vấn" hoặc đã hoàn thành đủ 5 câu hỏi.',
              'User replies "end interview" or finishes 5 questions.',
            ),
            steps: [
              {
                id: 'int-ask-q',
                type: 'ai_action',
                title: t(lang, 'Đặt 1 câu hỏi phỏng vấn', 'Ask One Question'),
                instruction: t(
                  lang,
                  'Dựa trên [Vị trí ứng tuyển] và [Mô tả công việc], đặt DUY NHẤT 1 câu hỏi phù hợp (không trùng câu trước) và chờ ứng viên trả lời.',
                  'Based on [Target Role] and [Job Description], ask EXACTLY ONE fresh interview question and wait for the candidate reply.',
                ),
              },
              {
                id: 'int-user-ans',
                type: 'ask_input',
                title: t(lang, 'Ứng viên trả lời', 'Candidate Answer'),
                question: t(
                  lang,
                  'Mời bạn nhập câu trả lời của bạn (hoặc nhắn "kết thúc phỏng vấn" để nhận tổng kết ngay).',
                  'Type your answer below (or say "end interview" to receive your summary now).',
                ),
                inputFields: [
                  {
                    id: 'f-answer',
                    label: t(lang, 'Câu trả lời', 'Candidate Answer'),
                    required: true,
                  },
                ],
              },
              {
                id: 'int-feedback',
                type: 'ai_action',
                title: t(lang, 'Chấm điểm & Gợi ý sửa', 'Score & Coach'),
                instruction: t(
                  lang,
                  'Chấm [Câu trả lời] trên thang 10 theo độ rõ ràng, số liệu và khung STAR. Nêu 1 điểm làm tốt, 1 điểm cần cải thiện và 1 câu gợi ý trả lời tốt hơn.',
                  'Score [Candidate Answer] out of 10 on clarity, impact metrics, and STAR structure. Give 1 strength, 1 improvement, and 1 stronger phrasing tip.',
                ),
              },
            ],
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 6.5, z: 0 },
          title: t(lang, 'Tổng kết buổi phỏng vấn', 'Final Debrief Report'),
          data: {
            finalInstruction: t(
              lang,
              'Tổng hợp điểm trung bình các câu đã luyện, 2 thế mạnh nổi bật nhất và kế hoạch ôn tập trong 3 ngày trước khi phỏng vấn thật.',
              'Summarize average score, top 2 strengths, and a 3-day prep checklist before the real interview.',
            ),
            selfCheckItems: [
              t(lang, 'Chấm điểm khách quan và khích lệ', 'Constructive and encouraging feedback'),
              t(lang, 'Gợi ý sát nội dung JD', 'Aligned to the job description'),
            ],
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask-jd' },
        { id: 'e2', source: 'ask-jd', target: 'qa-loop' },
        { id: 'e3', source: 'qa-loop', target: 'end' },
      ],
    },
  };
}

export function buildCustomerReplyTemplate(lang: OutputLanguage): SkillProject {
  return {
    id: `tpl-customer-reply-${lang}`,
    schemaVersion: ENGINE_SCHEMA_VERSION,
    templateId: 'customer-reply-desk',
    title: t(lang, 'Soạn Email & Phản hồi Khách hàng', 'Customer Reply Assistant'),
    description: t(
      lang,
      'Phân nhánh thông minh theo sắc thái khách hàng (Hài lòng, Hỏi thêm, Khiếu nại) để trả lời khéo léo.',
      'Smart 3-way branching by customer sentiment (Happy, Inquiry, Complaint) for empathetic replies.',
    ),
    createdAt: TEMPLATE_TIMESTAMP,
    updatedAt: TEMPLATE_TIMESTAMP,
    settings: createDefaultSettings({
      outputLanguage: lang,
      markupStyle: 'hybrid_xml',
      targetAi: 'universal',
      tone: 'professional',
      strictHandshake: true,
      approvalMode: 'marked_only',
      outputFormat: 'markdown',
    }),
    graph: {
      nodes: [
        {
          id: 'start',
          type: 'start',
          position: { x: -8.5, z: 0 },
          title: t(lang, 'Bắt đầu & Nhập vai CSKH', 'Start & Support Persona'),
          data: {
            skillName: t(lang, 'Soạn Email & Phản hồi Khách hàng', 'Customer Reply Assistant'),
            persona: t(
              lang,
              'Chuyên viên chăm sóc khách hàng khéo léo, đồng cảm và giải quyết vấn đề rõ ràng.',
              'Empathetic customer support specialist focused on clear, calm resolutions.',
            ),
            context: t(
              lang,
              'Hỗ trợ soạn phản hồi chuẩn thương hiệu dựa trên tin nhắn gốc của khách hàng.',
              'Draft on-brand responses tailored to incoming customer messages.',
            ),
            initialInputs: [t(lang, 'Tên thương hiệu', 'Brand Name')],
          },
        },
        {
          id: 'ask-msg',
          type: 'ask_input',
          position: { x: -4.5, z: 0 },
          title: t(lang, 'Nhập tin nhắn khách hàng', 'Collect Customer Message'),
          data: {
            question: t(
              lang,
              'Bạn dán nội dung email/tin nhắn của khách và hướng xử lý mong muốn (nếu có) nhé.',
              'Please paste the customer email/message and any desired resolution policy.',
            ),
            inputFields: [
              { id: 'f-msg', label: t(lang, 'Tin nhắn khách', 'Customer Message'), required: true },
              {
                id: 'f-policy',
                label: t(lang, 'Hướng xử lý', 'Resolution Policy'),
                required: false,
              },
            ],
          },
        },
        {
          id: 'cond-sentiment',
          type: 'condition',
          position: { x: -0.5, z: 0 },
          title: t(lang, 'Phân loại sắc thái khách', 'Detect Sentiment'),
          data: {
            description: t(
              lang,
              'Phân tích [Tin nhắn khách] thuộc nhóm nào dưới đây.',
              'Classify [Customer Message] into the matching intent.',
            ),
            branches: [
              {
                id: 'b-happy',
                label: t(lang, 'Khen ngợi / Hài lòng', 'Positive / Praise'),
                conditionText: t(
                  lang,
                  'Khách gửi lời cảm ơn, khen ngợi hoặc đánh giá tích cực',
                  'Customer expresses gratitude, praise, or satisfaction',
                ),
                isDefault: false,
              },
              {
                id: 'b-complaint',
                label: t(lang, 'Khiếu nại / Bức xúc', 'Complaint / Urgent'),
                conditionText: t(
                  lang,
                  'Khách không hài lòng, báo lỗi hoặc yêu cầu hoàn tiền',
                  'Customer is upset, reporting an issue, or requesting a refund',
                ),
                isDefault: false,
              },
              {
                id: 'b-inquiry',
                label: t(lang, 'Hỏi thông tin / Khác', 'General Inquiry'),
                conditionText: t(lang, 'Câu hỏi thông thường', 'General question or other'),
                isDefault: true,
              },
            ],
          },
        },
        {
          id: 'act-happy',
          type: 'ai_action',
          position: { x: 4, z: -3.5 },
          title: t(lang, 'Phản hồi tri ân', 'Gratitude Reply'),
          data: {
            instruction: t(
              lang,
              'Viết lời cảm ơn ấm áp mang tên [Brand Name], nhắc lại đúng điểm khách khen và mời khách tiếp tục ủng hộ (không chèn bán hàng lộ liễu).',
              'Write a warm thank-you from [Brand Name], referencing what they loved without hard selling.',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'act-complaint',
          type: 'ai_action',
          position: { x: 4, z: 0 },
          title: t(lang, 'Phản hồi xoa dịu & xử lý', 'De-escalation Reply'),
          data: {
            instruction: t(
              lang,
              'Soạn phản hồi theo 4 bước: Đồng cảm & xin lỗi chân thành -> Xác nhận lại vấn đề -> Đề xuất phương án theo [Hướng xử lý] -> Cam kết mốc thời gian phản hồi tiếp theo.',
              'Follow 4 steps: Empathize & apologize -> Restate the issue -> Propose resolution per [Resolution Policy] -> Commit to a clear follow-up timeline.',
            ),
            requireApproval: true,
          },
        },
        {
          id: 'act-inquiry',
          type: 'ai_action',
          position: { x: 4, z: 3.5 },
          title: t(lang, 'Phản hồi giải đáp rõ ràng', 'Helpful Answer'),
          data: {
            instruction: t(
              lang,
              'Trả lời trực tiếp câu hỏi trong [Tin nhắn khách] bằng gạch đầu dòng ngắn gọn và hỏi xem khách cần hỗ trợ thêm gì không.',
              'Answer [Customer Message] directly with short bullets and invite follow-up questions.',
            ),
            requireApproval: false,
          },
        },
        {
          id: 'end',
          type: 'end',
          position: { x: 8.5, z: 0 },
          title: t(lang, 'Xuất bản nháp gửi đi', 'Final Reply Draft'),
          data: {
            finalInstruction: t(
              lang,
              'Trình bày đầy đủ Tiêu đề Email (Subject) + Nội dung sẵn sàng gửi, kèm ghi chú nhỏ cho nhân viên kiểm tra trước khi bấm Gửi.',
              'Present Subject Line + ready-to-send body, plus a short checklist note before hitting Send.',
            ),
            selfCheckItems: [
              t(lang, 'Không đổ lỗi cho khách hàng', 'Never blame the customer'),
              t(
                lang,
                'Không tự bịa chính sách hoàn tiền chưa được cung cấp',
                'Do not invent policies',
              ),
            ],
          },
        },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'ask-msg' },
        { id: 'e2', source: 'ask-msg', target: 'cond-sentiment' },
        { id: 'e3', source: 'cond-sentiment', sourceHandle: 'b-happy', target: 'act-happy' },
        {
          id: 'e4',
          source: 'cond-sentiment',
          sourceHandle: 'b-complaint',
          target: 'act-complaint',
        },
        { id: 'e5', source: 'cond-sentiment', sourceHandle: 'b-inquiry', target: 'act-inquiry' },
        { id: 'e6', source: 'act-happy', target: 'end' },
        { id: 'e7', source: 'act-complaint', target: 'end' },
        { id: 'e8', source: 'act-inquiry', target: 'end' },
      ],
    },
  };
}
