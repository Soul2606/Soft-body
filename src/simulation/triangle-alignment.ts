import { Line } from "../lib/math/line.js"
import { Vector2D } from "../lib/math/vector2d.js"
import type { Node } from "./types"

type Triangle = {
	a:number,
	b:number,
	c:number
}

let triangles:Triangle[] = []


export function add(node0:number, node1:number, node2:number, nodes:Map<number, Node>) {
	triangles.push(clockwise({a:node0, b:node1, c:node2}, nodes))
}

export function correct(nodes:Map<number, Node>) {
	const valid:Triangle[] = []
	for (const triangle of triangles) {
		const n0 = nodes.get(triangle.a)
		const n1 = nodes.get(triangle.b)
		const n2 = nodes.get(triangle.c)
		if (!n0 || !n1 || !n2) continue
		
		if (
			isClockwise(n0, n1, n2)
		) {
			valid.push(triangle)
			continue
		}

		const candidates = [
			{
				line:Line.n(n0.pos, n1.pos),
				opp:n2,
				nodes:{a:n0, b:n1}
			},
			{
				line:Line.n(n1.pos, n2.pos),
				opp:n0,
				nodes:{a:n1, b:n2}
			},
			{
				line:Line.n(n2.pos, n0.pos),
				opp:n1,
				nodes:{a:n2, b:n0}
			},
		]

		const group = candidates.filter(e => !e.opp.locked)

		if (group.length === 0) {
			console.warn("Incorrect triangle with all locked nodes", triangle);
			continue
		}

		valid.push(triangle)

		group.sort((a,b) => 
			Line.length(a.line) - Line.length(b.line)
		)

		// {line:Line at edge as line object, opp: the opposing node, nodes: the two nodes making up the line}
		const long = group.at(-1)!
	
		long.opp.pos = reflectPoint(
			long.opp.pos,
			long.line.a,
			long.line.b
		)

		const average = Vector2D.scale(Vector2D.add(long.opp.vel, Vector2D.add(long.nodes.a.vel, long.nodes.b.vel)), 1/3)
	
		long.opp.vel = Vector2D.from(average)
		long.nodes.a.vel = Vector2D.from(average)
		long.nodes.b.vel = Vector2D.from(average)
	}

	triangles = valid
}




function isClockwise(node0:Node, node1:Node, node2:Node) {
	const l = Line.n(node0.pos, node1.pos);
	return Line.orient(l, node2.pos) < 0
}




function clockwise(triangle:Triangle, nodes:Map<number, Node>):Triangle {
	const n0 = nodes.get(triangle.a)
	const n1 = nodes.get(triangle.b)
	const n2 = nodes.get(triangle.c)
	if (!n0 || !n1 || !n2) throw new Error("error");

	if (isClockwise(n0, n1, n2)) {
		return {
			a:triangle.a,
			b:triangle.b,
			c:triangle.c,
		}
	} else {
		return {
			a:triangle.a,
			b:triangle.c,
			c:triangle.b,
		}
	}
}


function reflectPoint(
	p: Vector2D,
	a: Vector2D,
	b: Vector2D
): Vector2D {
	const dx = b.x - a.x
	const dy = b.y - a.y

	const t = (
		(p.x - a.x) * dx +
		(p.y - a.y) * dy
	) / (dx * dx + dy * dy)

	const x = a.x + t * dx
	const y = a.y + t * dy

	return Vector2D.n(
		2 * x - p.x,
		2 * y - p.y
	)
}
