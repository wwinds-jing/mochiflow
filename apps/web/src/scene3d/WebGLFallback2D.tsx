import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { compileSkill, type SkillNode } from '@mochiflow/skill-engine';
import { brandConfig } from '../config/brand.config.js';
import { getDictionary } from '../i18n/index.js';
import { useStudioStore } from '../store/useStudioStore.js';
import { computeGraphBounds, snapToGrid } from './sceneUtils.js';

const PX_PER_UNIT = 72;

function get2DCardSize(node: SkillNode): { w: number; h: number } {
  if (node.type === 'loop') {
    return {
      w: Math.max(220, 110 + node.data.steps.length * 90),
      h: 122,
    };
  }
  return { w: 176, h: 86 };
}

function computeInitial2DView(nodes: SkillNode[]): { pan: { x: number; y: number }; zoom: number } {
  const bounds = computeGraphBounds(nodes);
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const dockOffset = vw >= 640 ? 104 : 0;
  const usableWidth = Math.max(360, vw - (vw >= 640 ? 280 : 48));
  const contentWidth = bounds.spanX * PX_PER_UNIT + 220;
  const zoom = Math.min(1, Math.max(0.62, usableWidth / contentWidth));
  return {
    zoom,
    pan: {
      x: dockOffset - bounds.centerX * PX_PER_UNIT * zoom,
      y: -bounds.centerZ * PX_PER_UNIT * zoom,
    },
  };
}

