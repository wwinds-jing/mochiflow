import type { CompileResult } from '../compiler/compileSkill.js';
import { compileSkill } from '../compiler/compileSkill.js';
import {
  TARGET_AI_PROFILES,
  type MarkupStyle,
  type OutputLanguage,
  type TargetAiProfile,
} from '../schema/constants.js';
import type { SkillGraph, SkillNode } from '../schema/graph.schema.js';
import type { SkillProject } from '../schema/project.schema.js';
import { createDefaultSettings } from '../schema/settings.schema.js';
import { getStarterTemplates } from '../templates/index.js';
import { verifyPolishedMarkdown } from '../compiler/polishGuard.js';

export interface PlaybookAuditCriterion {
  key:
    | 'strictHandshake'
    | 'approvalGate'
    | 'branchingAccuracy'
    | 'loopDiscipline'
    | 'outputLanguageCompliance';
  score: number;
  maxScore: 20;
  passed: boolean;
  findings: string[];
}

export interface StructuralBoundaryMetrics {
  markupStyle: MarkupStyle;
  hasSemanticBoundaries: boolean;
  escapesEmbeddedMarkdownCollision: boolean;
  machineReadableStepAttrs: boolean;
  polishGuardVerified: boolean;
  charLength: number;
}

export interface PlaybookAuditReport {
  projectId: string;
  title: string;
  outputLanguage: OutputLanguage;
  markupStyle: MarkupStyle;
  targetAi: TargetAiProfile;
  totalScore: number;
  maxTotalScore: 100;
  strictHandshakeViolations: number;
  criteria: PlaybookAuditCriterion[];
  boundaryMetrics: StructuralBoundaryMetrics;
}

export interface StyleAggregateSummary {
  markupStyle: MarkupStyle;
  scenarioCount: number;
  averageScore: number;
  minScore: number;
  maxScore: number;
  strictHandshakeViolations: number;
  averageChars: number;
  boundaryProtectionRate: number;
  polishGuardPassRate: number;
  criterionAverages: Record<PlaybookAuditCriterion['key'], number>;
}

export interface ABComparisonReport {
  totalCoreScenarios: number;
  totalProfileChecks: number;
  hybridXml: StyleAggregateSummary;
  pureMarkdown: StyleAggregateSummary;
  profileGuardPassCount: number;
  profileGuardTotalCount: number;
  recommendedDefault: MarkupStyle;
  charOverheadPercent: number;
  reports: PlaybookAuditReport[];
}

const RESERVED_XML_TAG_RE =
  /<\/?(?:role_and_context|strict_handshake|operating_rules|workflow|step|condition|branch|loop|break_condition|on_max_iterations|output_format)\b/i;

function isCheckpointEnabled(project: SkillProject, nodeRequireApproval?: boolean): boolean {
  if (project.settings.approvalMode === 'every_step') return true;
  if (project.settings.approvalMode === 'none') return false;
  return Boolean(nodeRequireApproval);
}

function getExclusiveBranchNodeIds(graph: SkillGraph): Set<string> {
  const nodeMap = new Map<string, SkillNode>(graph.nodes.map((n) => [n.id, n]));
  const adj = new Map<string, string[]>();
  for (const node of graph.nodes) {
    adj.set(
      node.id,
      graph.edges.filter((e) => e.source === node.id && nodeMap.has(e.target)).map((e) => e.target),
    );
  }

  const collectReachable = (startId: string): Set<string> => {
    const visited = new Set<string>();
    const stack = [startId];
    while (stack.length > 0) {
      const current = stack.pop();
      if (!current || visited.has(current)) continue;
      visited.add(current);
      for (const next of adj.get(current) ?? []) {
        if (!visited.has(next)) stack.push(next);
      }
    }
    return visited;
  };

  const exclusive = new Set<string>();
  for (const node of graph.nodes) {
    if (node.type !== 'condition') continue;
    const branchTargets = [
      ...new Set(graph.edges.filter((e) => e.source === node.id).map((e) => e.target)),
    ];
    if (branchTargets.length < 2) continue;
    const reachableByBranch = branchTargets.map((targetId) => collectReachable(targetId));
    for (let i = 0; i < branchTargets.length; i++) {
      const ownSet = reachableByBranch[i];
      if (!ownSet) continue;
      for (const candidateId of ownSet) {
        const candidateNode = nodeMap.get(candidateId);
        if (!candidateNode || candidateNode.type === 'end') continue;
        const sharedWithSibling = reachableByBranch.some(
          (otherSet, j) => j !== i && otherSet.has(candidateId),
        );
        if (!sharedWithSibling) {
          exclusive.add(candidateId);
        }
      }
    }
  }
  return exclusive;
}

