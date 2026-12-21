import { computed as e, createBlock as t, createCommentVNode as n, createElementBlock as r, createSlots as i, createVNode as a, defineComponent as o, guardReactiveProps as s, nextTick as c, normalizeProps as l, openBlock as u, renderList as d, renderSlot as f, shallowRef as p, unref as m, useSlots as h, watch as g, withCtx as _ } from "vue";
import { Background as v, ConnectionMode as y, Controls as b, MiniMap as x, VueFlow as S } from "@xyflow/vue";
// ../core/dist/ports.js
function C(e) {
	return {
		x: e.x + e.width / 2,
		y: e.y + e.height / 2
	};
}
// ../core/dist/viewport.js
function w(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e;
	return typeof t.x == "number" && Number.isFinite(t.x) && typeof t.y == "number" && Number.isFinite(t.y) && typeof t.zoom == "number" && Number.isFinite(t.zoom) && t.zoom > 0;
}
function T(e) {
	return w(e) ? {
		x: e.x,
		y: e.y,
		zoom: e.zoom
	} : null;
}
// ../core/dist/handles.js
var E = {
	top: "t",
	right: "r",
	bottom: "b",
	left: "l"
};
function D(e) {
	return {
		...E,
		...e
	};
}
function O(e, t, n) {
	let r = D(n), i = !1, a = e.map((e) => {
		let n = t(e.source), a = t(e.target);
		if (!n || !a) return e;
		let { sourcePort: o, targetPort: s } = function(e, t) {
			let n = C(e), r = C(t), i = r.x - n.x, a = r.y - n.y;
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
var k = {
	top: "t",
	right: "r",
	bottom: "b",
	left: "l"
};
function A(e) {
	return D(e);
}
function j(e, t, n) {
	return O(e, t, n);
}
// src/CanvasWorkbench.vue?vue&type=script&setup=true&lang.ts
var M = { class: "canvas-workbench" }, N = /*#__PURE__*/ ((e, t) => {
	let n = e.__vccOpts || e;
	for (let [e, r] of t) n[e] = r;
	return n;
})(/* @__PURE__ */ o({
	__name: "CanvasWorkbench",
	props: {
		nodes: {},
		edges: {},
		portMode: { default: "nearest" },
		portHandleIds: { default: void 0 },
		fallbackNodeSize: { default: () => ({
			width: 160,
			height: 48
		}) },
		connectionMode: { default: y.Loose },
		connectionRadius: { default: 28 },
		deleteKeyCode: { default: null },
		showBackground: {
			type: Boolean,
			default: !0
		},
		backgroundVariant: { default: "dots" },
		backgroundGap: { default: 18 },
		showMiniMap: {
			type: Boolean,
			default: !0
		},
		showControls: {
			type: Boolean,
			default: !0
		},
		controlsPosition: { default: "bottom-left" },
		fitViewOptions: { default: () => ({
			padding: .25,
			maxZoom: 1.2
		}) },
		autoFitOnInit: {
			type: Boolean,
			default: !0
		},
		loadViewport: {
			type: Function,
			default: void 0
		},
		saveViewport: {
			type: Function,
			default: void 0
		}
	},
	emits: [
		"update:nodes",
		"update:edges",
		"init",
		"node-drag",
		"node-drag-stop",
		"node-click",
		"pane-click",
		"connect",
		"edge-click",
		"viewport-change-end"
	],
	setup(o, { expose: y, emit: C }) {
		let w = o, E = C, D = h(), O = p(null), k = !1, A = e({
			get: () => w.nodes,
			set: (e) => E("update:nodes", e)
		}), N = e({
			get: () => w.edges,
			set: (e) => E("update:edges", e)
		}), P = e(() => {
			let e = {};
			for (let t of Object.keys(D)) (t.startsWith("node-") || t.startsWith("edge-")) && (e[t] = D[t]);
			return e;
		});
		function F(e) {
			let t = O.value?.getInternalNode(e), n = t?.internals.userNode ?? w.nodes.find((t) => t.id === e);
			if (!n) return null;
			let r = t ? t.internals.positionAbsolute : n.position ?? {
				x: 0,
				y: 0
			}, i = t?.measured.width ?? w.fallbackNodeSize.width, a = t?.measured.height ?? w.fallbackNodeSize.height;
			return {
				x: r.x,
				y: r.y,
				width: i,
				height: a
			};
		}
		function I() {
			if (w.portMode !== "nearest") return;
			let e = j(w.edges, F, w.portHandleIds);
			e !== w.edges && E("update:edges", e);
		}
		g(() => [w.nodes, w.edges], () => I(), { immediate: !0 });
		async function L(e) {
			let t = T(w.loadViewport?.());
			k = !0;
			try {
				t ? await e.setViewport({ ...t }) : w.autoFitOnInit && await e.fitView(w.fitViewOptions);
			} finally {
				await c(), k = !1;
			}
		}
		function R(e) {
			O.value = e, E("init", e), c(() => L(e));
		}
		function z(e) {
			I(), E("node-drag", e);
		}
		function B(e) {
			I(), E("node-drag-stop", e);
		}
		function V(e) {
			if (k) return;
			let t = T(e);
			t && (w.saveViewport?.(t), E("viewport-change-end", t));
		}
		return y({
			reassignNearestHandles: I,
			fitView: function(e) {
				return O.value?.fitView(e ?? w.fitViewOptions) ?? Promise.resolve(!1);
			},
			setViewport: function(e) {
				return O.value?.setViewport({ ...e }) ?? Promise.resolve(!1);
			},
			getViewport: function() {
				let e = O.value?.getViewport?.();
				return e ? T(e) : null;
			},
			getInstance: () => O.value
		}), (e, o) => (u(), r("div", M, [a(m(S), {
			nodes: A.value,
			"onUpdate:nodes": o[0] ||= (e) => A.value = e,
			edges: N.value,
			"onUpdate:edges": o[1] ||= (e) => N.value = e,
			"delete-key-code": w.deleteKeyCode,
			"connection-mode": w.connectionMode,
			"connection-radius": w.connectionRadius,
			onInit: R,
			onNodeDrag: z,
			onNodeDragStop: B,
			onNodeClick: o[2] ||= (e) => E("node-click", e),
			onPaneClick: o[3] ||= (e) => E("pane-click", e),
			onConnect: o[4] ||= (e) => E("connect", e),
			onEdgeClick: o[5] ||= (e) => E("edge-click", e),
			onViewportChangeEnd: V
		}, i({
			default: _(() => [
				w.showBackground ? (u(), t(m(v), {
					key: 0,
					variant: w.backgroundVariant,
					gap: w.backgroundGap
				}, null, 8, ["variant", "gap"])) : n("", !0),
				w.showMiniMap ? (u(), t(m(x), {
					key: 1,
					pannable: "",
					zoomable: ""
				})) : n("", !0),
				w.showControls ? (u(), t(m(b), {
					key: 2,
					position: w.controlsPosition
				}, null, 8, ["position"])) : n("", !0)
			]),
			_: 2
		}, [d(P.value, (t, n) => ({
			name: n,
			fn: _((t) => [f(e.$slots, n, l(s(t ?? {})), void 0, !0)])
		}))]), 1032, [
			"nodes",
			"edges",
			"delete-key-code",
			"connection-mode",
			"connection-radius"
		]), f(e.$slots, "overlay", {}, void 0, !0)]));
	}
}), [["__scopeId", "data-v-e9ab7acc"]]);
export { N as CanvasWorkbench, k as DEFAULT_PORT_HANDLE_IDS, j as assignNearestEdgeHandles, A as resolvePortHandleIds };
