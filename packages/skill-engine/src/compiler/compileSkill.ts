import type { SkillGraph, SkillNode, StartNode, EndNode } from '../schema/graph.schema.js';
import type { SkillProject } from '../schema/project.schema.js';
import type { SkillSettings } from '../schema/settings.schema.js';
import { validateSkillGraph, type ValidationResult } from '../validator/validateGraph.js';
import { getCompilerStrings, type CompilerStrings } from './i18nStrings.js';

export interface CompileStats {
  totalNodes: number;
  totalSteps: number;
  totalSubSteps: number;
  conditionCount: number;
  loopCount: number;
  maxLoopDepth: number;
}

export interface CompileResult {
  markdown: string;
  selfPolishPrompt: string;
  filename: string;
  stats: CompileStats;
  stepIdMap: Record<string, string>;
  validation: ValidationResult;
}

const RESERVED_TAG_PATTERN =
  /<(\/?(?:role_and_context|strict_handshake|operating_rules|workflow|step|condition|branch|loop|break_condition|on_max_iterations|output_format)\b[^>]*)>/gi;

export function escapeSemanticTags(text: string): string {
  return text.replace(RESERVED_TAG_PATTERN, '&lt;$1&gt;');
}

function escapeXmlAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function slugifyFilename(title: string, version: string): string {
  const normalized = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = normalized || 'mochiflow-skill';
  const ver = version
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, '');
  return `${base}-v${ver || '1.0'}.md`;
}

function resolveOrderedNodes(graph: SkillGraph): SkillNode[] {
  const nodeMap = new Map<string, SkillNode>();
  for (const node of graph.nodes) {
    nodeMap.set(node.id, node);
  }

  const outgoing = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  for (const node of graph.nodes) {
    outgoing.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  // Group outgoing edges preserving condition branch order
  for (const node of graph.nodes) {
    const nodeEdges = graph.edges.filter((e) => e.source === node.id && nodeMap.has(e.target));
    if (node.type === 'condition') {
      const orderedTargets: string[] = [];
      for (const branch of node.data.branches) {
        const branchEdges = nodeEdges.filter((e) => e.sourceHandle === branch.id);
        for (const edge of branchEdges) {
          orderedTargets.push(edge.target);
        }
      }
      // Include any extra edges whose handle didn't match a declared branch
      for (const edge of nodeEdges) {
        if (!node.data.branches.some((b) => b.id === edge.sourceHandle)) {
          orderedTargets.push(edge.target);
        }
      }
      outgoing.set(node.id, orderedTargets);
    } else {
      const sorted = [...nodeEdges].sort((a, b) => {
        const na = nodeMap.get(a.target);
        const nb = nodeMap.get(b.target);
        const dz = (na?.position.z ?? 0) - (nb?.position.z ?? 0);
        if (dz !== 0) return dz;
        const dx = (na?.position.x ?? 0) - (nb?.position.x ?? 0);
        if (dx !== 0) return dx;
        return a.target.localeCompare(b.target);
      });
      outgoing.set(
        node.id,
        sorted.map((e) => e.target),
      );
    }
  }

  const seenInPairs = new Set<string>();
  for (const edge of graph.edges) {
    if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target) || edge.source === edge.target) {
      continue;
    }
    const pairKey = `${edge.source}::${edge.target}`;
    if (seenInPairs.has(pairKey)) continue;
    seenInPairs.add(pairKey);
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
  }

  // DFS discovery order for deterministic tie-breaking so branches group together
  const dfsRank = new Map<string, number>();
  let rankCounter = 0;
  const startNode = graph.nodes.find((n) => n.type === 'start');
  const markDfs = (id: string) => {
    if (dfsRank.has(id)) return;
    dfsRank.set(id, rankCounter++);
    for (const nextId of outgoing.get(id) ?? []) {
      markDfs(nextId);
    }
  };
  if (startNode) markDfs(startNode.id);
  for (const node of [...graph.nodes].sort((a, b) => {
    const dx = a.position.x - b.position.x;
    if (dx !== 0) return dx;
    const dz = a.position.z - b.position.z;
    if (dz !== 0) return dz;
    return a.id.localeCompare(b.id);
  })) {
    markDfs(node.id);
  }

  // Kahn's topological sort with DFS-rank tie-breaking
  const ready: string[] = [];
  for (const node of graph.nodes) {
    if ((inDegree.get(node.id) ?? 0) === 0) {
      ready.push(node.id);
    }
  }

  const remainingIn = new Map<string, number>(inDegree);
  const visitedOutPairs = new Set<string>();
  const ordered: SkillNode[] = [];
  const placed = new Set<string>();

  while (ready.length > 0) {
    ready.sort((a, b) => (dfsRank.get(a) ?? Infinity) - (dfsRank.get(b) ?? Infinity));
    const currentId = ready.shift();
    if (!currentId || placed.has(currentId)) continue;
    placed.add(currentId);
    const node = nodeMap.get(currentId);
    if (node) ordered.push(node);

    for (const nextId of outgoing.get(currentId) ?? []) {
      const pairKey = `${currentId}::${nextId}`;
      if (visitedOutPairs.has(pairKey)) continue;
      visitedOutPairs.add(pairKey);
      const nextDeg = (remainingIn.get(nextId) ?? 1) - 1;
      remainingIn.set(nextId, nextDeg);
      if (nextDeg === 0 && !placed.has(nextId)) {
        ready.push(nextId);
      }
    }
  }

  // Append any remaining nodes (e.g., if a draft graph contains a cycle)
  const leftovers = graph.nodes
    .filter((n) => !placed.has(n.id))
    .sort((a, b) => (dfsRank.get(a.id) ?? Infinity) - (dfsRank.get(b.id) ?? Infinity));
  ordered.push(...leftovers);

  return ordered;
}