export function WebGLFallback2D() {
  const activeProject = useStudioStore((s) => s.activeProject);
  const selectedNodeId = useStudioStore((s) => s.selectedNodeId);
  const connectingFrom = useStudioStore((s) => s.connectingFrom);
  const validation = useStudioStore((s) => s.validation);
  const uiLang = useStudioStore((s) => s.uiLang);
  const webglFallbackReason = useStudioStore((s) => s.webglFallbackReason);
  const selectNode = useStudioStore((s) => s.selectNode);
  const moveNode = useStudioStore((s) => s.moveNode);
  const addNode = useStudioStore((s) => s.addNode);
  const startConnecting = useStudioStore((s) => s.startConnecting);
  const connectNodes = useStudioStore((s) => s.connectNodes);
  const deleteEdge = useStudioStore((s) => s.deleteEdge);

  const dict = getDictionary(uiLang);
  const containerRef = useRef<HTMLDivElement>(null);
  const [initialView] = useState(() => computeInitial2DView(activeProject.graph.nodes));
  const [pan, setPan] = useState(initialView.pan);
  const [zoom, setZoom] = useState(initialView.zoom);
  const dragStateRef = useRef<{
    kind: 'node' | 'pan';
    nodeId?: string;
    startClientX: number;
    startClientY: number;
    originX: number;
    originZOrY: number;
  } | null>(null);

  const compilePreview = useMemo(() => compileSkill(activeProject), [activeProject]);
  const errorNodeIds = useMemo(
    () => new Set(validation.errors.map((e) => e.nodeId).filter((id): id is string => Boolean(id))),
    [validation.errors],
  );
  const nodeMap = useMemo(
    () => new Map(activeProject.graph.nodes.map((n) => [n.id, n])),
    [activeProject.graph.nodes],
  );

  const handleBackgroundPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (!connectingFrom) selectNode(null);
    dragStateRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: pan.x,
      originZOrY: pan.y,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    if (!d) return;
    const dx = e.clientX - d.startClientX;
    const dy = e.clientY - d.startClientY;
    if (d.kind === 'pan') {
      setPan({ x: d.originX + dx, y: d.originZOrY + dy });
    } else if (d.kind === 'node' && d.nodeId) {
      moveNode(
        d.nodeId,
        {
          x: snapToGrid(d.originX + dx / (PX_PER_UNIT * zoom)),
          z: snapToGrid(d.originZOrY + dy / (PX_PER_UNIT * zoom)),
        },
        false,
      );
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragStateRef.current;
    dragStateRef.current = null;
    if (d?.kind === 'node' && d.nodeId) {
      const dx = e.clientX - d.startClientX;
      const dy = e.clientY - d.startClientY;
      moveNode(
        d.nodeId,
        {
          x: snapToGrid(d.originX + dx / (PX_PER_UNIT * zoom)),
          z: snapToGrid(d.originZOrY + dy / (PX_PER_UNIT * zoom)),
        },
        true,
      );
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden select-none"
      style={{
        backgroundColor: brandConfig.palette.light.bgCanvas,
        backgroundImage: 'radial-gradient(#E5DACB 1.2px, transparent 1.2px)',
        backgroundSize: '28px 28px',
      }}
      onPointerDown={handleBackgroundPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={(e) => {
        const next = Math.min(1.6, Math.max(0.55, zoom - e.deltaY * 0.0008));
        setZoom(next);
      }}
    >
      {webglFallbackReason && (
        <div
          className="absolute top-20 left-1/2 z-20 -translate-x-1/2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-sm"
          style={{
            backgroundColor: '#FFF4E6',
            borderColor: '#FED7AA',
            color: brandConfig.palette.light.inkPrimary,
          }}
        >
          {webglFallbackReason === 'webgl_context_lost'
            ? dict.canvas.webglContextLost
            : dict.canvas.webglFallbackNotice}
        </div>
      )}

      {/* Transform origin centered in viewport */}
      <div
        className="absolute top-1/2 left-1/2"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {/* SVG Edges Layer */}
        <svg className="pointer-events-none absolute overflow-visible" style={{ left: 0, top: 0 }}>
          <defs>
            <marker id="mf-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#A78BFA" />
            </marker>
          </defs>
          {activeProject.graph.edges.map((edge) => {
            const source = nodeMap.get(edge.source);
            const target = nodeMap.get(edge.target);
            if (!source || !target) return null;
            const sSize = get2DCardSize(source);
            const tSize = get2DCardSize(target);
            const sx = source.position.x * PX_PER_UNIT + sSize.w / 2;
            const sy = source.position.z * PX_PER_UNIT;
            const tx = target.position.x * PX_PER_UNIT - tSize.w / 2;
            const ty = target.position.z * PX_PER_UNIT;
            const cx1 = sx + Math.max(40, (tx - sx) * 0.45);
            const cx2 = tx - Math.max(40, (tx - sx) * 0.45);
            const d = `M ${sx} ${sy} C ${cx1} ${sy}, ${cx2} ${ty}, ${tx} ${ty}`;
            const midX = (sx + tx) / 2;
            const midY = (sy + ty) / 2;
            const branchLabel =
              source.type === 'condition'
                ? source.data.branches.find((b) => b.id === edge.sourceHandle)?.label
                : undefined;

            return (
              <g key={edge.id} className="pointer-events-auto">
                <path
                  d={d}
                  fill="none"
                  stroke={branchLabel ? '#FDBA74' : '#C4B5FD'}
                  strokeWidth={3.5}
                  markerEnd="url(#mf-arrow)"
                />
                <foreignObject x={midX - 54} y={midY - 12} width={108} height={24}>
                  <div className="flex items-center justify-center">
                    <button
                      type="button"
                      title={dict.canvas.deleteWire}
                      onClick={() => deleteEdge(edge.id)}
                      className="rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-xs transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      style={{
                        backgroundColor: brandConfig.palette.light.surface,
                        borderColor: brandConfig.palette.light.borderSubtle,
                        color: brandConfig.palette.light.inkSecondary,
                      }}
                    >
                      {branchLabel ?? '×'}
                    </button>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>

        {/* HTML Pastel Node Cards */}
        {activeProject.graph.nodes.map((node) => {
          const size = get2DCardSize(node);
          const isSelected = selectedNodeId === node.id;
          const hasError = errorNodeIds.has(node.id);
          const isConnectSource = connectingFrom?.nodeId === node.id;
          const isConnectCandidate =
            connectingFrom !== null && connectingFrom.nodeId !== node.id && node.type !== 'start';
          const stepCode =
            node.type === 'start' ? 'START' : (compilePreview.stepIdMap[node.id] ?? '•');
          const fill = brandConfig.palette.light.nodes[node.type];
          const isCheckpoint =
            node.type === 'ai_action' &&
            (activeProject.settings.approvalMode === 'every_step' ||
              (activeProject.settings.approvalMode === 'marked_only' && node.data.requireApproval));

          return (
            <div
              key={node.id}
              role="button"
              tabIndex={0}
              className="absolute flex flex-col justify-between rounded-2xl border-2 p-3 shadow-sm transition-shadow hover:shadow-md"
              style={{
                left: node.position.x * PX_PER_UNIT - size.w / 2,
                top: node.position.z * PX_PER_UNIT - size.h / 2,
                width: size.w,
                minHeight: size.h,
                backgroundColor: fill,
                borderStyle: node.type === 'loop' ? 'dashed' : 'solid',
                borderColor: hasError
                  ? '#E11D48'
                  : isConnectSource
                    ? brandConfig.palette.light.accentPrimary
                    : isSelected
                      ? brandConfig.palette.light.inkPrimary
                      : isConnectCandidate
                        ? '#059669'
                        : '#FFFFFF',
                color: brandConfig.palette.light.inkPrimary,
                cursor: isConnectCandidate ? 'crosshair' : 'grab',
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (isConnectCandidate) {
                  connectNodes(connectingFrom.nodeId, node.id, connectingFrom.sourceHandle);
                  return;
                }
                selectNode(node.id);
                dragStateRef.current = {
                  kind: 'node',
                  nodeId: node.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  originX: node.position.x,
                  originZOrY: node.position.z,
                };
              }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-extrabold">
                  {stepCode}
                </span>
                <div className="flex items-center gap-1">
                  {isCheckpoint && <span className="text-[11px]">★</span>}
                  {node.type === 'loop' && (
                    <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-bold">
                      {dict.canvas.maxPrefix} {node.data.maxIterations}
                    </span>
                  )}
                </div>
              </div>

              <div className="my-1 truncate text-xs font-extrabold">{node.title}</div>

              {node.type === 'loop' && (
                <div className="flex gap-1 overflow-x-auto pb-1">
                  {node.data.steps.map((sub, i) => (
                    <span
                      key={sub.id}
                      className="rounded-lg border border-white/80 px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap"
                      style={{ backgroundColor: brandConfig.palette.light.nodes[sub.type] }}
                    >
                      {i + 1}. {sub.title}
                    </span>
                  ))}
                </div>
              )}

              {node.type !== 'end' && (
                <div className="mt-1 flex items-center justify-end gap-1">
                  <button
                    type="button"
                    title={dict.canvas.wireAction}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      startConnecting(node.id);
                    }}
                    className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold hover:bg-white"
                    style={{ color: brandConfig.palette.light.accentPrimary }}
                  >
                    ↗
                  </button>
                  <button
                    type="button"
                    title={dict.canvas.quickAdd}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      addNode('ai_action', node.id);
                    }}
                    className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-white"
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
