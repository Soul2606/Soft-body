import { Vector2D } from "./vector2d.js";

export type Line = {
	a:Vector2D
	b:Vector2D
}

export const Line = {
	n,
	from,
	length,
	midpoint,
	toVec,
	traceOnPoint,
	orient,
	distanceTo,
}

function n(a:Vector2D, b:Vector2D):Line {
	return {
		a:Vector2D.from(a), 
		b:Vector2D.from(b),
	}
}

function from(l:Line) {
	return {
		a:Vector2D.from(l.a), 
		b:Vector2D.from(l.b),
	}
}

function length(l:Line):number
function length(l:Line, v:number):Line

function length(l:Line, v?:number) {
	if (v===undefined) {
		return Vector2D.distanceTo(l.a, l.b)
	}
	const center = midpoint(l)
	const dir = toVec(l)

	const half = v / 2

	return {
		a: Vector2D.sub(center, Vector2D.scale(dir, half)),
		b: Vector2D.add(center, Vector2D.scale(dir, half)),
	} satisfies Line
}

function midpoint(l:Line) {
	return Vector2D.scale(Vector2D.add(l.a, l.b), 0.5)
}

function toVec(l:Line) {
	return Vector2D.normalized(Vector2D.sub(l.b, l.a))
}

function traceOnPoint(l:Line, p:Vector2D) {
	const epsilon = 0.0001
	return Math.abs(orient(l, p)) < epsilon
}

/**Read orient on Vector2d to lear more. */
function orient(l:Line, p:Vector2D) {
	return Vector2D.orient(p, l.a, l.b)
}

function distanceTo(l:Line, p:Vector2D):number {
	const a = l.a
	const b = l.b

	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const lenSq = dx * dx + dy * dy;

	if (lenSq === 0) {
		return Math.hypot(p.x - a.x, p.y - a.y);
	}

	const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
	const projX = a.x + t * dx;
	const projY = a.y + t * dy;

	return Math.hypot(p.x - projX, p.y - projY);
}

function closestPoint(l:Line, p:Vector2D):
{
	infinite:Vector2D
	segment:Vector2D
}
{
	const a = l.a
	const b = l.b
	const abX = b.x - a.x;
	const abY = b.y - a.y;

	const apX = p.x - a.x;
	const apY = p.y - a.y;

	// Squared length of AB
	const abLenSq = abX * abX + abY * abY;

	// Edge case: A and B are the exact same point
	if (abLenSq === 0) return {
		infinite:Vector2D.n(a.x, a.y),
		segment:Vector2D.n(a.x, a.y),
	};

	// Projection scalar t
	const t = (apX * abX + apY * abY) / abLenSq;

	// In segment
	const s = Math.max(0, Math.min(1, t));	

	return {
		infinite:{
			x: a.x + t * abX,
			y: a.y + t * abY
		},
		segment:{
			x: a.x + s * abX,
			y: a.y + s * abY
		},
	};
}