function getEffectiveApproval(
  settings: SkillSettings,
  nodeRequireApproval: boolean | undefined,
): boolean {
  if (settings.approvalMode === 'every_step') return true;
  if (settings.approvalMode === 'none') return false;
  return Boolean(nodeRequireApproval);
}

function getFirstTargetId(graph: SkillGraph, nodeId: string, handle?: string): string | undefined {
  const edge = graph.edges.find(
    (e) => e.source === nodeId && (handle === undefined ? true : e.sourceHandle === handle),
  );
  return edge?.target;
}

function formatBullets(items: string[], escapeFn: (s: string) => string): string[] {
  return items.filter((item) => item.trim().length > 0).map((item) => `- ${escapeFn(item.trim())}`);
}

function resolveOutputFormatText(
  settings: SkillSettings,
  endNode: EndNode | undefined,
  s: CompilerStrings,
): string {
  const format = endNode?.data.outputFormatOverride ?? settings.outputFormat;
  if (format === 'custom' && settings.customOutputFormat?.trim()) {
    return settings.customOutputFormat.trim();
  }
  return s.outputFormatLabels[format];
}

export function buildSelfPolishPrompt(compiledMarkdown: string, settings: SkillSettings): string {
  const s = getCompilerStrings(settings.outputLanguage);
  const rules = s.selfPolishRules(settings.markupStyle);
  return [
    s.selfPolishIntro(settings.markupStyle),
    '',
    ...rules.map((rule, idx) => `${idx + 1}. ${rule}`),
    '',
    s.selfPolishHeader,
    '```markdown',
    compiledMarkdown,
    '```',
  ].join('\n');
}

