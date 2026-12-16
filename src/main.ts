import { Line } from "./lib/math/line.js";
import { Vector2D } from "./lib/math/vector2d.js";
import * as Sim from "./simulation/api.js"
import type { Node, Strut } from "./simulation/types.js"
import { create, get, removeAllChildren } from "./lib/dom/util.js";
import { downloadJson } from "./lib/data/json/download.js";


const infoList = {
	el:get<HTMLUListElement>("info"),
	freeze:false,
	update: (e:MouseEvent) => {
		const rect = infoList.el.getBoundingClientRect()
		const mPos = Sim.mousePosition
		infoList.el.style.left = e.x + 10 + "px"
		infoList.el.style.top = Math.min(e.y + 10, window.innerHeight - rect.height - 50) + "px"
		removeAllChildren(infoList.el)
		for (const [id, node] of Sim.getNodes()) {
			if (Vector2D.distanceTo(node.pos, mPos) > 10) continue
			infoList.el.append(createNodeInfoButton(node, id))
		}

		for (const strut of Sim.getStruts()) {
			const a = Sim.getNodes().get(strut.connection.a)
			const b = Sim.getNodes().get(strut.connection.b)
			if (a === undefined || b === undefined) continue
			if (Line.distanceTo(Line.n(a.pos, b.pos), mPos) < 10) {
				infoList.el.append(createStrutInfoButton(strut))
			}
		}
	},
}


var mouseState:"make"|"drag"|"connect"|"delete"|"pan"|"select"|"reshape" = "make"
var interacting:number|undefined



get("select").addEventListener("click", () => {
	mouseState = "select"
	interacting = undefined
	infoList.freeze = false
})

get("add").addEventListener("click", () => {
	mouseState = "make"
	interacting = undefined
})

get("delete").addEventListener("click", () => {
	mouseState = "delete"
	interacting = undefined
})

get("drag").addEventListener("click", () => {
	mouseState = "drag"
	interacting = undefined
})

get("connect").addEventListener("click", () => {
	mouseState = "connect"
	interacting = undefined
})

get("reshape").addEventListener("click", () => {
	mouseState = "reshape"
	interacting = undefined
})




window.addEventListener("keydown", e => {	
	switch (e.code) {
		case "Escape":
			console.log("escape");
			interacting = undefined
			Sim.setMouseAttach()
			break;
	}
})




Sim.canvas.addEventListener("click", e => {
	if (mouseState === "make") {
		const ids = validConnections().map(v => v[0])
		const data = Sim.makeNode(Sim.mousePosition)
		for (const id of ids) {
			Sim.connect(data.id, id)
		}
	}


	if (mouseState === "drag") {
		if (Sim.mouseAttached !== undefined) {
			Sim.setMouseAttach()
			return
		}
		let closest = Sim.closestNode(10)
		if (!closest) return
		Sim.setMouseAttach(closest[0])
	}


	if (mouseState === "delete") {
		const node = Sim.closestNode(10)

		if (node === undefined) {
			const strut = closestStrut(10)
			if (strut === undefined) return
			Sim.deleteStrut(strut.connection.a, strut.connection.b)
			return
		}

		const id = node[0]
		Sim.deleteNode(id)
	}


	if (mouseState === "connect") {
		const node = Sim.closestNode(10)
		if (node === undefined) return
		if (interacting === undefined) {
			interacting = node[0]
			return
		}

		Sim.connect(node[0], interacting)
		interacting = undefined
	}


	if (mouseState === "reshape") {
		const closest = Sim.closestNode(10)
		if (!closest) return

		interacting = closest[0]
	}

	if (mouseState === "select") {
		infoList.freeze = !infoList.freeze
		if (!infoList.freeze) infoList.update(e)
	}
})



const mousePos = get("mouse-pos")
Sim.canvas.addEventListener("mousemove", e => {
	mousePos.textContent = `${Sim.mousePosition.x}, ${Sim.mousePosition.y}`

	if (mouseState === "select" && !infoList.freeze) infoList.update(e)

	if (mouseState === "reshape" && interacting) Sim.moveTo(Sim.mousePosition, interacting)
})




Sim.addToAnimationFrame(ctx => {
	const mPos = Sim.mousePosition

	if (mouseState === "make") {
		for (const [id, node] of validConnections()) {
			ctx.beginPath()
			ctx.moveTo(mPos.x, mPos.y)
			ctx.lineTo(node.pos.x, node.pos.y)
			ctx.stroke()
		}
	}

	for (const [id, node] of Sim.getNodes()) {
		if (id !== interacting) continue
		ctx.beginPath()
		ctx.moveTo(node.pos.x, node.pos.y)
		ctx.lineTo(mPos.x, mPos.y)
		ctx.stroke()
	}
})




