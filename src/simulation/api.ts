import { Vector2D } from "../lib/math/vector2d.js";
import * as sim from "./simulation.js";
import { type DrawFnc, drawQueue, nodes, struts } from "./simulation.js";
import type { Strut, Node, SaveFormat } from "./types.js";
import * as TriAl from "./triangle-alignment.js";


export const canvas = sim.canvas

export const mousePosition = sim.mousePosition



let nextId = 0
export function makeNode(position:Vector2D, velocity:Vector2D = Vector2D.n(0,0)) {
	nextId++
	while (nodes.has(nextId)) {
		nextId++
	}
	let id = nextId
	const node:Node = {
		pos:Vector2D.from(position),
		vel:Vector2D.from(velocity),
		locked:false,
	}
	nodes.set(id, node)
	return { id, node:structuredClone(node) }
}




export function connect(idA: number, idB: number, length?: number, dampening = 2, stiffness = 50) {
	const nodeA = nodes.get(idA);
	const nodeB = nodes.get(idB);
	if (!nodeA || !nodeB) return false;
	const len = length === undefined ? Vector2D.distanceTo(nodeA.pos, nodeB.pos) : length;

	const spring: Strut = {
		connection: { a: idA, b: idB },
		dampening,
		stiffness,
		length: len,
	};

	const commons = connectedTo(idA).filter(id =>
		connectedTo(idB).includes(id)
	)

	for (const common of commons) {
		TriAl.add(idA, idB, common, nodes)
	}
	
	struts.add(spring);

	return structuredClone(spring);
}




export function deleteNode(id:number){
	nodes.delete(id)

	const connecting = sim.struts.values().toArray().filter(v =>
		v.connection.a === id || v.connection.b === id
	)

	for (const c of connecting) {
		struts.delete(c)
	}
}


export function deleteStrut(idA:number, idB:number) {
	const strut = struts.values().toArray().find(s =>
		s.connection.a === idA && s.connection.b === idB
	)
	if (strut) struts.delete(strut)
}




export function getNodes() {
	return new Map<number, Node>(
		structuredClone(
			nodes
			.entries()
			.toArray()
		)
	)
}

export function getStruts() {
	return new Set<Strut>(struts.values().toArray())
}




export function moveTo(target: Vector2D, nodeId: number) {
	const node = nodes.get(nodeId);
	if (!node) return false;

	const connected = connectedStruts(nodeId);
	if (!connected) return false;


	for (const spring of connected) {
		const isA = spring.connection.a === nodeId;
		const node = nodes.get(isA ? spring.connection.b : spring.connection.a);
		if (!node) continue;
		const oldPos = Vector2D.from(node.pos);
		spring.length = Vector2D.distanceTo(target, oldPos);
	}

	node.pos = Vector2D.from(target);

	return true;
}




export function connectedStruts(nodeId: number) {
	const node = nodes.get(nodeId);
	if (!node) return [];

	return struts
	.values()
	.toArray()
	.filter(spr => 
		spr.connection.a === nodeId || spr.connection.b === nodeId
	)
	
}



export function connectedTo(nodeId:number) {
	const ids:number[] = []
	for (const strut of connectedStruts(nodeId)) {
		if (strut.connection.a === nodeId) {
			ids.push(strut.connection.b)
		} else {
			ids.push(strut.connection.a)
		}
	}
	return ids
}




export async function load(url: string) {
	const json: SaveFormat = await (await fetch(url)).json();
	const nodes = json.nodes
	const struts = json.struts
	const idMap = new Map<number, number>()

	for (const [nodeId, node] of Object.entries(nodes)) {
		const {id} = makeNode(
			Vector2D.n(node.pos.x, node.pos.y),
			Vector2D.n(node.vel.x, node.vel.y)
		)
		idMap.set(Number(nodeId), id)
	}

	for (const strut of struts) {
		const idA = idMap.get(strut.connection.a)
		const idB = idMap.get(strut.connection.a)
		if (idA === undefined || idB === undefined) continue
		connect(
			idA,
			idB,
			strut.length,
			strut.dampening,
			strut.stiffness,
		)
	}
}




export function toSave(): SaveFormat {
	return {
		nodes: structuredClone(Object.fromEntries(nodes.entries().toArray())),
		struts: structuredClone(struts.values().toArray())
	};
}




export function addToAnimationFrame(fnc: DrawFnc) {
	drawQueue.persist.add(fnc);
	return () => drawQueue.persist.delete(fnc);
}




export function closestNode(
	maxDistance = Infinity) {
	let nodes = sim.nodes.entries().toArray()
	const mPos = sim.mousePosition

	nodes = nodes.filter(([key, val]) => Vector2D.distanceTo(val.pos, mPos) < maxDistance
	)

	let distance = Infinity
	let node: [number, Node] | undefined
	for (const [id, val] of nodes) {
		const dist = Vector2D.distanceTo(val.pos, mPos)
		if (distance > dist) {
			distance = dist
			node = [id, val]
		}
	}

	return node
}




export var mouseAttached: undefined | number;

export function setMouseAttach(id?:number) {
	mouseAttached = id
}