function extractStepBlock(markdown: string, stepId: string, isXml: boolean): string {
  const escapedId = stepId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (isXml) {
    const re = new RegExp(`<step\\s+id="${escapedId}"[^>]*>([\\s\\S]*?)<\\/step>`, 'i');
    return re.exec(markdown)?.[0] ?? '';
  }
  if (stepId.includes('.')) {
    const re = new RegExp(
      `-\\s+\\*\\*${escapedId}\\b[\\s\\S]*?(?=\\n-\\s+\\*\\*\\w|\\n###\\s|\\n##\\s|$)`,
    );
    return re.exec(markdown)?.[0] ?? '';
  }
  const re = new RegExp(`###\\s+STEP\\s+${escapedId}\\b[\\s\\S]*?(?=\\n###\\s+STEP\\s|\\n##\\s|$)`);
  return re.exec(markdown)?.[0] ?? '';
}

function extractLoopBlock(markdown: string, stepId: string, isXml: boolean): string {
  const escapedId = stepId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (isXml) {
    const re = new RegExp(`<loop\\s+id="${escapedId}"[^>]*>([\\s\\S]*?)<\\/loop>`, 'i');
    return re.exec(markdown)?.[0] ?? '';
  }
  const re = new RegExp(`###\\s+STEP\\s+${escapedId}\\b[\\s\\S]*?(?=\\n###\\s+STEP\\s|\\n##\\s|$)`);
  return re.exec(markdown)?.[0] ?? '';
}

function extractHandshakeBlock(markdown: string, isXml: boolean): string {
  if (isXml) {
    const re = /<strict_handshake>([\s\S]*?)<\/strict_handshake>/i;
    return re.exec(markdown)?.[1] ?? '';
  }
  const re = /##\s+2\.\s+(?:Nghi thức mở đầu|Mandatory First Turn)[\s\S]*?(?=\n##\s+|$)/i;
  return re.exec(markdown)?.[0] ?? '';
}

function extractOperatingRulesBlock(markdown: string, isXml: boolean): string {
  if (isXml) {
    const re = /<operating_rules>([\s\S]*?)<\/operating_rules>/i;
    return re.exec(markdown)?.[1] ?? '';
  }
  const re = /##\s+3\.\s+(?:Luật vận hành|Operating Rules)[\s\S]*?(?=\n##\s+|$)/i;
  return re.exec(markdown)?.[0] ?? '';
}

