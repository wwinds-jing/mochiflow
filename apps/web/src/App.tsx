import { CORE_NODE_TYPES, ENGINE_SCHEMA_VERSION } from '@mochiflow/skill-engine';
import type { CoreNodeType } from '@mochiflow/skill-engine';
import { brandConfig } from './config/brand.config.js';

const NODE_LABELS: Record<CoreNodeType, string> = {
  start: 'Start',
  ask_input: 'Ask Input',
  ai_action: 'AI Action',
  condition: 'Condition',
  loop: 'Loop Container',
  end: 'End',
};

export function App() {
  const { palette } = brandConfig;

  return (
    <main
      className="flex min-h-full items-center justify-center p-6"
      style={{ backgroundColor: palette.light.bgCanvas, color: palette.light.inkPrimary }}
    >
      <section
        className="w-full max-w-2xl rounded-3xl border p-8 shadow-sm"
        style={{
          backgroundColor: palette.light.surface,
          borderColor: palette.light.borderSubtle,
        }}
      >
        <div className="mb-6 flex flex-col gap-2">
          <span
            className="inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: palette.light.surfaceSoft,
              color: palette.light.inkPrimary,
            }}
          >
            Wave 0 Bootstrap · Engine Schema v{ENGINE_SCHEMA_VERSION}
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight">
            {brandConfig.appName} &amp; {brandConfig.mascotName}
          </h1>
          <p className="text-base" style={{ color: palette.light.inkSecondary }}>
            {brandConfig.tagline.vi}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CORE_NODE_TYPES.map((nodeType) => (
            <div
              key={nodeType}
              className="rounded-2xl border px-4 py-3 text-center text-sm font-bold"
              style={{
                backgroundColor: palette.light.nodes[nodeType],
                borderColor: palette.light.borderSubtle,
                color: palette.light.inkPrimary,
              }}
            >
              {NODE_LABELS[nodeType]}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
