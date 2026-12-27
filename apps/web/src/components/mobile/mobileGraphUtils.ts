import type { SkillGraph, SkillNode } from '@mochiflow/skill-engine';

export interface MobileCardItem {
  node: SkillNode;
  stepCode: string;
  incomingBranchLabel?: string;
  parentConditionId?: string;
  branchTargets: Array<{
    branchId: string;
    label: string;
    conditionText: string;
    isDefault: boolean;
    targetNodeId?: string;
    targetStepCode?: string;
  }>;
  nextNodeId?: string;
}

/**
 * Deterministically orders SkillGraph nodes for Mobile Vertical Step-Cards,
 * preserving every node (0 dropped) and annotating Condition branches cleanly.
 */
export function buildMobileCardOrder(graph: SkillGraph): MobileCardItem[] {
  const nodeMap = new Map<string, SkillNode>();
  for (const node of graph.nodes) nodeMap.set(node.id, node);

  const outgoing = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  for (const node of graph.nodes) {
    outgoing.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  for (const node of graph.nodes) {
    const nodeEdges = graph.edges.filter((e) => e.source === node.id && nodeMap.has(e.target));
    if (node.type === 'condition') {
      const orderedTargets: string[] = [];
      for (const b of node.data.branches) {
        for (const e of nodeEdges.filter((edge) => edge.sourceHandle === b.id)) {
          orderedTargets.push(e.target);
        }
      }
      outgoing.set(node.id, orderedTargets);
    } else {
      const sorted = [...nodeEdges].sort((a, b) => {
        const na = nodeMap.get(a.target);
        const nb = nodeMap.get(b.target);
        const dz = (na?.position.z ?? 0) - (nb?.position.z ?? 0);
        if (dz !== 0) return dz;
        return (na?.position.x ?? 0) - (nb?.position.x ?? 0);
      });
      outgoing.set(
        node.id,
        sorted.map((e) => e.target),
      );
    }
  }

  const seenIn = new Set<string>();
  for (const e of graph.edges) {
    if (!nodeMap.has(e.source) || !nodeMap.has(e.target) || e.source === e.target) continue;
    const key = `${e.source}::${e.target}`;
    if (seenIn.has(key)) continue;
    seenIn.add(key);
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
  }

  const dfsRank = new Map<string, number>();
  let rank = 0;
  const startNode = graph.nodes.find((n) => n.type === 'start');
  const walkDfs = (id: string) => {
    if (dfsRank.has(id)) return;
    dfsRank.set(id, rank++);
    for (const next of outgoing.get(id) ?? []) walkDfs(next);
  };
  if (startNode) walkDfs(startNode.id);
  for (const n of [...graph.nodes].sort((a, b) => a.position.x - b.position.x)) {
    walkDfs(n.id);
  }

  const ready: string[] = [];
  for (const node of graph.nodes) {
    if ((inDegree.get(node.id) ?? 0) === 0) ready.push(node.id);
  }

  const remaining = new Map(inDegree);
  const visitedOut = new Set<string>();
  const placed = new Set<string>();
  const ordered: SkillNode[] = [];

  while (ready.length > 0) {
    ready.sort((a, b) => (dfsRank.get(a) ?? Infinity) - (dfsRank.get(b) ?? Infinity));
    const currentId = ready.shift();
    if (!currentId || placed.has(currentId)) continue;
    placed.add(currentId);
    const node = nodeMap.get(currentId);
    if (node) ordered.push(node);

    for (const nextId of outgoing.get(currentId) ?? []) {
      const key = `${currentId}::${nextId}`;
      if (visitedOut.has(key)) continue;
      visitedOut.add(key);
      const deg = (remaining.get(nextId) ?? 1) - 1;
      remaining.set(nextId, deg);
      if (deg === 0 && !placed.has(nextId)) ready.push(nextId);
    }
  }

  for (const n of graph.nodes) {
    if (!placed.has(n.id)) ordered.push(n);
  }

  const stepCodeMap = new Map<string, string>();
  let stepCounter = 1;
  for (const n of ordered) {
    if (n.type === 'start') {
      stepCodeMap.set(n.id, 'START');
    } else {
      stepCodeMap.set(n.id, `S${stepCounter++}`);
    }
  }

  // Incoming branch labels for visual badge clarity
  const branchOrigin = new Map<string, { label: string; conditionId: string }>();
  for (const n of ordered) {
    if (n.type !== 'condition') continue;
    for (const b of n.data.branches) {
      const e = graph.edges.find((edge) => edge.source === n.id && edge.sourceHandle === b.id);
      if (e && !branchOrigin.has(e.target)) {
        branchOrigin.set(e.target, { label: b.label, conditionId: n.id });
      }
    }
  }

  return ordered.map((node) => {
    const origin = branchOrigin.get(node.id);
    const branchTargets =
      node.type === 'condition'
        ? node.data.branches.map((b) => {
            const e = graph.edges.find(
              (edge) => edge.source === node.id && edge.sourceHandle === b.id,
            );
            return {
              branchId: b.id,
              label: b.label,
              conditionText: b.conditionText,
              isDefault: b.isDefault,
              targetNodeId: e?.target,
              targetStepCode: e?.target ? stepCodeMap.get(e.target) : undefined,
            };
          })
        : [];
    const nextEdge =
      node.type !== 'condition' && node.type !== 'end'
        ? graph.edges.find((e) => e.source === node.id)
        : undefined;

    return {
      node,
      stepCode: stepCodeMap.get(node.id) ?? '•',
      incomingBranchLabel: origin?.label,
      parentConditionId: origin?.conditionId,
      branchTargets,
      nextNodeId: nextEdge?.target,
    };
  });
}