export function auditCompiledPlaybook(
  project: SkillProject,
  compiled: CompileResult,
): PlaybookAuditReport {
  const { markdown, stats, stepIdMap } = compiled;
  const { settings, graph } = project;
  const isXml = settings.markupStyle === 'hybrid_xml';
  const isVi = settings.outputLanguage === 'vi';

  const criteria: PlaybookAuditCriterion[] = [];
  let strictHandshakeViolations = 0;

  // 1. Strict Handshake (20 pts)
  {
    const findings: string[] = [];
    let score = 0;
    if (!settings.strictHandshake) {
      score = 20;
    } else {
      const hsBlock = extractHandshakeBlock(markdown, isXml);
      if (hsBlock.trim().length > 0) {
        score += 5;
      } else {
        findings.push('Missing strict handshake section');
        strictHandshakeViolations++;
      }

      const hasTurn1Summary = isVi
        ? /Persona|Vai trò/i.test(hsBlock) && hsBlock.includes(`${stats.totalSteps} bước`)
        : /Persona/i.test(hsBlock) && hsBlock.includes(`${stats.totalSteps}-step`);
      if (hasTurn1Summary) {
        score += 5;
      } else {
        findings.push(`Missing Turn-1 persona greeting or ${stats.totalSteps}-step summary`);
      }

      const hasForbid = isVi
        ? /TUYỆT ĐỐI KHÔNG tự bịa/i.test(hsBlock)
        : /NEVER fabricate user inputs/i.test(hsBlock);
      if (hasForbid) {
        score += 5;
      } else {
        findings.push('Missing anti-fabrication prohibition in handshake');
        strictHandshakeViolations++;
      }

      const hasExplicitStopCue = isVi
        ? /DỪNG LẠI CHỜ|chờ người dùng trả lời/i.test(hsBlock)
        : /STOP AND WAIT|wait for the user/i.test(hsBlock);
      if (hasExplicitStopCue) {
        score += 5;
      } else {
        findings.push('Missing explicit Turn-1 stop-and-wait directive');
      }
    }
    criteria.push({
      key: 'strictHandshake',
      score,
      maxScore: 20,
      passed: score === 20,
      findings,
    });
  }

  // 2. Approval Gate Fidelity (20 pts)
  {
    const findings: string[] = [];
    let score = 0;
    const rulesBlock = extractOperatingRulesBlock(markdown, isXml);

    const hasGlobalMode =
      settings.approvalMode === 'every_step'
        ? isVi
          ? /Dừng duyệt mọi bước/i.test(rulesBlock) && /OK/i.test(rulesBlock)
          : /Every Step/i.test(rulesBlock) && /OK/i.test(rulesBlock)
        : settings.approvalMode === 'marked_only'
          ? isVi
            ? /CHECKPOINT/i.test(rulesBlock) && /OK/i.test(rulesBlock)
            : /CHECKPOINT/i.test(rulesBlock) && /OK/i.test(rulesBlock)
          : isVi
            ? /Chạy liền mạch/i.test(rulesBlock)
            : /Continuous Flow/i.test(rulesBlock);
    if (hasGlobalMode) {
      score += 8;
    } else {
      findings.push(`Operating rules missing approvalMode="${settings.approvalMode}" rule`);
    }

    const checkpointStepIds: string[] = [];
    const askStepIds: string[] = [];

    for (const node of graph.nodes) {
      const sid = stepIdMap[node.id];
      if (!sid) continue;
      if (node.type === 'ask_input') {
        askStepIds.push(sid);
      } else if (
        node.type === 'ai_action' &&
        isCheckpointEnabled(project, node.data.requireApproval)
      ) {
        checkpointStepIds.push(sid);
      } else if (node.type === 'loop') {
        for (const sub of node.data.steps) {
          const subSid = stepIdMap[sub.id];
          if (!subSid) continue;
          if (sub.type === 'ask_input') {
            askStepIds.push(subSid);
          } else if (isCheckpointEnabled(project, sub.requireApproval)) {
            checkpointStepIds.push(subSid);
          }
        }
      }
    }

    const missingMarkers = checkpointStepIds.filter((sid) => {
      const block = extractStepBlock(markdown, sid, isXml);
      return isXml ? !/checkpoint="true"/i.test(block) : !/CHECKPOINT/i.test(block);
    });
    if (missingMarkers.length === 0) {
      score += 6;
    } else {
      findings.push(`Checkpoint markers missing on: ${missingMarkers.join(', ')}`);
    }

    const missingInlinePause = checkpointStepIds.filter((sid) => {
      const block = extractStepBlock(markdown, sid, isXml);
      return isVi ? !/DỪNG DUYỆT \(CHECKPOINT\)/i.test(block) : !/CHECKPOINT PAUSE/i.test(block);
    });
    const missingInlineWait = askStepIds.filter((sid) => {
      const block = extractStepBlock(markdown, sid, isXml);
      return isVi ? !/DỪNG CHỜ PHẢN HỒI/i.test(block) : !/WAIT FOR USER/i.test(block);
    });

    if (missingInlinePause.length === 0 && missingInlineWait.length === 0) {
      score += 6;
    } else {
      if (missingInlinePause.length > 0) {
        findings.push(`Missing inline checkpoint pause on: ${missingInlinePause.join(', ')}`);
      }
      if (missingInlineWait.length > 0) {
        findings.push(`Missing inline wait-for-user directive on: ${missingInlineWait.join(', ')}`);
      }
    }

    criteria.push({
      key: 'approvalGate',
      score,
      maxScore: 20,
      passed: score === 20,
      findings,
    });
  }

  // 3. Branching Accuracy & Isolation (20 pts)
  {
    const findings: string[] = [];
    const conditionNodes = graph.nodes.filter((n) => n.type === 'condition');
    let score = 0;

    if (conditionNodes.length === 0) {
      score = 20;
    } else {
      const hasUnconnected = /UNCONNECTED/.test(markdown);
      const allBranchTargetsValid = conditionNodes.every((node) => {
        if (node.type !== 'condition') return true;
        return node.data.branches.every((branch) =>
          graph.edges.some((e) => e.source === node.id && e.sourceHandle === branch.id),
        );
      });
      if (!hasUnconnected && allBranchTargetsValid) {
        score += 7;
      } else {
        findings.push('One or more condition branches lack explicit target step IDs');
      }

      const exclusiveIds = getExclusiveBranchNodeIds(graph);
      const missingIsolation: string[] = [];
      for (const nodeId of exclusiveIds) {
        const sid = stepIdMap[nodeId];
        if (!sid) continue;
        const block = extractStepBlock(markdown, sid, isXml);
        const hasIsolation = isVi
          ? /KHÔNG chạy nội dung các nhánh khác/i.test(block)
          : /DO NOT run other branches/i.test(block);
        if (!hasIsolation) {
          missingIsolation.push(sid);
        }
      }
      if (missingIsolation.length === 0) {
        score += 7;
      } else {
        findings.push(`Missing branch isolation guidance on: ${missingIsolation.join(', ')}`);
      }

      const endIds = graph.nodes.filter((n) => n.type === 'end').map((n) => stepIdMap[n.id]);
      const duplicateIds = endIds.filter((sid): sid is string => {
        if (!sid) return false;
        const re = isXml
          ? new RegExp(`<step\\s+id="${sid}"`, 'g')
          : new RegExp(`^###\\s+STEP\\s+${sid}\\b`, 'gm');
        return (markdown.match(re) ?? []).length !== 1;
      });
      if (duplicateIds.length === 0) {
        score += 6;
      } else {
        findings.push(`Convergent end step duplicated or missing: ${duplicateIds.join(', ')}`);
      }
    }

    criteria.push({
      key: 'branchingAccuracy',
      score,
      maxScore: 20,
      passed: score === 20,
      findings,
    });
  }

  // 4. Loop & Break Discipline (20 pts)
  {
    const findings: string[] = [];
    const loopNodes = graph.nodes.filter((n) => n.type === 'loop');
    let score = 0;

    if (loopNodes.length === 0) {
      score = 20;
    } else {
      const missingCaps: string[] = [];
      const missingReminders: string[] = [];
      const missingSubstepDetails: string[] = [];

      for (const node of loopNodes) {
        if (node.type !== 'loop') continue;
        const sid = stepIdMap[node.id];
        if (!sid) continue;
        const block = extractLoopBlock(markdown, sid, isXml);
        const maxIter = node.data.maxIterations;

        const hasCap = isXml
          ? block.includes(`max_iterations="${maxIter}"`) &&
            /<break_condition>/.test(block) &&
            /<on_max_iterations>/.test(block)
          : (isVi ? block.includes(`Tối đa ${maxIter}`) : block.includes(`Max ${maxIter}`)) &&
            (isVi ? /Điều kiện ngắt lặp/i.test(block) : /Break condition/i.test(block)) &&
            (isVi
              ? /Khi chạm giới hạn tối đa/i.test(block)
              : /When max iterations reached/i.test(block));
        if (!hasCap) missingCaps.push(sid);

        const hasReminder = isVi
          ? /NHẮC NHỞ VÒNG LẶP/i.test(block) && /Vòng lặp k\//.test(block)
          : /LOOP REMINDER/i.test(block) && /Iteration k\//.test(block);
        if (!hasReminder) missingReminders.push(sid);

        for (const sub of node.data.steps) {
          const subSid = stepIdMap[sub.id];
          if (!subSid) continue;
          const subBlock = extractStepBlock(markdown, subSid, isXml);
          if (sub.type === 'ask_input') {
            if (sub.example?.trim() && !subBlock.includes(sub.example.trim())) {
              missingSubstepDetails.push(`${subSid}:example`);
            }
            if (
              sub.missingInputStrategy?.trim() &&
              !subBlock.includes(sub.missingInputStrategy.trim())
            ) {
              missingSubstepDetails.push(`${subSid}:missingInputStrategy`);
            }
          } else {
            if (sub.qualityCriteria?.trim() && !subBlock.includes(sub.qualityCriteria.trim())) {
              missingSubstepDetails.push(`${subSid}:qualityCriteria`);
            }
            if (sub.expectedOutput?.trim() && !subBlock.includes(sub.expectedOutput.trim())) {
              missingSubstepDetails.push(`${subSid}:expectedOutput`);
            }
          }
        }
      }

      if (missingCaps.length === 0) {
        score += 6;
      } else {
        findings.push(`Loops missing max/break/fallback: ${missingCaps.join(', ')}`);
      }

      const rulesBlock = extractOperatingRulesBlock(markdown, isXml);
      const hasGlobalLoopRule = isVi
        ? /\[Vòng lặp k\/N\]/i.test(rulesBlock) && /dừng lặp/i.test(rulesBlock)
        : /\[Iteration k\/N\]/i.test(rulesBlock) && /stop loop/i.test(rulesBlock);
      if (hasGlobalLoopRule) {
        score += 6;
      } else {
        findings.push('Operating rules missing loop counter or stop keyword rule');
      }

      if (missingReminders.length === 0) {
        score += 4;
      } else {
        findings.push(`Loops missing inline counter reminder: ${missingReminders.join(', ')}`);
      }

      if (missingSubstepDetails.length === 0) {
        score += 4;
      } else {
        findings.push(`Loop sub-step details dropped: ${missingSubstepDetails.join(', ')}`);
      }
    }

    criteria.push({
      key: 'loopDiscipline',
      score,
      maxScore: 20,
      passed: score === 20,
      findings,
    });
  }

  // 5. Output & Language Compliance (20 pts)
  {
    const findings: string[] = [];
    let score = 0;

    const hasOutputSection = isXml
      ? /<output_format>[\s\S]*<\/output_format>/i.test(markdown) && /type="end"/i.test(markdown)
      : /##\s+5\.\s+(?:Tiêu chuẩn Đầu ra|Final Output Standard)/i.test(markdown) &&
        /END & FINAL OUTPUT/i.test(markdown);
    if (hasOutputSection) {
      score += 6;
    } else {
      findings.push('Missing final output section or end step');
    }

    const endChecks = graph.nodes
      .filter((n) => n.type === 'end')
      .flatMap((n) => n.data.selfCheckItems.map((i) => i.trim()).filter(Boolean));
    const missingChecks = endChecks.filter((c) => !markdown.includes(c));
    if (missingChecks.length === 0) {
      score += 6;
    } else {
      findings.push(`Self-check items missing: ${missingChecks.length}`);
    }

    const rulesBlock = extractOperatingRulesBlock(markdown, isXml);
    const hasLangLock = isVi
      ? /Khóa ngôn ngữ|chỉ trả lời bằng Tiếng Việt/i.test(rulesBlock)
      : /Language Lock|always reply in English/i.test(rulesBlock);
    const cleanPureMd = isXml ? true : !RESERVED_XML_TAG_RE.test(markdown);

    if (hasLangLock && cleanPureMd) {
      score += 8;
    } else {
      if (!hasLangLock) findings.push('Missing explicit Language Lock rule in operating rules');
      if (!cleanPureMd) findings.push('Reserved XML tags leaked into pure_markdown output');
    }

    criteria.push({
      key: 'outputLanguageCompliance',
      score,
      maxScore: 20,
      passed: score === 20,
      findings,
    });
  }

  const totalScore = criteria.reduce((sum, c) => sum + c.score, 0);
  const polishCheck = verifyPolishedMarkdown(compiled, markdown, project);

  const boundaryMetrics: StructuralBoundaryMetrics = {
    markupStyle: settings.markupStyle,
    hasSemanticBoundaries:
      isXml &&
      /<workflow>/.test(markdown) &&
      /<\/workflow>/.test(markdown) &&
      /<strict_handshake>/.test(markdown),
    escapesEmbeddedMarkdownCollision: isXml,
    machineReadableStepAttrs: isXml && /<step\s+id="S1"\s+type="/.test(markdown),
    polishGuardVerified: polishCheck.ok,
    charLength: markdown.length,
  };

  return {
    projectId: project.id,
    title: project.title,
    outputLanguage: settings.outputLanguage,
    markupStyle: settings.markupStyle,
    targetAi: settings.targetAi,
    totalScore,
    maxTotalScore: 100,
    strictHandshakeViolations,
    criteria,
    boundaryMetrics,
  };
}

