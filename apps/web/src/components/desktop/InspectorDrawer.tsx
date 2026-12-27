import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import {
  OUTPUT_FORMATS,
  getAvailableInputChips,
  type OutputFormat,
  type SkillGraph,
} from '@mochiflow/skill-engine';
import { brandConfig } from '../../config/brand.config.js';
import { getDictionary, type I18nDictionary } from '../../i18n/index.js';
import { useStudioStore } from '../../store/useStudioStore.js';

function SmartChipsBar({
  graph,
  nodeId,
  subStepId,
  dict,
  onInsert,
}: {
  graph: SkillGraph;
  nodeId: string;
  subStepId?: string;
  dict: I18nDictionary;
  onInsert: (token: string) => void;
}) {
  const chips = getAvailableInputChips(graph, nodeId, subStepId);
  return (
    <div className="space-y-1">
      <div
        className="text-[11px] font-bold"
        style={{ color: brandConfig.palette.light.inkSecondary }}
      >
        {dict.inspector.smartChipsLabel}
      </div>
      {chips.length === 0 ? (
        <div
          className="rounded-xl border border-dashed px-2.5 py-1.5 text-[11px]"
          style={{
            borderColor: brandConfig.palette.light.borderSubtle,
            color: brandConfig.palette.light.inkSecondary,
          }}
        >
          {dict.inspector.smartChipsEmpty}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1">
          {chips.map((chip) => (
            <button
              key={`${chip.sourceNodeId}-${chip.sourceSubStepId ?? 'n'}-${chip.label}`}
              type="button"
              onClick={() => onInsert(chip.token)}
              className="rounded-full border px-2 py-0.5 text-[11px] font-bold transition hover:brightness-95"
              style={{
                backgroundColor: '#BAE6FD',
                borderColor: '#7DD3FC',
                color: brandConfig.palette.light.inkPrimary,
              }}
            >
              + {chip.token}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function InspectorDrawer({
  variant = 'drawer',
}: {
  variant?: 'drawer' | 'sheet';
} = {}) {
  const activeProject = useStudioStore((s) => s.activeProject);
  const selectedNodeId = useStudioStore((s) => s.selectedNodeId);
  const uiLang = useStudioStore((s) => s.uiLang);

  const setActivePanel = useStudioStore((s) => s.setActivePanel);
  const selectNode = useStudioStore((s) => s.selectNode);
  const updateNode = useStudioStore((s) => s.updateNode);
  const deleteNode = useStudioStore((s) => s.deleteNode);
  const connectNodes = useStudioStore((s) => s.connectNodes);
  const deleteEdge = useStudioStore((s) => s.deleteEdge);
  const startConnecting = useStudioStore((s) => s.startConnecting);
  const addLoopSubStep = useStudioStore((s) => s.addLoopSubStep);
  const updateLoopSubStep = useStudioStore((s) => s.updateLoopSubStep);
  const deleteLoopSubStep = useStudioStore((s) => s.deleteLoopSubStep);
  const moveLoopSubStep = useStudioStore((s) => s.moveLoopSubStep);
  const addConditionBranch = useStudioStore((s) => s.addConditionBranch);
  const updateConditionBranch = useStudioStore((s) => s.updateConditionBranch);
  const deleteConditionBranch = useStudioStore((s) => s.deleteConditionBranch);

  const dict = getDictionary(uiLang);
  const { graph } = activeProject;
  const node = graph.nodes.find((n) => n.id === selectedNodeId);

  const inputClass =
    'w-full rounded-xl border bg-[#FFFBF5] px-2.5 py-1.5 text-xs outline-none focus:border-[#7C6AE6]';
  const borderStyle = { borderColor: brandConfig.palette.light.borderSubtle };

  if (!node) {
    return (
      <aside
        className="fixed top-20 right-3 z-30 w-[340px] max-w-[92vw] rounded-3xl border p-5 shadow-lg"
        style={{
          backgroundColor: brandConfig.palette.light.surface,
          borderColor: brandConfig.palette.light.borderSubtle,
          color: brandConfig.palette.light.inkPrimary,
        }}
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-extrabold">{dict.inspector.emptyTitle}</h2>
          <button
            type="button"
            onClick={() => setActivePanel(null)}
            aria-label={dict.inspector.close}
            className="rounded-xl p-1 hover:bg-[#FFF4E6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs" style={{ color: brandConfig.palette.light.inkSecondary }}>
          {dict.inspector.emptyDesc}
        </p>
      </aside>
    );
  }

  const startCount = graph.nodes.filter((n) => n.type === 'start').length;
  const isSoleStart = node.type === 'start' && startCount <= 1;
  const outgoingEdges = graph.edges.filter((e) => e.source === node.id);
  const connectableTargets = graph.nodes.filter((n) => n.id !== node.id && n.type !== 'start');

  const closeInspector = () => {
    if (variant === 'sheet') {
      selectNode(null);
    } else {
      setActivePanel(null);
    }
  };

  return (
    <aside
      className={
        variant === 'sheet'
          ? 'fixed inset-x-0 bottom-0 z-40 flex max-h-[85vh] flex-col rounded-t-3xl border-t shadow-2xl'
          : 'fixed top-20 right-3 bottom-3 z-30 flex w-[368px] max-w-[94vw] flex-col rounded-3xl border shadow-lg'
      }
      style={{
        backgroundColor: brandConfig.palette.light.surface,
        borderColor: brandConfig.palette.light.borderSubtle,
        color: brandConfig.palette.light.inkPrimary,
      }}
    >
      {variant === 'sheet' && (
        <div className="flex justify-center pt-2">
          <div className="h-1.5 w-10 rounded-full bg-[#EFE6DA]" />
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3" style={borderStyle}>
        <div className="flex items-center gap-2">
          <span
            className="rounded-xl px-2.5 py-1 text-[11px] font-extrabold"
            style={{ backgroundColor: brandConfig.palette.light.nodes[node.type] }}
          >
            {dict.nodes[node.type].name}
          </span>
          <h2 className="text-sm font-extrabold">{dict.inspector.title}</h2>
        </div>
        <button
          type="button"
          onClick={closeInspector}
          aria-label={dict.inspector.close}
          className="rounded-xl p-1.5 transition hover:bg-[#FFF4E6]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
        {/* Shared Step Title */}
        <div>
          <label htmlFor="mf-step-title" className="mb-1 block font-bold">
            {dict.inspector.stepTitle}
          </label>
          <input
            id="mf-step-title"
            type="text"
            value={node.title}
            onChange={(e) => updateNode(node.id, (n) => ({ ...n, title: e.target.value }))}
            className={inputClass}
            style={borderStyle}
          />
        </div>

        {/* START */}
        {node.type === 'start' && (
          <>
            <div>
              <label htmlFor="mf-skill-name" className="mb-1 block font-bold">
                {dict.inspector.skillName}
              </label>
              <input
                id="mf-skill-name"
                type="text"
                value={node.data.skillName}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'start'
                      ? { ...n, data: { ...n.data, skillName: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-persona" className="mb-1 block font-bold">
                {dict.inspector.persona}
              </label>
              <textarea
                id="mf-persona"
                rows={3}
                value={node.data.persona}
                placeholder={dict.inspector.personaPlaceholder}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'start' ? { ...n, data: { ...n.data, persona: e.target.value } } : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-context" className="mb-1 block font-bold">
                {dict.inspector.context}
              </label>
              <textarea
                id="mf-context"
                rows={2}
                value={node.data.context}
                placeholder={dict.inspector.contextPlaceholder}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'start' ? { ...n, data: { ...n.data, context: e.target.value } } : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-greeting" className="mb-1 block font-bold">
                {dict.inspector.greeting}
              </label>
              <textarea
                id="mf-greeting"
                rows={2}
                value={node.data.greeting ?? ''}
                placeholder={dict.inspector.greetingPlaceholder}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'start'
                      ? { ...n, data: { ...n.data, greeting: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-init-inputs" className="mb-1 block font-bold">
                {dict.inspector.initialInputs}
              </label>
              <input
                id="mf-init-inputs"
                type="text"
                value={node.data.initialInputs.join(', ')}
                placeholder={dict.inspector.initialInputsPlaceholder}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'start'
                      ? {
                          ...n,
                          data: {
                            ...n.data,
                            initialInputs: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
          </>
        )}

        {/* ASK INPUT */}
        {node.type === 'ask_input' && (
          <>
            <div>
              <label htmlFor="mf-ask-q" className="mb-1 block font-bold">
                {dict.inspector.question}
              </label>
              <textarea
                id="mf-ask-q"
                rows={3}
                value={node.data.question}
                placeholder={dict.inspector.questionPlaceholder}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'ask_input'
                      ? { ...n, data: { ...n.data, question: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold">{dict.inspector.inputFields}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateNode(node.id, (n) =>
                      n.type === 'ask_input'
                        ? {
                            ...n,
                            data: {
                              ...n.data,
                              inputFields: [
                                ...n.data.inputFields,
                                {
                                  id: `field-${Date.now()}`,
                                  label: uiLang === 'vi' ? 'Nhãn mới' : 'New Field',
                                  required: true,
                                },
                              ],
                            },
                          }
                        : n,
                    )
                  }
                  className="flex items-center gap-1 rounded-lg bg-[#BAE6FD] px-2 py-1 text-[11px] font-bold"
                >
                  <Plus className="h-3 w-3" />
                  {dict.inspector.addField}
                </button>
              </div>
              {node.data.inputFields.map((field) => (
                <div key={field.id} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={field.label}
                    placeholder={dict.inspector.fieldLabelPlaceholder}
                    onChange={(e) =>
                      updateNode(node.id, (n) =>
                        n.type === 'ask_input'
                          ? {
                              ...n,
                              data: {
                                ...n.data,
                                inputFields: n.data.inputFields.map((f) =>
                                  f.id === field.id ? { ...f, label: e.target.value } : f,
                                ),
                              },
                            }
                          : n,
                      )
                    }
                    className={inputClass}
                    style={borderStyle}
                  />
                  <label className="flex shrink-0 items-center gap-1 text-[10px] font-semibold">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) =>
                        updateNode(node.id, (n) =>
                          n.type === 'ask_input'
                            ? {
                                ...n,
                                data: {
                                  ...n.data,
                                  inputFields: n.data.inputFields.map((f) =>
                                    f.id === field.id ? { ...f, required: e.target.checked } : f,
                                  ),
                                },
                              }
                            : n,
                        )
                      }
                      className="accent-[#7C6AE6]"
                    />
                    {dict.inspector.fieldRequired}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateNode(node.id, (n) =>
                        n.type === 'ask_input'
                          ? {
                              ...n,
                              data: {
                                ...n.data,
                                inputFields: n.data.inputFields.filter((f) => f.id !== field.id),
                              },
                            }
                          : n,
                      )
                    }
                    className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div>
              <label htmlFor="mf-ask-ex" className="mb-1 block font-bold">
                {dict.inspector.example}
              </label>
              <input
                id="mf-ask-ex"
                type="text"
                value={node.data.example ?? ''}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'ask_input'
                      ? { ...n, data: { ...n.data, example: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>

            <div>
              <label htmlFor="mf-ask-miss" className="mb-1 block font-bold">
                {dict.inspector.missingInputStrategy}
              </label>
              <input
                id="mf-ask-miss"
                type="text"
                value={node.data.missingInputStrategy ?? ''}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'ask_input'
                      ? { ...n, data: { ...n.data, missingInputStrategy: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
          </>
        )}

        {/* AI ACTION */}
        {node.type === 'ai_action' && (
          <>
            <SmartChipsBar
              graph={graph}
              nodeId={node.id}
              dict={dict}
              onInsert={(token) =>
                updateNode(node.id, (n) =>
                  n.type === 'ai_action'
                    ? {
                        ...n,
                        data: {
                          ...n.data,
                          instruction: n.data.instruction
                            ? `${n.data.instruction} ${token}`
                            : token,
                        },
                      }
                    : n,
                )
              }
            />
            <div>
              <label htmlFor="mf-act-inst" className="mb-1 block font-bold">
                {dict.inspector.instruction}
              </label>
              <textarea
                id="mf-act-inst"
                rows={4}
                value={node.data.instruction}
                placeholder={dict.inspector.instructionPlaceholder}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'ai_action'
                      ? { ...n, data: { ...n.data, instruction: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-act-qual" className="mb-1 block font-bold">
                {dict.inspector.qualityCriteria}
              </label>
              <input
                id="mf-act-qual"
                type="text"
                value={node.data.qualityCriteria ?? ''}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'ai_action'
                      ? { ...n, data: { ...n.data, qualityCriteria: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-act-out" className="mb-1 block font-bold">
                {dict.inspector.expectedOutput}
              </label>
              <input
                id="mf-act-out"
                type="text"
                value={node.data.expectedOutput ?? ''}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'ai_action'
                      ? { ...n, data: { ...n.data, expectedOutput: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <label
              className="flex cursor-pointer items-center gap-2 rounded-xl border bg-[#FFFBF5] p-2.5"
              style={borderStyle}
            >
              <input
                type="checkbox"
                checked={node.data.requireApproval}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'ai_action'
                      ? { ...n, data: { ...n.data, requireApproval: e.target.checked } }
                      : n,
                  )
                }
                className="h-4 w-4 accent-[#7C6AE6]"
              />
              <span className="font-bold">{dict.inspector.requireApproval}</span>
            </label>
          </>
        )}

        {/* CONDITION */}
        {node.type === 'condition' && (
          <>
            <div>
              <label htmlFor="mf-cond-desc" className="mb-1 block font-bold">
                {dict.inspector.conditionDesc}
              </label>
              <textarea
                id="mf-cond-desc"
                rows={2}
                value={node.data.description}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'condition'
                      ? { ...n, data: { ...n.data, description: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold">{dict.inspector.branchesTitle}</span>
                {node.data.branches.length < 5 && (
                  <button
                    type="button"
                    onClick={() => addConditionBranch(node.id)}
                    className="flex items-center gap-1 rounded-lg bg-[#FED7AA] px-2 py-1 text-[11px] font-bold"
                  >
                    <Plus className="h-3 w-3" />
                    {dict.inspector.addBranch}
                  </button>
                )}
              </div>

              {node.data.branches.map((branch) => {
                const edge = outgoingEdges.find((e) => e.sourceHandle === branch.id);
                return (
                  <div
                    key={branch.id}
                    className="space-y-1.5 rounded-2xl border bg-[#FFFBF5] p-2.5"
                    style={borderStyle}
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={branch.label}
                        placeholder={dict.inspector.branchLabel}
                        onChange={(e) =>
                          updateConditionBranch(node.id, branch.id, { label: e.target.value })
                        }
                        className={inputClass}
                        style={borderStyle}
                      />
                      {node.data.branches.length > 2 && (
                        <button
                          type="button"
                          onClick={() => deleteConditionBranch(node.id, branch.id)}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={branch.conditionText}
                      placeholder={dict.inspector.branchCondition}
                      onChange={(e) =>
                        updateConditionBranch(node.id, branch.id, {
                          conditionText: e.target.value,
                        })
                      }
                      className={inputClass}
                      style={borderStyle}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1 text-[11px] font-semibold">
                        <input
                          type="checkbox"
                          checked={branch.isDefault}
                          onChange={(e) =>
                            updateConditionBranch(node.id, branch.id, {
                              isDefault: e.target.checked,
                            })
                          }
                          className="accent-[#7C6AE6]"
                        />
                        {dict.inspector.branchDefault}
                      </label>
                      <button
                        type="button"
                        onClick={() => startConnecting(node.id, branch.id)}
                        className="rounded-lg bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-900"
                      >
                        {dict.inspector.wireOnCanvas}
                      </button>
                    </div>
                    <select
                      value={edge?.target ?? ''}
                      onChange={(e) => {
                        if (e.target.value) {
                          connectNodes(node.id, e.target.value, branch.id);
                        } else if (edge) {
                          deleteEdge(edge.id);
                        }
                      }}
                      className={inputClass}
                      style={borderStyle}
                    >
                      <option value="">{dict.inspector.unconnected}</option>
                      {connectableTargets.map((target) => (
                        <option key={target.id} value={target.id}>
                          {dict.inspector.branchTarget}: {target.title}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* LOOP CONTAINER */}
        {node.type === 'loop' && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="col-span-2">
                <label htmlFor="mf-loop-max" className="mb-1 block font-bold">
                  {dict.inspector.loopMaxIterations}
                </label>
                <input
                  id="mf-loop-max"
                  type="number"
                  min={1}
                  max={10}
                  value={node.data.maxIterations}
                  onChange={(e) =>
                    updateNode(node.id, (n) =>
                      n.type === 'loop'
                        ? {
                            ...n,
                            data: {
                              ...n.data,
                              maxIterations: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                            },
                          }
                        : n,
                    )
                  }
                  className={inputClass}
                  style={borderStyle}
                />
              </div>
            </div>
            <div>
              <label htmlFor="mf-loop-break" className="mb-1 block font-bold">
                {dict.inspector.loopBreakCondition}
              </label>
              <textarea
                id="mf-loop-break"
                rows={2}
                value={node.data.breakCondition}
                placeholder={dict.inspector.loopBreakPlaceholder}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'loop'
                      ? { ...n, data: { ...n.data, breakCondition: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-loop-onmax" className="mb-1 block font-bold">
                {dict.inspector.loopOnMax}
              </label>
              <input
                id="mf-loop-onmax"
                type="text"
                value={node.data.onMaxIterationsAction ?? ''}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'loop'
                      ? { ...n, data: { ...n.data, onMaxIterationsAction: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-bold">{dict.inspector.loopStepsTitle}</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => addLoopSubStep(node.id, 'ask_input')}
                    className="rounded-lg bg-[#BAE6FD] px-2 py-1 text-[10px] font-bold"
                  >
                    + {dict.inspector.addLoopAsk}
                  </button>
                  <button
                    type="button"
                    onClick={() => addLoopSubStep(node.id, 'ai_action')}
                    className="rounded-lg bg-[#DDD6FE] px-2 py-1 text-[10px] font-bold"
                  >
                    + {dict.inspector.addLoopAction}
                  </button>
                </div>
              </div>

              {node.data.steps.map((sub, idx) => (
                <div
                  key={sub.id}
                  className="space-y-2 rounded-2xl border p-2.5"
                  style={{
                    backgroundColor: '#FFFBF5',
                    borderColor: brandConfig.palette.light.borderSubtle,
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
                      style={{ backgroundColor: brandConfig.palette.light.nodes[sub.type] }}
                    >
                      {idx + 1}. {dict.nodes[sub.type].name}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        title={dict.inspector.moveUp}
                        onClick={() => moveLoopSubStep(node.id, sub.id, 'up')}
                        className="rounded p-1 hover:bg-[#FFF4E6] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === node.data.steps.length - 1}
                        title={dict.inspector.moveDown}
                        onClick={() => moveLoopSubStep(node.id, sub.id, 'down')}
                        className="rounded p-1 hover:bg-[#FFF4E6] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLoopSubStep(node.id, sub.id)}
                        className="rounded p-1 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={sub.title}
                    onChange={(e) => updateLoopSubStep(node.id, sub.id, { title: e.target.value })}
                    className={inputClass}
                    style={borderStyle}
                  />
                  {sub.type === 'ask_input' ? (
                    <textarea
                      rows={2}
                      value={sub.question}
                      onChange={(e) =>
                        updateLoopSubStep(node.id, sub.id, { question: e.target.value })
                      }
                      className={inputClass}
                      style={borderStyle}
                    />
                  ) : (
                    <>
                      <SmartChipsBar
                        graph={graph}
                        nodeId={node.id}
                        subStepId={sub.id}
                        dict={dict}
                        onInsert={(token) =>
                          updateLoopSubStep(node.id, sub.id, {
                            instruction: sub.instruction ? `${sub.instruction} ${token}` : token,
                          })
                        }
                      />
                      <textarea
                        rows={2}
                        value={sub.instruction}
                        onChange={(e) =>
                          updateLoopSubStep(node.id, sub.id, { instruction: e.target.value })
                        }
                        className={inputClass}
                        style={borderStyle}
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* END */}
        {node.type === 'end' && (
          <>
            <div>
              <label htmlFor="mf-end-fmt" className="mb-1 block font-bold">
                {dict.inspector.endFormatOverride}
              </label>
              <select
                id="mf-end-fmt"
                value={node.data.outputFormatOverride ?? ''}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'end'
                      ? {
                          ...n,
                          data: {
                            ...n.data,
                            outputFormatOverride: e.target.value
                              ? (e.target.value as OutputFormat)
                              : undefined,
                          },
                        }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              >
                <option value="">{dict.inspector.useGlobalFormat}</option>
                {OUTPUT_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {dict.settings.outputFormats[fmt]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mf-end-inst" className="mb-1 block font-bold">
                {dict.inspector.finalInstruction}
              </label>
              <textarea
                id="mf-end-inst"
                rows={3}
                value={node.data.finalInstruction}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'end'
                      ? { ...n, data: { ...n.data, finalInstruction: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-end-checks" className="mb-1 block font-bold">
                {dict.inspector.selfCheckItems}
              </label>
              <textarea
                id="mf-end-checks"
                rows={3}
                value={node.data.selfCheckItems.join('\n')}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'end'
                      ? {
                          ...n,
                          data: {
                            ...n.data,
                            selfCheckItems: e.target.value.split('\n'),
                          },
                        }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
            <div>
              <label htmlFor="mf-end-close" className="mb-1 block font-bold">
                {dict.inspector.closingMessage}
              </label>
              <input
                id="mf-end-close"
                type="text"
                value={node.data.closingMessage ?? ''}
                onChange={(e) =>
                  updateNode(node.id, (n) =>
                    n.type === 'end'
                      ? { ...n, data: { ...n.data, closingMessage: e.target.value } }
                      : n,
                  )
                }
                className={inputClass}
                style={borderStyle}
              />
            </div>
          </>
        )}

        {/* General Outgoing Connections (non-condition, non-end) */}
        {node.type !== 'condition' && node.type !== 'end' && (
          <div className="space-y-2 border-t pt-3" style={borderStyle}>
            <div className="flex items-center justify-between">
              <span className="font-bold">{dict.inspector.connectionsTitle}</span>
              <button
                type="button"
                onClick={() => startConnecting(node.id)}
                className="rounded-lg bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-900"
              >
                {dict.inspector.wireOnCanvas}
              </button>
            </div>
            {outgoingEdges.length === 0 ? (
              <div
                className="text-[11px]"
                style={{ color: brandConfig.palette.light.inkSecondary }}
              >
                {dict.inspector.noOutgoing}
              </div>
            ) : (
              outgoingEdges.map((edge) => {
                const targetNode = graph.nodes.find((n) => n.id === edge.target);
                return (
                  <div
                    key={edge.id}
                    className="flex items-center justify-between rounded-xl border bg-[#FFFBF5] px-2.5 py-1.5"
                    style={borderStyle}
                  >
                    <span className="truncate font-semibold">
                      → {targetNode?.title ?? edge.target}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteEdge(edge.id)}
                      className="rounded p-1 text-rose-500 hover:bg-rose-50"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  connectNodes(node.id, e.target.value);
                }
              }}
              className={inputClass}
              style={borderStyle}
            >
              <option value="">{dict.inspector.connectTo}</option>
              {connectableTargets.map((target) => (
                <option key={target.id} value={target.id}>
                  → {target.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Footer Delete Node */}
      <div className="border-t px-4 py-3" style={borderStyle}>
        <button
          type="button"
          disabled={isSoleStart}
          title={isSoleStart ? dict.inspector.cannotDeleteSoleStart : dict.inspector.deleteNode}
          onClick={() => deleteNode(node.id)}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {isSoleStart ? dict.inspector.cannotDeleteSoleStart : dict.inspector.deleteNode}
        </button>
      </div>
    </aside>
  );
}
