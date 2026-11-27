import { Point, Rect } from '../types';
import { WalkableArea } from './WalkableArea';

interface PathNode {
  x: number;
  y: number;
  g: number;
  h: number;
  f: number;
  parent: PathNode | null;
}

export class Pathfinding {
  private walkableArea: WalkableArea;
  public gridSize: number;
  public limitRect: Rect;
  public obstacles: Rect[] = [];
  public mode: 'EUCLIDEAN' | 'MANHATTAN' | 'DIAGONAL';

  constructor(
    walkableArea: WalkableArea,
    gridSize: number = 10,
    limitRect: Rect = { x: 0, y: 0, width: 800, height: 450 },
    mode: 'EUCLIDEAN' | 'MANHATTAN' | 'DIAGONAL' = 'EUCLIDEAN'
  ) {
    this.walkableArea = walkableArea;
    this.gridSize = gridSize;
    this.limitRect = limitRect;
    this.mode = mode;
  }

  private heuristic(x1: number, y1: number, x2: number, y2: number): number {
    const dx = Math.abs(x1 - x2);
    const dy = Math.abs(y1 - y2);

    if (this.mode === 'MANHATTAN') {
      return (dx + dy) * 10;
    } else if (this.mode === 'DIAGONAL') {
      return 10 * (dx + dy) + (14 - 2 * 10) * Math.min(dx, dy);
    } else {
      return Math.hypot(dx, dy) * 10; // EUCLIDEAN
    }
  }

  public isPositionValid(x: number, y: number): boolean {
    if (
      x < this.limitRect.x ||
      x >= this.limitRect.x + this.limitRect.width ||
      y < this.limitRect.y ||
      y >= this.limitRect.y + this.limitRect.height
    ) {
      return false;
    }

    for (const obs of this.obstacles) {
      if (
        x >= obs.x &&
        x <= obs.x + obs.width &&
        y >= obs.y &&
        y <= obs.y + obs.height
      ) {
        return false;
      }
    }

    return this.walkableArea.isWalkable(x, y);
  }

  public findNearestWalkable(targetX: number, targetY: number, maxRadius: number = 180): Point | null {
    const clampedX = Math.max(this.limitRect.x, Math.min(targetX, this.limitRect.x + this.limitRect.width - 1));
    const clampedY = Math.max(this.limitRect.y, Math.min(targetY, this.limitRect.y + this.limitRect.height - 1));

    if (this.isPositionValid(clampedX, clampedY)) {
      return { x: clampedX, y: clampedY };
    }

    const step = this.gridSize;
    for (let r = step; r <= maxRadius; r += step) {
      const points = 12;
      for (let i = 0; i < points; i++) {
        const angle = (2 * Math.PI * i) / points;
        const cx = Math.round(clampedX + r * Math.cos(angle));
        const cy = Math.round(clampedY + r * Math.sin(angle));
        if (this.isPositionValid(cx, cy)) {
          return { x: cx, y: cy };
        }
      }
    }
    return null;
  }

