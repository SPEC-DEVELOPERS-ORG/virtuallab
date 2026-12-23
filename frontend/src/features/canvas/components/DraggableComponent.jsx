
import { Group, Rect, Text } from "react-konva";

function DraggableComponent({
  id,
  x = 100,
  y = 100,
  width = 100,
  height = 60,
  label = "Component",
  fill = "#e2e8f0",
  stroke = "#64748b",
  draggable = true,
  onDragEnd,
  onClick,
}) {
  return (
    <Group
      id={id}
      x={x}
      y={y}
      draggable={draggable}
      onDragEnd={(event) => {
        const snappedPosition = onDragEnd?.({
          id,
          x: event.target.x(),
          y: event.target.y(),
        });

        if (snappedPosition) {
          event.target.position(snappedPosition);
        }
      }}
      onClick={onClick}
      onTap={onClick}
    >
      <Rect
        width={width}
        height={height}
        fill={fill}
        stroke={stroke}
        strokeWidth={2}
        cornerRadius={8}
        shadowColor="black"
        shadowBlur={4}
        shadowOpacity={0.12}
      />

      <Text
        text={label}
        width={width}
        height={height}
        align="center"
        verticalAlign="middle"
        fontSize={14}
        fill="#1e293b"
        listening={false}
      />
    </Group>
  );
}

export default DraggableComponent;
