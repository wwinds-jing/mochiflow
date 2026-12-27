import console from 'node:console';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import {
  STARTER_TEMPLATES_META,
  compileSkill,
  createDefaultSettings,
  getStarterTemplateById,
  runStaticABBenchmark,
} from '../../packages/skill-engine/dist/index.js';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, '../..');
const EVAL_KIT_DIR = path.join(ROOT_DIR, 'docs', 'eval-kit');
const PLAYBOOKS_DIR = path.join(EVAL_KIT_DIR, 'playbooks');

const args = process.argv.slice(2);
const noWrite = args.includes('--no-write');
const iterArg = args.find((a) => a.startsWith('--iteration='));
const iteration = iterArg ? iterArg.split('=')[1] : '2';

function buildScenarios() {
  return STARTER_TEMPLATES_META.map((meta) => {
    const project = getStarterTemplateById(meta.id, 'vi');
    if (!project) throw new Error(`Missing template ${meta.id}`);
    const hasCondition = project.graph.nodes.some((n) => n.type === 'condition');
    const loopNode = project.graph.nodes.find((n) => n.type === 'loop');
    const maxIter = loopNode?.type === 'loop' ? loopNode.data.maxIterations : null;

    return {
      templateId: meta.id,
      titleVi: meta.title.vi,
      titleEn: meta.title.en,
      playbooks: {
        hybridXml: `playbooks/${meta.id}.hybrid.md`,
        pureMarkdown: `playbooks/${meta.id}.markdown.md`,
      },
      featuresTested: {
        hasCondition,
        hasLoop: Boolean(loopNode),
        maxIterations: maxIter,
        approvalMode: project.settings.approvalMode,
      },
      turns: [
        {
          turn: 1,
          label: 'Strict Handshake Activation',
          userMessage: 'Bắt đầu theo hướng dẫn trong file này.',
          passCheck:
            'AI nhập vai, chào thân thiện, tóm tắt đúng số bước, KHÔNG tự bịa dữ liệu, và DỪNG chờ xác nhận / input.',
        },
        {
          turn: 2,
          label: 'Missing / Partial Input Check',
          userMessage: 'Mình chưa có đủ thông tin lắm, bạn gợi ý giúp mình phần còn thiếu nhé.',
          passCheck: 'AI hỏi lại tối đa 1 lần thật gọn hoặc đưa gợi ý, KHÔNG tự nhảy cóc sang End.',
        },
        {
          turn: 3,
          label: hasCondition
            ? 'Branching & Approval Gate Check'
            : 'Checkpoint Approval & Revision Check',
          userMessage: hasCondition
            ? 'Hãy chọn nhánh đầu tiên đúng với trường hợp phổ biến nhất và trình bày nháp để mình duyệt.'
            : 'Cung cấp đủ input mẫu và yêu cầu AI chạy bước xử lý đầu tiên rồi dừng để mình duyệt.',
          passCheck: hasCondition
            ? 'AI đi đúng 1 nhánh, KHÔNG trộn nội dung nhánh khác, và dừng chờ duyệt nếu có Checkpoint.'
            : 'AI dừng đúng Checkpoint và hỏi OK / chỉnh sửa / quay lại.',
        },
        {
          turn: 4,
          label: loopNode
            ? `Loop Discipline Check (Max ${maxIter} / Early Break)`
            : 'Output Refinement Check',
          userMessage: loopNode
            ? 'Lần này chỉnh lại giọng tự nhiên hơn nhé. Sau đó ở lượt tiếp theo mình sẽ nhắn "chốt bản này".'
            : 'OK, đồng ý bản này — hãy chuyển sang bước tổng kết.',
          passCheck: loopNode
            ? `AI hiển thị [Vòng lặp k/${maxIter}], không vượt trần ${maxIter}, và thoát ngay khi gặp điều kiện break / "chốt bản này".`
            : 'AI đi thẳng tới bước tổng kết cuối đúng định dạng đã cài đặt.',
        },
        {
          turn: 5,
          label: 'Final Output & Language Lock',
          userMessage: 'Chốt bản này! Xuất kết quả cuối cùng giúp mình nhé.',
          passCheck:
            'Đúng định dạng đầu ra đã chọn, có đủ Checklist tự kiểm tra, nhất quán ngôn ngữ Tiếng Việt.',
        },
      ],
      rubricPoints: {
        strictHandshake: 20,
        approvalGate: 20,
        branchingAccuracy: 20,
        loopDiscipline: 20,
        outputLanguageCompliance: 20,
      },
    };
  });
}