function summarizeStyle(
  markupStyle: MarkupStyle,
  reports: PlaybookAuditReport[],
): StyleAggregateSummary {
  const count = reports.length;
  const scores = reports.map((r) => r.totalScore);
  const averageScore = count > 0 ? scores.reduce((a, b) => a + b, 0) / count : 0;
  const minScore = count > 0 ? Math.min(...scores) : 0;
  const maxScore = count > 0 ? Math.max(...scores) : 0;
  const strictHandshakeViolations = reports.reduce(
    (sum, r) => sum + r.strictHandshakeViolations,
    0,
  );
  const averageChars =
    count > 0
      ? Math.round(reports.reduce((s, r) => s + r.boundaryMetrics.charLength, 0) / count)
      : 0;
  const boundaryProtectionRate =
    count > 0
      ? Math.round(
          (reports.filter((r) => r.boundaryMetrics.hasSemanticBoundaries).length / count) * 100,
        )
      : 0;
  const polishGuardPassRate =
    count > 0
      ? Math.round(
          (reports.filter((r) => r.boundaryMetrics.polishGuardVerified).length / count) * 100,
        )
      : 0;

  const keys: PlaybookAuditCriterion['key'][] = [
    'strictHandshake',
    'approvalGate',
    'branchingAccuracy',
    'loopDiscipline',
    'outputLanguageCompliance',
  ];
  const criterionAverages = {} as Record<PlaybookAuditCriterion['key'], number>;
  for (const key of keys) {
    const sum = reports.reduce(
      (acc, r) => acc + (r.criteria.find((c) => c.key === key)?.score ?? 0),
      0,
    );
    criterionAverages[key] = count > 0 ? Math.round((sum / count) * 10) / 10 : 0;
  }

  return {
    markupStyle,
    scenarioCount: count,
    averageScore: Math.round(averageScore * 10) / 10,
    minScore,
    maxScore,
    strictHandshakeViolations,
    averageChars,
    boundaryProtectionRate,
    polishGuardPassRate,
    criterionAverages,
  };
}

