import { forwardRef as e, useCallback as t, useEffect as n, useImperativeHandle as r, useMemo as i, useRef as a } from "react";
import { Background as o, BackgroundVariant as s, ConnectionMode as c, Controls as l, EdgeChangeset as u, MiniMap as d, ReactFlow as f, ReactFlowProvider as p } from "@xyflow/react";
import { jsx as m, jsxs as h } from "react/jsx-runtime";
// ../core/dist/ports.js
function g(e) {
	return {
		x: e.x + e.width / 2,
		y: e.y + e.height / 2
	};
}
// ../core/dist/viewport.js
function _(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e;
	return typeof t.x == "number" && Number.isFinite(t.x) && typeof t.y == "number" && Number.isFinite(t.y) && typeof t.zoom == "number" && Number.isFinite(t.zoom) && t.zoom > 0;
}
function v(e) {
	return _(e) ? {
		x: e.x,
		y: e.y,
		zoom: e.zoom
	} : null;
}
// ../core/dist/handles.js
var y = {
	top: "t",
	right: "r",
	bottom: "b",
	left: "l"
};
function b(e) {
	return {
		...y,
		...e
	};
}
function x(e, t, n) {
	let r = b(n), i = !1, a = e.map((e) => {
		let n = t(e.source), a = t(e.target);
		if (!n || !a) return e;
		let { sourcePort: o, targetPort: s } = function(e, t) {
			let n = g(e), r = g(t), i = r.x - n.x, a = r.y - n.y;
			return Math.abs(i) >= Math.abs(a) ? i >= 0 ? {
				sourcePort: "right",
				targetPort: "left"
			} : {
				sourcePort: "left",
				targetPort: "right"
			} : a >= 0 ? {
				sourcePort: "bottom",
				targetPort: "top"
			} : {
				sourcePort: "top",
				targetPort: "bottom"
			};
		}(n, a), c = r[o], l = r[s];
		return e.sourceHandle === c && e.targetHandle === l ? e : (i = !0, {
			...e,
			sourceHandle: c,
			targetHandle: l
		});
	});
	return i ? a : e;
}
// src/handles.ts
var S = {
	top: "t",
	right: "r",
	bottom: "b",
	left: "l"
};
function C(e) {
	return b(e);
}
function w(e, t, n) {
	return x(e, t, n);
}
// src/CanvasWorkbench.tsx
var T = {
	width: 160,
	height: 48
}, E = {
	padding: .25,
	maxZoom: 1.2
};
function D(e) {
	let { nodes: p, edges: g, className: _, style: y, children: b, portMode: x = "nearest", portHandleIds: S, fallbackNodeSize: C = T, autoFitOnInit: D = !0, loadViewport: O, saveViewport: k, onViewportChangeEnd: A, showBackground: j = !0, backgroundProps: M, showControls: N = !0, controlsProps: P, showMiniMap: F = !0, minimapProps: I, fitView: L, fitViewOptions: R, onInit: z, onMoveEnd: B, onNodeDrag: V, onNodeDragStop: H, connectionMode: U = c.Loose, connectionRadius: W = 28, deleteKeyCode: G = null, forwardedRef: K, ...q } = e, J = a(null), Y = a(!0), X = i(() => v(O?.()), [O]), Z = R ?? E, Q = t((e) => {
		let t = J.current?.getInternalNode(e), n = t?.internals.userNode ?? p.find((t) => t.id === e);
		if (!n) return null;
		let r = t ? t.internals.positionAbsolute : n.position ?? {
			x: 0,
			y: 0
		}, i = t?.measured.width ?? C.width, a = t?.measured.height ?? C.height;
		return {
			x: r.x,
			y: r.y,
			width: i,
			height: a
		};
	}, [
		p,
		C.width,
		C.height
	]), $ = t(() => {
		if (x !== "nearest" || typeof q.onEdgesChange != "function") return;
		let e = w(g, Q, S);
		if (e === g) return;
		let t = new Map(g.map((e) => [e.id, e])), n = new u(e.filter((e) => e !== t.get(e.id)).map((e) => ({
			id: e.id,
			type: "replace",
			item: e
		})));
		n.isEmpty() || q.onEdgesChange(n);
	}, [
		x,
		g,
		Q,
		S,
		q.onEdgesChange
	]);
	n(() => {
		$();
	}, [
		p,
		g,
		$
	]);
	let ee = t((e) => {
		J.current = e, z?.(e);
		let t = () => {
			Y.current = !1;
		};
		typeof requestAnimationFrame == "function" ? requestAnimationFrame(() => requestAnimationFrame(t)) : setTimeout(t, 0);
	}, [z]), te = t((e, t) => {
		if (!Y.current) {
			let e = v(t);
			e && (k?.(e), A?.(e));
		}
		B?.(e, t);
	}, [
		k,
		A,
		B
	]), ne = t((e, t, n) => {
		$(), V?.(e, t, n);
	}, [$, V]), re = t((e, t, n) => {
		$(), H?.(e, t, n);
	}, [$, H]);
	return r(K, () => ({
		reassignNearestHandles: $,
		fitView: (e) => J.current?.fitView(e) ?? Promise.resolve(!1),
		setViewport: (e) => J.current?.setViewport({ ...e }) ?? Promise.resolve(!1),
		getViewport: () => v(J.current?.getViewport()),
		getInstance: () => J.current
	}), [$]), /* @__PURE__ */ m("div", {
		className: ["canvas-workbench", _].filter(Boolean).join(" "),
		style: y,
		children: /* @__PURE__ */ h(f, {
			...q,
			nodes: p,
			edges: g,
			connectionMode: U,
			connectionRadius: W,
			deleteKeyCode: G,
			defaultViewport: X ?? void 0,
			fitView: X ? !1 : L ?? D,
			fitViewOptions: Z,
			onInit: ee,
			onMoveEnd: te,
			onNodeDrag: ne,
			onNodeDragStop: re,
			children: [
				j && /* @__PURE__ */ m(o, {
					variant: s.Dots,
					gap: 18,
					...M
				}),
				N && /* @__PURE__ */ m(l, { ...P }),
				F && /* @__PURE__ */ m(d, {
					pannable: !0,
					zoomable: !0,
					...I
				}),
				b
			]
		})
	});
}
var O = e(function(e, t) {
	return /* @__PURE__ */ m(p, { children: /* @__PURE__ */ m(D, {
		...e,
		forwardedRef: t
	}) });
});
export { O as CanvasWorkbench, O as DefaultCanvasWorkbench, S as DEFAULT_PORT_HANDLE_IDS, w as assignNearestEdgeHandles, C as resolvePortHandleIds };