  public findPath(startX: number, startY: number, endX: number, endY: number): Point[] {
    const validStart = this.findNearestWalkable(startX, startY);
    const validEnd = this.findNearestWalkable(endX, endY);

    if (!validStart || !validEnd) {
      return [];
    }

    // Alinear a la rejilla
    const snappedStartX = Math.round(validStart.x / this.gridSize) * this.gridSize;
    const snappedStartY = Math.round(validStart.y / this.gridSize) * this.gridSize;
    const snappedEndX = Math.round(validEnd.x / this.gridSize) * this.gridSize;
    const snappedEndY = Math.round(validEnd.y / this.gridSize) * this.gridSize;

    const startKey = `${snappedStartX},${snappedStartY}`;
    const openSet: Map<string, PathNode> = new Map();
    const closedSet: Set<string> = new Set();

    const startNode: PathNode = {
      x: snappedStartX,
      y: snappedStartY,
      g: 0,
      h: this.heuristic(snappedStartX, snappedStartY, snappedEndX, snappedEndY),
      f: 0,
      parent: null
    };
    startNode.f = startNode.g + startNode.h;
    openSet.set(startKey, startNode);

    const directions = [
      { dx: 0, dy: -1, cost: 10 },
      { dx: 0, dy: 1, cost: 10 },
      { dx: -1, dy: 0, cost: 10 },
      { dx: 1, dy: 0, cost: 10 },
      { dx: -1, dy: -1, cost: 14 },
      { dx: -1, dy: 1, cost: 14 },
      { dx: 1, dy: -1, cost: 14 },
      { dx: 1, dy: 1, cost: 14 }
    ];

    let closestNode: PathNode = startNode;
    let minDistanceToEnd = this.heuristic(snappedStartX, snappedStartY, snappedEndX, snappedEndY);
    let iterations = 0;
    const maxIterations = 2500;

    while (openSet.size > 0 && iterations++ < maxIterations) {
      // Obtener nodo con menor f
      let current: PathNode | null = null;
      let lowestF = Infinity;
      for (const node of openSet.values()) {
        if (node.f < lowestF) {
          lowestF = node.f;
          current = node;
        }
      }

      if (!current) break;

      const currentKey = `${current.x},${current.y}`;
      if (Math.hypot(current.x - snappedEndX, current.y - snappedEndY) <= this.gridSize) {
        // Hemos llegado
        return this.reconstructPath(current, { x: validEnd.x, y: validEnd.y });
      }

      openSet.delete(currentKey);
      closedSet.add(currentKey);

      const dist = this.heuristic(current.x, current.y, snappedEndX, snappedEndY);
      if (dist < minDistanceToEnd) {
        minDistanceToEnd = dist;
        closestNode = current;
      }

      for (const dir of directions) {
        const nx = current.x + dir.dx * this.gridSize;
        const ny = current.y + dir.dy * this.gridSize;
        const neighborKey = `${nx},${ny}`;

        if (closedSet.has(neighborKey)) continue;
        if (!this.isPositionValid(nx, ny)) continue;

        // Evitar cortar esquinas diagonales
        if (dir.dx !== 0 && dir.dy !== 0) {
          if (!this.isPositionValid(current.x + dir.dx * this.gridSize, current.y) ||
              !this.isPositionValid(current.x, current.y + dir.dy * this.gridSize)) {
            continue;
          }
        }

        const tentativeG = current.g + dir.cost;
        const existingNeighbor = openSet.get(neighborKey);

        if (!existingNeighbor || tentativeG < existingNeighbor.g) {
          const neighborNode: PathNode = {
            x: nx,
            y: ny,
            g: tentativeG,
            h: this.heuristic(nx, ny, snappedEndX, snappedEndY),
            f: 0,
            parent: current
          };
          neighborNode.f = neighborNode.g + neighborNode.h;
          openSet.set(neighborKey, neighborNode);
        }
      }
    }

    // Si no se encontró ruta exacta, devolver ruta al punto más cercano alcanzable
    if (closestNode !== startNode) {
      return this.reconstructPath(closestNode, { x: closestNode.x, y: closestNode.y });
    }

    return [];
  }

  private reconstructPath(endNode: PathNode, finalPoint: Point): Point[] {
    const path: Point[] = [];
    let curr: PathNode | null = endNode;
    while (curr) {
      path.unshift({ x: curr.x, y: curr.y });
      curr = curr.parent;
    }
    if (path.length > 0) {
      path[path.length - 1] = finalPoint;
    }
    return this.smoothPath(path);
  }

  private smoothPath(path: Point[]): Point[] {
    if (path.length <= 2) return path;

    const smoothed: Point[] = [path[0]];
    let currentIdx = 0;

    while (currentIdx < path.length - 1) {
      let furthestIdx = currentIdx + 1;
      for (let nextIdx = path.length - 1; nextIdx > currentIdx + 1; nextIdx--) {
        if (this.hasLineOfSight(path[currentIdx], path[nextIdx])) {
          furthestIdx = nextIdx;
          break;
        }
      }
      smoothed.push(path[furthestIdx]);
      currentIdx = furthestIdx;
    }

    return smoothed;
  }

  private hasLineOfSight(p1: Point, p2: Point): boolean {
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = Math.ceil(dist / (this.gridSize / 2));
    if (steps <= 1) return true;

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = p1.x + (p2.x - p1.x) * t;
      const y = p1.y + (p2.y - p1.y) * t;
      if (!this.isPositionValid(x, y)) {
        return false;
      }
    }
    return true;
  }
}

