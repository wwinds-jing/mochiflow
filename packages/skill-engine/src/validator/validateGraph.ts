import type { SkillGraph, SkillNode } from '../schema/graph.schema.js';

export type ValidationSeverity = 'error' | 'warning';

export type ValidationCode =
  | 'MISSING_START'
  | 'MULTIPLE_STARTS'
  | 'MISSING_END'
  | 'EDGE_INVALID_ENDPOINT'
  | 'DUPLICATE_EDGE'
  | 'START_HAS_INCOMING'
  | 'END_HAS_OUTGOING'
  | 'GRAPH_CYCLE_DETECTED'
  | 'UNREACHABLE_NODE'
  | 'DEAD_END_NODE'
  | 'EMPTY_START_ROLE'
  | 'EMPTY_ASK_QUESTION'
  | 'EMPTY_ACTION_INSTRUCTION'
  | 'CONDITION_TOO_FEW_BRANCHES'
  | 'CONDITION_TOO_MANY_BRANCHES'
  | 'CONDITION_EMPTY_BRANCH_CONDITION'
  | 'CONDITION_UNCONNECTED_BRANCH'
  | 'LOOP_EMPTY_STEPS'
  | 'LOOP_MISSING_BREAK_CONDITION'
  | 'LOOP_INVALID_MAX_ITERATIONS';

export interface BilingualText {
  vi: string;
  en: string;
}

export interface ValidationIssue {
  code: ValidationCode;
  severity: ValidationSeverity;
  message: BilingualText;
  suggestion: BilingualText;
  nodeId?: string;
  subStepId?: string;
  branchId?: string;
  edgeId?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  issues: ValidationIssue[];
}

function detectCycleNodes(nodes: SkillNode[], adjacency: Map<string, string[]>): string[] {
  // 0 = unvisited, 1 = visiting, 2 = visited
  const color = new Map<string, number>();
  const cycleNodeIds = new Set<string>();

  const dfs = (nodeId: string, stack: string[]) => {
    color.set(nodeId, 1);
    stack.push(nodeId);

    for (const nextId of adjacency.get(nodeId) ?? []) {
      const nextColor = color.get(nextId) ?? 0;
      if (nextColor === 1) {
        const idx = stack.indexOf(nextId);
        if (idx >= 0) {
          for (const id of stack.slice(idx)) {
            cycleNodeIds.add(id);
          }
        } else {
          cycleNodeIds.add(nextId);
        }
      } else if (nextColor === 0) {
        dfs(nextId, stack);
      }
    }

    stack.pop();
    color.set(nodeId, 2);
  };

  for (const node of nodes) {
    if ((color.get(node.id) ?? 0) === 0) {
      dfs(node.id, []);
    }
  }

  return [...cycleNodeIds];
}

