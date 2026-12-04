import type { Vector2D } from "../lib/math/vector2d.js";


export type Node = {
	pos:   Vector2D;
	vel:   Vector2D;
	locked:boolean;
};


export type Strut = {
	length: number;
	stiffness: number;
	dampening: number;
	readonly connection: { readonly a: number; readonly b: number; };
};


export type SaveFormat = {
	nodes:{[k: string]: Node;};
	struts:Strut[];
}
