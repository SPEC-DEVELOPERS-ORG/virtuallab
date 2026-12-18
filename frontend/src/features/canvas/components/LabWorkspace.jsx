import useWorkspaceState from "../hooks/useWorkspaceState";
import { snapPosition } from "../utils/snapping";
import { useEffect, useRef, useState } from "react";
import LabStage from "./LabStage";
import DraggableComponent from "./DraggableComponent";
import ComponentPalette from "./ComponentPalette";

function LabWorkspace({
  experimentSlug,
  items = [],
  canvasConfig = {},
  topology,
  metrics = {},
  activeWarnings = [],
  onComponentsChange,
  onWorkspaceStateChange,
}) {
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [components, setComponents] = useState([]);
  const nextId = useRef(1);

  const workspaceState = useWorkspaceState({
    experimentSlug,
    components,
    topology,
    metrics,
    activeWarnings,
  });

  useEffect(() => {
    onComponentsChange?.(components);
  }, [components, onComponentsChange]);

  useEffect(() => {
    onWorkspaceStateChange?.(workspaceState);
  }, [workspaceState, onWorkspaceStateChange]);

  function handleStageClick(event) {
    const stage = event.target.getStage();

    // Only place an object when the empty stage is clicked.
    if (event.target !== stage || !selectedItemId) {
      return;
    }

    const selectedItem = items.find(
      (item) => item.id === selectedItemId
    );

    if (!selectedItem) return;

    // Convert the pointer position into the stage's design coordinates.
    const pointer = stage.getRelativePointerPosition();

    if (!pointer) return;

    const newComponent = {
      instanceId: `component-${nextId.current++}`,
      type: selectedItem.type,
      label: selectedItem.label,
      x: pointer.x,
      y: pointer.y,
      width: selectedItem.width ?? 100,
      height: selectedItem.height ?? 60,
      fill: selectedItem.fill ?? "#e2e8f0",
      stroke: selectedItem.stroke ?? "#64748b",
    };

    setComponents((previous) => [
      ...previous,
      newComponent,
    ]);
  }

  function handleDragEnd(updatedPosition) {
    const snappedPosition = snapPosition({
      x: updatedPosition.x,
      y: updatedPosition.y,
    });

    setComponents((previous) =>
      previous.map((component) =>
        component.instanceId === updatedPosition.id
          ? {
            ...component,
            x: snappedPosition.x,
            y: snappedPosition.y,
          }
          : component
      )
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr]">
      <ComponentPalette
        items={items}
        selectedItemId={selectedItemId}
        onSelect={(item) => setSelectedItemId(item.id)}
      />

      <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-2">
        <p className="mb-2 text-sm text-slate-600">
          {selectedItemId
            ? "Click an empty area to place the selected component."
            : "Select a component from the palette to begin."}
        </p>

        <LabStage
          className="w-full"
          width={canvasConfig.width ?? 900}
          height={canvasConfig.height ?? 560}
          gridSize={canvasConfig.gridSize ?? 20}
          onMouseDown={handleStageClick}
          onTouchStart={handleStageClick}
        >
          {components.map((component) => (
            <DraggableComponent
              key={component.instanceId}
              id={component.instanceId}
              x={component.x}
              y={component.y}
              width={component.width}
              height={component.height}
              label={component.label}
              fill={component.fill}
              stroke={component.stroke}
              onDragEnd={handleDragEnd}
            />
          ))}
        </LabStage>
      </div>
    </div>
  );
}

export default LabWorkspace;
