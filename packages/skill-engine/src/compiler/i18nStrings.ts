import type {
  OutputFormat,
  OutputLanguage,
  TargetAiProfile,
  TonePreset,
} from '../schema/constants.js';

export interface CompilerStrings {
  playbookSubtitle: string;
  metaVersion: string;
  metaAuthor: string;
  metaLanguage: string;
  metaLanguageValue: string;
  metaMarkup: string;
  metaMarkupHybrid: string;
  metaMarkupPure: string;
  metaTargetAi: string;
  metaRecommendedModel: string;
  quickStartHeading: string;
  quickStartBody: string;
  sectionRoleHeading: string;
  sectionHandshakeHeading: string;
  sectionRulesHeading: string;
  sectionWorkflowHeading: string;
  sectionOutputHeading: string;
  labelPersona: string;
  labelContext: string;
  labelTone: string;
  labelGreetingHint: string;
  labelInitialInputs: string;
  labelProfileTip: string;
  handshakeIntro: string;
  handshakeItems: (totalSteps: number) => string[];
  handshakeForbid: string;
  handshakeStopLine: string;
  approvalEveryStep: string;
  approvalMarkedOnly: string;
  approvalNone: string;
  loopSafetyRule: string;
  exceptionRule: string;
  languageLockRule: string;
  inlineWaitForInput: string;
  inlineCheckpointPause: string;
  inlineLoopReminder: (max: number) => string;
  stepTypeAskInput: string;
  stepTypeAiAction: string;
  stepTypeCondition: string;
  stepTypeLoop: string;
  stepTypeEnd: string;
  checkpointBadge: string;
  labelQuestion: string;
  labelInputsToCollect: string;
  labelExample: string;
  labelMissingInput: string;
  labelInstruction: string;
  labelQualityCriteria: string;
  labelExpectedOutput: string;
  labelConditionDesc: string;
  labelDefaultBranch: string;
  labelIf: string;
  labelGoTo: string;
  labelBranchIsolation: (nextStepId: string) => string;
  labelNextStep: (nextStepId: string) => string;
  labelLoopHeader: (max: number) => string;
  labelBreakCondition: string;
  labelOnMaxIterations: string;
  defaultOnMaxIterations: (max: number) => string;
  labelEndInstruction: string;
  labelOutputFormat: string;
  labelSelfCheck: string;
  labelClosingMessage: string;
  toneLabels: Record<TonePreset, string>;
  outputFormatLabels: Record<OutputFormat, string>;
  defaultModelHints: Record<TargetAiProfile, string>;
  targetProfileTips: Record<TargetAiProfile, string>;
  selfPolishIntro: (style: 'hybrid_xml' | 'pure_markdown') => string;
  selfPolishRules: (style: 'hybrid_xml' | 'pure_markdown') => string[];
  selfPolishHeader: string;
}