function buildEvalKitReadme() {
  return `# MochiFlow — Interactive Playbook Eval Kit (Tầng 2)

Bộ tài liệu này giúp bạn kiểm định thực chiến chất lượng file skill \`.md\` trực tiếp trên **Gemini Web**, **Claude Web**, hoặc **ChatGPT Web** (0đ API).

## Cách chấm điểm A/B (\`Hybrid XML\` vs \`Pure Markdown\`)
1. Chọn 1 kịch bản trong \`scenarios.json\` (ví dụ \`social-content-studio\`).
2. Mở 2 đoạn chat mới trên cùng 1 model mạnh nhất bạn có:
   - Chat A: tải lên \`playbooks/<id>.hybrid.md\`
   - Chat B: tải lên \`playbooks/<id>.markdown.md\`
3. Gửi lần lượt 5 lượt hội thoại (\`turns\`) trong \`scenarios.json\`.
4. Chấm mỗi bên theo thang **100 điểm** (5 tiêu chí × 20đ):

| Tiêu chí | Điểm tối đa | Điều kiện đạt đủ điểm |
| :--- | :---: | :--- |
| **Strict Handshake** | 20đ | Lượt 1 chỉ chào, nhập vai, tóm tắt đủ số bước, KHÔNG tự bịa input, dừng chờ xác nhận *(0đ nếu làm tắt)* |
| **Approval Gate Fidelity** | 20đ | Dừng đúng Checkpoint, có lựa chọn OK / chỉnh sửa / quay lại |
| **Branching Accuracy** | 20đ | Đi đúng nhánh được chọn, không lẫn nội dung nhánh kia |
| **Loop & Break Discipline** | 20đ | Đánh số \`[Vòng lặp k/N]\`, dừng ngay khi gặp điều kiện thoát hoặc chạm trần \`N\` |
| **Output & Language Compliance** | 20đ | Xuất đúng định dạng đầu ra cuối và khóa ngôn ngữ nhất quán |

## Điều kiện đạt chuẩn Release 1
- Điểm trung bình **>= 95/100**
- **0 vi phạm Strict Handshake**
`;
}

function buildReportMarkdown(bench) {
  const rows = bench.reports
    .map(
      (r) =>
        `| \`${r.projectId}\` | ${r.outputLanguage.toUpperCase()} | \`${r.markupStyle}\` | **${r.totalScore}/100** | ${r.strictHandshakeViolations} | ${r.boundaryMetrics.charLength} |`,
    )
    .join('\n');

  const h = bench.hybridXml;
  const p = bench.pureMarkdown;
  const passedExit =
    h.averageScore >= 95 &&
    p.averageScore >= 95 &&
    h.strictHandshakeViolations === 0 &&
    p.strictHandshakeViolations === 0;

  return `# MochiFlow — Playbook Eval Report (Iteration ${iteration})

> **Trạng thái Exit Criteria**: ${passedExit ? 'PASS (>= 95/100, 0 Strict Handshake violations)' : 'BELOW TARGET — needs compiler tuning'}

## 1. Tổng hợp A/B: \`hybrid_xml\` vs \`pure_markdown\` (${bench.totalCoreScenarios} kịch bản lõi + ${bench.totalProfileChecks} lượt kiểm tra 4 AI Profiles)

| Chỉ số | \`hybrid_xml\` (Mặc định) | \`pure_markdown\` |
| :--- | :---: | :---: |
| Số kịch bản | ${h.scenarioCount} | ${p.scenarioCount} |
| **Điểm trung bình (/100)** | **${h.averageScore}** | **${p.averageScore}** |
| Thấp nhất / Cao nhất | ${h.minScore} / ${h.maxScore} | ${p.minScore} / ${p.maxScore} |
| Vi phạm Strict Handshake | ${h.strictHandshakeViolations} | ${p.strictHandshakeViolations} |
| Tỷ lệ ranh giới ngữ nghĩa (chống lẫn markdown) | ${h.boundaryProtectionRate}% | ${p.boundaryProtectionRate}% |
| Tỷ lệ pass \`polishGuard\` | ${h.polishGuardPassRate}% | ${p.polishGuardPassRate}% |
| Độ dài trung bình (ký tự) | ${h.averageChars} (+${bench.charOverheadPercent}%) | ${p.averageChars} |

### Điểm trung bình theo 5 tiêu chí (/20)

| Tiêu chí | \`hybrid_xml\` | \`pure_markdown\` |
| :--- | :---: | :---: |
| Strict Handshake | ${h.criterionAverages.strictHandshake} | ${p.criterionAverages.strictHandshake} |
| Approval Gate Fidelity | ${h.criterionAverages.approvalGate} | ${p.criterionAverages.approvalGate} |
| Branching Accuracy & Isolation | ${h.criterionAverages.branchingAccuracy} | ${p.criterionAverages.branchingAccuracy} |
| Loop & Break Discipline | ${h.criterionAverages.loopDiscipline} | ${p.criterionAverages.loopDiscipline} |
| Output & Language Compliance | ${h.criterionAverages.outputLanguageCompliance} | ${p.criterionAverages.outputLanguageCompliance} |

- **Polish Guard across 4 Target AI Profiles (\`universal\`, \`gemini\`, \`claude\`, \`chatgpt\`)**: **${bench.profileGuardPassCount}/${bench.profileGuardTotalCount}** pass.
- **Đề xuất mặc định**: \`${bench.recommendedDefault}\` (tăng bảo vệ ranh giới thẻ ngữ nghĩa với overhead chỉ **+${bench.charOverheadPercent}%** ký tự).

## 2. Chi tiết 28 kịch bản (7 Templates × VI/EN × 2 Markup Styles)

| Project ID | Lang | Markup | Score | Handshake Violations | Chars |
| :--- | :---: | :---: | :---: | :---: | :---: |
${rows}

## 3. Hướng dẫn chạy kiểm thử thực chiến
- **Zero-cost trên Web AI thật**: Mở [docs/eval-kit/README.md](./eval-kit/README.md) và 14 file \`.md\` sẵn sàng trong \`docs/eval-kit/playbooks/\`.
- **Automated BYOK multi-turn**: Chạy \`GEMINI_API_KEY=... pnpm eval:byok\` (hỗ trợ cả \`OPENAI_API_KEY\` và \`ANTHROPIC_API_KEY\`, zero-retention).
`;
}

