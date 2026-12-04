import type { Vector2D } from "../lib/math/vector2d.js";


export type Node = {
	pos:   Vector2D;
	vel:   Vector2D;
	locked:boolean;
	tags:string[]
};


export type Strut = {
	readonly connection: { readonly a: number; readonly b: number; };
	length: number;
	stiffness: number;
	dampening: number;
	tags:string[]
};


export type SaveFormat = {
	nodes:{[k: string]: Node;};
	struts:Strut[];
}