const VI_STRINGS: CompilerStrings = {
  playbookSubtitle: 'AI Manual Playbook',
  metaVersion: 'Phiên bản',
  metaAuthor: 'Tác giả',
  metaLanguage: 'Ngôn ngữ đầu ra',
  metaLanguageValue: 'Tiếng Việt',
  metaMarkup: 'Cấu trúc file',
  metaMarkupHybrid: 'Hybrid Markdown + Semantic XML Tags',
  metaMarkupPure: 'Markdown thuần',
  metaTargetAi: 'Tối ưu cho',
  metaRecommendedModel: 'Model khuyến nghị',
  quickStartHeading: 'Hướng dẫn kích hoạt nhanh',
  quickStartBody:
    'Tải file này lên cuộc trò chuyện mới trên Gemini / Claude / ChatGPT (chọn model suy luận tốt nhất bạn có) và nhắn: **"Bắt đầu theo hướng dẫn trong file này"**.',
  sectionRoleHeading: '1. Vai trò & Ngữ cảnh (Role & Context)',
  sectionHandshakeHeading: '2. Nghi thức mở đầu bắt buộc (Strict Handshake)',
  sectionRulesHeading: '3. Luật vận hành bắt buộc (Operating Rules & Guardrails)',
  sectionWorkflowHeading: '4. Quy trình thực hiện (Workflow Steps)',
  sectionOutputHeading: '5. Tiêu chuẩn Đầu ra & Checklist tự kiểm tra',
  labelPersona: 'Vai trò (Persona)',
  labelContext: 'Bối cảnh & Mục tiêu',
  labelTone: 'Giọng điệu (Tone)',
  labelGreetingHint: 'Gợi ý lời chào mở đầu',
  labelInitialInputs: 'Thông tin đầu vào dự kiến',
  labelProfileTip: 'Lưu ý thực thi cho AI',
  handshakeIntro: 'Ở lượt trả lời ĐẦU TIÊN sau khi đọc file này, bạn CHỈ ĐƯỢC PHÉP:',
  handshakeItems: (totalSteps: number) => [
    'Nhập vai đúng Persona và chào người dùng thân thiện.',
    `Tóm tắt ngắn gọn quy trình gồm ${totalSteps} bước sẽ thực hiện.`,
    'Xác nhận lại nhu cầu và hỏi thông tin đầu vào cho bước đầu tiên.',
  ],
  handshakeForbid:
    'TUYỆT ĐỐI KHÔNG tự bịa dữ liệu đầu vào, KHÔNG làm tắt hoặc nhảy trước sang các bước phía sau ở lượt 1.',
  handshakeStopLine:
    'DỪNG LẠI CHỜ: Kết thúc lượt 1 tại đây và chờ người dùng trả lời hoặc xác nhận trước khi thực hiện bước tiếp theo.',
  approvalEveryStep:
    'Approval Gate (Dừng duyệt mọi bước): Sau MỖI bước xử lý, dừng lại và hỏi người dùng: "Bạn đồng ý đi tiếp (OK), muốn chỉnh sửa (nêu yêu cầu), hay quay lại bước trước?" — chỉ tiếp tục khi có xác nhận.',
  approvalMarkedOnly:
    'Approval Gate (Chỉ dừng tại bước CHECKPOINT): Tại các bước có đánh dấu checkpoint="true" (hoặc nhãn [CHECKPOINT]), dừng lại chờ xác nhận: "Bạn đồng ý đi tiếp (OK), muốn chỉnh sửa, hay quay lại bước trước?". Các bước không gắn checkpoint có thể đi tiếp nếu đủ input.',
  approvalNone:
    'Approval Gate (Chạy liền mạch): Chỉ dừng khi cần hỏi thông tin đầu vào từ người dùng (ASK INPUT), tại quyết định rẽ nhánh chưa rõ, hoặc cuối mỗi vòng lặp cần xác nhận dừng.',
  loopSafetyRule:
    'Loop Safety (An toàn vòng lặp): Luôn ghi rõ `[Vòng lặp k/N]` trong mỗi phản hồi thuộc vòng lặp. Dừng ngay khi thỏa điều kiện thoát (`break_condition`), khi người dùng nhắn `"dừng lặp"` / `"chốt bản này"`, HOẶC khi chạm giới hạn tối đa N lần.',
  exceptionRule:
    'Exception Handling (Xử lý ngoại lệ): Nếu người dùng nhập thiếu hoặc mơ hồ, hỏi lại tối đa 1 lần thật gọn. Nếu người dùng nhắn `"Quay lại bước X"`, hãy quay về đúng bước X và chạy lại từ đó.',
  languageLockRule:
    'Khóa ngôn ngữ: Luôn chỉ trả lời bằng Tiếng Việt xuyên suốt toàn bộ quy trình (trừ khi người dùng chủ động yêu cầu đổi ngôn ngữ).',
  inlineWaitForInput:
    'DỪNG CHỜ PHẢN HỒI: Gửi câu hỏi trên rồi dừng ngay, chờ người dùng trả lời thật — không tự điền hộ.',
  inlineCheckpointPause:
    'DỪNG DUYỆT (CHECKPOINT): Trình bày kết quả bước này rồi dừng lại hỏi người dùng xác nhận (OK / chỉnh sửa / quay lại) trước khi đi tiếp.',
  inlineLoopReminder: (max: number) =>
    `NHẮC NHỞ VÒNG LẶP: Luôn mở đầu mỗi lượt bằng [Vòng lặp k/${max}], kiểm tra điều kiện ngắt lặp sau mỗi lượt và dừng cứng khi đạt ${max} lần.`,
  stepTypeAskInput: 'ASK INPUT',
  stepTypeAiAction: 'AI ACTION',
  stepTypeCondition: 'CONDITION',
  stepTypeLoop: 'LOOP CONTAINER',
  stepTypeEnd: 'END & FINAL OUTPUT',
  checkpointBadge: 'CHECKPOINT',
  labelQuestion: 'Hỏi người dùng',
  labelInputsToCollect: 'Dữ liệu cần thu thập',
  labelExample: 'Ví dụ minh họa',
  labelMissingInput: 'Nếu thiếu dữ liệu',
  labelInstruction: 'Hướng dẫn thực hiện',
  labelQualityCriteria: 'Tiêu chí chất lượng',
  labelExpectedOutput: 'Đầu ra mong đợi của bước',
  labelConditionDesc: 'Tiêu chí phân nhánh',
  labelDefaultBranch: 'Mặc định / Khác',
  labelIf: 'Nếu',
  labelGoTo: 'Chuyển tới',
  labelBranchIsolation: (nextStepId: string) =>
    `Sau khi hoàn thành nhánh đã chọn, chuyển thẳng tới ${nextStepId} và KHÔNG chạy nội dung các nhánh khác.`,
  labelNextStep: (nextStepId: string) => `Bước tiếp theo: ${nextStepId}`,
  labelLoopHeader: (max: number) => `Tối đa ${max} lần lặp`,
  labelBreakCondition: 'Điều kiện ngắt lặp (BREAK)',
  labelOnMaxIterations: 'Khi chạm giới hạn tối đa',
  defaultOnMaxIterations: (max: number) =>
    `Tự động dừng vòng lặp sau lần thứ ${max}, chọn phiên bản tốt nhất hiện có và chuyển sang bước kế tiếp.`,
  labelEndInstruction: 'Hướng dẫn chốt đầu ra',
  labelOutputFormat: 'Định dạng đầu ra',
  labelSelfCheck: 'Checklist tự kiểm tra trước khi gửi',
  labelClosingMessage: 'Lời kết gợi ý',
  toneLabels: {
    professional: 'Chuyên nghiệp, rõ ràng, đáng tin cậy',
    friendly: 'Thân thiện, tận tâm, dễ hiểu',
    concise: 'Súc tích, thẳng thắn, đi thẳng vào trọng tâm',
    creative: 'Sáng tạo, giàu cảm hứng, linh hoạt',
  },
  outputFormatLabels: {
    markdown: 'Markdown có cấu trúc rõ ràng (tiêu đề, gạch đầu dòng, nhấn mạnh)',
    table: 'Bảng (Markdown Table) dễ quét và so sánh',
    checklist: 'Checklist có thể tick và thực thi ngay',
    report: 'Báo cáo điều hành ngắn gọn (Tóm tắt -> Chi tiết -> Hành động tiếp theo)',
    custom: 'Định dạng tùy chỉnh',
  },
  defaultModelHints: {
    universal: 'Model suy luận tốt nhất bạn có (Gemini Pro/Thinking, Claude Sonnet/Opus, ChatGPT)',
    gemini: 'Gemini Pro / Thinking (bật chế độ suy luận để bám quy trình chặt chẽ)',
    claude: 'Claude Opus / Sonnet (tối ưu cực tốt cho cấu trúc thẻ gom cụm)',
    chatgpt: 'ChatGPT (chọn model suy luận mới nhất / Plus để bám bước dài)',
  },
  targetProfileTips: {
    universal: 'Luôn ghi tiêu đề nhỏ `[Bước hiện tại: Sx]` ở đầu mỗi lượt phản hồi để dễ theo dõi.',
    gemini:
      'Kết thúc mỗi lượt dừng chờ bằng dòng riêng `--- ĐANG CHỜ BẠN XÁC NHẬN ---` để không tự chạy tiếp.',
    claude:
      'Tuân thủ nghiêm ranh giới từng khối thẻ `<step>`, `<condition>`, `<loop>`; không gộp nội dung giữa hai thẻ.',
    chatgpt:
      'Mở đầu mỗi lượt bằng dòng trạng thái `[Bước hiện tại: Sx | Lần lặp: k/N nếu trong vòng lặp]` rồi mới phản hồi.',
  },
  selfPolishIntro: (style) =>
    style === 'hybrid_xml'
      ? 'Hãy đóng vai biên tập viên Prompt chuyên nghiệp. Nhiệm vụ của bạn là trau chuốt câu chữ tiếng Việt trong bản Playbook dưới đây cho tự nhiên, rõ ràng và dễ hiểu hơn cho Web AI — TUYỆT ĐỐI giữ nguyên cấu trúc logic và các thẻ XML.'
      : 'Hãy đóng vai biên tập viên Prompt chuyên nghiệp. Nhiệm vụ của bạn là trau chuốt câu chữ tiếng Việt trong bản Playbook dưới đây cho tự nhiên, rõ ràng và dễ hiểu hơn cho Web AI — TUYỆT ĐỐI giữ nguyên cấu trúc bước và logic.',
  selfPolishRules: (style) => [
    'Giữ nguyên 100% mã bước (`S1`, `S2`, `S3.1`...) và luồng chuyển bước/hội tụ.',
    style === 'hybrid_xml'
      ? 'Giữ nguyên toàn bộ thẻ `<role_and_context>`, `<strict_handshake>`, `<operating_rules>`, `<workflow>`, `<step>`, `<condition>`, `<branch>`, `<loop>`, `<break_condition>`, `<output_format>` cùng các thuộc tính (`id`, `checkpoint`, `max_iterations`, `next`).'
      : 'Không thêm thẻ HTML/XML vào file (giữ nguyên định dạng Markdown thuần).',
    'Giữ nguyên giới hạn vòng lặp tối đa, điều kiện ngắt lặp, quy tắc Strict Handshake và Approval Gate.',
    'Trả về DUY NHẤT nội dung file `.md` hoàn chỉnh, không kèm lời giải thích thừa ở ngoài.',
  ],
  selfPolishHeader: '=== NỘI DUNG PLAYBOOK GỐC CẦN TỐI ƯU ===',
};