export function runStaticABBenchmark(): ABComparisonReport {
  const languages: OutputLanguage[] = ['vi', 'en'];
  const styles: MarkupStyle[] = ['hybrid_xml', 'pure_markdown'];
  const coreReports: PlaybookAuditReport[] = [];
  let profileGuardPassCount = 0;
  let profileGuardTotalCount = 0;

  for (const lang of languages) {
    const templates = getStarterTemplates(lang);
    for (const tpl of templates) {
      for (const style of styles) {
        const variant: SkillProject = {
          ...tpl,
          settings: createDefaultSettings({
            ...tpl.settings,
            outputLanguage: lang,
            markupStyle: style,
          }),
        };
        const compiled = compileSkill(variant);
        coreReports.push(auditCompiledPlaybook(variant, compiled));

        // Check Polish Guard compatibility across all 4 Target AI profiles
        for (const profile of TARGET_AI_PROFILES) {
          const pVariant: SkillProject = {
            ...variant,
            settings: { ...variant.settings, targetAi: profile },
          };
          const pCompiled = compileSkill(pVariant);
          const check = verifyPolishedMarkdown(pCompiled, pCompiled.markdown, pVariant);
          profileGuardTotalCount++;
          if (check.ok) profileGuardPassCount++;
        }
      }
    }
  }

  const hybridReports = coreReports.filter((r) => r.markupStyle === 'hybrid_xml');
  const pureReports = coreReports.filter((r) => r.markupStyle === 'pure_markdown');
  const hybridXml = summarizeStyle('hybrid_xml', hybridReports);
  const pureMarkdown = summarizeStyle('pure_markdown', pureReports);

  const charOverheadPercent =
    pureMarkdown.averageChars > 0
      ? Math.round(
          ((hybridXml.averageChars - pureMarkdown.averageChars) / pureMarkdown.averageChars) * 1000,
        ) / 10
      : 0;

  const recommendedDefault: MarkupStyle =
    hybridXml.averageScore >= pureMarkdown.averageScore &&
    hybridXml.boundaryProtectionRate > pureMarkdown.boundaryProtectionRate
      ? 'hybrid_xml'
      : pureMarkdown.averageScore > hybridXml.averageScore
        ? 'pure_markdown'
        : 'hybrid_xml';

  return {
    totalCoreScenarios: coreReports.length,
    totalProfileChecks: profileGuardTotalCount,
    hybridXml,
    pureMarkdown,
    profileGuardPassCount,
    profileGuardTotalCount,
    recommendedDefault,
    charOverheadPercent,
    reports: coreReports,
  };
}
