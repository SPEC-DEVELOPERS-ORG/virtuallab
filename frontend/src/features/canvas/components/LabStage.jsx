
import { useEffect, useRef, useState } from "react";
import { Layer, Line, Stage } from "react-konva";

function LabStage({
  children,
  width = 900,
  height = 560,
  gridSize = 20,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  className = "",
}) {
  const containerRef = useRef(null);
  const [stageWidth, setStageWidth] = useState(0);

  const designWidth =
    Number.isFinite(width) && width > 0 ? width : 900;

  const designHeight =
    Number.isFinite(height) && height > 0 ? height : 560;

  const safeGridSize =
    Number.isFinite(gridSize) && gridSize > 0
      ? gridSize
      : 20;

  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const observer = new ResizeObserver(([entry]) => {
      setStageWidth(entry.contentRect.width);
    });

    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  const scale = stageWidth / designWidth;
  const stageHeight = designHeight * scale;

  const verticalGridLines = Array.from(
    { length: Math.floor(designWidth / safeGridSize) + 1 },
    (_, index) => index * safeGridSize
  );

  const horizontalGridLines = Array.from(
    { length: Math.floor(designHeight / safeGridSize) + 1 },
    (_, index) => index * safeGridSize
  );

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        width: "100%",
        aspectRatio: `${designWidth} / ${designHeight}`,
        overflow: "hidden",
        touchAction: "none",
      }}
    >
      {stageWidth > 0 && (
        <Stage
          width={stageWidth}
          height={stageHeight}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <Layer>
            {/* Background grid */}
            {verticalGridLines.map((x) => (
              <Line
                key={`vertical-${x}`}
                points={[x, 0, x, designHeight]}
                stroke="#e2e8f0"
                strokeWidth={1}
                listening={false}
              />
            ))}

            {horizontalGridLines.map((y) => (
              <Line
                key={`horizontal-${y}`}
                points={[0, y, designWidth, y]}
                stroke="#e2e8f0"
                strokeWidth={1}
                listening={false}
              />
            ))}

            {/* Laboratory apparatus */}
            {children}
          </Layer>
        </Stage>
      )}
    </div>
  );
}

export default LabStage;