export function compileSkill(project: SkillProject): CompileResult {
  const { graph, settings } = project;
  const s = getCompilerStrings(settings.outputLanguage);
  const validation = validateSkillGraph(graph);
  const isXml = settings.markupStyle === 'hybrid_xml';
  const safeText = isXml ? escapeSemanticTags : (t: string) => t;

  const orderedNodes = resolveOrderedNodes(graph);
  const startNode = orderedNodes.find((n): n is StartNode => n.type === 'start');
  const endNodes = orderedNodes.filter((n): n is EndNode => n.type === 'end');
  const primaryEnd = endNodes[0];

  // Assign deterministic step IDs to all non-start nodes & loop sub-steps
  const stepIdMap: Record<string, string> = {};
  let stepCounter = 1;
  let totalSubSteps = 0;
  let conditionCount = 0;
  let loopCount = 0;

  for (const node of orderedNodes) {
    if (node.type === 'start') {
      stepIdMap[node.id] = 'START';
      continue;
    }
    const sid = `S${stepCounter++}`;
    stepIdMap[node.id] = sid;
    if (node.type === 'condition') conditionCount++;
    if (node.type === 'loop') {
      loopCount++;
      node.data.steps.forEach((subStep, idx) => {
        stepIdMap[subStep.id] = `${sid}.${idx + 1}`;
        totalSubSteps++;
      });
    }
  }

  const totalSteps = stepCounter - 1;

  // Identify exclusive branch nodes (multi-hop reachability per condition) for branch isolation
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
  const branchTargetIds = new Set<string>();
  for (const node of orderedNodes) {
    if (node.type !== 'condition') continue;
    const targets = [
      ...new Set(graph.edges.filter((e) => e.source === node.id).map((e) => e.target)),
    ];
    if (targets.length < 2) continue;
    const reachableByBranch = targets.map((t) => collectReachable(t));
    for (let i = 0; i < targets.length; i++) {
      const own = reachableByBranch[i];
      if (!own) continue;
      for (const candidateId of own) {
        const candidateNode = nodeMap.get(candidateId);
        if (!candidateNode || candidateNode.type === 'end') continue;
        const sharedWithSibling = reachableByBranch.some(
          (other, j) => j !== i && other.has(candidateId),
        );
        if (!sharedWithSibling) {
          branchTargetIds.add(candidateId);
        }
      }
    }
  }

  const lines: string[] = [];
  const skillTitle = startNode?.data.skillName.trim() || project.title;

  // Title & Metadata Header
  lines.push(`# ${skillTitle} — ${s.playbookSubtitle}`);
  if (settings.includeMetadataHeader) {
    const modelHint =
      settings.recommendedModelHint?.trim() || s.defaultModelHints[settings.targetAi];
    const metaParts = [
      `${s.metaVersion}: ${settings.version}`,
      settings.author?.trim() ? `${s.metaAuthor}: ${settings.author.trim()}` : null,
      `${s.metaLanguage}: ${s.metaLanguageValue}`,
      `${s.metaMarkup}: ${isXml ? s.metaMarkupHybrid : s.metaMarkupPure}`,
      `${s.metaTargetAi}: ${settings.targetAi}`,
    ].filter((part): part is string => part !== null);

    lines.push(`> ${metaParts.join(' | ')}`);
    lines.push(`> ${s.metaRecommendedModel}: ${modelHint}`);
  }
  lines.push('');

  // Quick Start Activation Guide
  if (settings.includeQuickStartGuide) {
    lines.push(`## ${s.quickStartHeading}`);
    lines.push(s.quickStartBody);
    lines.push('');
    lines.push('---');
    lines.push('');
  }

  const profileTip =
    !isXml && settings.targetAi === 'claude'
      ? settings.outputLanguage === 'en'
        ? 'Strictly honor each `### STEP` heading boundary without merging adjacent steps.'
        : 'Tuân thủ nghiêm ranh giới từng mục `### STEP`; không gộp nội dung giữa hai bước.'
      : s.targetProfileTips[settings.targetAi];

  // Layer 1: Role & Context
  const roleLines: string[] = [
    `- **${s.labelPersona}**: ${safeText(startNode?.data.persona.trim() || project.title)}`,
    `- **${s.labelContext}**: ${safeText(startNode?.data.context.trim() || project.description || skillTitle)}`,
    `- **${s.labelTone}**: ${s.toneLabels[settings.tone]}`,
    `- **${s.labelProfileTip}**: ${safeText(profileTip)}`,
  ];
  if (startNode?.data.greeting?.trim()) {
    roleLines.push(`- **${s.labelGreetingHint}**: ${safeText(startNode.data.greeting.trim())}`);
  }
  if (startNode && startNode.data.initialInputs.length > 0) {
    roleLines.push(
      `- **${s.labelInitialInputs}**: ${startNode.data.initialInputs.map((i) => safeText(i)).join(', ')}`,
    );
  }

  if (isXml) {
    lines.push('<role_and_context>');
    lines.push(...roleLines);
    lines.push('</role_and_context>');
  } else {
    lines.push(`## ${s.sectionRoleHeading}`);
    lines.push(...roleLines);
  }
  lines.push('');

  // Layer 2: Strict Handshake
  if (settings.strictHandshake) {
    const handshakeItems = s.handshakeItems(totalSteps);
    if (isXml) {
      lines.push('<strict_handshake>');
      lines.push(s.handshakeIntro);
      handshakeItems.forEach((item, idx) => lines.push(`${idx + 1}. ${item}`));
      lines.push(s.handshakeForbid);
      lines.push(`**${s.handshakeStopLine}**`);
      lines.push('</strict_handshake>');
    } else {
      lines.push(`## ${s.sectionHandshakeHeading}`);
      lines.push(s.handshakeIntro);
      handshakeItems.forEach((item, idx) => lines.push(`${idx + 1}. ${item}`));
      lines.push('');
      lines.push(`**${s.handshakeForbid}**`);
      lines.push(`**${s.handshakeStopLine}**`);
    }
    lines.push('');
  }

  // Layer 3: Operating Rules & Guardrails
  const approvalRule =
    settings.approvalMode === 'every_step'
      ? s.approvalEveryStep
      : settings.approvalMode === 'marked_only'
        ? s.approvalMarkedOnly
        : s.approvalNone;

  const loopSafetyClean = isXml
    ? s.loopSafetyRule
    : s.loopSafetyRule.replace(/`?<break_condition>`?/g, 'break condition');

  const rulesList = [approvalRule, loopSafetyClean, s.exceptionRule, s.languageLockRule];

  if (isXml) {
    lines.push('<operating_rules>');
    for (const rule of rulesList) {
      lines.push(`- ${rule}`);
    }
    lines.push('</operating_rules>');
  } else {
    lines.push(`## ${s.sectionRulesHeading}`);
    for (const rule of rulesList) {
      lines.push(`- ${rule}`);
    }
  }
  lines.push('');

  // Layer 4: Workflow Steps
  if (isXml) {
    lines.push('<workflow>');
  } else {
    lines.push(`## ${s.sectionWorkflowHeading}`);
  }

  for (const node of orderedNodes) {
    if (node.type === 'start') continue;
    const sid = stepIdMap[node.id] ?? node.id;
    const nextNodeId =
      node.type === 'condition' || node.type === 'end'
        ? undefined
        : getFirstTargetId(graph, node.id);
    const nextStepId = nextNodeId ? stepIdMap[nextNodeId] : undefined;
    const isBranchTarget = branchTargetIds.has(node.id) && node.type !== 'end';

    if (node.type === 'ask_input') {
      const body: string[] = [`- **${s.labelQuestion}**: ${safeText(node.data.question.trim())}`];
      if (node.data.inputFields.length > 0) {
        const fieldsText = node.data.inputFields
          .map((f) => `${safeText(f.label)}${f.required ? '*' : ''}`)
          .join(', ');
        body.push(`- **${s.labelInputsToCollect}**: ${fieldsText}`);
      }
      if (node.data.example?.trim()) {
        body.push(`- **${s.labelExample}**: ${safeText(node.data.example.trim())}`);
      }
      if (node.data.missingInputStrategy?.trim()) {
        body.push(
          `- **${s.labelMissingInput}**: ${safeText(node.data.missingInputStrategy.trim())}`,
        );
      }
      body.push(`- **${s.inlineWaitForInput}**`);
      if (nextStepId) {
        body.push(
          `- ${isBranchTarget ? s.labelBranchIsolation(nextStepId) : s.labelNextStep(nextStepId)}`,
        );
      }

      if (isXml) {
        const nextAttr = nextStepId ? ` next="${nextStepId}"` : '';
        lines.push(
          `  <step id="${sid}" type="ask_input" title="${escapeXmlAttr(node.title)}"${nextAttr}>`,
        );
        for (const line of body) lines.push(`    ${line}`);
        lines.push('  </step>');
      } else {
        lines.push(`### STEP ${sid} [${s.stepTypeAskInput}]: ${node.title}`);
        lines.push(...body);
      }
      lines.push('');
    } else if (node.type === 'ai_action') {
      const checkpoint = getEffectiveApproval(settings, node.data.requireApproval);
      const body: string[] = [
        `- **${s.labelInstruction}**: ${safeText(node.data.instruction.trim())}`,
      ];
      if (node.data.qualityCriteria?.trim()) {
        body.push(`- **${s.labelQualityCriteria}**: ${safeText(node.data.qualityCriteria.trim())}`);
      }
      if (node.data.expectedOutput?.trim()) {
        body.push(`- **${s.labelExpectedOutput}**: ${safeText(node.data.expectedOutput.trim())}`);
      }
      if (checkpoint) {
        body.push(`- **${s.inlineCheckpointPause}**`);
      }
      if (nextStepId) {
        body.push(
          `- ${isBranchTarget ? s.labelBranchIsolation(nextStepId) : s.labelNextStep(nextStepId)}`,
        );
      }

      if (isXml) {
        const cpAttr = checkpoint ? ' checkpoint="true"' : '';
        const nextAttr = nextStepId ? ` next="${nextStepId}"` : '';
        lines.push(
          `  <step id="${sid}" type="ai_action" title="${escapeXmlAttr(node.title)}"${cpAttr}${nextAttr}>`,
        );
        for (const line of body) lines.push(`    ${line}`);
        lines.push('  </step>');
      } else {
        const cpLabel = checkpoint ? ` - ${s.checkpointBadge}` : '';
        lines.push(`### STEP ${sid} [${s.stepTypeAiAction}${cpLabel}]: ${node.title}`);
        lines.push(...body);
      }
      lines.push('');
    } else if (node.type === 'condition') {
      if (isXml) {
        lines.push(`  <condition id="${sid}" title="${escapeXmlAttr(node.title)}">`);
        if (node.data.description.trim()) {
          lines.push(`    ${s.labelConditionDesc}: ${safeText(node.data.description.trim())}`);
        }
        for (const branch of node.data.branches) {
          const targetId = getFirstTargetId(graph, node.id, branch.id);
          const targetStep = targetId ? (stepIdMap[targetId] ?? targetId) : 'UNCONNECTED';
          const condLabel = branch.isDefault
            ? s.labelDefaultBranch
            : branch.conditionText.trim() || branch.label;
          lines.push(
            `    <branch label="${escapeXmlAttr(branch.label)}" if="${escapeXmlAttr(condLabel)}" next="${targetStep}" />`,
          );
        }
        lines.push('  </condition>');
      } else {
        lines.push(`### STEP ${sid} [${s.stepTypeCondition}]: ${node.title}`);
        if (node.data.description.trim()) {
          lines.push(`- **${s.labelConditionDesc}**: ${safeText(node.data.description.trim())}`);
        }
        for (const branch of node.data.branches) {
          const targetId = getFirstTargetId(graph, node.id, branch.id);
          const targetStep = targetId ? (stepIdMap[targetId] ?? targetId) : 'UNCONNECTED';
          const condLabel = branch.isDefault
            ? s.labelDefaultBranch
            : branch.conditionText.trim() || branch.label;
          lines.push(
            `- **${s.labelIf} [${branch.label}] (${condLabel})** -> ${s.labelGoTo} \`${targetStep}\``,
          );
        }
      }
      lines.push('');
    } else if (node.type === 'loop') {
      const maxIter = node.data.maxIterations;
      const onMaxText =
        node.data.onMaxIterationsAction?.trim() || s.defaultOnMaxIterations(maxIter);

      if (isXml) {
        const nextAttr = nextStepId ? ` next="${nextStepId}"` : '';
        lines.push(
          `  <loop id="${sid}" title="${escapeXmlAttr(node.title)}" max_iterations="${maxIter}"${nextAttr}>`,
        );
        lines.push(`    - **${s.inlineLoopReminder(maxIter)}**`);
        for (const subStep of node.data.steps) {
          const subSid = stepIdMap[subStep.id] ?? subStep.id;
          if (subStep.type === 'ask_input') {
            lines.push(
              `    <step id="${subSid}" type="ask_input" title="${escapeXmlAttr(subStep.title)}">`,
            );
            lines.push(`      - **${s.labelQuestion}**: ${safeText(subStep.question.trim())}`);
            if (subStep.inputFields.length > 0) {
              lines.push(
                `      - **${s.labelInputsToCollect}**: ${subStep.inputFields.map((f) => safeText(f.label)).join(', ')}`,
              );
            }
            if (subStep.example?.trim()) {
              lines.push(`      - **${s.labelExample}**: ${safeText(subStep.example.trim())}`);
            }
            if (subStep.missingInputStrategy?.trim()) {
              lines.push(
                `      - **${s.labelMissingInput}**: ${safeText(subStep.missingInputStrategy.trim())}`,
              );
            }
            lines.push(`      - **${s.inlineWaitForInput}**`);
            lines.push('    </step>');
          } else {
            const subCheckpoint = getEffectiveApproval(settings, subStep.requireApproval);
            const cpAttr = subCheckpoint ? ' checkpoint="true"' : '';
            lines.push(
              `    <step id="${subSid}" type="ai_action" title="${escapeXmlAttr(subStep.title)}"${cpAttr}>`,
            );
            lines.push(
              `      - **${s.labelInstruction}**: ${safeText(subStep.instruction.trim())}`,
            );
            if (subStep.qualityCriteria?.trim()) {
              lines.push(
                `      - **${s.labelQualityCriteria}**: ${safeText(subStep.qualityCriteria.trim())}`,
              );
            }
            if (subStep.expectedOutput?.trim()) {
              lines.push(
                `      - **${s.labelExpectedOutput}**: ${safeText(subStep.expectedOutput.trim())}`,
              );
            }
            if (subCheckpoint) {
              lines.push(`      - **${s.inlineCheckpointPause}**`);
            }
            lines.push('    </step>');
          }
        }
        lines.push(
          `    <break_condition>${safeText(node.data.breakCondition.trim())}${nextStepId ? ` -> ${s.labelGoTo} ${nextStepId}` : ''}</break_condition>`,
        );
        lines.push(`    <on_max_iterations>${safeText(onMaxText)}</on_max_iterations>`);
        lines.push('  </loop>');
      } else {
        lines.push(
          `### STEP ${sid} [${s.stepTypeLoop} - ${s.labelLoopHeader(maxIter)}]: ${node.title}`,
        );
        lines.push(`- **${s.inlineLoopReminder(maxIter)}**`);
        for (const subStep of node.data.steps) {
          const subSid = stepIdMap[subStep.id] ?? subStep.id;
          if (subStep.type === 'ask_input') {
            lines.push(
              `- **${subSid} [${s.stepTypeAskInput}] — ${subStep.title}**: ${subStep.question.trim()}`,
            );
            if (subStep.inputFields.length > 0) {
              lines.push(
                `  - ${s.labelInputsToCollect}: ${subStep.inputFields.map((f) => f.label).join(', ')}`,
              );
            }
            if (subStep.example?.trim()) {
              lines.push(`  - ${s.labelExample}: ${subStep.example.trim()}`);
            }
            if (subStep.missingInputStrategy?.trim()) {
              lines.push(`  - ${s.labelMissingInput}: ${subStep.missingInputStrategy.trim()}`);
            }
            lines.push(`  - **${s.inlineWaitForInput}**`);
          } else {
            const subCheckpoint = getEffectiveApproval(settings, subStep.requireApproval);
            const cpLabel = subCheckpoint ? ` - ${s.checkpointBadge}` : '';
            lines.push(
              `- **${subSid} [${s.stepTypeAiAction}${cpLabel}] — ${subStep.title}**: ${subStep.instruction.trim()}`,
            );
            if (subStep.qualityCriteria?.trim()) {
              lines.push(`  - ${s.labelQualityCriteria}: ${subStep.qualityCriteria.trim()}`);
            }
            if (subStep.expectedOutput?.trim()) {
              lines.push(`  - ${s.labelExpectedOutput}: ${subStep.expectedOutput.trim()}`);
            }
            if (subCheckpoint) {
              lines.push(`  - **${s.inlineCheckpointPause}**`);
            }
          }
        }
        lines.push(
          `- **${s.labelBreakCondition}**: ${node.data.breakCondition.trim()}${nextStepId ? ` -> ${s.labelGoTo} \`${nextStepId}\`` : ''}`,
        );
        lines.push(`- **${s.labelOnMaxIterations}**: ${onMaxText}`);
      }
      lines.push('');
    } else if (node.type === 'end') {
      const body: string[] = [
        `- **${s.labelEndInstruction}**: ${safeText(node.data.finalInstruction.trim())}`,
      ];
      if (node.data.closingMessage?.trim()) {
        body.push(`- **${s.labelClosingMessage}**: ${safeText(node.data.closingMessage.trim())}`);
      }

      if (isXml) {
        lines.push(`  <step id="${sid}" type="end" title="${escapeXmlAttr(node.title)}">`);
        for (const line of body) lines.push(`    ${line}`);
        lines.push('  </step>');
      } else {
        lines.push(`### STEP ${sid} [${s.stepTypeEnd}]: ${node.title}`);
        lines.push(...body);
      }
      lines.push('');
    }
  }

  if (isXml) {
    lines.push('</workflow>');
    lines.push('');
  }

  // Layer 5: Final Output Format & Self-Check
  const outputLines: string[] = [
    `- **${s.labelOutputFormat}**: ${safeText(resolveOutputFormatText(settings, primaryEnd, s))}`,
  ];
  const mergedChecks = endNodes.flatMap((n) => n.data.selfCheckItems);
  const uniqueChecks = [...new Set(mergedChecks.map((item) => item.trim()).filter(Boolean))];
  if (uniqueChecks.length > 0) {
    outputLines.push(`- **${s.labelSelfCheck}**:`);
    for (const check of formatBullets(uniqueChecks, safeText)) {
      outputLines.push(`  ${check}`);
    }
  }

  if (isXml) {
    lines.push('<output_format>');
    lines.push(...outputLines);
    lines.push('</output_format>');
  } else {
    lines.push(`## ${s.sectionOutputHeading}`);
    lines.push(...outputLines);
  }

  const markdown = lines.join('\n').trimEnd() + '\n';
  const selfPolishPrompt = buildSelfPolishPrompt(markdown, settings);

  return {
    markdown,
    selfPolishPrompt,
    filename: slugifyFilename(skillTitle, settings.version),
    stats: {
      totalNodes: graph.nodes.length,
      totalSteps,
      totalSubSteps,
      conditionCount,
      loopCount,
      maxLoopDepth: loopCount > 0 ? 1 : 0,
    },
    stepIdMap,
    validation,
  };
}
