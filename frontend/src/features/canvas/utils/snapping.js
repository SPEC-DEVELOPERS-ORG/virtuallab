
export function getSafeGridSize(gridSize) {
  return Number.isFinite(gridSize) && gridSize > 0 ? gridSize : 20;
}

/**
 * Snap a coordinate to the nearest grid position.
 *
 * @param {number} value - Coordinate to snap.
 * @param {number} gridSize - Distance between grid points.
 * @returns {number}
 */
export function snapToGrid(value, gridSize = 20) {
  if (gridSize <= 0) {
    throw new Error("Grid size must be greater than zero.");
  }

  return Math.round(value / gridSize) * gridSize;
}

/**
 * Snap an object's position to the nearest grid point.
 *
 * @param {{x: number, y: number}} position
 * @param {number} gridSize
 * @returns {{x: number, y: number}}
 */
export function snapPosition(position, gridSize = 20) {
  return {
    x: snapToGrid(position.x, gridSize),
    y: snapToGrid(position.y, gridSize),
  };
}