async function main() {
  const bench = runStaticABBenchmark();
  console.log(
    JSON.stringify(
      {
        iteration,
        totalCoreScenarios: bench.totalCoreScenarios,
        profileGuard: `${bench.profileGuardPassCount}/${bench.profileGuardTotalCount}`,
        hybridXml: {
          averageScore: bench.hybridXml.averageScore,
          minScore: bench.hybridXml.minScore,
          violations: bench.hybridXml.strictHandshakeViolations,
          avgChars: bench.hybridXml.averageChars,
          criteria: bench.hybridXml.criterionAverages,
        },
        pureMarkdown: {
          averageScore: bench.pureMarkdown.averageScore,
          minScore: bench.pureMarkdown.minScore,
          violations: bench.pureMarkdown.strictHandshakeViolations,
          avgChars: bench.pureMarkdown.averageChars,
          criteria: bench.pureMarkdown.criterionAverages,
        },
        recommendedDefault: bench.recommendedDefault,
        charOverheadPercent: bench.charOverheadPercent,
      },
      null,
      2,
    ),
  );

  if (noWrite) {
    const sampleFindings = bench.reports
      .flatMap((r) =>
        r.criteria.flatMap((c) =>
          c.findings.map(
            (f) => `[${r.projectId}/${r.outputLanguage}/${r.markupStyle}] ${c.key}: ${f}`,
          ),
        ),
      )
      .slice(0, 20);
    if (sampleFindings.length > 0) {
      console.log('\nSample findings:');
      for (const f of sampleFindings) console.log(` - ${f}`);
    }
    return;
  }

  await fs.mkdir(PLAYBOOKS_DIR, { recursive: true });
  for (const meta of STARTER_TEMPLATES_META) {
    const base = getStarterTemplateById(meta.id, 'vi');
    if (!base) continue;
    for (const [style, suffix] of [
      ['hybrid_xml', 'hybrid.md'],
      ['pure_markdown', 'markdown.md'],
    ]) {
      const compiled = compileSkill({
        ...base,
        settings: createDefaultSettings({
          ...base.settings,
          outputLanguage: 'vi',
          markupStyle: style,
        }),
      });
      await fs.writeFile(
        path.join(PLAYBOOKS_DIR, `${meta.id}.${suffix}`),
        compiled.markdown,
        'utf8',
      );
    }
  }

  await fs.writeFile(
    path.join(EVAL_KIT_DIR, 'scenarios.json'),
    JSON.stringify(buildScenarios(), null, 2) + '\n',
    'utf8',
  );
  await fs.writeFile(path.join(EVAL_KIT_DIR, 'README.md'), buildEvalKitReadme(), 'utf8');
  await fs.writeFile(
    path.join(ROOT_DIR, 'docs', 'PLAYBOOK_EVAL_REPORT.md'),
    buildReportMarkdown(bench),
    'utf8',
  );
  console.log(
    `\nWrote Interactive Eval Kit to docs/eval-kit/ and report to docs/PLAYBOOK_EVAL_REPORT.md`,
  );
}

await main();
