import { computed as e, createBlock as t, createCommentVNode as n, createElementBlock as r, createSlots as i, createVNode as a, defineComponent as o, guardReactiveProps as s, mergeProps as c, nextTick as l, normalizeClass as u, normalizeProps as d, normalizeStyle as f, openBlock as p, renderList as m, renderSlot as h, shallowRef as g, unref as _, useAttrs as v, useSlots as y, watch as b, withCtx as x } from "vue";
import { Background as S, ConnectionMode as C, Controls as w, MiniMap as T, VueFlow as E } from "@xyflow/vue";
// ../core/dist/ports.js
function D(e) {
	return {
		x: e.x + e.width / 2,
		y: e.y + e.height / 2
	};
}
// ../core/dist/viewport.js
function O(e) {
	if (typeof e != "object" || !e) return !1;
	let t = e;
	return typeof t.x == "number" && Number.isFinite(t.x) && typeof t.y == "number" && Number.isFinite(t.y) && typeof t.zoom == "number" && Number.isFinite(t.zoom) && t.zoom > 0;
}
function k(e) {
	return O(e) ? {
		x: e.x,
		y: e.y,
		zoom: e.zoom
	} : null;
}
// ../core/dist/handles.js
var A = {
	top: "t",
	right: "r",
	bottom: "b",
	left: "l"
};
function j(e) {
	return {
		...A,
		...e
	};
}
function M(e, t, n) {
	let r = j(n), i = !1, a = e.map((e) => {
		let n = t(e.source), a = t(e.target);
		if (!n || !a) return e;
		let { sourcePort: o, targetPort: s } = function(e, t) {
			let n = D(e), r = D(t), i = r.x - n.x, a = r.y - n.y;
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
var N = {
	top: "t",
	right: "r",
	bottom: "b",
	left: "l"
};
function P(e) {
	return j(e);
}
function F(e, t, n) {
	return M(e, t, n);
}
// src/CanvasWorkbench.vue
var I = /*#__PURE__*/ ((e, t) => {
	let n = e.__vccOpts || e;
	for (let [e, r] of t) n[e] = r;
	return n;
})(/* @__PURE__ */ o({
	inheritAttrs: !1,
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
		connectionMode: { default: C.Loose },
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
		},
		backgroundProps: { default: () => ({}) },
		controlsProps: { default: () => ({}) },
		minimapProps: { default: () => ({}) }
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
	setup(o, { expose: C, emit: D }) {
		let O = o, A = v(), j = e(() => {
			let { class: e, style: t, ...n } = A;
			return n;
		}), M = D, N = y(), P = g(null), I = !1, L = e({
			get: () => O.nodes,
			set: (e) => M("update:nodes", e)
		}), R = e({
			get: () => O.edges,
			set: (e) => M("update:edges", e)
		}), z = e(() => {
			let e = {};
			for (let t of Object.keys(N)) (t.startsWith("node-") || t.startsWith("edge-")) && (e[t] = N[t]);
			return e;
		});
		function B(e) {
			let t = P.value?.getInternalNode(e), n = t?.internals.userNode ?? O.nodes.find((t) => t.id === e);
			if (!n) return null;
			let r = t ? t.internals.positionAbsolute : n.position ?? {
				x: 0,
				y: 0
			}, i = t?.measured.width ?? O.fallbackNodeSize.width, a = t?.measured.height ?? O.fallbackNodeSize.height;
			return {
				x: r.x,
				y: r.y,
				width: i,
				height: a
			};
		}
		function V() {
			if (O.portMode !== "nearest") return;
			let e = F(O.edges, B, O.portHandleIds);
			e !== O.edges && M("update:edges", e);
		}
		b(() => [O.nodes, O.edges], () => V(), { immediate: !0 });
		async function H(e) {
			let t = k(O.loadViewport?.());
			I = !0;
			try {
				t ? await e.setViewport({ ...t }) : O.autoFitOnInit && await e.fitView(O.fitViewOptions);
			} finally {
				await l(), I = !1;
			}
		}
		function U(e) {
			P.value = e, M("init", e), l(() => H(e));
		}
		function W(e) {
			V(), M("node-drag", e);
		}
		function G(e) {
			V(), M("node-drag-stop", e);
		}
		function K(e) {
			if (I) return;
			let t = k(e);
			t && (O.saveViewport?.(t), M("viewport-change-end", t));
		}
		return C({
			reassignNearestHandles: V,
			fitView: function(e) {
				return P.value?.fitView(e ?? O.fitViewOptions) ?? Promise.resolve(!1);
			},
			setViewport: function(e) {
				return P.value?.setViewport({ ...e }) ?? Promise.resolve(!1);
			},
			getViewport: function() {
				let e = P.value?.getViewport?.();
				return e ? k(e) : null;
			},
			getInstance: () => P.value
		}), (e, o) => (p(), r("div", {
			class: u(["canvas-workbench", _(A).class]),
			style: f(_(A).style)
		}, [a(_(E), c({
			nodes: L.value,
			"onUpdate:nodes": o[0] ||= (e) => L.value = e,
			edges: R.value,
			"onUpdate:edges": o[1] ||= (e) => R.value = e
		}, j.value, {
			"delete-key-code": O.deleteKeyCode,
			"connection-mode": O.connectionMode,
			"connection-radius": O.connectionRadius,
			onInit: U,
			onNodeDrag: W,
			onNodeDragStop: G,
			onNodeClick: o[2] ||= (e) => M("node-click", e),
			onPaneClick: o[3] ||= (e) => M("pane-click", e),
			onConnect: o[4] ||= (e) => M("connect", e),
			onEdgeClick: o[5] ||= (e) => M("edge-click", e),
			onViewportChangeEnd: K
		}), i({
			default: x(() => [
				O.showBackground ? (p(), t(_(S), c({
					key: 0,
					variant: O.backgroundVariant,
					gap: O.backgroundGap
				}, O.backgroundProps), null, 16, ["variant", "gap"])) : n("", !0),
				O.showMiniMap ? (p(), t(_(T), c({
					key: 1,
					pannable: "",
					zoomable: ""
				}, O.minimapProps), null, 16)) : n("", !0),
				O.showControls ? (p(), t(_(w), c({
					key: 2,
					position: O.controlsPosition
				}, O.controlsProps), null, 16, ["position"])) : n("", !0)
			]),
			_: 2
		}, [m(z.value, (t, n) => ({
			name: n,
			fn: x((t) => [h(e.$slots, n, d(s(t ?? {})), void 0, !0)])
		}))]), 1040, [
			"nodes",
			"edges",
			"delete-key-code",
			"connection-mode",
			"connection-radius"
		]), h(e.$slots, "overlay", {}, void 0, !0)], 6));
	}
}), [["__scopeId", "data-v-75b0395f"]]);
export { I as CanvasWorkbench, N as DEFAULT_PORT_HANDLE_IDS, F as assignNearestEdgeHandles, P as resolvePortHandleIds };
