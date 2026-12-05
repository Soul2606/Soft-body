import * as Sim from "./simulation/api.js"
import type { Node, Strut } from "./simulation/types.js"
import { create, get } from "./lib/dom/util.js";

const command = get<HTMLInputElement>("cli")
const output = get<HTMLDivElement>("cli-output")

function log(message:string) {
	const span = create("span")
	span.textContent = message
	output.append(span)
}

command.addEventListener("keydown", e => {
	if (e.key !== "Enter") return
	
	const args = command.value.split(" ").filter(s => s !== "")
	command.value = ""
	console.log("args", args);
	

	switch (args[0]) {
		case "scale":
		case "add":
			let num:string|undefined|number = args[2]
			if (Number.isFinite(Number(num))) {
				num = Number(num)
			} else {
				return
			}
			
			const tag = String(args[1])
			const struts = Array.from(Sim.getStruts().values())
			.filter(s => s.tags.includes(tag))
			
			if (args[0] === "scale") {
				for (const strut of struts) {
					strut.length = Math.max(0, strut.length * num)
				}
				log("scaled struts")
			} else {
				for (const strut of struts) {
					strut.length = Math.max(0, strut.length + num)
				}
				log("changed struts")
			}
			
			break;
		default:
			log("command does not exist")
			break;
	}
})
