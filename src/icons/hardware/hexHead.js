import { atSide, hexagonFaceEdgeDistanceFromAxis, mirroredHorizontalStrokes, verticalStroke } from './lyingPiece.js';

export function hexHeadEdge(head, shankRadius, side) {
  return [
    atSide(0, head.radius - head.chamfer, side),
    atSide(head.chamfer, head.radius, side),
    atSide(head.depth, head.radius, side),
    atSide(head.depth, shankRadius, side),
  ];
}

export function hexHeadStrokes(head, shankRadius) {
  const chamferLine = verticalStroke(head.chamfer, head.radius);
  const faceEdges = mirroredHorizontalStrokes({
    from: head.chamfer,
    to: head.depth,
    distanceFromAxis: hexagonFaceEdgeDistanceFromAxis(head.radius),
  });
  const headEndLine = verticalStroke(head.depth, shankRadius);
  return [...chamferLine, ...faceEdges, ...headEndLine];
}
