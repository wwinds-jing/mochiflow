import type { SkillProject } from '../schema/project.schema.js';
import type { CompileResult } from './compileSkill.js';

export interface PolishVerificationResult {
  ok: boolean;
  missingStepIds: string[];
  missingLoopLimits: string[];
  missingHandshake: boolean;
  reasons: string[];
}

export function verifyPolishedMarkdown(
  original: CompileResult,
  polishedMarkdown: string,
  project: SkillProject,
): PolishVerificationResult {
  const missingStepIds: string[] = [];
  const missingLoopLimits: string[] = [];
  const reasons: string[] = [];

  for (const [nodeId, stepId] of Object.entries(original.stepIdMap)) {
    if (stepId === 'START') continue;
    // Match step ID token with word/attribute boundary so S1 matches id="S1" or STEP S1 but not just S10
    const escaped = stepId.replace(/\./g, '\\.');
    const pattern = new RegExp(`(?<![A-Za-z0-9.])${escaped}(?![A-Za-z0-9.])`);
    if (!pattern.test(polishedMarkdown)) {
      missingStepIds.push(`${stepId} (${nodeId})`);
    }
  }

  if (missingStepIds.length > 0) {
    reasons.push(`Missing step IDs after polish: ${missingStepIds.join(', ')}`);
  }

  const loopOpeningTags =
    project.settings.markupStyle === 'hybrid_xml'
      ? (polishedMarkdown.match(/<loop\b[^>]*>/gi) ?? [])
      : [];
  const lines = polishedMarkdown.split(/\r?\n/);

  for (const node of project.graph.nodes) {
    if (node.type === 'loop') {
      const sid = original.stepIdMap[node.id] ?? node.id;
      const escapedSid = sid.replace(/\./g, '\\.');
      const limitStr = String(node.data.maxIterations);

      let validLimit = false;
      if (project.settings.markupStyle === 'hybrid_xml') {
        const idPattern = new RegExp(`\\bid\\s*=\\s*"${escapedSid}"`, 'i');
        const maxPattern = new RegExp(`\\bmax_iterations\\s*=\\s*"${limitStr}"`, 'i');
        const matchingTag = loopOpeningTags.find((tag) => idPattern.test(tag));
        validLimit = matchingTag !== undefined && maxPattern.test(matchingTag);
      } else {
        const headingPattern = new RegExp(`\\bSTEP\\s+${escapedSid}\\b`, 'i');
        const limitPattern = new RegExp(
          `(?:max|tối đa|giới hạn|iterations?|lần lặp)[^\\n]{0,20}\\b${limitStr}\\b`,
          'i',
        );
        validLimit = lines.some((line) => headingPattern.test(line) && limitPattern.test(line));
      }

      if (!validLimit) {
        missingLoopLimits.push(`${sid} (max=${limitStr})`);
      }
    }
  }

  if (missingLoopLimits.length > 0) {
    reasons.push(`Missing loop max iteration limits after polish: ${missingLoopLimits.join(', ')}`);
  }

  let missingHandshake = false;
  if (project.settings.strictHandshake) {
    const hasHandshake =
      /<strict_handshake>/i.test(polishedMarkdown) ||
      /strict handshake/i.test(polishedMarkdown) ||
      /nghi thức mở đầu/i.test(polishedMarkdown);
    if (!hasHandshake) {
      missingHandshake = true;
      reasons.push('Missing Strict Handshake section after polish.');
    }
  }

  return {
    ok: missingStepIds.length === 0 && missingLoopLimits.length === 0 && !missingHandshake,
    missingStepIds,
    missingLoopLimits,
    missingHandshake,
    reasons,
  };
}