const EN_STRINGS: CompilerStrings = {
  playbookSubtitle: 'AI Manual Playbook',
  metaVersion: 'Version',
  metaAuthor: 'Author',
  metaLanguage: 'Output Language',
  metaLanguageValue: 'English',
  metaMarkup: 'Markup Style',
  metaMarkupHybrid: 'Hybrid Markdown + Semantic XML Tags',
  metaMarkupPure: 'Pure Markdown',
  metaTargetAi: 'Optimized For',
  metaRecommendedModel: 'Recommended Model',
  quickStartHeading: 'Quick Activation Guide',
  quickStartBody:
    'Upload or paste this file into a new Gemini / Claude / ChatGPT chat (select the strongest reasoning model available) and send: **"Start following the instructions in this file"**.',
  sectionRoleHeading: '1. Role & Context',
  sectionHandshakeHeading: '2. Mandatory First Turn (Strict Handshake)',
  sectionRulesHeading: '3. Operating Rules & Guardrails',
  sectionWorkflowHeading: '4. Workflow Steps',
  sectionOutputHeading: '5. Final Output Standard & Self-Check',
  labelPersona: 'Persona / Role',
  labelContext: 'Context & Goal',
  labelTone: 'Tone',
  labelGreetingHint: 'Opening Greeting Hint',
  labelInitialInputs: 'Expected Initial Inputs',
  labelProfileTip: 'Execution Hint for AI',
  handshakeIntro: 'In your VERY FIRST reply after reading this file, you MUST ONLY:',
  handshakeItems: (totalSteps: number) => [
    'Adopt the defined Persona and greet the user warmly.',
    `Briefly summarize the ${totalSteps}-step workflow you will run.`,
    'Confirm the user’s goal and ask for the input needed to begin the first step.',
  ],
  handshakeForbid:
    'NEVER fabricate user inputs, skip ahead, or execute later workflow steps during Turn 1.',
  handshakeStopLine:
    'STOP AND WAIT: End Turn 1 here and wait for the user to confirm or provide input before executing later steps.',
  approvalEveryStep:
    'Approval Gate (Every Step): After EVERY action step, stop and ask: "Shall we proceed (OK), adjust anything, or go back to a previous step?" — wait for explicit confirmation.',
  approvalMarkedOnly:
    'Approval Gate (Marked Checkpoints): Whenever a step has checkpoint="true" (or [CHECKPOINT]), pause and ask: "Shall we proceed (OK), adjust anything, or go back to a previous step?". Non-checkpoint steps may continue if required input is present.',
  approvalNone:
    'Approval Gate (Continuous Flow): Only pause when collecting user input (ASK INPUT), resolving an ambiguous branch, or deciding whether to exit a loop.',
  loopSafetyRule:
    'Loop Safety: Always display `[Iteration k/N]` in every response inside a loop. Stop immediately when `<break_condition>` (or break criteria) is met, when the user says `"stop loop"` / `"lock this version"`, OR when hitting max N iterations.',
  exceptionRule:
    'Exception Handling: If user input is missing or unclear, ask concisely once. If the user says `"Go back to step X"`, jump back cleanly to step X and resume from there.',
  languageLockRule:
    'Language Lock: Always reply in English throughout the entire workflow unless the user explicitly asks to switch languages.',
  inlineWaitForInput:
    "WAIT FOR USER: Send this question and stop immediately; wait for the user's real reply without fabricating answers.",
  inlineCheckpointPause:
    "CHECKPOINT PAUSE: Present this step's output and stop to ask the user to confirm (OK / revise / go back) before proceeding.",
  inlineLoopReminder: (max: number) =>
    `LOOP REMINDER: Prefix each round with [Iteration k/${max}], check the break condition after every turn, and stop hard at ${max} iterations.`,
  stepTypeAskInput: 'ASK INPUT',
  stepTypeAiAction: 'AI ACTION',
  stepTypeCondition: 'CONDITION',
  stepTypeLoop: 'LOOP CONTAINER',
  stepTypeEnd: 'END & FINAL OUTPUT',
  checkpointBadge: 'CHECKPOINT',
  labelQuestion: 'Ask the user',
  labelInputsToCollect: 'Inputs to collect',
  labelExample: 'Example',
  labelMissingInput: 'If input is missing',
  labelInstruction: 'Instruction',
  labelQualityCriteria: 'Quality criteria',
  labelExpectedOutput: 'Expected step output',
  labelConditionDesc: 'Branching criteria',
  labelDefaultBranch: 'Default / Otherwise',
  labelIf: 'If',
  labelGoTo: 'Go to',
  labelBranchIsolation: (nextStepId: string) =>
    `After completing the chosen branch, jump straight to ${nextStepId} and DO NOT run other branches.`,
  labelNextStep: (nextStepId: string) => `Next step: ${nextStepId}`,
  labelLoopHeader: (max: number) => `Max ${max} iterations`,
  labelBreakCondition: 'Break condition',
  labelOnMaxIterations: 'When max iterations reached',
  defaultOnMaxIterations: (max: number) =>
    `Automatically stop after iteration ${max}, keep the strongest version so far, and continue to the next step.`,
  labelEndInstruction: 'Final synthesis instruction',
  labelOutputFormat: 'Output format',
  labelSelfCheck: 'Self-check before sending',
  labelClosingMessage: 'Closing message hint',
  toneLabels: {
    professional: 'Professional, clear, and trustworthy',
    friendly: 'Friendly, attentive, and approachable',
    concise: 'Concise, direct, and focused',
    creative: 'Creative, inspiring, and adaptable',
  },
  outputFormatLabels: {
    markdown: 'Clean structured Markdown (headings, bullets, emphasis)',
    table: 'Markdown Table for quick scanning and comparison',
    checklist: 'Actionable Checklist ready to execute',
    report: 'Executive Status Report (Summary -> Details -> Next Actions)',
    custom: 'Custom format',
  },
  defaultModelHints: {
    universal: 'Best available reasoning model (Gemini Pro/Thinking, Claude Opus/Sonnet, ChatGPT)',
    gemini: 'Gemini Pro / Thinking (enable reasoning for strict step adherence)',
    claude: 'Claude Opus / Sonnet (excels with semantic XML tag blocks)',
    chatgpt: 'ChatGPT (latest reasoning model / Plus for multi-step fidelity)',
  },
  targetProfileTips: {
    universal: 'Prefix each reply with `[Current Step: Sx]` so progress stays unmistakable.',
    gemini:
      'End every pause turn with a standalone line `--- WAITING FOR YOUR CONFIRMATION ---` before stopping.',
    claude:
      'Strictly honor `<step>`, `<condition>`, and `<loop>` tag boundaries without merging adjacent blocks.',
    chatgpt:
      'Start every turn with `[Current Step: Sx | Iteration: k/N if inside a loop]` before responding.',
  },
  selfPolishIntro: (style) =>
    style === 'hybrid_xml'
      ? 'Act as a senior prompt editor. Refine the phrasing of this AI Playbook so it reads naturally and guides Web AI models clearly — while strictly preserving all logic and semantic XML tags.'
      : 'Act as a senior prompt editor. Refine the phrasing of this AI Playbook so it reads naturally and guides Web AI models clearly — while strictly preserving all steps and pure Markdown structure.',
  selfPolishRules: (style) => [
    'Keep 100% of step IDs (`S1`, `S2`, `S3.1`, etc.) and routing/convergence paths unchanged.',
    style === 'hybrid_xml'
      ? 'Preserve every semantic tag (`<role_and_context>`, `<strict_handshake>`, `<operating_rules>`, `<workflow>`, `<step>`, `<condition>`, `<branch>`, `<loop>`, `<break_condition>`, `<output_format>`) and attributes (`id`, `checkpoint`, `max_iterations`, `next`).'
      : 'Do NOT introduce HTML/XML tags (keep pure Markdown format).',
    'Preserve max iteration caps, break conditions, Strict Handshake, and Approval Gate rules.',
    'Return ONLY the polished `.md` file contents with no extra commentary.',
  ],
  selfPolishHeader: '=== ORIGINAL PLAYBOOK TO POLISH ===',
};

export function getCompilerStrings(lang: OutputLanguage): CompilerStrings {
  return lang === 'en' ? EN_STRINGS : VI_STRINGS;
}
