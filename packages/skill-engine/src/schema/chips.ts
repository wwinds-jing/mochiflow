import type { SkillGraph, SkillNode } from './graph.schema.js';

export interface InputChip {
  label: string;
  token: string;
  sourceNodeId: string;
  sourceSubStepId?: string;
  sourceNodeTitle: string;
}

function collectAncestorIds(graph: SkillGraph, targetNodeId: string): SkillNode[] {
  const nodeMap = new Map<string, SkillNode>();
  for (const node of graph.nodes) {
    nodeMap.set(node.id, node);
  }

  const incoming = new Map<string, string[]>();
  for (const edge of graph.edges) {
    const list = incoming.get(edge.target) ?? [];
    list.push(edge.source);
    incoming.set(edge.target, list);
  }

  const visited = new Set<string>();
  const ancestors: SkillNode[] = [];
  const queue: string[] = [...(incoming.get(targetNodeId) ?? [])];

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId || visited.has(currentId) || currentId === targetNodeId) {
      continue;
    }
    visited.add(currentId);
    const node = nodeMap.get(currentId);
    if (node) {
      ancestors.push(node);
    }
    for (const parentId of incoming.get(currentId) ?? []) {
      if (!visited.has(parentId)) {
        queue.push(parentId);
      }
    }
  }

  // Reverse so start / earlier steps generally appear before closer ancestors
  return ancestors.reverse();
}

export function getAvailableInputChips(
  graph: SkillGraph,
  targetNodeId: string,
  targetSubStepId?: string,
): InputChip[] {
  const seen = new Set<string>();
  const chips: InputChip[] = [];

  const pushChip = (
    rawLabel: string,
    sourceNodeId: string,
    sourceNodeTitle: string,
    sourceSubStepId?: string,
  ) => {
    const label = rawLabel.trim();
    if (!label) return;
    const key = label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    const chip: InputChip = {
      label,
      token: `[${label}]`,
      sourceNodeId,
      sourceNodeTitle,
    };
    if (sourceSubStepId) {
      chip.sourceSubStepId = sourceSubStepId;
    }
    chips.push(chip);
  };

  const ancestors = collectAncestorIds(graph, targetNodeId);

  for (const node of ancestors) {
    if (node.type === 'start') {
      for (const inputLabel of node.data.initialInputs) {
        pushChip(inputLabel, node.id, node.title);
      }
    } else if (node.type === 'ask_input') {
      for (const field of node.data.inputFields) {
        pushChip(field.label, node.id, node.title);
      }
    } else if (node.type === 'loop') {
      for (const step of node.data.steps) {
        if (step.type === 'ask_input') {
          for (const field of step.inputFields) {
            pushChip(field.label, node.id, step.title || node.title, step.id);
          }
        }
      }
    }
  }

  if (targetSubStepId) {
    const targetNode = graph.nodes.find((n) => n.id === targetNodeId);
    if (targetNode?.type === 'loop') {
      for (const step of targetNode.data.steps) {
        if (step.id === targetSubStepId) {
          break;
        }
        if (step.type === 'ask_input') {
          for (const field of step.inputFields) {
            pushChip(field.label, targetNode.id, step.title || targetNode.title, step.id);
          }
        }
      }
    }
  }

  return chips;
}