function validConnections() {
	const results:[number, Node][] = []
	const mPos = Sim.mousePosition
	for (const node of Sim.getNodes()) {
		if (Vector2D.distanceTo(node[1].pos, mPos) < 100) {
			results.push(node)
		}
	}
	return results
}




function closestStrut(maxDistance = Infinity) {
	let spr = Sim.getStruts().values().toArray()
	const mPos = Sim.mousePosition
	const struts = spr.map(val => {
		const nodeA = Sim.getNodes().get(val.connection.a)
		const nodeB = Sim.getNodes().get(val.connection.b)
		if (!nodeA || !nodeB) return null
		return {
			strut:   val,
			dist: Line.distanceTo(Line.n(nodeA.pos, nodeB.pos), mPos),
		}
	}).filter(val =>
		val !== null
	).filter(val =>
		val.dist < maxDistance
	)

	if (struts.length === 0) return

	let distance = Infinity
	let strut
	for (const val of struts) {
		if (distance > val.dist) {
			distance = val.dist
			strut = val.strut
		}
	}

	return strut
}




get("save").addEventListener("click", () => {
	console.log(Sim.toSave());
	downloadJson(Sim.toSave(), "save.json")
	interacting = undefined
})




get("load").addEventListener("click", () => {
	let path = prompt("enter file path")
	if (path === null) path = ""
	Sim.load("/saves/" + path)
	interacting = undefined
})




const inputs = {
	target:null as null|Node|Strut,
	nodeId:get("node-id"),
	nodeLock:{
		wrap:get("node-lock"),
		inp:get<HTMLInputElement>("node-lock-input"),
	},
	strutLength:{
		wrap:get("strut-length"),
		inp:get<HTMLInputElement>("strut-length-input"),
	},
	strutStiffness:get("strut-stiffness"),
	strutDampening:get("strut-dampening"),
	strutConnection:get("strut-connection"),
	tags:{
		wrap:get("tags"),
		inp:get<HTMLInputElement>("tags-input")
	}
}

inputs.nodeLock.inp.addEventListener("input", () => {
	if (inputs.target === null) return
	if ("locked" in inputs.target) inputs.target.locked = inputs.nodeLock.inp.checked
})

inputs.strutLength.inp.addEventListener("input", () => {
	if (inputs.target === null) return
	if ("length" in inputs.target) inputs.target.length = Number(inputs.strutLength.inp.value)
})

inputs.tags.inp.addEventListener("input", () => {
	if (inputs.target === null) return
	inputs.target.tags = inputs.tags.inp.value.replaceAll(" ", "").split(",")
})

function createNodeInfoButton(node:Node, id:number):HTMLButtonElement {
	const btn = create("button")
	btn.textContent = id.toString()
	btn.addEventListener("click", e => {
		e.stopPropagation()
		inputs.target = node
		inputs.nodeId.textContent = id.toString()
		inputs.nodeLock.wrap.style.display = ""
		inputs.nodeLock.inp.checked = node.locked
		inputs.strutLength.wrap.style.display = "none"
		inputs.strutStiffness.textContent = ""
		inputs.strutDampening.textContent = ""
		inputs.strutConnection.textContent = ""
		inputs.tags.wrap.style.display = ""
		inputs.tags.inp.value = node.tags.join(",")
		removeAllChildren(infoList.el)
		infoList.freeze = false
	})
	return btn
}

function createStrutInfoButton(strut:Strut):HTMLButtonElement {
	const btn = create("button")
	btn.textContent = strut.connection.a + "|" + strut.connection.b
	btn.addEventListener("click", e => {
		e.stopPropagation()
		inputs.target = strut
		inputs.nodeId.textContent = ""
		inputs.nodeLock.wrap.style.display = "none"
		inputs.strutLength.wrap.style.display = ""
		inputs.strutLength.inp.value = strut.length.toString()
		inputs.strutStiffness.textContent = strut.stiffness.toString()
		inputs.strutDampening.textContent = strut.dampening.toString()
		inputs.strutConnection.textContent = strut.connection.a + "|" + strut.connection.b
		inputs.tags.wrap.style.display = ""
		inputs.tags.inp.value = strut.tags.join(",")
		removeAllChildren(infoList.el)
		infoList.freeze = false
	})
	return btn
}
