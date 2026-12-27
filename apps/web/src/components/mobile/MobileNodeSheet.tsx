import { useStudioStore } from '../../store/useStudioStore.js';
import { InspectorDrawer } from '../desktop/InspectorDrawer.js';

export function MobileNodeSheet() {
  const selectedNodeId = useStudioStore((s) => s.selectedNodeId);
  const selectNode = useStudioStore((s) => s.selectNode);

  if (!selectedNodeId) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close backdrop"
        onClick={() => selectNode(null)}
        className="fixed inset-0 z-30 bg-[#2D2A32]/25 backdrop-blur-[1px]"
      />
      <InspectorDrawer variant="sheet" />
    </>
  );
}
