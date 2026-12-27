import type { OutputLanguage } from '../schema/constants.js';
import type { SkillProject } from '../schema/project.schema.js';
import {
  buildCustomerReplyTemplate,
  buildMeetingNotesTemplate,
  buildMockInterviewTemplate,
  buildSocialContentTemplate,
} from './starterTemplatesPart1.js';
import {
  buildLanguageTutorTemplate,
  buildTravelPlannerTemplate,
  buildWeeklyReportTemplate,
} from './starterTemplatesPart2.js';

export interface StarterTemplateMeta {
  id: string;
  category: 'content' | 'productivity' | 'career' | 'support' | 'lifestyle' | 'learning';
  icon: string;
  difficulty: 'beginner' | 'intermediate';
  title: { vi: string; en: string };
  summary: { vi: string; en: string };
  tags: string[];
}

export const STARTER_TEMPLATES_META: StarterTemplateMeta[] = [
  {
    id: 'social-content-studio',
    category: 'content',
    icon: 'sparkles',
    difficulty: 'beginner',
    title: {
      vi: 'Viết bài Content Mạng xã hội',
      en: 'Social Media Content Writer',
    },
    summary: {
      vi: 'Thu thập brief, viết nháp kèm Hook thay thế và vòng lặp chỉnh giọng văn tối đa 3 lần.',
      en: 'Gather brief, draft with alternate hooks, and refine in a 3-round loop.',
    },
    tags: ['loop', 'creative', 'marketing'],
  },
  {
    id: 'meeting-notes-action-plan',
    category: 'productivity',
    icon: 'clipboard-list',
    difficulty: 'beginner',
    title: {
      vi: 'Tóm tắt Cuộc họp & Action Plan',
      en: 'Meeting Notes & Action Plan',
    },
    summary: {
      vi: 'Rẽ nhánh thông minh cho họp nội bộ và email recap khách hàng, xuất bảng đầu việc rõ ràng.',
      en: 'Branches between internal minutes and client recap emails with clear action tables.',
    },
    tags: ['condition', 'table', 'work'],
  },
  {
    id: 'mock-interview-coach',
    category: 'career',
    icon: 'message-square',
    difficulty: 'intermediate',
    title: {
      vi: 'Luyện Phỏng vấn Xin việc',
      en: 'Job Interview Practice Coach',
    },
    summary: {
      vi: 'Vòng lặp 3 bước con (Hỏi -> Trả lời -> Chấm điểm STAR) tối đa 5 câu sát JD.',
      en: '3-substep loop (Ask -> Answer -> STAR Feedback) up to 5 JD-tailored questions.',
    },
    tags: ['loop', 'claude', 'career'],
  },
  {
    id: 'customer-reply-desk',
    category: 'support',
    icon: 'mail',
    difficulty: 'intermediate',
    title: {
      vi: 'Soạn Email & Phản hồi Khách hàng',
      en: 'Customer Reply Assistant',
    },
    summary: {
      vi: 'Phân loại 3 nhánh (Hài lòng, Khiếu nại, Hỏi đáp) để trả lời khéo léo và đúng chính sách.',
      en: '3-way sentiment branching (Praise, Complaint, Inquiry) for calm on-brand replies.',
    },
    tags: ['condition', 'support', 'email'],
  },
  {
    id: 'personal-travel-planner',
    category: 'lifestyle',
    icon: 'map-pin',
    difficulty: 'beginner',
    title: {
      vi: 'Lên Lịch trình Du lịch Cá nhân hóa',
      en: 'Personalized Travel Planner',
    },
    summary: {
      vi: 'Lập lịch trình gom điểm gần nhau theo ngân sách, chỉnh sửa linh hoạt trong tối đa 3 vòng.',
      en: 'Smart route-grouped day plans tailored to budget with a 3-round tweak loop.',
    },
    tags: ['loop', 'gemini', 'travel'],
  },
  {
    id: 'language-writing-tutor',
    category: 'learning',
    icon: 'book-open',
    difficulty: 'intermediate',
    title: {
      vi: 'Học Ngoại ngữ & Sửa Bài viết',
      en: 'Language & Writing Tutor',
    },
    summary: {
      vi: 'Kết hợp cả rẽ nhánh mục tiêu học thuật/giao tiếp và vòng lặp tự viết lại tối đa 3 lần.',
      en: 'Combines academic vs daily branching with a 3-round rewrite coaching loop.',
    },
    tags: ['condition', 'loop', 'learning'],
  },
  {
    id: 'weekly-report-builder',
    category: 'productivity',
    icon: 'bar-chart-3',
    difficulty: 'beginner',
    title: {
      vi: 'Báo cáo Công việc Tuần',
      en: 'Executive Weekly Status Report',
    },
    summary: {
      vi: 'Bật dừng duyệt ở mọi bước, xuất đồng thời bản Email và bản tóm nhanh 3 dòng Slack/Teams.',
      en: 'Approval gate at every step, outputting both Email and 3-line Slack/Teams TL;DR.',
    },
    tags: ['loop', 'chatgpt', 'approval'],
  },
];

const TEMPLATE_BUILDERS: Record<string, (lang: OutputLanguage) => SkillProject> = {
  'social-content-studio': buildSocialContentTemplate,
  'meeting-notes-action-plan': buildMeetingNotesTemplate,
  'mock-interview-coach': buildMockInterviewTemplate,
  'customer-reply-desk': buildCustomerReplyTemplate,
  'personal-travel-planner': buildTravelPlannerTemplate,
  'language-writing-tutor': buildLanguageTutorTemplate,
  'weekly-report-builder': buildWeeklyReportTemplate,
};

export function getStarterTemplates(lang: OutputLanguage): SkillProject[] {
  return STARTER_TEMPLATES_META.map((meta) => {
    const builder = TEMPLATE_BUILDERS[meta.id];
    if (!builder) {
      throw new Error(`Missing template builder for id "${meta.id}"`);
    }
    return builder(lang);
  });
}

export function getStarterTemplateById(id: string, lang: OutputLanguage): SkillProject | undefined {
  const builder = TEMPLATE_BUILDERS[id];
  return builder ? builder(lang) : undefined;
}