export function validateSkillGraph(graph: SkillGraph): ValidationResult {
  const issues: ValidationIssue[] = [];
  const nodeMap = new Map<string, SkillNode>();
  for (const node of graph.nodes) {
    nodeMap.set(node.id, node);
  }

  const startNodes = graph.nodes.filter((n) => n.type === 'start');
  const endNodes = graph.nodes.filter((n) => n.type === 'end');

  // 1. Start & End existence
  if (startNodes.length === 0) {
    issues.push({
      code: 'MISSING_START',
      severity: 'error',
      message: {
        vi: 'Quy trình chưa có đảo Bắt đầu (Start).',
        en: 'Workflow is missing a Start node.',
      },
      suggestion: {
        vi: 'Thêm 1 node Start để khai báo vai trò AI và lời chào mở đầu nhé.',
        en: 'Add 1 Start node to define the AI persona and opening greeting.',
      },
    });
  } else if (startNodes.length > 1) {
    for (const extraStart of startNodes.slice(1)) {
      issues.push({
        code: 'MULTIPLE_STARTS',
        severity: 'error',
        nodeId: extraStart.id,
        message: {
          vi: `Có nhiều hơn 1 đảo Bắt đầu (Start): "${extraStart.title}".`,
          en: `Multiple Start nodes found: "${extraStart.title}".`,
        },
        suggestion: {
          vi: 'Chỉ giữ lại đúng 1 node Start duy nhất cho mỗi quy trình.',
          en: 'Keep only a single Start node per workflow.',
        },
      });
    }
  }

  if (endNodes.length === 0) {
    issues.push({
      code: 'MISSING_END',
      severity: 'error',
      message: {
        vi: 'Quy trình chưa có đảo Kết thúc (End).',
        en: 'Workflow is missing an End node.',
      },
      suggestion: {
        vi: 'Thêm ít nhất 1 node End để chốt định dạng đầu ra cuối cùng.',
        en: 'Add at least 1 End node to define the final output format.',
      },
    });
  }

  // 2. Edge integrity & adjacency maps
  const adjacency = new Map<string, string[]>();
  const reverseAdjacency = new Map<string, string[]>();
  const seenEdgeKeys = new Set<string>();
  const outgoingByHandle = new Map<string, string[]>();

  for (const edge of graph.edges) {
    const sourceNode = nodeMap.get(edge.source);
    const targetNode = nodeMap.get(edge.target);

    if (!sourceNode || !targetNode || edge.source === edge.target) {
      issues.push({
        code: 'EDGE_INVALID_ENDPOINT',
        severity: 'error',
        edgeId: edge.id,
        nodeId: sourceNode?.id ?? targetNode?.id,
        message: {
          vi:
            edge.source === edge.target
              ? 'Dây nối không được tự trỏ vào chính node đó.'
              : 'Dây nối đang trỏ vào một node không tồn tại.',
          en:
            edge.source === edge.target
              ? 'An edge cannot connect a node to itself.'
              : 'An edge references a missing node.',
        },
        suggestion: {
          vi: 'Xóa dây nối lỗi hoặc dùng đảo Loop Container nếu bạn muốn lặp lại bước.',
          en: 'Remove the invalid edge or use a Loop Container node to repeat steps.',
        },
      });
      continue;
    }

    const handle = edge.sourceHandle ?? 'out';
    const edgeKey = `${edge.source}::${handle}::${edge.target}`;
    if (seenEdgeKeys.has(edgeKey)) {
      issues.push({
        code: 'DUPLICATE_EDGE',
        severity: 'error',
        edgeId: edge.id,
        nodeId: edge.source,
        message: {
          vi: `Phát hiện dây nối trùng lặp từ "${sourceNode.title}" tới "${targetNode.title}".`,
          en: `Duplicate edge from "${sourceNode.title}" to "${targetNode.title}".`,
        },
        suggestion: {
          vi: 'Xóa bớt dây nối thừa giữa hai node này.',
          en: 'Remove the duplicate connector between these nodes.',
        },
      });
      continue;
    }
    seenEdgeKeys.add(edgeKey);

    if (targetNode.type === 'start') {
      issues.push({
        code: 'START_HAS_INCOMING',
        severity: 'error',
        edgeId: edge.id,
        nodeId: targetNode.id,
        message: {
          vi: 'Đảo Bắt đầu (Start) không thể nhận dây nối đi vào.',
          en: 'The Start node cannot have incoming edges.',
        },
        suggestion: {
          vi: 'Gỡ dây nối đi vào Start. Muốn lặp bước, hãy dùng Loop Container nhé.',
          en: 'Remove the incoming edge to Start. Use a Loop Container for repetition.',
        },
      });
    }

    if (sourceNode.type === 'end') {
      issues.push({
        code: 'END_HAS_OUTGOING',
        severity: 'error',
        edgeId: edge.id,
        nodeId: sourceNode.id,
        message: {
          vi: 'Đảo Kết thúc (End) không thể nối tiếp sang bước khác.',
          en: 'The End node cannot have outgoing edges.',
        },
        suggestion: {
          vi: 'Xóa dây nối đi ra từ node End.',
          en: 'Remove the outgoing edge from the End node.',
        },
      });
    }

    const adjList = adjacency.get(edge.source) ?? [];
    adjList.push(edge.target);
    adjacency.set(edge.source, adjList);

    const revList = reverseAdjacency.get(edge.target) ?? [];
    revList.push(edge.source);
    reverseAdjacency.set(edge.target, revList);

    const handleKey = `${edge.source}::${handle}`;
    const handleTargets = outgoingByHandle.get(handleKey) ?? [];
    handleTargets.push(edge.target);
    outgoingByHandle.set(handleKey, handleTargets);
  }

  // 3. Cycle detection (outer graph must remain a DAG; loops use Loop Container)
  const cycleNodeIds = detectCycleNodes(graph.nodes, adjacency);
  if (cycleNodeIds.length > 0) {
    issues.push({
      code: 'GRAPH_CYCLE_DETECTED',
      severity: 'error',
      nodeId: cycleNodeIds[0],
      message: {
        vi: 'Phát hiện dây nối tạo vòng ngược giữa các đảo.',
        en: 'Detected a cycle formed by connectors between nodes.',
      },
      suggestion: {
        vi: 'Hãy gom các bước cần lặp vào trong 1 đảo Loop Container (có điều kiện ngắt & giới hạn tối đa) để AI không bị lặp vô hạn.',
        en: 'Group repeating steps inside a Loop Container node (with break condition and max iterations) to prevent infinite loops.',
      },
    });
  }

  // 4. Reachability & Dead-end checks
  if (startNodes.length > 0 && endNodes.length > 0) {
    const primaryStart = startNodes[0];
    if (primaryStart) {
      const reachableFromStart = new Set<string>([primaryStart.id]);
      const fQueue: string[] = [primaryStart.id];
      while (fQueue.length > 0) {
        const curr = fQueue.shift();
        if (!curr) continue;
        for (const nextId of adjacency.get(curr) ?? []) {
          if (!reachableFromStart.has(nextId)) {
            reachableFromStart.add(nextId);
            fQueue.push(nextId);
          }
        }
      }

      for (const node of graph.nodes) {
        if (!reachableFromStart.has(node.id)) {
          issues.push({
            code: 'UNREACHABLE_NODE',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Đảo "${node.title}" chưa được nối từ điểm Bắt đầu.`,
              en: `Node "${node.title}" is not reachable from Start.`,
            },
            suggestion: {
              vi: 'Nối một bước phía trước vào đảo này hoặc xóa đảo thừa đi.',
              en: 'Connect a preceding step to this node or remove it.',
            },
          });
        }
      }

      const canReachEnd = new Set<string>();
      const rQueue: string[] = [];
      for (const endNode of endNodes) {
        canReachEnd.add(endNode.id);
        rQueue.push(endNode.id);
      }
      while (rQueue.length > 0) {
        const curr = rQueue.shift();
        if (!curr) continue;
        for (const prevId of reverseAdjacency.get(curr) ?? []) {
          if (!canReachEnd.has(prevId)) {
            canReachEnd.add(prevId);
            rQueue.push(prevId);
          }
        }
      }

      for (const node of graph.nodes) {
        if (reachableFromStart.has(node.id) && node.type !== 'end' && !canReachEnd.has(node.id)) {
          issues.push({
            code: 'DEAD_END_NODE',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Đảo "${node.title}" đang bị cụt đường, chưa dẫn về được đảo Kết thúc (End).`,
              en: `Node "${node.title}" is a dead end and cannot reach an End node.`,
            },
            suggestion: {
              vi: 'Nối tiếp đầu ra của đảo này tới bước tiếp theo hoặc tới đảo End.',
              en: 'Connect this node to the next step or to an End node.',
            },
          });
        }
      }
    }
  }

  // 5. Node-specific validation rules
  for (const node of graph.nodes) {
    switch (node.type) {
      case 'start': {
        if (node.data.persona.trim() === '') {
          issues.push({
            code: 'EMPTY_START_ROLE',
            severity: 'warning',
            nodeId: node.id,
            message: {
              vi: `Đảo Bắt đầu "${node.title}" chưa mô tả vai trò (Persona) cho AI.`,
              en: `Start node "${node.title}" has an empty AI Persona.`,
            },
            suggestion: {
              vi: 'Thêm vai trò cụ thể (vd: Chuyên gia nội dung tận tâm) để AI nhập vai chuẩn hơn.',
              en: 'Add a clear role/persona so the AI stays in character.',
            },
          });
        }
        break;
      }

      case 'ask_input': {
        if (node.data.question.trim() === '') {
          issues.push({
            code: 'EMPTY_ASK_QUESTION',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Bước hỏi thông tin "${node.title}" đang để trống câu hỏi gửi người dùng.`,
              en: `Ask Input node "${node.title}" is missing its prompt question.`,
            },
            suggestion: {
              vi: 'Nhập câu hỏi rõ ràng để AI biết cần xin dữ liệu gì từ bạn.',
              en: 'Enter a clear question so the AI knows what input to collect.',
            },
          });
        }
        break;
      }

      case 'ai_action': {
        if (node.data.instruction.trim() === '') {
          issues.push({
            code: 'EMPTY_ACTION_INSTRUCTION',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Bước AI xử lý "${node.title}" chưa có nội dung hướng dẫn.`,
              en: `AI Action node "${node.title}" has empty instructions.`,
            },
            suggestion: {
              vi: 'Ghi rõ bạn muốn AI làm gì ở bước này nhé.',
              en: 'Describe what the AI should do in this step.',
            },
          });
        }
        break;
      }

      case 'condition': {
        const { branches } = node.data;
        if (branches.length < 2) {
          issues.push({
            code: 'CONDITION_TOO_FEW_BRANCHES',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Đảo rẽ nhánh "${node.title}" cần ít nhất 2 nhánh.`,
              en: `Condition node "${node.title}" needs at least 2 branches.`,
            },
            suggestion: {
              vi: 'Thêm nhánh Đúng/Sai hoặc tối thiểu 2 lựa chọn phân nhánh.',
              en: 'Add at least 2 branch options (e.g., Yes / No).',
            },
          });
        } else if (branches.length > 5) {
          issues.push({
            code: 'CONDITION_TOO_MANY_BRANCHES',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Đảo rẽ nhánh "${node.title}" có quá nhiều nhánh (${branches.length}/5 tối đa).`,
              en: `Condition node "${node.title}" exceeds the maximum of 5 branches (${branches.length}).`,
            },
            suggestion: {
              vi: 'Rút gọn tối đa 4 nhánh chính + 1 nhánh Mặc định để AI không bị rối.',
              en: 'Keep at most 4 main branches plus 1 Default branch so the AI stays reliable.',
            },
          });
        }

        for (const branch of branches) {
          if (!branch.isDefault && branch.conditionText.trim() === '') {
            issues.push({
              code: 'CONDITION_EMPTY_BRANCH_CONDITION',
              severity: 'error',
              nodeId: node.id,
              branchId: branch.id,
              message: {
                vi: `Nhánh "${branch.label}" trong "${node.title}" chưa có điều kiện kích hoạt.`,
                en: `Branch "${branch.label}" in "${node.title}" is missing its condition description.`,
              },
              suggestion: {
                vi: 'Mô tả rõ khi nào AI đi vào nhánh này, hoặc đánh dấu là nhánh Mặc định.',
                en: 'Describe when the AI should take this branch, or mark it as Default.',
              },
            });
          }

          const connectedTargets = outgoingByHandle.get(`${node.id}::${branch.id}`) ?? [];
          if (connectedTargets.length === 0) {
            issues.push({
              code: 'CONDITION_UNCONNECTED_BRANCH',
              severity: 'error',
              nodeId: node.id,
              branchId: branch.id,
              message: {
                vi: `Nhánh "${branch.label}" trong "${node.title}" chưa nối đi đâu.`,
                en: `Branch "${branch.label}" in "${node.title}" is not connected.`,
              },
              suggestion: {
                vi: 'Kéo dây từ nhánh này tới bước xử lý tương ứng hoặc tới đảo End.',
                en: 'Connect this branch to the next step or to an End node.',
              },
            });
          }
        }
        break;
      }

      case 'loop': {
        const { steps, breakCondition, maxIterations } = node.data;
        if (steps.length === 0) {
          issues.push({
            code: 'LOOP_EMPTY_STEPS',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Khung vòng lặp "${node.title}" chưa có bước con nào bên trong.`,
              en: `Loop Container "${node.title}" has no sub-steps inside.`,
            },
            suggestion: {
              vi: 'Thêm ít nhất 1 bước Hỏi input hoặc AI xử lý vào trong vòng lặp.',
              en: 'Add at least 1 Ask Input or AI Action sub-step inside this loop.',
            },
          });
        }

        if (breakCondition.trim() === '') {
          issues.push({
            code: 'LOOP_MISSING_BREAK_CONDITION',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Khung vòng lặp "${node.title}" thiếu điều kiện ngắt lặp (Break condition).`,
              en: `Loop Container "${node.title}" is missing a break condition.`,
            },
            suggestion: {
              vi: 'Ghi rõ khi nào AI dừng lặp (vd: "Khi người dùng xác nhận OK").',
              en: 'Specify when the AI should exit the loop (e.g., "When user replies OK").',
            },
          });
        }

        if (!Number.isInteger(maxIterations) || maxIterations < 1 || maxIterations > 10) {
          issues.push({
            code: 'LOOP_INVALID_MAX_ITERATIONS',
            severity: 'error',
            nodeId: node.id,
            message: {
              vi: `Số vòng lặp tối đa của "${node.title}" phải là số nguyên từ 1 đến 10 (hiện tại: ${maxIterations}).`,
              en: `Max iterations for "${node.title}" must be an integer between 1 and 10 (got: ${maxIterations}).`,
            },
            suggestion: {
              vi: 'Chọn giới hạn an toàn trong khoảng 1–10 (khuyến nghị 3 lần).',
              en: 'Set a safe cap between 1 and 10 (recommended: 3).',
            },
          });
        }

        for (const subStep of steps) {
          if (subStep.type === 'ask_input' && subStep.question.trim() === '') {
            issues.push({
              code: 'EMPTY_ASK_QUESTION',
              severity: 'error',
              nodeId: node.id,
              subStepId: subStep.id,
              message: {
                vi: `Bước con "${subStep.title}" trong vòng lặp "${node.title}" đang để trống câu hỏi.`,
                en: `Sub-step "${subStep.title}" in loop "${node.title}" is missing its question.`,
              },
              suggestion: {
                vi: 'Nhập câu hỏi rõ ràng cho bước con này.',
                en: 'Enter a clear question for this sub-step.',
              },
            });
          } else if (subStep.type === 'ai_action' && subStep.instruction.trim() === '') {
            issues.push({
              code: 'EMPTY_ACTION_INSTRUCTION',
              severity: 'error',
              nodeId: node.id,
              subStepId: subStep.id,
              message: {
                vi: `Bước con "${subStep.title}" trong vòng lặp "${node.title}" chưa có hướng dẫn xử lý.`,
                en: `Sub-step "${subStep.title}" in loop "${node.title}" has empty instructions.`,
              },
              suggestion: {
                vi: 'Nhập hướng dẫn chi tiết cho AI ở bước con này.',
                en: 'Add clear instructions for this sub-step.',
              },
            });
          }
        }
        break;
      }

      case 'end':
        break;
    }
  }

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    issues,
  };
}
