// \0rolldown/runtime.js
var e = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), 
// node_modules/scheduler/cjs/scheduler.production.js
c = /* @__PURE__ */ e(((e) => {
	function t(e, t) {
		var n = e.length;
		for (e.push(t); 0 < n;) {
			var r = n - 1 >>> 1, a = e[r];
			if (0 < i(a, t)) e[r] = t, e[n] = a, n = r;
			else break;
		}
	}
	function n(e) {
		return e.length === 0 ? null : e[0];
	}
	function r(e) {
		if (e.length === 0) return null;
		var t = e[0], n = e.pop();
		if (n !== t) {
			e[0] = n;
			for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
				var s = 2 * (r + 1) - 1, c = e[s], l = s + 1, u = e[l];
				if (0 > i(c, n)) l < a && 0 > i(u, c) ? (e[r] = u, e[l] = n, r = l) : (e[r] = c, e[s] = n, r = s);
				else if (l < a && 0 > i(u, n)) e[r] = u, e[l] = n, r = l;
				else break;
			}
		}
		return t;
	}
	function i(e, t) {
		var n = e.sortIndex - t.sortIndex;
		return n === 0 ? e.id - t.id : n;
	}
	if (e.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
		var a = performance;
		e.unstable_now = function() {
			return a.now();
		};
	} else {
		var o = Date, s = o.now();
		e.unstable_now = function() {
			return o.now() - s;
		};
	}
	var c = [], l = [], u = 1, d = null, f = 3, p = !1, m = !1, h = !1, g = !1, _ = typeof setTimeout == "function" ? setTimeout : null, v = typeof clearTimeout == "function" ? clearTimeout : null, y = typeof setImmediate < "u" ? setImmediate : null;
	function b(e) {
		for (var i = n(l); i !== null;) {
			if (i.callback === null) r(l);
			else if (i.startTime <= e) r(l), i.sortIndex = i.expirationTime, t(c, i);
			else break;
			i = n(l);
		}
	}
	function ee(e) {
		if (h = !1, b(e), !m) {
			if (n(c) !== null) m = !0, te || (te = !0, oe());
			else {
				var t = n(l);
				t !== null && le(ee, t.startTime - e);
			}
		}
	}
	var te = !1, ne = -1, x = 5, re = -1;
	function ie() {
		return g ? !0 : !(e.unstable_now() - re < x);
	}
	function ae() {
		if (g = !1, te) {
			var t = e.unstable_now();
			re = t;
			var i = !0;
			try {
				e: {
					m = !1, h && (h = !1, v(ne), ne = -1), p = !0;
					var a = f;
					try {
						t: {
							for (b(t), d = n(c); d !== null && !(d.expirationTime > t && ie());) {
								var o = d.callback;
								if (typeof o == "function") {
									d.callback = null, f = d.priorityLevel;
									var s = o(d.expirationTime <= t);
									if (t = e.unstable_now(), typeof s == "function") {
										d.callback = s, b(t), i = !0;
										break t;
									}
									d === n(c) && r(c), b(t);
								} else r(c);
								d = n(c);
							}
							if (d !== null) i = !0;
							else {
								var u = n(l);
								u !== null && le(ee, u.startTime - t), i = !1;
							}
						}
						break e;
					} finally {
						d = null, f = a, p = !1;
					}
					i = void 0;
				}
			} finally {
				i ? oe() : te = !1;
			}
		}
	}
	var oe;
	if (typeof y == "function") oe = function() {
		y(ae);
	};
	else if (typeof MessageChannel < "u") {
		var se = new MessageChannel(), ce = se.port2;
		se.port1.onmessage = ae, oe = function() {
			ce.postMessage(null);
		};
	} else oe = function() {
		_(ae, 0);
	};
	function le(t, n) {
		ne = _(function() {
			t(e.unstable_now());
		}, n);
	}
	e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function(e) {
		e.callback = null;
	}, e.unstable_forceFrameRate = function(e) {
		0 > e || 125 < e ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : x = 0 < e ? Math.floor(1e3 / e) : 5;
	}, e.unstable_getCurrentPriorityLevel = function() {
		return f;
	}, e.unstable_next = function(e) {
		switch (f) {
			case 1:
			case 2:
			case 3:
				var t = 3;
				break;
			default: t = f;
		}
		var n = f;
		f = t;
		try {
			return e();
		} finally {
			f = n;
		}
	}, e.unstable_requestPaint = function() {
		g = !0;
	}, e.unstable_runWithPriority = function(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: e = 3;
		}
		var n = f;
		f = e;
		try {
			return t();
		} finally {
			f = n;
		}
	}, e.unstable_scheduleCallback = function(r, i, a) {
		var o = e.unstable_now();
		switch (typeof a == "object" && a ? (a = a.delay, a = typeof a == "number" && 0 < a ? o + a : o) : a = o, r) {
			case 1:
				var s = -1;
				break;
			case 2:
				s = 250;
				break;
			case 5:
				s = 0x3fffffff;
				break;
			case 4:
				s = 1e4;
				break;
			default: s = 5e3;
		}
		return s = a + s, r = {
			id: u++,
			callback: i,
			priorityLevel: r,
			startTime: a,
			expirationTime: s,
			sortIndex: -1
		}, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (v(ne), ne = -1) : h = !0, le(ee, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, te || (te = !0, oe()))), r;
	}, e.unstable_shouldYield = ie, e.unstable_wrapCallback = function(e) {
		var t = f;
		return function() {
			var n = f;
			f = t;
			try {
				return e.apply(this, arguments);
			} finally {
				f = n;
			}
		};
	};
})), 
// node_modules/scheduler/index.js
an = /* @__PURE__ */ e(((e, t) => {
	t.exports = c();
})), 
// node_modules/react/cjs/react.production.js
on = /* @__PURE__ */ e(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.portal"), r = Symbol.for("react.fragment"), i = Symbol.for("react.strict_mode"), a = Symbol.for("react.profiler"), o = Symbol.for("react.consumer"), s = Symbol.for("react.context"), c = Symbol.for("react.forward_ref"), l = Symbol.for("react.suspense"), u = Symbol.for("react.memo"), d = Symbol.for("react.lazy"), f = Symbol.for("react.activity"), p = Symbol.for("react.view_transition"), m = Symbol.iterator, h = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	}, g = Object.assign, _ = {};
	function v(e, t, n) {
		this.props = e, this.context = t, this.refs = _, this.updater = n || h;
	}
	function y() {}
	v.prototype.isReactComponent = {}, v.prototype.setState = function(e, t) {
		if (typeof e != "object" && typeof e != "function" && e != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, e, t, "setState");
	}, v.prototype.forceUpdate = function(e) {
		this.updater.enqueueForceUpdate(this, e, "forceUpdate");
	}, y.prototype = v.prototype;
	function b(e, t, n) {
		this.props = e, this.context = t, this.refs = _, this.updater = n || h;
	}
	var ee = b.prototype = new y();
	ee.constructor = b, g(ee, v.prototype), ee.isPureReactComponent = !0;
	var te = Array.isArray;
	function ne() {}
	var x = {
		H: null,
		A: null,
		T: null,
		S: null
	}, re = Object.prototype.hasOwnProperty;
	function ie(e, n, r) {
		var i = r.ref;
		return {
			$$typeof: t,
			type: e,
			key: n,
			ref: i === void 0 ? null : i,
			props: r
		};
	}
	function ae(e) {
		return typeof e == "object" && !!e && e.$$typeof === t;
	}
	var oe = /\/+/g;
	function se(e, t) {
		return typeof e == "object" && e && e.key != null ? function(e) {
			var t = {
				"=": "=0",
				":": "=2"
			};
			return "$" + e.replace(/[=:]/g, function(e) {
				return t[e];
			});
		}("" + e.key) : t.toString(36);
	}
	function ce(e, r, i, a, o) {
		var s = typeof e;
		(s === "undefined" || s === "boolean") && (e = null);
		var c = !1;
		if (e === null) c = !0;
		else switch (s) {
			case "bigint":
			case "string":
			case "number":
				c = !0;
				break;
			case "object": switch (e.$$typeof) {
				case t:
				case n:
					c = !0;
					break;
				case d: return c = e._init, ce(c(e._payload), r, i, a, o);
			}
		}
		if (c) return o = o(e), c = a === "" ? "." + se(e, 0) : a, te(o) ? (i = "", c != null && (i = c.replace(oe, "$&/") + "/"), ce(o, r, i, "", function(e) {
			return e;
		})) : o != null && (ae(o) && (o = function(e, t) {
			return ie(e.type, t, e.props);
		}(o, i + (o.key == null || e && e.key === o.key ? "" : ("" + o.key).replace(oe, "$&/") + "/") + c)), r.push(o)), 1;
		c = 0;
		var l = a === "" ? "." : a + ":";
		if (te(e)) for (var u = 0; u < e.length; u++) a = e[u], s = l + se(a, u), c += ce(a, r, i, s, o);
		else if (typeof (u = function(e) {
			return typeof e != "object" || !e ? null : typeof (e = m && e[m] || e["@@iterator"]) == "function" ? e : null;
		}(e)) == "function") for (e = u.call(e), u = 0; !(a = e.next()).done;) a = a.value, s = l + se(a, u++), c += ce(a, r, i, s, o);
		else if (s === "object") {
			if (typeof e.then == "function") return ce(function(e) {
				switch (e.status) {
					case "fulfilled": return e.value;
					case "rejected": throw e.reason;
					default: switch (typeof e.status == "string" ? e.then(ne, ne) : (e.status = "pending", e.then(function(t) {
						e.status === "pending" && (e.status = "fulfilled", e.value = t);
					}, function(t) {
						e.status === "pending" && (e.status = "rejected", e.reason = t);
					})), e.status) {
						case "fulfilled": return e.value;
						case "rejected": throw e.reason;
					}
				}
				throw e;
			}(e), r, i, a, o);
			throw r = String(e), Error("Objects are not valid as a React child (found: " + (r === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : r) + "). If you meant to render a collection of children, use an array instead.");
		}
		return c;
	}
	function le(e, t, n) {
		if (e == null) return e;
		var r = [], i = 0;
		return ce(e, r, "", "", function(e) {
			return t.call(n, e, i++);
		}), r;
	}
	function ue(e) {
		if (e._status === -1) {
			var t = (0, e._result)();
			t.then(function(n) {
				(e._status === 0 || e._status === -1) && (e._status = 1, e._result = n, t.status === void 0 && (t.status = "fulfilled", t.value = n));
			}, function(n) {
				(e._status === 0 || e._status === -1) && (e._status = 2, e._result = n, t.status === void 0 && (t.status = "rejected", t.reason = n));
			}), e._status === -1 && (e._status = 0, e._result = t);
		}
		if (e._status === 1) return e._result.default;
		throw e._result;
	}
	var S = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	};
	function de(e) {
		var t = x.T, n = {};
		n.types = t === null ? null : t.types, x.T = n;
		try {
			var r = e(), i = x.S;
			i !== null && i(n, r), typeof r == "object" && r && typeof r.then == "function" && r.then(ne, S);
		} catch (e) {
			S(e);
		} finally {
			t !== null && n.types !== null && (t.types = n.types), x.T = t;
		}
	}
	function fe(e) {
		var t = x.T;
		if (t !== null) {
			var n = t.types;
			n === null ? t.types = [e] : n.indexOf(e) === -1 && n.push(e);
		} else de(fe.bind(null, e));
	}
	var pe = {
		map: le,
		forEach: function(e, t, n) {
			le(e, function() {
				t.apply(this, arguments);
			}, n);
		},
		count: function(e) {
			var t = 0;
			return le(e, function() {
				t++;
			}), t;
		},
		toArray: function(e) {
			return le(e, function(e) {
				return e;
			}) || [];
		},
		only: function(e) {
			if (!ae(e)) throw Error("React.Children.only expected to receive a single React element child.");
			return e;
		}
	};
	e.Activity = f, e.Children = pe, e.Component = v, e.Fragment = r, e.Profiler = a, e.PureComponent = b, e.StrictMode = i, e.Suspense = l, e.ViewTransition = p, e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = x, e.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(e) {
			return x.H.useMemoCache(e);
		}
	}, e.addTransitionType = fe, e.cache = function(e) {
		return function() {
			return e.apply(null, arguments);
		};
	}, e.cacheSignal = function() {
		return null;
	}, e.cloneElement = function(e, t, n) {
		if (e == null) throw Error("The argument must be a React element, but you passed " + e + ".");
		var r = g({}, e.props), i = e.key;
		if (t != null) for (a in t.key !== void 0 && (i = "" + t.key), t) !re.call(t, a) || a === "key" || a === "__self" || a === "__source" || a === "ref" && t.ref === void 0 || (r[a] = t[a]);
		var a = arguments.length - 2;
		if (a === 1) r.children = n;
		else if (1 < a) {
			for (var o = Array(a), s = 0; s < a; s++) o[s] = arguments[s + 2];
			r.children = o;
		}
		return ie(e.type, i, r);
	}, e.createContext = function(e) {
		return e = {
			$$typeof: s,
			_currentValue: e,
			_currentValue2: e,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		}, e.Provider = e, e.Consumer = {
			$$typeof: o,
			_context: e
		}, e;
	}, e.createElement = function(e, t, n) {
		var r, i = {}, a = null;
		if (t != null) for (r in t.key !== void 0 && (a = "" + t.key), t) re.call(t, r) && r !== "key" && r !== "__self" && r !== "__source" && (i[r] = t[r]);
		var o = arguments.length - 2;
		if (o === 1) i.children = n;
		else if (1 < o) {
			for (var s = Array(o), c = 0; c < o; c++) s[c] = arguments[c + 2];
			i.children = s;
		}
		if (e && e.defaultProps) for (r in o = e.defaultProps) i[r] === void 0 && (i[r] = o[r]);
		return ie(e, a, i);
	}, e.createRef = function() {
		return { current: null };
	}, e.forwardRef = function(e) {
		return {
			$$typeof: c,
			render: e
		};
	}, e.isValidElement = ae, e.lazy = function(e) {
		return {
			$$typeof: d,
			_payload: {
				_status: -1,
				_result: e
			},
			_init: ue
		};
	}, e.memo = function(e, t) {
		return {
			$$typeof: u,
			type: e,
			compare: t === void 0 ? null : t
		};
	}, e.startTransition = de, e.unstable_useCacheRefresh = function() {
		return x.H.useCacheRefresh();
	}, e.use = function(e) {
		return x.H.use(e);
	}, e.useActionState = function(e, t, n) {
		return x.H.useActionState(e, t, n);
	}, e.useCallback = function(e, t) {
		return x.H.useCallback(e, t);
	}, e.useContext = function(e) {
		return x.H.useContext(e);
	}, e.useDebugValue = function() {}, e.useDeferredValue = function(e, t) {
		return x.H.useDeferredValue(e, t);
	}, e.useEffect = function(e, t) {
		return x.H.useEffect(e, t);
	}, e.useEffectEvent = function(e) {
		return x.H.useEffectEvent(e);
	}, e.useId = function() {
		return x.H.useId();
	}, e.useImperativeHandle = function(e, t, n) {
		return x.H.useImperativeHandle(e, t, n);
	}, e.useInsertionEffect = function(e, t) {
		return x.H.useInsertionEffect(e, t);
	}, e.useLayoutEffect = function(e, t) {
		return x.H.useLayoutEffect(e, t);
	}, e.useMemo = function(e, t) {
		return x.H.useMemo(e, t);
	}, e.useOptimistic = function(e, t) {
		return x.H.useOptimistic(e, t);
	}, e.useReducer = function(e, t, n) {
		return x.H.useReducer(e, t, n);
	}, e.useRef = function(e) {
		return x.H.useRef(e);
	}, e.useState = function(e) {
		return x.H.useState(e);
	}, e.useSyncExternalStore = function(e, t, n) {
		return x.H.useSyncExternalStore(e, t, n);
	}, e.useTransition = function() {
		return x.H.useTransition();
	}, e.version = "19.3.1";
})), 
// node_modules/react/index.js
i = /* @__PURE__ */ e(((e, t) => {
	t.exports = on();
})), 
// node_modules/react-dom/cjs/react-dom.production.js
a = /* @__PURE__ */ e(((e) => {
	var t = i();
	function n(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function r() {}
	var a = {
		d: {
			f: r,
			r: function() {
				throw Error(n(522));
			},
			D: r,
			C: r,
			L: r,
			m: r,
			X: r,
			S: r,
			M: r
		},
		p: 0,
		findDOMNode: null
	}, o = Symbol.for("react.portal"), s = Symbol.for("react.recoverable"), c = Symbol.for("react.optimistic_key"), l = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function u(e, t) {
		if (e === "font") return "";
		if (typeof t == "string") return t === "use-credentials" ? t : "";
	}
	e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = a, e.browser = function(e) {
		return {
			$$typeof: s,
			_reason: e
		};
	}, e.createPortal = function(e, t) {
		var r = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
		if (!t || t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11) throw Error(n(299));
		return function(e, t, n) {
			var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
			return {
				$$typeof: o,
				key: r == null ? null : r === c ? c : "" + r,
				children: e,
				containerInfo: t,
				implementation: n
			};
		}(e, t, null, r);
	}, e.flushSync = function(e) {
		var t = l.T, n = a.p;
		try {
			if (l.T = null, a.p = 2, e) return e();
		} finally {
			l.T = t, a.p = n, a.d.f();
		}
	}, e.preconnect = function(e, t) {
		typeof e == "string" && (t ? (t = t.crossOrigin, t = typeof t == "string" ? t === "use-credentials" ? t : "" : void 0) : t = null, a.d.C(e, t));
	}, e.prefetchDNS = function(e) {
		typeof e == "string" && a.d.D(e);
	}, e.preinit = function(e, t) {
		if (typeof e == "string" && t && typeof t.as == "string") {
			var n = t.as, r = u(n, t.crossOrigin), i = typeof t.integrity == "string" ? t.integrity : void 0, o = typeof t.fetchPriority == "string" ? t.fetchPriority : void 0;
			n === "style" ? a.d.S(e, typeof t.precedence == "string" ? t.precedence : void 0, {
				crossOrigin: r,
				integrity: i,
				fetchPriority: o
			}) : n === "script" && a.d.X(e, {
				crossOrigin: r,
				integrity: i,
				fetchPriority: o,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0
			});
		}
	}, e.preinitModule = function(e, t) {
		if (typeof e == "string") {
			if (typeof t == "object" && t) {
				if (t.as == null || t.as === "script") {
					var n = u(t.as, t.crossOrigin);
					a.d.M(e, {
						crossOrigin: n,
						integrity: typeof t.integrity == "string" ? t.integrity : void 0,
						nonce: typeof t.nonce == "string" ? t.nonce : void 0,
						fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0
					});
				}
			} else t ?? a.d.M(e);
		}
	}, e.preload = function(e, t) {
		if (typeof e == "string" && typeof t == "object" && t && typeof t.as == "string") {
			var n = t.as, r = u(n, t.crossOrigin);
			a.d.L(e, n, {
				crossOrigin: r,
				integrity: typeof t.integrity == "string" ? t.integrity : void 0,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0,
				type: typeof t.type == "string" ? t.type : void 0,
				fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0,
				referrerPolicy: typeof t.referrerPolicy == "string" ? t.referrerPolicy : void 0,
				imageSrcSet: typeof t.imageSrcSet == "string" ? t.imageSrcSet : void 0,
				imageSizes: typeof t.imageSizes == "string" ? t.imageSizes : void 0,
				media: typeof t.media == "string" ? t.media : void 0
			});
		}
	}, e.preloadModule = function(e, t) {
		if (typeof e == "string") {
			if (t) {
				var n = u(t.as, t.crossOrigin);
				a.d.m(e, {
					as: typeof t.as == "string" && t.as !== "script" ? t.as : void 0,
					crossOrigin: n,
					integrity: typeof t.integrity == "string" ? t.integrity : void 0,
					nonce: typeof t.nonce == "string" ? t.nonce : void 0,
					fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0
				});
			} else a.d.m(e);
		}
	}, e.requestFormReset = function(e) {
		a.d.r(e);
	}, e.unstable_batchedUpdates = function(e, t) {
		return e(t);
	}, e.useFormState = function(e, t, n) {
		return l.H.useFormState(e, t, n);
	}, e.useFormStatus = function() {
		return l.H.useHostTransitionStatus();
	}, e.version = "19.3.1";
})), 
// node_modules/react-dom/index.js
o = /* @__PURE__ */ e(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = a();
})), 
// node_modules/react-dom/cjs/react-dom-client.production.js
s = /* @__PURE__ */ e(((e) => {
	var t = an(), n = i(), r = o();
	function a(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function s(e) {
		for (var t = e, n = t; n && !n.alternate;) (t = n).flags & 4098 && (e = t.return), n = t.return;
		for (; t.return;) t = t.return;
		return t.tag === 3 ? e : null;
	}
	function c(e) {
		if (e.tag === 13) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate) !== null && (t = e.memoizedState), t !== null) return t.dehydrated;
		}
		return null;
	}
	function l(e) {
		if (e.tag === 31) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate) !== null && (t = e.memoizedState), t !== null) return t.dehydrated;
		}
		return null;
	}
	function u(e) {
		if (s(e) !== e) throw Error(a(188));
	}
	function d(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e;
		for (e = e.child; e !== null;) {
			if ((t = d(e)) !== null) return t;
			e = e.sibling;
		}
		return null;
	}
	function f(e, t, n, r, i, a) {
		for (; e !== null;) {
			if ((e.tag === 5 || e.tag === 27 || e.tag === 6) && n(e, r, i, a) || (e.tag !== 22 || e.memoizedState === null) && (t || e.tag !== 5 && e.tag !== 27) && f(e.child, t, n, r, i, a)) return !0;
			e = e.sibling;
		}
		return !1;
	}
	function p(e) {
		for (e = e.return; e !== null;) {
			if (e.tag === 3 || e.tag === 5 || e.tag === 27) return e;
			e = e.return;
		}
		return null;
	}
	function m(e) {
		var t = !1;
		for (e = e.return; e !== null && (e.tag === 4 && (t = !0), e.tag !== 3 && e.tag !== 5 && e.tag !== 27);) e = e.return;
		return t;
	}
	function h(e) {
		var t = [null, null], n = p(e);
		return n === null || g(t, e, n.child, { foundSelf: !1 }), t;
	}
	function g(e, t, n, r) {
		for (; n !== null;) {
			if (n === t) r.foundSelf = !0;
			else if (n.tag === 5 || n.tag === 27 || n.tag === 6) {
				if (r.foundSelf) return e[1] = n, !0;
				e[0] = n;
			} else if ((n.tag !== 22 || n.memoizedState === null) && g(e, t, n.child, r)) return !0;
			n = n.sibling;
		}
		return !1;
	}
	function _(e) {
		switch (e.tag) {
			case 5:
			case 27:
			case 6: return e.stateNode;
			case 3: return e.stateNode.containerInfo;
			default: throw Error(a(559));
		}
	}
	var v = null, y = null;
	function b(e, t, n) {
		return e === n || e === t && (v = e, !0);
	}
	function ee(e, t, n) {
		return e === n ? (y = e, !1) : e === t && (y !== null && (v = e), !0);
	}
	function te(e) {
		if (e === null) return null;
		do
			e = e === null ? null : e.return;
		while (e && e.tag !== 5 && e.tag !== 27 && e.tag !== 3);
		return e || null;
	}
	function ne(e, t, n) {
		for (var r = 0, i = e; i; i = n(i)) r++;
		i = 0;
		for (var a = t; a; a = n(a)) i++;
		for (; 0 < r - i;) e = n(e), r--;
		for (; 0 < i - r;) t = n(t), i--;
		for (; r--;) {
			if (e === t || t !== null && e === t.alternate) return e;
			e = n(e), t = n(t);
		}
		return null;
	}
	var x = Object.assign, re = Symbol.for("react.element"), ie = Symbol.for("react.transitional.element"), ae = Symbol.for("react.portal"), oe = Symbol.for("react.fragment"), se = Symbol.for("react.strict_mode"), ce = Symbol.for("react.profiler"), le = Symbol.for("react.consumer"), ue = Symbol.for("react.context"), S = Symbol.for("react.forward_ref"), de = Symbol.for("react.suspense"), fe = Symbol.for("react.suspense_list"), pe = Symbol.for("react.memo"), C = Symbol.for("react.lazy"), me = Symbol.for("react.activity"), he = Symbol.for("react.legacy_hidden"), ge = Symbol.for("react.memo_cache_sentinel"), _e = Symbol.for("react.view_transition"), ve = Symbol.for("react.recoverable"), ye = Symbol.iterator;
	function be(e) {
		return typeof e != "object" || !e ? null : typeof (e = ye && e[ye] || e["@@iterator"]) == "function" ? e : null;
	}
	var xe = Symbol.for("react.client.reference");
	function Se(e) {
		if (e == null) return null;
		if (typeof e == "function") return e.$$typeof === xe ? null : e.displayName || e.name || null;
		if (typeof e == "string") return e;
		switch (e) {
			case oe: return "Fragment";
			case ce: return "Profiler";
			case se: return "StrictMode";
			case de: return "Suspense";
			case fe: return "SuspenseList";
			case me: return "Activity";
			case _e: return "ViewTransition";
		}
		if (typeof e == "object") switch (e.$$typeof) {
			case ae: return "Portal";
			case ue: return e.displayName || "Context";
			case le: return (e._context.displayName || "Context") + ".Consumer";
			case S:
				var t = e.render;
				return e = e.displayName, e ||= (e = t.displayName || t.name || "") === "" ? "ForwardRef" : "ForwardRef(" + e + ")";
			case pe: return (t = e.displayName || null) === null ? Se(e.type) || "Memo" : t;
			case C:
				t = e._payload, e = e._init;
				try {
					return Se(e(t));
				} catch {}
		}
		return null;
	}
	var Ce = Array.isArray, w = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, T = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, we = {
		pending: !1,
		data: null,
		method: null,
		action: null
	}, Te = [], Ee = -1;
	function et(e) {
		return { current: e };
	}
	function E(e) {
		0 > Ee || (e.current = Te[Ee], Te[Ee] = null, Ee--);
	}
	function D(e, t) {
		Ee++, Te[Ee] = e.current, e.current = t;
	}
	var tt = et(null), nt = et(null), rt = et(null), it = et(null);
	function at(e, t) {
		switch (D(rt, t), D(nt, e), D(tt, null), t.nodeType) {
			case 9:
			case 11:
				e = (e = t.documentElement) && (e = e.namespaceURI) ? g6(e) : 0;
				break;
			default: if (e = t.tagName, t = t.namespaceURI) t = g6(t), e = _6(t, e);
			else switch (e) {
				case "svg":
					e = 1;
					break;
				case "math":
					e = 2;
					break;
				default: e = 0;
			}
		}
		E(tt), D(tt, e);
	}
	function ot() {
		E(tt), E(nt), E(rt);
	}
	function st(e) {
		var t = e.memoizedState;
		t !== null && (Cx._currentValue = t.memoizedState, D(it, e)), t = tt.current;
		var n = _6(t, e.type);
		t !== n && (D(nt, e), D(tt, n));
	}
	function ct(e) {
		nt.current === e && (E(tt), E(nt)), it.current === e && (E(it), Cx._currentValue = we);
	}
	var lt, ut;
	function dt(e) {
		if (lt === void 0) try {
			throw Error();
		} catch (e) {
			var t = e.stack.trim().match(/\n( *(at )?)/);
			lt = t && t[1] || "", ut = -1 < e.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + lt + e + ut;
	}
	var ft = !1;
	function pt(e, t) {
		if (!e || ft) return "";
		ft = !0;
		var n = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var r = { DetermineComponentFrameRoot: function() {
				try {
					if (t) {
						var n = function() {
							throw Error();
						};
						if (Object.defineProperty(n.prototype, "props", { set: function() {
							throw Error();
						} }), typeof Reflect == "object" && Reflect.construct) {
							try {
								Reflect.construct(n, []);
							} catch (e) {
								var r = e;
							}
							Reflect.construct(e, [], n);
						} else {
							try {
								n.call();
							} catch (e) {
								r = e;
							}
							n = !1;
							try {
								var i = Object.getOwnPropertyDescriptor(e.prototype, "props");
								Object.defineProperty(e.prototype, "props", {
									configurable: !0,
									set: function() {
										throw Error();
									}
								}), n = !0, new e();
							} finally {
								n && (i === void 0 ? delete e.prototype.props : Object.defineProperty(e.prototype, "props", i));
							}
						}
					} else {
						try {
							throw Error();
						} catch (e) {
							r = e;
						}
						(n = e()) && typeof n.catch == "function" && n.catch(function() {});
					}
				} catch (e) {
					if (e && r && typeof e.stack == "string") return [e.stack, r.stack];
				}
				return [null, null];
			} };
			r.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var i = Object.getOwnPropertyDescriptor(r.DetermineComponentFrameRoot, "name");
			i && i.configurable && Object.defineProperty(r.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var a = r.DetermineComponentFrameRoot(), o = a[0], s = a[1];
			if (o && s) {
				var c = o.split("\n"), l = s.split("\n");
				for (i = r = 0; r < c.length && !c[r].includes("DetermineComponentFrameRoot");) r++;
				for (; i < l.length && !l[i].includes("DetermineComponentFrameRoot");) i++;
				if (r === c.length || i === l.length) for (r = c.length - 1, i = l.length - 1; 1 <= r && 0 <= i && c[r] !== l[i];) i--;
				for (; 1 <= r && 0 <= i; r--, i--) if (c[r] !== l[i]) {
					if (r !== 1 || i !== 1) do
						if (r--, i--, 0 > i || c[r] !== l[i]) {
							var u = "\n" + c[r].replace(" at new ", " at ");
							return e.displayName && u.includes("<anonymous>") && (u = u.replace("<anonymous>", e.displayName)), u;
						}
					while (1 <= r && 0 <= i);
					break;
				}
			}
		} finally {
			ft = !1, Error.prepareStackTrace = n;
		}
		return (n = e ? e.displayName || e.name : "") ? dt(n) : "";
	}
	function mt(e, t) {
		switch (e.tag) {
			case 26:
			case 27:
			case 5: return dt(e.type);
			case 16: return dt("Lazy");
			case 13: return e.child !== t && t !== null ? dt("Suspense Fallback") : dt("Suspense");
			case 19: return dt("SuspenseList");
			case 0:
			case 15: return pt(e.type, !1);
			case 11: return pt(e.type.render, !1);
			case 1: return pt(e.type, !0);
			case 31: return dt("Activity");
			case 30: return dt("ViewTransition");
			default: return "";
		}
	}
	function ht(e) {
		try {
			var t = "", n = null;
			do
				t += mt(e, n), n = e, e = e.return;
			while (e);
			return t;
		} catch (e) {
			return "\nError generating stack: " + e.message + "\n" + e.stack;
		}
	}
	var gt = Object.prototype.hasOwnProperty, _t = t.unstable_scheduleCallback, vt = t.unstable_cancelCallback, yt = t.unstable_shouldYield, bt = t.unstable_requestPaint, xt = t.unstable_now, St = t.unstable_getCurrentPriorityLevel, Ct = t.unstable_ImmediatePriority, wt = t.unstable_UserBlockingPriority, Tt = t.unstable_NormalPriority, Et = t.unstable_LowPriority, en = t.unstable_IdlePriority, tn = t.log, nn = t.unstable_setDisableYieldValue, rn = null, on = null;
	function sn(e) {
		if (typeof tn == "function" && nn(e), on && typeof on.setStrictMode == "function") try {
			on.setStrictMode(rn, e);
		} catch {}
	}
	var cn = Math.clz32 ? Math.clz32 : function(e) {
		return (e >>>= 0) == 0 ? 32 : 31 - (ln(e) / un | 0) | 0;
	}, ln = Math.log, un = Math.LN2, dn = 256, fn = 262144, pn = 4194304;
	function mn(e) {
		var t = e & 42;
		if (t !== 0) return t;
		switch (e & -e) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return e & -e;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return e & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return e & 62914560;
			case 67108864: return 67108864;
			case 0x8000000: return 0x8000000;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 0x40000000: return 0;
			default: return e;
		}
	}
	function hn(e, t, n) {
		var r = e.pendingLanes;
		if (r === 0) return 0;
		var i = 0, a = e.suspendedLanes, o = e.pingedLanes;
		e = e.warmLanes;
		var s = r & 0x7ffffff;
		return s === 0 ? (s = r & ~a) === 0 ? o === 0 ? n || (n = r & ~e) !== 0 && (i = mn(n)) : i = mn(o) : i = mn(s) : (r = s & ~a) === 0 ? (o &= s) === 0 ? n || (n = s & ~e) !== 0 && (i = mn(n)) : i = mn(o) : i = mn(r), i === 0 ? 0 : t !== 0 && t !== i && (t & a) === 0 && (a = i & -i, n = t & -t, a >= n || a === 32 && n & 4194048) ? t : i;
	}
	function gn(e, t) {
		return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
	}
	function _n(e, t) {
		t & 8 && (t |= t & 32);
		var n = e.entangledLanes;
		if (n !== 0) for (e = e.entanglements, n &= t; 0 < n;) {
			var r = 31 - cn(n), i = 1 << r;
			t |= e[r], n &= ~i;
		}
		return t;
	}
	function vn(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return t + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return t + 5e3;
			default: return -1;
		}
	}
	function yn() {
		var e = pn;
		return !((pn <<= 1) & 62914560) && (pn = 4194304), e;
	}
	function bn(e) {
		for (var t = [], n = 0; 31 > n; n++) t.push(e);
		return t;
	}
	function xn(e, t) {
		e.pendingLanes |= t, t !== 268435456 && (e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0);
	}
	function Sn(e, t, n) {
		e.pendingLanes |= t, e.suspendedLanes &= ~t;
		var r = 31 - cn(t);
		e.entangledLanes |= t, e.entanglements[r] = e.entanglements[r] | 0x40000000 | n & 261930;
	}
	function Cn(e, t) {
		var n = e.entangledLanes |= t;
		for (e = e.entanglements; n;) {
			var r = 31 - cn(n), i = 1 << r;
			i & t | e[r] & t && (e[r] |= t), n &= ~i;
		}
	}
	function wn(e, t) {
		var n = t & -t;
		return ((n = n & 42 ? 1 : Tn(n)) & (e.suspendedLanes | t)) === 0 ? n : 0;
	}
	function Tn(e) {
		switch (e) {
			case 2:
				e = 1;
				break;
			case 8:
				e = 4;
				break;
			case 32:
				e = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				e = 128;
				break;
			case 268435456:
				e = 0x8000000;
				break;
			default: e = 0;
		}
		return e;
	}
	function En(e) {
		return e &= -e, 2 < e ? 8 < e ? e & 0x7ffffff ? 32 : 268435456 : 8 : 2;
	}
	function er() {
		var e = T.p;
		return e === 0 ? (e = window.event) === void 0 ? 32 : u5(e.type) : e;
	}
	function tr(e, t) {
		var n = T.p;
		try {
			return T.p = e, t();
		} finally {
			T.p = n;
		}
	}
	var nr = Math.random().toString(36).slice(2), O = "__reactFiber$" + nr, rr = "__reactProps$" + nr, ir = "__reactContainer$" + nr, ar = "__reactEvents$" + nr, or = "__reactListeners$" + nr, sr = "__reactHandles$" + nr, cr = "__reactResources$" + nr, lr = "__reactMarker$" + nr, ur = "__reactLoad$" + nr;
	function dr(e) {
		delete e[O], delete e[rr], delete e[or], delete e[sr];
	}
	function fr(e) {
		var t;
		if (t = e[O]) return t;
		for (var n = e.parentNode; n;) {
			if (t = n[ir] || n[O]) {
				if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = m8(e); e !== null;) {
					if (n = e[O]) return n;
					e = m8(e);
				}
				return t;
			}
			e = n, n = e.parentNode;
		}
		return null;
	}
	function pr(e) {
		if (e = e[O] || e[ir]) {
			var t = e.tag;
			if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) return e;
		}
		return null;
	}
	function mr(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e.stateNode;
		throw Error(a(33));
	}
	function hr(e) {
		var t = e[cr];
		return t ||= e[cr] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		};
	}
	function gr(e) {
		e[lr] = !0;
	}
	function _r(e) {
		e[ur] = void 0;
	}
	var vr = /* @__PURE__ */ new Set(), yr = {};
	function br(e, t) {
		xr(e, t), xr(e + "Capture", t);
	}
	function xr(e, t) {
		for (yr[e] = t, e = 0; e < t.length; e++) vr.add(t[e]);
	}
	var Sr = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), Cr = {}, wr = {}, k = !1;
	function Tr() {
		var e = k;
		return k = !1, e;
	}
	function Er(e, t, n) {
		if (gt.call(wr, t) || !gt.call(Cr, t) && (Sr.test(t) ? wr[t] = !0 : (Cr[t] = !0, 0))) {
			if (n === null) e.removeAttribute(t);
			else {
				switch (typeof n) {
					case "undefined":
					case "function":
					case "symbol":
						e.removeAttribute(t);
						return;
					case "boolean":
						var r = t.toLowerCase().slice(0, 5);
						if (r !== "data-" && r !== "aria-") {
							e.removeAttribute(t);
							return;
						}
				}
				e.setAttribute(t, n);
			}
		}
	}
	function ei(e, t, n) {
		if (n === null) e.removeAttribute(t);
		else {
			switch (typeof n) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(t);
					return;
			}
			e.setAttribute(t, n);
		}
	}
	function ti(e, t, n, r) {
		if (r === null) e.removeAttribute(n);
		else {
			switch (typeof r) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(n);
					return;
			}
			e.setAttributeNS(t, n, r);
		}
	}
	function ni(e) {
		switch (typeof e) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined":
			case "object": return e;
			default: return "";
		}
	}
	function ri(e) {
		var t = e.type;
		return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
	}
	function A(e) {
		if (!e._valueTracker) {
			var t = ri(e) ? "checked" : "value";
			e._valueTracker = function(e, t, n) {
				var r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
				if (!e.hasOwnProperty(t) && r !== void 0 && typeof r.get == "function" && typeof r.set == "function") {
					var i = r.get, a = r.set;
					return Object.defineProperty(e, t, {
						configurable: !0,
						get: function() {
							return i.call(this);
						},
						set: function(e) {
							n = "" + e, a.call(this, e);
						}
					}), Object.defineProperty(e, t, { enumerable: r.enumerable }), {
						getValue: function() {
							return n;
						},
						setValue: function(e) {
							n = "" + e;
						},
						stopTracking: function() {
							e._valueTracker = null, delete e[t];
						}
					};
				}
			}(e, t, "" + e[t]);
		}
	}
	function ii(e) {
		if (!e) return !1;
		var t = e._valueTracker;
		if (!t) return !0;
		var n = t.getValue(), r = "";
		return e && (r = ri(e) ? e.checked ? "true" : "false" : e.value), (e = r) !== n && (t.setValue(e), !0);
	}
	var ai = /[\n"\\]/g;
	function oi(e) {
		return e.replace(ai, function(e) {
			return "\\" + e.charCodeAt(0).toString(16) + " ";
		});
	}
	function j(e, t, n, r, i, a, o, s) {
		e.name = "", o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" ? e.type = o : e.removeAttribute("type"), t == null ? o !== "submit" && o !== "reset" || e.removeAttribute("value") : o === "number" ? (t === 0 && e.value === "" || e.value != t) && (e.value = "" + ni(t)) : e.value !== "" + ni(t) && (e.value = "" + ni(t)), t == null ? n == null ? r != null && e.removeAttribute("value") : ci(e, ni(n)) : o === "number" && e.value == t ? ci(e, ni(e.value)) : ci(e, ni(t)), i == null && a != null && (e.defaultChecked = !!a), i != null && (e.checked = i && typeof i != "function" && typeof i != "symbol"), s != null && typeof s != "function" && typeof s != "symbol" && typeof s != "boolean" ? e.name = "" + ni(s) : e.removeAttribute("name");
	}
	function si(e, t, n, r, i, a, o, s) {
		if (a != null && typeof a != "function" && typeof a != "symbol" && typeof a != "boolean" && (e.type = a), t != null || n != null) {
			if (!(a !== "submit" && a !== "reset" || t != null)) {
				A(e);
				return;
			}
			n = n == null ? "" : "" + ni(n), t = t == null ? n : "" + ni(t), s || t === e.value || (e.value = t), e.defaultValue = t;
		}
		r ??= i, r = typeof r != "function" && typeof r != "symbol" && !!r, e.checked = s ? e.checked : !!r, e.defaultChecked = !!r, o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" && (e.name = o), A(e);
	}
	function ci(e, t) {
		e.defaultValue !== "" + t && (e.defaultValue = "" + t);
	}
	function li(e, t, n, r) {
		if (e = e.options, t) {
			t = {};
			for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
			for (n = 0; n < e.length; n++) i = t.hasOwnProperty("$" + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0);
		} else {
			for (n = "" + ni(n), t = null, i = 0; i < e.length; i++) {
				if (e[i].value === n) {
					e[i].selected = !0, r && (e[i].defaultSelected = !0);
					return;
				}
				t !== null || e[i].disabled || (t = e[i]);
			}
			t !== null && (t.selected = !0);
		}
	}
	function ui(e, t, n) {
		t != null && ((t = "" + ni(t)) !== e.value && (e.value = t), n == null) ? e.defaultValue !== t && (e.defaultValue = t) : e.defaultValue = n == null ? "" : "" + ni(n);
	}
	function di(e, t, n, r) {
		if (t == null) {
			if (r != null) {
				if (n != null) throw Error(a(92));
				if (Ce(r)) {
					if (1 < r.length) throw Error(a(93));
					r = r[0];
				}
				n = r;
			}
			t = n ??= "";
		}
		n = ni(t), e.defaultValue = n, (r = e.textContent) === n && r !== "" && r !== null && (e.value = r), A(e);
	}
	function fi(e, t) {
		if (t) {
			var n = e.firstChild;
			if (n && n === e.lastChild && n.nodeType === 3) {
				n.nodeValue = t;
				return;
			}
		}
		e.textContent = t;
	}
	var pi = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function mi(e, t, n) {
		var r = t.indexOf("--") === 0;
		n == null || typeof n == "boolean" || n === "" ? r ? e.setProperty(t, "") : t === "float" ? e.cssFloat = "" : e[t] = "" : r ? e.setProperty(t, n) : typeof n != "number" || n === 0 || pi.has(t) ? t === "float" ? e.cssFloat = n : e[t] = ("" + n).trim() : e[t] = n + "px";
	}
	function hi(e, t, n) {
		if (t != null && typeof t != "object") throw Error(a(62));
		if (e = e.style, n != null) {
			for (var r in n) !n.hasOwnProperty(r) || t != null && t.hasOwnProperty(r) || (r.indexOf("--") === 0 ? e.setProperty(r, "") : r === "float" ? e.cssFloat = "" : e[r] = "", k = !0);
			for (var i in t) r = t[i], t.hasOwnProperty(i) && n[i] !== r && (mi(e, i, r), k = !0);
		} else for (var o in t) t.hasOwnProperty(o) && mi(e, o, t[o]);
	}
	function gi(e) {
		if (e.indexOf("-") === -1) return !1;
		switch (e) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var _i = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["maskType", "mask-type"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]), vi = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function yi(e) {
		return vi.test("" + e) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : e;
	}
	function bi() {}
	var xi = null;
	function Si(e) {
		return (e = e.target || e.srcElement || window).correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
	}
	var Ci = null, wi = null;
	function Ti(e) {
		var t = pr(e);
		if (t && (e = t.stateNode)) {
			var n = e[rr] || null;
			switch (e = t.stateNode, t.type) {
				case "input":
					if (j(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name), t = n.name, n.type === "radio" && t != null) {
						for (n = e; n.parentNode;) n = n.parentNode;
						for (n = n.querySelectorAll("input[name=\"" + oi("" + t) + "\"][type=\"radio\"]"), t = 0; t < n.length; t++) {
							var r = n[t];
							if (r !== e && r.form === e.form) {
								var i = r[rr] || null;
								if (!i) throw Error(a(90));
								j(r, i.value, i.defaultValue, i.defaultValue, i.checked, i.defaultChecked, i.type, i.name);
							}
						}
						for (t = 0; t < n.length; t++) (r = n[t]).form === e.form && ii(r);
					}
					break;
				case "textarea":
					ui(e, n.value, n.defaultValue);
					break;
				case "select": (t = n.value) != null && li(e, !!n.multiple, t, !1);
			}
		}
	}
	var Ei = !1;
	function ea(e, t, n) {
		if (Ei) return e(t, n);
		Ei = !0;
		try {
			return e(t);
		} finally {
			if (Ei = !1, (Ci !== null || wi !== null) && (T2(), Ci && (t = Ci, e = wi, wi = Ci = null, Ti(t), e))) for (t = 0; t < e.length; t++) Ti(e[t]);
		}
	}
	function ta(e, t) {
		var n = e.stateNode;
		if (n === null) return null;
		var r = n[rr] || null;
		if (r === null) return null;
		switch (n = r[t], t) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(r = !r.disabled) || (e = e.type, r = e !== "button" && e !== "input" && e !== "select" && e !== "textarea"), e = !r;
				break;
			default: e = !1;
		}
		if (e) return null;
		if (n && typeof n != "function") throw Error(a(231, t, typeof n));
		return n;
	}
	var na = typeof window < "u" && window.document !== void 0 && window.document.createElement !== void 0, ra = !1;
	if (na) try {
		var ia = {};
		Object.defineProperty(ia, "passive", { get: function() {
			ra = !0;
		} }), window.addEventListener("test", ia, ia), window.removeEventListener("test", ia, ia);
	} catch {
		ra = !1;
	}
	var aa = null, oa = null, sa = null;
	function ca() {
		if (sa) return sa;
		var e, t = oa, n = t.length, r, i = "value" in aa ? aa.value : aa.textContent, a = i.length;
		for (e = 0; e < n && t[e] === i[e]; e++);
		var o = n - e;
		for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
		return sa = i.slice(e, 1 < r ? 1 - r : void 0);
	}
	function la(e) {
		var t = e.keyCode;
		return "charCode" in e ? (e = e.charCode) === 0 && t === 13 && (e = 13) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
	}
	function ua() {
		return !0;
	}
	function da() {
		return !1;
	}
	function fa(e) {
		function t(t, n, r, i, a) {
			for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
			return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? ua : da, this.isPropagationStopped = da, this;
		}
		return x(t.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var e = this.nativeEvent;
				e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = ua);
			},
			stopPropagation: function() {
				var e = this.nativeEvent;
				e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = ua);
			},
			persist: function() {},
			isPersistent: ua
		}), t;
	}
	var pa = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(e) {
			return e.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, ma = fa(pa), ha = x({}, pa, {
		view: 0,
		detail: 0
	}), ga = fa(ha), _a, va, ya, ba = x({}, ha, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: io,
		button: 0,
		buttons: 0,
		relatedTarget: function(e) {
			return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
		},
		movementX: function(e) {
			return "movementX" in e ? e.movementX : (e !== ya && (ya && e.type === "mousemove" ? (_a = e.screenX - ya.screenX, va = e.screenY - ya.screenY) : va = _a = 0, ya = e), _a);
		},
		movementY: function(e) {
			return "movementY" in e ? e.movementY : va;
		}
	}), xa = fa(ba), Sa = fa(x({}, ba, { dataTransfer: 0 })), Ca = fa(x({}, ha, { relatedTarget: 0 })), wa = fa(x({}, pa, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Ta = fa(x({}, pa, { clipboardData: function(e) {
		return "clipboardData" in e ? e.clipboardData : window.clipboardData;
	} })), Ea = fa(x({}, pa, { data: 0 })), eo = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	}, to = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	}, no = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function ro(e) {
		var t = this.nativeEvent;
		return t.getModifierState ? t.getModifierState(e) : (e = no[e]) ? !!t[e] : !1;
	}
	function io() {
		return ro;
	}
	var ao = fa(x({}, ha, {
		key: function(e) {
			if (e.key) {
				var t = eo[e.key] || e.key;
				if (t !== "Unidentified") return t;
			}
			return e.type === "keypress" ? (e = la(e)) === 13 ? "Enter" : String.fromCharCode(e) : e.type === "keydown" || e.type === "keyup" ? to[e.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: io,
		charCode: function(e) {
			return e.type === "keypress" ? la(e) : 0;
		},
		keyCode: function(e) {
			return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		},
		which: function(e) {
			return e.type === "keypress" ? la(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		}
	})), oo = fa(x({}, ba, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	})), so = fa(x({}, pa, { submitter: 0 })), co = fa(x({}, ha, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: io
	})), lo = fa(x({}, pa, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), uo = fa(x({}, ba, {
		deltaX: function(e) {
			return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
		},
		deltaY: function(e) {
			return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), fo = fa(x({}, pa, {
		newState: 0,
		oldState: 0,
		source: 0
	})), po = [
		9,
		13,
		27,
		32
	], mo = na && "CompositionEvent" in window, ho = null;
	na && "documentMode" in document && (ho = document.documentMode);
	var go = na && "TextEvent" in window && !ho, _o = na && (!mo || ho && 8 < ho && 11 >= ho), vo = " ", yo = !1;
	function bo(e, t) {
		switch (e) {
			case "keyup": return po.indexOf(t.keyCode) !== -1;
			case "keydown": return t.keyCode !== 229;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function xo(e) {
		return typeof (e = e.detail) == "object" && "data" in e ? e.data : null;
	}
	var So = !1, Co = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function wo(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t === "input" ? !!Co[e.type] : t === "textarea";
	}
	function To(e, t, n, r) {
		Ci ? wi ? wi.push(r) : wi = [r] : Ci = r, t = t6(t, "onChange"), 0 < t.length && (n = new ma("onChange", "change", null, n, r), e.push({
			event: n,
			listeners: t
		}));
	}
	var Eo = null, es = null;
	function ts(e) {
		x3(e, 0);
	}
	function ns(e) {
		if (ii(mr(e))) return e;
	}
	function rs(e, t) {
		if (e === "change") return t;
	}
	var is = !1;
	if (na) {
		var as;
		if (na) {
			var os = "oninput" in document;
			if (!os) {
				var ss = document.createElement("div");
				ss.setAttribute("oninput", "return;"), os = typeof ss.oninput == "function";
			}
			as = os;
		} else as = !1;
		is = as && (!document.documentMode || 9 < document.documentMode);
	}
	function cs() {
		Eo && (Eo.detachEvent("onpropertychange", ls), es = Eo = null);
	}
	function ls(e) {
		if (e.propertyName === "value" && ns(es)) {
			var t = [];
			To(t, es, e, Si(e)), ea(ts, t);
		}
	}
	function us(e, t, n) {
		e === "focusin" ? (cs(), Eo = t, es = n, Eo.attachEvent("onpropertychange", ls)) : e === "focusout" && cs();
	}
	function ds(e) {
		if (e === "selectionchange" || e === "keyup" || e === "keydown") return ns(es);
	}
	function fs(e, t) {
		if (e === "click") return ns(t);
	}
	function ps(e, t) {
		if (e === "input" || e === "change") return ns(t);
	}
	var ms = typeof Object.is == "function" ? Object.is : function(e, t) {
		return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
	};
	function hs(e, t) {
		if (ms(e, t)) return !0;
		if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
		var n = Object.keys(e), r = Object.keys(t);
		if (n.length !== r.length) return !1;
		for (r = 0; r < n.length; r++) {
			var i = n[r];
			if (!gt.call(t, i) || !ms(e[i], t[i])) return !1;
		}
		return !0;
	}
	function gs(e) {
		if ((e ||= typeof document < "u" ? document : void 0) === void 0) return null;
		try {
			return e.activeElement || e.body;
		} catch {
			return e.body;
		}
	}
	function _s(e) {
		for (; e && e.firstChild;) e = e.firstChild;
		return e;
	}
	function vs(e, t) {
		var n = _s(e);
		e = 0;
		for (var r; n;) {
			if (n.nodeType === 3) {
				if (r = e + n.textContent.length, e <= t && r >= t) return {
					node: n,
					offset: t - e
				};
				e = r;
			}
			e: {
				for (; n;) {
					if (n.nextSibling) {
						n = n.nextSibling;
						break e;
					}
					n = n.parentNode;
				}
				n = void 0;
			}
			n = _s(n);
		}
	}
	function ys(e, t) {
		return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? ys(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
	}
	function bs(e) {
		e = e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null ? e.ownerDocument.defaultView : window;
		for (var t = gs(e.document); t instanceof e.HTMLIFrameElement;) {
			try {
				var n = typeof t.contentWindow.location.href == "string";
			} catch {
				n = !1;
			}
			if (n) e = t.contentWindow;
			else break;
			t = gs(e.document);
		}
		return t;
	}
	function xs(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
	}
	var Ss = na && "documentMode" in document && 11 >= document.documentMode, Cs = null, ws = null, Ts = null, Es = !1;
	function ec(e, t, n) {
		var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
		Es || Cs == null || Cs !== gs(r) || (r = Cs, "selectionStart" in r && xs(r) ? r = {
			start: r.selectionStart,
			end: r.selectionEnd
		} : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
			anchorNode: r.anchorNode,
			anchorOffset: r.anchorOffset,
			focusNode: r.focusNode,
			focusOffset: r.focusOffset
		}), Ts && hs(Ts, r) || (Ts = r, r = t6(ws, "onSelect"), 0 < r.length && (t = new ma("onSelect", "select", null, t, n), e.push({
			event: t,
			listeners: r
		}), t.target = Cs)));
	}
	function tc(e, t) {
		var n = {};
		return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
	}
	var nc = {
		animationend: tc("Animation", "AnimationEnd"),
		animationiteration: tc("Animation", "AnimationIteration"),
		animationstart: tc("Animation", "AnimationStart"),
		transitionrun: tc("Transition", "TransitionRun"),
		transitionstart: tc("Transition", "TransitionStart"),
		transitioncancel: tc("Transition", "TransitionCancel"),
		transitionend: tc("Transition", "TransitionEnd")
	}, rc = {}, ic = {};
	na && (ic = document.createElement("div").style, "AnimationEvent" in window || (delete nc.animationend.animation, delete nc.animationiteration.animation, delete nc.animationstart.animation), "TransitionEvent" in window || delete nc.transitionend.transition);
	function ac(e) {
		if (rc[e]) return rc[e];
		if (!nc[e]) return e;
		var t = nc[e], n;
		for (n in t) if (t.hasOwnProperty(n) && n in ic) return rc[e] = t[n];
		return e;
	}
	var oc = ac("animationend"), sc = ac("animationiteration"), cc = ac("animationstart"), lc = ac("transitionrun"), uc = ac("transitionstart"), dc = ac("transitioncancel"), fc = ac("transitionend"), pc = /* @__PURE__ */ new Map(), mc = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	mc.push("scrollEnd");
	function hc(e, t) {
		pc.set(e, t), br(t, [e]);
	}
	var gc = 0;
	function _c(e, t) {
		if (e.name != null && e.name !== "auto") return e.name;
		if (t.autoName !== null) return t.autoName;
		e = o2.identifierPrefix;
		var n = gc++;
		return e = "_" + e + "t_" + n.toString(32) + "_", t.autoName = e;
	}
	function vc(e) {
		if (e == null || typeof e == "string") return e;
		var t = null, n = m2;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = e[n[r]];
			if (i != null) {
				if (i === "none") return "none";
				t = t == null ? i : t + (" " + i);
			}
		}
		return t ?? e.default;
	}
	function yc(e, t) {
		return e = vc(e), (t = vc(t)) == null ? e === "auto" ? null : e : t === "auto" ? null : t;
	}
	var bc = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, xc = [], Sc = 0, Cc = 0;
	function wc() {
		for (var e = Sc, t = Cc = Sc = 0; t < e;) {
			var n = xc[t];
			xc[t++] = null;
			var r = xc[t];
			xc[t++] = null;
			var i = xc[t];
			xc[t++] = null;
			var a = xc[t];
			if (xc[t++] = null, r !== null && i !== null) {
				var o = r.pending;
				o === null ? i.next = i : (i.next = o.next, o.next = i), r.pending = i;
			}
			a !== 0 && tl(n, i, a);
		}
	}
	function Tc(e, t, n, r) {
		xc[Sc++] = e, xc[Sc++] = t, xc[Sc++] = n, xc[Sc++] = r, Cc |= r, e.lanes |= r, (e = e.alternate) !== null && (e.lanes |= r);
	}
	function Ec(e, t, n, r) {
		return Tc(e, t, n, r), nl(e);
	}
	function el(e, t) {
		return Tc(e, null, null, t), nl(e);
	}
	function tl(e, t, n) {
		e.lanes |= n;
		var r = e.alternate;
		r !== null && (r.lanes |= n);
		for (var i = !1, a = e.return; a !== null;) a.childLanes |= n, (r = a.alternate) !== null && (r.childLanes |= n), a.tag === 22 && ((e = a.stateNode) === null || e._visibility & 1 || (i = !0)), e = a, a = a.return;
		return e.tag === 3 ? (a = e.stateNode, i && t !== null && (i = 31 - cn(n), e = a.hiddenUpdates, (r = e[i]) === null ? e[i] = [t] : r.push(t), t.lane = n | 536870912), a) : null;
	}
	function nl(e) {
		if (50 < h2) throw h2 = 0, g2 = null, Error(a(185));
		for (var t = e.return; t !== null;) e = t, t = e.return;
		return e.tag === 3 ? e.stateNode : null;
	}
	var rl = {};
	function il(e, t, n, r) {
		this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
	}
	function al(e, t, n, r) {
		return new il(e, t, n, r);
	}
	function ol(e) {
		return !(!(e = e.prototype) || !e.isReactComponent);
	}
	function sl(e, t) {
		var n = e.alternate;
		return n === null ? (n = al(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 0x47f00000, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n.refCleanup = e.refCleanup, n;
	}
	function cl(e, t) {
		e.flags &= 0x47f00002;
		var n = e.alternate;
		return n === null ? (e.childLanes = 0, e.lanes = t, e.child = null, e.subtreeFlags = 0, e.memoizedProps = null, e.memoizedState = null, e.updateQueue = null, e.dependencies = null, e.stateNode = null) : (e.childLanes = n.childLanes, e.lanes = n.lanes, e.child = n.child, e.subtreeFlags = 0, e.deletions = null, e.memoizedProps = n.memoizedProps, e.memoizedState = n.memoizedState, e.updateQueue = n.updateQueue, e.type = n.type, t = n.dependencies, e.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}), e;
	}
	function ll(e, t, n, r, i, o) {
		var s = 0;
		if (typeof (r = e) == "function") ol(r) && (s = 1);
		else if (typeof r == "string") s = function(e, t, n) {
			if (n === 1 || t.itemProp != null) return !1;
			switch (e) {
				case "meta":
				case "title": return !0;
				case "style":
					if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "") break;
					return !0;
				case "link":
					if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError) break;
					return t.rel !== "stylesheet" || (e = t.disabled, typeof t.precedence == "string" && e == null);
				case "script": if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string") return !0;
			}
			return !1;
		}(e, n, tt.current) ? 26 : e === "html" || e === "head" || e === "body" ? 27 : 5;
		else e: switch (r) {
			case me: return e = al(31, n, t, i), e.elementType = me, e.lanes = o, e;
			case oe: return ul(n.children, i, o, t);
			case se:
				s = 8, i |= 24;
				break;
			case ce: return e = al(12, n, t, i | 2), e.elementType = ce, e.lanes = o, e;
			case de: return e = al(13, n, t, i), e.elementType = de, e.lanes = o, e;
			case fe: return e = al(19, n, t, i), e.elementType = fe, e.lanes = o, e;
			case he:
			case _e: return e = i | 32, e = al(30, n, t, e), e.elementType = _e, e.lanes = o, e.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, e;
			default:
				if (typeof r == "object" && r) switch (r.$$typeof) {
					case ue:
						s = 10;
						break e;
					case le:
						s = 9;
						break e;
					case S:
						s = 11;
						break e;
					case pe:
						s = 14;
						break e;
					case C:
						s = 16, r = null;
						break e;
				}
				s = 29, n = Error(a(130, e === null ? "null" : typeof e, "")), r = null;
		}
		return t = al(s, n, t, i), t.elementType = e, t.type = r, t.lanes = o, t;
	}
	function ul(e, t, n, r) {
		return e = al(7, e, r, t), e.lanes = n, e;
	}
	function dl(e, t, n) {
		return e = al(6, e, null, t), e.lanes = n, e;
	}
	function fl(e) {
		var t = al(18, null, null, 0);
		return t.stateNode = e, t;
	}
	function pl(e, t, n) {
		return t = al(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
			containerInfo: e.containerInfo,
			pendingChildren: null,
			implementation: e.implementation
		}, t;
	}
	var ml = /* @__PURE__ */ new WeakMap();
	function hl(e, t) {
		if (typeof e == "object" && e) {
			var n = ml.get(e);
			return n === void 0 ? (t = {
				value: e,
				source: t,
				stack: ht(t)
			}, ml.set(e, t), t) : n;
		}
		return {
			value: e,
			source: t,
			stack: ht(t)
		};
	}
	var gl = [], _l = 0, vl = null, yl = 0, bl = [], xl = 0, Sl = null, Cl = 1, wl = "";
	function Tl(e, t) {
		gl[_l++] = yl, gl[_l++] = vl, vl = e, yl = t;
	}
	function El(e, t, n) {
		bl[xl++] = Cl, bl[xl++] = wl, bl[xl++] = Sl, Sl = e;
		var r = Cl;
		e = wl;
		var i = 32 - cn(r) - 1;
		r &= ~(1 << i), n += 1;
		var a = 32 - cn(t) + i;
		if (30 < a) {
			var o = i - i % 5;
			a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, Cl = 1 << 32 - cn(t) + i | n << i | r, wl = a + e;
		} else Cl = 1 << a | n << i | r, wl = e;
	}
	function eu(e) {
		e.return !== null && (Tl(e, 1), El(e, 1, 0));
	}
	function tu(e) {
		for (; e === vl;) vl = gl[--_l], gl[_l] = null, yl = gl[--_l], gl[_l] = null;
		for (; e === Sl;) Sl = bl[--xl], bl[xl] = null, wl = bl[--xl], bl[xl] = null, Cl = bl[--xl], bl[xl] = null;
	}
	function nu(e, t) {
		bl[xl++] = Cl, bl[xl++] = wl, bl[xl++] = Sl, Cl = t.id, wl = t.overflow, Sl = e;
	}
	var ru = null, M = null, N = !1, iu = null, au = !1, ou = Error(a(519));
	function su(e) {
		throw pu(hl(Error(a(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), e)), ou;
	}
	function cu(e) {
		var t = e.stateNode, n = e.type, r = e.memoizedProps;
		switch (t[O] = e, t[rr] = r, n) {
			case "dialog":
				Q("cancel", t), Q("close", t);
				break;
			case "iframe":
			case "object":
			case "embed":
				Q("load", t);
				break;
			case "video":
			case "audio":
				for (n = 0; n < y3.length; n++) Q(y3[n], t);
				break;
			case "source":
				Q("error", t);
				break;
			case "img":
			case "image":
			case "link":
				Q("error", t), Q("load", t);
				break;
			case "details":
				Q("toggle", t);
				break;
			case "input":
				Q("invalid", t), si(t, r.value, r.defaultValue, r.checked, r.defaultChecked, r.type, r.name, !0);
				break;
			case "select":
				Q("invalid", t);
				break;
			case "textarea": Q("invalid", t), di(t, r.value, r.defaultValue, r.children);
		}
		typeof (n = r.children) != "string" && typeof n != "number" && typeof n != "bigint" || t.textContent === "" + n || !0 === r.suppressHydrationWarning || s6(t.textContent, n) ? (r.popover != null && (Q("beforetoggle", t), Q("toggle", t)), r.onScroll != null && Q("scroll", t), r.onScrollEnd != null && Q("scrollend", t), r.onClick != null && (t.onclick = bi), t = !0) : t = !1, t || su(e, !0);
	}
	function lu(e) {
		for (ru = e.return; ru;) switch (ru.tag) {
			case 5:
			case 31:
			case 13:
				au = !1;
				return;
			case 27:
			case 3:
				au = !0;
				return;
			default: ru = ru.return;
		}
	}
	function uu(e) {
		if (e !== ru) return !1;
		if (!N) return lu(e), N = !0, !1;
		var t = e.tag, n;
		if ((n = t !== 3 && t !== 27) && ((n = t === 5) && (n = e.type, n = n === "form" || n === "button" || y6(e.type, e.memoizedProps)), n = !n), n && M && su(e), lu(e), t === 13) {
			if (e = e.memoizedState, !(e = e === null ? null : e.dehydrated)) throw Error(a(317));
			M = p8(e);
		} else if (t === 31) {
			if (e = e.memoizedState, !(e = e === null ? null : e.dehydrated)) throw Error(a(317));
			M = p8(e);
		} else t === 27 ? (t = M, eb(e.type) ? (e = f8, f8 = null, M = e) : M = t) : M = ru ? d8(e.stateNode.nextSibling) : null;
		return !0;
	}
	function du() {
		M = ru = null, N = !1;
	}
	function fu() {
		var e = iu;
		return e !== null && (Ey === null ? Ey = e : Ey.push.apply(Ey, e), iu = null), e;
	}
	function pu(e) {
		iu === null ? iu = [e] : iu.push(e);
	}
	var mu = et(null), hu = null, gu = null;
	function _u(e, t, n) {
		D(mu, t._currentValue), t._currentValue = n;
	}
	function vu(e) {
		e._currentValue = mu.current, E(mu);
	}
	function yu(e, t, n) {
		for (; e !== null;) {
			var r = e.alternate;
			if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
			e = e.return;
		}
	}
	function bu(e, t, n, r) {
		var i = e.child;
		for (i !== null && (i.return = e); i !== null;) {
			var o = i.dependencies;
			if (o !== null) {
				var s = i.child;
				o = o.firstContext;
				e: for (; o !== null;) {
					var c = o;
					o = i;
					for (var l = 0; l < t.length; l++) if (c.context === t[l]) {
						o.lanes |= n, (c = o.alternate) !== null && (c.lanes |= n), yu(o.return, n, e), r || (s = null);
						break e;
					}
					o = c.next;
				}
			} else if (i.tag === 18) {
				if ((s = i.return) === null) throw Error(a(341));
				s.lanes |= n, (o = s.alternate) !== null && (o.lanes |= n), yu(s, n, e), s = null;
			} else i.tag === 13 && i.memoizedState !== null && i.memoizedState.dehydrated === null ? (i.lanes |= n, (s = i.alternate) !== null && (s.lanes |= n), yu(i.return, n, e), s = i.child, s = s === null ? null : s.sibling) : s = i.child;
			if (s !== null) s.return = i;
			else for (s = i; s !== null;) {
				if (s === e) {
					s = null;
					break;
				}
				if ((i = s.sibling) !== null) {
					i.return = s.return, s = i;
					break;
				}
				s = s.return;
			}
			i = s;
		}
	}
	function xu(e, t, n, r) {
		e = null;
		for (var i = t, o = !1; i !== null;) {
			if (!o) {
				if (i.flags & 524288) o = !0;
				else if (i.flags & 262144) break;
			}
			if (i.tag === 10) {
				var s = i.alternate;
				if (s === null) throw Error(a(387));
				if ((s = s.memoizedProps) !== null) {
					var c = i.type;
					ms(i.pendingProps.value, s.value) || (e === null ? e = [c] : e.push(c));
				}
			} else if (i === it.current) {
				if ((s = i.alternate) === null) throw Error(a(387));
				s.memoizedState.memoizedState !== i.memoizedState.memoizedState && (e === null ? e = [Cx] : e.push(Cx));
			}
			i = i.return;
		}
		return e !== null && bu(t, e, n, r), t.flags |= 262144, e !== null;
	}
	function Su(e) {
		for (e = e.firstContext; e !== null;) {
			if (!ms(e.context._currentValue, e.memoizedValue)) return !0;
			e = e.next;
		}
		return !1;
	}
	function Cu(e) {
		hu = e, gu = null, (e = e.dependencies) !== null && (e.firstContext = null);
	}
	function wu(e) {
		return Eu(hu, e);
	}
	function Tu(e, t) {
		return hu === null && Cu(e), Eu(e, t);
	}
	function Eu(e, t) {
		var n = t._currentValue;
		if (t = {
			context: t,
			memoizedValue: n,
			next: null
		}, gu === null) {
			if (e === null) throw Error(a(308));
			gu = t, e.dependencies = {
				lanes: 0,
				firstContext: t
			}, e.flags |= 524288;
		} else gu = gu.next = t;
		return n;
	}
	var ed = typeof AbortController < "u" ? AbortController : function() {
		var e = [], t = this.signal = {
			aborted: !1,
			addEventListener: function(t, n) {
				e.push(n);
			}
		};
		this.abort = function() {
			t.aborted = !0, e.forEach(function(e) {
				return e();
			});
		};
	}, td = t.unstable_scheduleCallback, nd = t.unstable_NormalPriority, P = {
		$$typeof: ue,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function rd() {
		return {
			controller: new ed(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function id(e) {
		e.refCount--, e.refCount === 0 && td(nd, function() {
			e.controller.abort();
		});
	}
	function ad(e, t) {
		if (e.pendingLanes & 4194048) {
			var n = e.transitionTypes;
			for (n === null && (n = e.transitionTypes = []), e = 0; e < t.length; e++) {
				var r = t[e];
				n.indexOf(r) === -1 && n.push(r);
			}
		}
	}
	var od = null, sd = null, cd = 0, ld = 0, ud = null;
	function dd() {
		if (--cd === 0 && (od = null, sd !== null)) {
			ud !== null && (ud.status = "fulfilled");
			var e = sd;
			sd = null, ld = 0, ud = null;
			for (var t = 0; t < e.length; t++) (0, e[t])();
		}
	}
	function fd(e, t) {
		var n = [], r = {
			status: "pending",
			value: null,
			reason: null,
			then: function(e) {
				n.push(e);
			}
		};
		return e.then(function() {
			r.status = "fulfilled", r.value = t;
			for (var e = 0; e < n.length; e++) (0, n[e])(t);
		}, function(e) {
			for (r.status = "rejected", r.reason = e, e = 0; e < n.length; e++) (0, n[e])(void 0);
		}), r;
	}
	var pd = w.S;
	w.S = function(e, t) {
		if (n2 = xt(), typeof t == "object" && t && typeof t.then == "function" && function(e, t) {
			if (sd === null) {
				var n = sd = [];
				cd = 0, ld = h3(), ud = {
					status: "pending",
					value: void 0,
					then: function(e) {
						n.push(e);
					}
				};
			}
			return cd++, t.then(dd, dd), t;
		}(e, t), od !== null) for (var n = n3; n !== null;) ad(n, od), n = n.next;
		if ((n = e.types) !== null) {
			for (var r = n3; r !== null;) ad(r, n), r = r.next;
			if (ld !== 0) {
				(r = od) === null && (r = od = []);
				for (var i = 0; i < n.length; i++) {
					var a = n[i];
					r.indexOf(a) === -1 && r.push(a);
				}
			}
		}
		pd !== null && pd(e, t);
	};
	var md = et(null);
	function hd() {
		var e = md.current;
		return e === null ? G.pooledCache : e;
	}
	function gd(e, t) {
		t === null ? D(md, md.current) : D(md, t.pool);
	}
	function _d() {
		var e = hd();
		return e === null ? null : {
			parent: P._currentValue,
			pool: e
		};
	}
	var vd = Error(a(460)), yd = Error(a(474)), bd = Error(a(542)), xd = { then: function() {} };
	function Sd(e) {
		return (e = e.status) === "fulfilled" || e === "rejected";
	}
	function Cd(e, t, n) {
		switch ((n = e[n]) === void 0 ? e.push(t) : n !== t && (t.then(bi, bi), t = n), t.status) {
			case "fulfilled": return t.value;
			case "rejected": throw e = t.reason, ef(e), e === void 0 && !("reason" in t) ? Error(a(600)) : e;
			default:
				if (typeof t.status == "string") t.then(bi, bi);
				else {
					if ((e = G) !== null && 100 < e.shellSuspendCounter) throw Error(a(482));
					e = t, e.status = "pending", e.then(function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "fulfilled", n.value = e;
						}
					}, function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "rejected", n.reason = e;
						}
					});
				}
				switch (t.status) {
					case "fulfilled": return t.value;
					case "rejected": throw e = t.reason, ef(e), e;
				}
				throw Td = t, vd;
		}
	}
	function wd(e) {
		try {
			return (0, e._init)(e._payload);
		} catch (e) {
			throw typeof e == "object" && e && typeof e.then == "function" ? (Td = e, vd) : e;
		}
	}
	var Td = null;
	function Ed() {
		if (Td === null) throw Error(a(459));
		var e = Td;
		return Td = null, e;
	}
	function ef(e) {
		if (e === vd || e === bd) throw Error(a(483));
	}
	var tf = null, nf = 0;
	function rf(e) {
		var t = nf;
		return nf += 1, tf === null && (tf = []), Cd(tf, e, t);
	}
	function af(e, t) {
		t = t.props.ref, e.ref = t === void 0 ? null : t;
	}
	function of(e, t) {
		throw t.$$typeof === re ? Error(a(525)) : (e = Object.prototype.toString.call(t), Error(a(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e)));
	}
	function sf(e) {
		function t(t, n) {
			if (e) {
				var r = t.deletions;
				r === null ? (t.deletions = [n], t.flags |= 16) : r.push(n);
			}
		}
		function n(n, r) {
			if (!e) return null;
			for (; r !== null;) t(n, r), r = r.sibling;
			return null;
		}
		function r(e) {
			for (var t = /* @__PURE__ */ new Map(); e !== null;) e.key === null ? t.set(e.index, e) : t.set(e.key, e), e = e.sibling;
			return t;
		}
		function i(e, t) {
			return e = sl(e, t), e.index = 0, e.sibling = null, e;
		}
		function o(t, n, r) {
			return t.index = r, e ? (r = t.alternate) === null ? (t.flags |= 0x8000002, n) : (r = r.index) < n ? (t.flags |= 2, n) : r : (t.flags |= 1048576, n);
		}
		function s(t) {
			return e && t.alternate === null && (t.flags |= 0x8000002), t;
		}
		function c(e, t, n, r) {
			return t = t === null || t.tag !== 6 ? dl(n, e.mode, r) : i(t, n), t.return = e, t;
		}
		function l(e, t, n, r) {
			var a = n.type;
			return a === oe ? (e = d(e, t, n.props.children, r, n.key), af(e, n), e) : (t = t !== null && (t.elementType === a || typeof a == "object" && a && a.$$typeof === C && wd(a) === t.type) ? i(t, n.props) : ll(n.type, n.key, n.props, null, e.mode, r), af(t, n), t.return = e, t);
		}
		function u(e, t, n, r) {
			return t = t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? pl(n, e.mode, r) : i(t, n.children || []), t.return = e, t;
		}
		function d(e, t, n, r, a) {
			return t = t === null || t.tag !== 7 ? ul(n, e.mode, r, a) : i(t, n), t.return = e, t;
		}
		function f(e, t, n) {
			if (typeof t == "string" && t !== "" || typeof t == "number" || typeof t == "bigint") return t = dl("" + t, e.mode, n), t.return = e, t;
			if (typeof t == "object" && t) {
				switch (t.$$typeof) {
					case ie: return n = ll(t.type, t.key, t.props, null, e.mode, n), af(n, t), n.return = e, n;
					case ae: return t = pl(t, e.mode, n), t.return = e, t;
					case C: return t = wd(t), f(e, t, n);
				}
				if (Ce(t) || be(t)) return t = ul(t, e.mode, n, null), t.return = e, t;
				if (typeof t.then == "function") return f(e, rf(t), n);
				if (t.$$typeof === ue) return f(e, Tu(e, t), n);
				of(e, t);
			}
			return null;
		}
		function p(e, t, n, r) {
			var i = t === null ? null : t.key;
			if (typeof n == "string" && n !== "" || typeof n == "number" || typeof n == "bigint") return i === null ? c(e, t, "" + n, r) : null;
			if (typeof n == "object" && n) {
				switch (n.$$typeof) {
					case ie: return n.key === i ? l(e, t, n, r) : null;
					case ae: return n.key === i ? u(e, t, n, r) : null;
					case C: return n = wd(n), p(e, t, n, r);
				}
				if (Ce(n) || be(n)) return i === null ? d(e, t, n, r, null) : null;
				if (typeof n.then == "function") return p(e, t, rf(n), r);
				if (n.$$typeof === ue) return p(e, t, Tu(e, n), r);
				of(e, n);
			}
			return null;
		}
		function m(e, t, n, r, i) {
			if (typeof r == "string" && r !== "" || typeof r == "number" || typeof r == "bigint") return e = e.get(n) || null, c(t, e, "" + r, i);
			if (typeof r == "object" && r) {
				switch (r.$$typeof) {
					case ie: return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
					case ae: return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
					case C: return r = wd(r), m(e, t, n, r, i);
				}
				if (Ce(r) || be(r)) return e = e.get(n) || null, d(t, e, r, i, null);
				if (typeof r.then == "function") return m(e, t, n, rf(r), i);
				if (r.$$typeof === ue) return m(e, t, n, Tu(t, r), i);
				of(t, r);
			}
			return null;
		}
		function h(c, l, u, d) {
			if (typeof u == "object" && u && u.type === oe && u.key === null && u.props.ref === void 0 && (u = u.props.children), typeof u == "object" && u) {
				switch (u.$$typeof) {
					case ie:
						e: {
							for (var g = u.key; l !== null;) {
								if (l.key === g) {
									if ((g = u.type) === oe) {
										if (l.tag === 7) {
											n(c, l.sibling), d = i(l, u.props.children), af(d, u), d.return = c, c = d;
											break e;
										}
									} else if (l.elementType === g || typeof g == "object" && g && g.$$typeof === C && wd(g) === l.type) {
										n(c, l.sibling), d = i(l, u.props), af(d, u), d.return = c, c = d;
										break e;
									}
									n(c, l);
									break;
								}
								t(c, l), l = l.sibling;
							}
							d = u.type === oe ? ul(u.props.children, c.mode, d, u.key) : ll(u.type, u.key, u.props, null, c.mode, d), af(d, u), d.return = c, c = d;
						}
						return s(c);
					case ae:
						e: {
							for (g = u.key; l !== null;) {
								if (l.key === g) {
									if (l.tag === 4 && l.stateNode.containerInfo === u.containerInfo && l.stateNode.implementation === u.implementation) {
										n(c, l.sibling), d = i(l, u.children || []), d.return = c, c = d;
										break e;
									}
									n(c, l);
									break;
								}
								t(c, l), l = l.sibling;
							}
							d = pl(u, c.mode, d), d.return = c, c = d;
						}
						return s(c);
					case C: return u = wd(u), h(c, l, u, d);
				}
				if (Ce(u)) return function(i, a, s, c) {
					for (var l = null, u = null, d = a, h = a = 0, g = null; d !== null && h < s.length; h++) {
						d.index > h ? (g = d, d = null) : g = d.sibling;
						var _ = p(i, d, s[h], c);
						if (_ === null) {
							d === null && (d = g);
							break;
						}
						e && d && _.alternate === null && t(i, d), a = o(_, a, h), u === null ? l = _ : u.sibling = _, u = _, d = g;
					}
					if (h === s.length) return n(i, d), N && Tl(i, h), l;
					if (d === null) {
						for (; h < s.length; h++) (d = f(i, s[h], c)) !== null && (a = o(d, a, h), u === null ? l = d : u.sibling = d, u = d);
						return N && Tl(i, h), l;
					}
					for (d = r(d); h < s.length; h++) (g = m(d, i, h, s[h], c)) !== null && (e && (_ = g.alternate) !== null && d.delete(_.key === null ? h : _.key), a = o(g, a, h), u === null ? l = g : u.sibling = g, u = g);
					return e && d.forEach(function(e) {
						return t(i, e);
					}), N && Tl(i, h), l;
				}(c, l, u, d);
				if (be(u)) {
					if (typeof (g = be(u)) != "function") throw Error(a(150));
					return u = g.call(u), function(i, s, c, l) {
						if (c == null) throw Error(a(151));
						for (var u = null, d = null, h = s, g = s = 0, _ = null, v = c.next(); h !== null && !v.done; g++, v = c.next()) {
							h.index > g ? (_ = h, h = null) : _ = h.sibling;
							var y = p(i, h, v.value, l);
							if (y === null) {
								h === null && (h = _);
								break;
							}
							e && h && y.alternate === null && t(i, h), s = o(y, s, g), d === null ? u = y : d.sibling = y, d = y, h = _;
						}
						if (v.done) return n(i, h), N && Tl(i, g), u;
						if (h === null) {
							for (; !v.done; g++, v = c.next()) (v = f(i, v.value, l)) !== null && (s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
							return N && Tl(i, g), u;
						}
						for (h = r(h); !v.done; g++, v = c.next()) (v = m(h, i, g, v.value, l)) !== null && (e && (_ = v.alternate) !== null && h.delete(_.key === null ? g : _.key), s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
						return e && h.forEach(function(e) {
							return t(i, e);
						}), N && Tl(i, g), u;
					}(c, l, u, d);
				}
				if (typeof u.then == "function") return h(c, l, rf(u), d);
				if (u.$$typeof === ue) return h(c, l, Tu(c, u), d);
				of(c, u);
			}
			return typeof u == "string" && u !== "" || typeof u == "number" || typeof u == "bigint" ? (u = "" + u, l !== null && l.tag === 6 ? (n(c, l.sibling), d = i(l, u)) : (n(c, l), d = dl(u, c.mode, d)), d.return = c, c = d, s(c)) : n(c, l);
		}
		return function(e, t, n, r) {
			try {
				nf = 0;
				var i = h(e, t, n, r);
				return tf = null, i;
			} catch (t) {
				if (t === vd || t === bd) throw t;
				var a = al(29, t, null, e.mode);
				return a.lanes = r, a.return = e, a;
			}
		};
	}
	var cf = sf(!0), lf = sf(!1), uf = !1;
	function df(e) {
		e.updateQueue = {
			baseState: e.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function ff(e, t) {
		e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
			baseState: e.baseState,
			firstBaseUpdate: e.firstBaseUpdate,
			lastBaseUpdate: e.lastBaseUpdate,
			shared: e.shared,
			callbacks: null
		});
	}
	function pf(e) {
		return {
			lane: e,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function mf(e, t, n) {
		var r = e.updateQueue;
		if (r === null) return null;
		if (r = r.shared, W & 2) {
			var i = r.pending;
			return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, t = nl(e), tl(e, null, n), t;
		}
		return Tc(e, r, t, n), nl(e);
	}
	function hf(e, t, n) {
		if ((t = t.updateQueue) !== null && (t = t.shared, n & 4194048)) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, Cn(e, n);
		}
	}
	function gf(e, t) {
		var n = e.updateQueue, r = e.alternate;
		if (r !== null && (r = r.updateQueue, n === r)) {
			var i = null, a = null;
			if ((n = n.firstBaseUpdate) !== null) {
				do {
					var o = {
						lane: n.lane,
						tag: n.tag,
						payload: n.payload,
						callback: null,
						next: null
					};
					a === null ? i = a = o : a = a.next = o, n = n.next;
				} while (n !== null);
				a === null ? i = a = t : a = a.next = t;
			} else i = a = t;
			n = {
				baseState: r.baseState,
				firstBaseUpdate: i,
				lastBaseUpdate: a,
				shared: r.shared,
				callbacks: r.callbacks
			}, e.updateQueue = n;
		} else (e = n.lastBaseUpdate) === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
	}
	var _f = !1;
	function vf() {
		if (_f) {
			var e = ud;
			if (e !== null) throw e;
		}
	}
	function yf(e, t, n, r) {
		_f = !1;
		var i = e.updateQueue;
		uf = !1;
		var a = i.firstBaseUpdate, o = i.lastBaseUpdate, s = i.shared.pending;
		if (s !== null) {
			i.shared.pending = null;
			var c = s, l = c.next;
			c.next = null, o === null ? a = l : o.next = l, o = c;
			var u = e.alternate;
			u !== null && (u = u.updateQueue, (s = u.lastBaseUpdate) !== o && (s === null ? u.firstBaseUpdate = l : s.next = l, u.lastBaseUpdate = c));
		}
		if (a !== null) {
			var d = i.baseState;
			o = 0, u = l = c = null, s = a;
			do {
				var f = s.lane & -536870913, p = f !== s.lane;
				if (p ? (q & f) === f : (r & f) === f) {
					f !== 0 && f === ld && (_f = !0), u !== null && (u = u.next = {
						lane: 0,
						tag: s.tag,
						payload: s.payload,
						callback: null,
						next: null
					});
					e: {
						var m = e, h = s;
						f = t;
						var g = n;
						switch (h.tag) {
							case 1:
								if (typeof (m = h.payload) == "function") {
									d = m.call(g, d, f);
									break e;
								}
								d = m;
								break e;
							case 3: m.flags = m.flags & -65537 | 128;
							case 0:
								if (m = h.payload, (f = typeof m == "function" ? m.call(g, d, f) : m) == null) break e;
								d = x({}, d, f);
								break e;
							case 2: uf = !0;
						}
					}
					(f = s.callback) !== null && (e.flags |= 64, p && (e.flags |= 8192), (p = i.callbacks) === null ? i.callbacks = [f] : p.push(f));
				} else p = {
					lane: f,
					tag: s.tag,
					payload: s.payload,
					callback: s.callback,
					next: null
				}, u === null ? (l = u = p, c = d) : u = u.next = p, o |= f;
				if ((s = s.next) === null) {
					if ((s = i.shared.pending) === null) break;
					p = s, s = p.next, p.next = null, i.lastBaseUpdate = p, i.shared.pending = null;
				}
			} while (1);
			u === null && (c = d), i.baseState = c, i.firstBaseUpdate = l, i.lastBaseUpdate = u, a === null && (i.shared.lanes = 0), by |= o, e.lanes = o, e.memoizedState = d;
		}
	}
	function bf(e, t) {
		if (typeof e != "function") throw Error(a(191, e));
		e.call(t);
	}
	function xf(e, t) {
		var n = e.callbacks;
		if (n !== null) for (e.callbacks = null, e = 0; e < n.length; e++) bf(n[e], t);
	}
	var Sf = et(null), Cf = et(0);
	function wf(e, t) {
		e = yy, D(Cf, e), D(Sf, t), yy = e | t.baseLanes;
	}
	function Tf() {
		D(Cf, yy), D(Sf, Sf.current);
	}
	function Ef() {
		yy = Cf.current, E(Sf), E(Cf);
	}
	var ep = et(null), tp = null;
	function np(e) {
		var t = e.alternate;
		D(sp, sp.current & 1), D(ep, e), tp === null && (t === null || Sf.current !== null || t.memoizedState !== null) && (tp = e);
	}
	function rp(e) {
		D(sp, sp.current), D(ep, e), tp === null && (tp = e);
	}
	function ip(e) {
		e.tag === 22 ? (D(sp, sp.current), D(ep, e), tp === null && (tp = e)) : ap();
	}
	function ap() {
		D(sp, sp.current), D(ep, ep.current);
	}
	function op(e) {
		E(ep), tp === e && (tp = null), E(sp);
	}
	var sp = et(0);
	function cp(e, t) {
		D(ep, ep.current), D(sp, t);
	}
	function lp(e) {
		E(sp), E(ep), tp === e && (tp = null);
	}
	function up(e) {
		for (var t = e; t !== null;) {
			if (t.tag === 13) {
				var n = t.memoizedState;
				if (n !== null && ((n = n.dehydrated) === null || c8(n) || l8(n))) return t;
			} else if (t.tag === 19 && t.memoizedProps.revealOrder !== "independent") {
				if (t.flags & 128) return t;
			} else if (t.child !== null) {
				t.child.return = t, t = t.child;
				continue;
			}
			if (t === e) break;
			for (; t.sibling === null;) {
				if (t.return === null || t.return === e) return null;
				t = t.return;
			}
			t.sibling.return = t.return, t = t.sibling;
		}
		return null;
	}
	var dp = 0, F = null, I = null, L = null, fp = !1, pp = !1, mp = !1, hp = 0, gp = 0, _p = null, vp = 0;
	function R() {
		throw Error(a(321));
	}
	function yp(e, t) {
		if (t === null) return !1;
		for (var n = 0; n < t.length && n < e.length; n++) if (!ms(e[n], t[n])) return !1;
		return !0;
	}
	function bp(e, t, n, r, i, a) {
		return dp = a, F = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, w.H = e === null || e.memoizedState === null ? cg : lg, mp = !1, a = n(r, i), mp = !1, pp && (a = Sp(t, n, r, i)), xp(e), a;
	}
	function xp(e) {
		w.H = sg;
		var t = I !== null && I.next !== null;
		if (dp = 0, L = I = F = null, fp = !1, gp = 0, _p = null, t) throw Error(a(300));
		e === null || B || (e = e.dependencies) !== null && Su(e) && (B = !0);
	}
	function Sp(e, t, n, r) {
		F = e;
		var i = 0;
		do {
			if (pp && (_p = null), gp = 0, pp = !1, 25 <= i) throw Error(a(301));
			if (i += 1, L = I = null, e.updateQueue != null) {
				var o = e.updateQueue;
				o.lastEffect = null, o.events = null, o.stores = null, o.memoCache != null && (o.memoCache.index = 0);
			}
			w.H = ug, o = t(n, r);
		} while (pp);
		return o;
	}
	function Cp() {
		var e = w.H, t = e.useState()[0];
		return t = typeof t.then == "function" ? nm(t) : t, e = e.useState()[0], (I === null ? null : I.memoizedState) !== e && (F.flags |= 1024), t;
	}
	function wp() {
		var e = hp !== 0;
		return hp = 0, e;
	}
	function Tp(e, t, n) {
		t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~n;
	}
	function Ep(e) {
		if (fp) {
			for (e = e.memoizedState; e !== null;) {
				var t = e.queue;
				t !== null && (t.pending = null), e = e.next;
			}
			fp = !1;
		}
		dp = 0, L = I = F = null, pp = !1, gp = hp = 0, _p = null;
	}
	function em() {
		var e = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		return L === null ? F.memoizedState = L = e : L = L.next = e, L;
	}
	function z() {
		if (I === null) {
			var e = F.alternate;
			e = e === null ? null : e.memoizedState;
		} else e = I.next;
		var t = L === null ? F.memoizedState : L.next;
		if (t !== null) L = t, I = e;
		else {
			if (e === null) throw F.alternate === null ? Error(a(467)) : Error(a(310));
			I = e, e = {
				memoizedState: I.memoizedState,
				baseState: I.baseState,
				baseQueue: I.baseQueue,
				queue: I.queue,
				next: null
			}, L === null ? F.memoizedState = L = e : L = L.next = e;
		}
		return L;
	}
	function tm() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function nm(e) {
		var t = gp;
		return gp += 1, _p === null && (_p = []), e = Cd(_p, e, t), t = F, (L === null ? t.memoizedState : L.next) === null && (t = t.alternate, w.H = t === null || t.memoizedState === null ? cg : lg), e;
	}
	function rm(e) {
		if (typeof e == "object" && e) {
			if (typeof e.then == "function") return nm(e);
			if (e.$$typeof === ve) return;
			if (e.$$typeof === ue) return wu(e);
		}
		throw Error(a(438, String(e)));
	}
	function im(e) {
		var t = null, n = F.updateQueue;
		if (n !== null && (t = n.memoCache), t == null) {
			var r = F.alternate;
			r !== null && (r = r.updateQueue) !== null && (r = r.memoCache) != null && (t = {
				data: r.data.map(function(e) {
					return e.slice();
				}),
				index: 0
			});
		}
		if (t ??= {
			data: [],
			index: 0
		}, n === null && (n = tm(), F.updateQueue = n), n.memoCache = t, (n = t.data[t.index]) === void 0) for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) n[r] = ge;
		return t.index++, n;
	}
	function am(e, t) {
		return typeof t == "function" ? t(e) : t;
	}
	function om(e) {
		return sm(z(), I, e);
	}
	function sm(e, t, n) {
		var r = e.queue;
		if (r === null) throw Error(a(311));
		r.lastRenderedReducer = n;
		var i = e.baseQueue, o = r.pending;
		if (o !== null) {
			if (i !== null) {
				var s = i.next;
				i.next = o.next, o.next = s;
			}
			t.baseQueue = i = o, r.pending = null;
		}
		if (o = e.baseState, i === null) e.memoizedState = o;
		else {
			t = i.next;
			var c = s = null, l = null, u = t, d = !1;
			do {
				var f = u.lane & -536870913;
				if (f === u.lane ? (dp & f) === f : (q & f) === f) {
					var p = u.revertLane;
					if (p === 0) l !== null && (l = l.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}), f === ld && (d = !0);
					else if ((dp & p) === p) {
						u = u.next, p === ld && (d = !0);
						continue;
					} else f = {
						lane: 0,
						revertLane: u.revertLane,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}, l === null ? (c = l = f, s = o) : l = l.next = f, F.lanes |= p, by |= p;
					f = u.action, mp && n(o, f), o = u.hasEagerState ? u.eagerState : n(o, f);
				} else p = {
					lane: f,
					revertLane: u.revertLane,
					gesture: u.gesture,
					action: u.action,
					hasEagerState: u.hasEagerState,
					eagerState: u.eagerState,
					next: null
				}, l === null ? (c = l = p, s = o) : l = l.next = p, F.lanes |= f, by |= f;
				u = u.next;
			} while (u !== null && u !== t);
			if (l === null ? s = o : l.next = c, !ms(o, e.memoizedState) && (B = !0, d && (n = ud) !== null)) throw n;
			e.memoizedState = o, e.baseState = s, e.baseQueue = l, r.lastRenderedState = o;
		}
		return i === null && (r.lanes = 0), [e.memoizedState, r.dispatch];
	}
	function cm(e) {
		var t = z(), n = t.queue;
		if (n === null) throw Error(a(311));
		n.lastRenderedReducer = e;
		var r = n.dispatch, i = n.pending, o = t.memoizedState;
		if (i !== null) {
			n.pending = null;
			var s = i = i.next;
			do
				o = e(o, s.action), s = s.next;
			while (s !== i);
			ms(o, t.memoizedState) || (B = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
		}
		return [o, r];
	}
	function lm(e, t, n) {
		var r = F, i = z(), o = N;
		if (o) {
			if (n === void 0) throw Error(a(407));
			n = n();
		} else n = t();
		var s = !ms((I || i).memoizedState, n);
		if (s && (i.memoizedState = n, B = !0), i = i.queue, sh(fm.bind(null, r, i, e), [e]), e = i.getSnapshot !== t || s || L !== null && !!(L.memoizedState.tag & 1), nh(e ? 9 : 8, { destroy: void 0 }, dm.bind(null, r, i, n, t), null), e) {
			if (r.flags |= 2048, G === null) throw Error(a(349));
			o || dp & 127 || um(r, t, n);
		}
		return n;
	}
	function um(e, t, n) {
		e.flags |= 16384, e = {
			getSnapshot: t,
			value: n
		}, (t = F.updateQueue) === null ? (t = tm(), F.updateQueue = t, t.stores = [e]) : (n = t.stores) === null ? t.stores = [e] : n.push(e);
	}
	function dm(e, t, n, r) {
		t.value = n, t.getSnapshot = r, pm(t) && mm(e);
	}
	function fm(e, t, n) {
		return n(function() {
			pm(t) && mm(e);
		});
	}
	function pm(e) {
		var t = e.getSnapshot;
		e = e.value;
		try {
			var n = t();
			return !ms(e, n);
		} catch {
			return !0;
		}
	}
	function mm(e) {
		var t = el(e, 2);
		t !== null && b2(t, e, 2);
	}
	function hm(e) {
		var t = em();
		if (typeof e == "function") {
			var n = e;
			if (e = n(), mp) {
				sn(!0);
				try {
					n();
				} finally {
					sn(!1);
				}
			}
		}
		return t.memoizedState = t.baseState = e, t.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: am,
			lastRenderedState: e
		}, t;
	}
	function gm(e, t, n, r) {
		return e.baseState = n, sm(e, I, typeof r == "function" ? r : am);
	}
	function _m(e, t, n, r, i) {
		if (ig(e)) throw Error(a(485));
		if ((e = t.action) !== null) {
			var o = {
				payload: i,
				action: e,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(e) {
					o.listeners.push(e);
				}
			};
			w.T === null ? o.isTransition = !1 : n(!0), r(o), (n = t.pending) === null ? (o.next = t.pending = o, vm(t, o)) : (o.next = n.next, t.pending = n.next = o);
		}
	}
	function vm(e, t) {
		var n = t.action, r = t.payload, i = e.state;
		if (t.isTransition) {
			var a = w.T, o = {};
			o.types = a === null ? null : a.types, w.T = o;
			try {
				var s = n(i, r), c = w.S;
				c !== null && c(o, s), ym(e, t, s);
			} catch (n) {
				xm(e, t, n);
			} finally {
				a !== null && o.types !== null && (a.types = o.types), w.T = a;
			}
		} else try {
			a = n(i, r), ym(e, t, a);
		} catch (n) {
			xm(e, t, n);
		}
	}
	function ym(e, t, n) {
		typeof n == "object" && n && typeof n.then == "function" ? n.then(function(n) {
			bm(e, t, n);
		}, function(n) {
			return xm(e, t, n);
		}) : bm(e, t, n);
	}
	function bm(e, t, n) {
		t.status = "fulfilled", t.value = n, Sm(t), e.state = n, (t = e.pending) !== null && ((n = t.next) === t ? e.pending = null : (n = n.next, t.next = n, vm(e, n)));
	}
	function xm(e, t, n) {
		var r = e.pending;
		if (e.pending = null, r !== null) {
			r = r.next;
			do
				t.status = "rejected", t.reason = n, Sm(t), t = t.next;
			while (t !== r);
		}
		e.action = null;
	}
	function Sm(e) {
		e = e.listeners;
		for (var t = 0; t < e.length; t++) (0, e[t])();
	}
	function Cm(e, t) {
		return t;
	}
	function wm(e, t) {
		if (N) {
			var n = G.formState;
			if (n !== null) {
				e: {
					var r = F;
					if (N) {
						if (M) {
							t: {
								for (var i = M, a = au; i.nodeType !== 8;) if (!a || (i = d8(i.nextSibling)) === null) {
									i = null;
									break t;
								}
								a = i.data, i = a === "F!" || a === "F" ? i : null;
							}
							if (i) {
								M = d8(i.nextSibling), r = i.data === "F!";
								break e;
							}
						}
						su(r);
					}
					r = !1;
				}
				r && (t = n[0]);
			}
		}
		return n = em(), n.memoizedState = n.baseState = t, r = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: Cm,
			lastRenderedState: t
		}, n.queue = r, n = tg.bind(null, F, r), r.dispatch = n, r = hm(!1), a = rg.bind(null, F, !1, r.queue), r = em(), i = {
			state: t,
			dispatch: null,
			action: e,
			pending: null
		}, r.queue = i, n = _m.bind(null, F, i, a, n), i.dispatch = n, r.memoizedState = e, [
			t,
			n,
			!1
		];
	}
	function Tm(e) {
		return Em(z(), I, e);
	}
	function Em(e, t, n) {
		if (t = sm(e, t, Cm)[0], e = om(am)[0], typeof t == "object" && t && typeof t.then == "function") try {
			var r = nm(t);
		} catch (e) {
			throw e === vd ? bd : e;
		}
		else r = t;
		t = z();
		var i = t.queue, a = i.dispatch;
		return n !== t.memoizedState && (F.flags |= 2048, nh(9, { destroy: void 0 }, eh.bind(null, i, n), null)), [
			r,
			a,
			e
		];
	}
	function eh(e, t) {
		e.action = t;
	}
	function th(e) {
		var t = z(), n = I;
		if (n !== null) return Em(t, n, e);
		z(), t = t.memoizedState, n = z();
		var r = n.queue.dispatch;
		return n.memoizedState = e, [
			t,
			r,
			!1
		];
	}
	function nh(e, t, n, r) {
		return e = {
			tag: e,
			create: n,
			deps: r,
			inst: t,
			next: null
		}, (t = F.updateQueue) === null && (t = tm(), F.updateQueue = t), (n = t.lastEffect) === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e), e;
	}
	function rh() {
		return z().memoizedState;
	}
	function ih(e, t, n, r) {
		var i = em();
		F.flags |= e, i.memoizedState = nh(1 | t, { destroy: void 0 }, n, r === void 0 ? null : r);
	}
	function ah(e, t, n, r) {
		var i = z();
		r = r === void 0 ? null : r;
		var a = i.memoizedState.inst;
		I !== null && r !== null && yp(r, I.memoizedState.deps) ? i.memoizedState = nh(t, a, n, r) : (F.flags |= e, i.memoizedState = nh(1 | t, a, n, r));
	}
	function oh(e, t) {
		ih(8390656, 8, e, t);
	}
	function sh(e, t) {
		ah(2048, 8, e, t);
	}
	function ch(e) {
		var t = z().memoizedState;
		return function(e) {
			F.flags |= 4;
			var t = F.updateQueue;
			if (t === null) t = tm(), F.updateQueue = t, t.events = [e];
			else {
				var n = t.events;
				n === null ? t.events = [e] : n.push(e);
			}
		}({
			ref: t,
			nextImpl: e
		}), function() {
			if (W & 2) throw Error(a(440));
			return t.impl.apply(void 0, arguments);
		};
	}
	function lh(e, t) {
		return ah(4, 2, e, t);
	}
	function uh(e, t) {
		return ah(4, 4, e, t);
	}
	function dh(e, t) {
		if (typeof t == "function") {
			e = e();
			var n = t(e);
			return function() {
				typeof n == "function" ? n() : t(null);
			};
		}
		if (t != null) return e = e(), t.current = e, function() {
			t.current = null;
		};
	}
	function fh(e, t, n) {
		n = n == null ? null : n.concat([e]), ah(4, 4, dh.bind(null, t, e), n);
	}
	function ph() {}
	function mh(e, t) {
		var n = z();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return t !== null && yp(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
	}
	function hh(e, t) {
		var n = z();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		if (t !== null && yp(t, r[1])) return r[0];
		if (r = e(), mp) {
			sn(!0);
			try {
				e();
			} finally {
				sn(!1);
			}
		}
		return n.memoizedState = [r, t], r;
	}
	function gh(e, t, n) {
		return n === void 0 || dp & 0x40000000 && !(q & 261930) ? e.memoizedState = t : (e.memoizedState = n, e = v2(), F.lanes |= e, by |= e, n);
	}
	function _h(e, t, n, r) {
		return ms(n, t) ? n : Sf.current === null ? !(dp & 106) || dp & 0x40000000 && !(q & 261930) ? (B = !0, e.memoizedState = n) : (e = v2(), F.lanes |= e, by |= e, t) : (e = gh(e, n, r), ms(e, t) || (B = !0), e);
	}
	function vh(e, t, n, r, i) {
		var a = T.p;
		T.p = a !== 0 && 8 > a ? a : 8;
		var o = w.T, s = {};
		s.types = o === null ? null : o.types, w.T = s, rg(e, !1, t, n);
		try {
			var c = i(), l = w.S;
			l !== null && l(s, c), typeof c == "object" && c && typeof c.then == "function" ? ng(e, t, fd(c, r), _2(e)) : ng(e, t, r, _2(e));
		} catch (n) {
			ng(e, t, {
				then: function() {},
				status: "rejected",
				reason: n
			}, _2());
		} finally {
			T.p = a, o !== null && s.types !== null && (o.types = s.types), w.T = o;
		}
	}
	function yh() {}
	function bh(e, t, n, r) {
		if (e.tag !== 5) throw Error(a(476));
		vh(e, xh(e).queue, t, we, n === null ? yh : function() {
			return Sh(e), n(r);
		});
	}
	function xh(e) {
		var t = e.memoizedState;
		if (t !== null) return t;
		t = {
			memoizedState: we,
			baseState: we,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: am,
				lastRenderedState: we
			},
			next: null
		};
		var n = {};
		return t.next = {
			memoizedState: n,
			baseState: n,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: am,
				lastRenderedState: n
			},
			next: null
		}, e.memoizedState = t, (e = e.alternate) !== null && (e.memoizedState = t), t;
	}
	function Sh(e) {
		var t = xh(e);
		t.next === null && (t = e.alternate.memoizedState), ng(e, t.next.queue, {}, _2());
	}
	function Ch() {
		return wu(Cx);
	}
	function wh() {
		return z().memoizedState;
	}
	function Th() {
		return z().memoizedState;
	}
	function Eh(e) {
		for (var t = e.return; t !== null;) {
			switch (t.tag) {
				case 24:
				case 3:
					var n = _2();
					e = pf(n);
					var r = mf(t, e, n);
					r !== null && (b2(r, t, n), hf(r, t, n)), t = { cache: rd() }, e.payload = t;
					return;
			}
			t = t.return;
		}
	}
	function eg(e, t, n) {
		var r = _2();
		n = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, ig(e) ? ag(t, n) : (n = Ec(e, t, n, r)) !== null && (b2(n, e, r), og(n, t, r));
	}
	function tg(e, t, n) {
		ng(e, t, n, _2());
	}
	function ng(e, t, n, r) {
		var i = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (ig(e)) ag(t, i);
		else {
			var a = e.alternate;
			if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer) !== null) try {
				var o = t.lastRenderedState, s = a(o, n);
				if (i.hasEagerState = !0, i.eagerState = s, ms(s, o)) return Tc(e, t, i, 0), G === null && wc(), !1;
			} catch {}
			if ((n = Ec(e, t, i, r)) !== null) return b2(n, e, r), og(n, t, r), !0;
		}
		return !1;
	}
	function rg(e, t, n, r) {
		if (r = {
			lane: 2,
			revertLane: h3(),
			gesture: null,
			action: r,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, ig(e)) {
			if (t) throw Error(a(479));
		} else (t = Ec(e, n, r, 2)) !== null && b2(t, e, 2);
	}
	function ig(e) {
		var t = e.alternate;
		return e === F || t !== null && t === F;
	}
	function ag(e, t) {
		pp = fp = !0;
		var n = e.pending;
		n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
	}
	function og(e, t, n) {
		if (n & 4194048) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, Cn(e, n);
		}
	}
	var sg = {
		readContext: wu,
		use: rm,
		useCallback: R,
		useContext: R,
		useEffect: R,
		useImperativeHandle: R,
		useLayoutEffect: R,
		useInsertionEffect: R,
		useMemo: R,
		useReducer: R,
		useRef: R,
		useState: R,
		useDebugValue: R,
		useDeferredValue: R,
		useTransition: R,
		useSyncExternalStore: R,
		useId: R,
		useHostTransitionStatus: R,
		useFormState: R,
		useActionState: R,
		useOptimistic: R,
		useMemoCache: R,
		useCacheRefresh: R,
		useEffectEvent: R
	}, cg = {
		readContext: wu,
		use: rm,
		useCallback: function(e, t) {
			return em().memoizedState = [e, t === void 0 ? null : t], e;
		},
		useContext: wu,
		useEffect: oh,
		useImperativeHandle: function(e, t, n) {
			n = n == null ? null : n.concat([e]), ih(4194308, 4, dh.bind(null, t, e), n);
		},
		useLayoutEffect: function(e, t) {
			return ih(4194308, 4, e, t);
		},
		useInsertionEffect: function(e, t) {
			ih(4, 2, e, t);
		},
		useMemo: function(e, t) {
			var n = em();
			t = t === void 0 ? null : t;
			var r = e();
			if (mp) {
				sn(!0);
				try {
					e();
				} finally {
					sn(!1);
				}
			}
			return n.memoizedState = [r, t], r;
		},
		useReducer: function(e, t, n) {
			var r = em();
			if (n !== void 0) {
				var i = n(t);
				if (mp) {
					sn(!0);
					try {
						n(t);
					} finally {
						sn(!1);
					}
				}
			} else i = t;
			return r.memoizedState = r.baseState = i, e = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: e,
				lastRenderedState: i
			}, r.queue = e, e = e.dispatch = eg.bind(null, F, e), [r.memoizedState, e];
		},
		useRef: function(e) {
			var t = em();
			return e = { current: e }, t.memoizedState = e;
		},
		useState: function(e) {
			e = hm(e);
			var t = e.queue, n = tg.bind(null, F, t);
			return t.dispatch = n, [e.memoizedState, n];
		},
		useDebugValue: ph,
		useDeferredValue: function(e, t) {
			return gh(em(), e, t);
		},
		useTransition: function() {
			var e = hm(!1);
			return e = vh.bind(null, F, e.queue, !0, !1), em().memoizedState = e, [!1, e];
		},
		useSyncExternalStore: function(e, t, n) {
			var r = F, i = em();
			if (N) {
				if (n === void 0) throw Error(a(407));
				n = n();
			} else {
				if (n = t(), G === null) throw Error(a(349));
				q & 127 || um(r, t, n);
			}
			i.memoizedState = n;
			var o = {
				value: n,
				getSnapshot: t
			};
			return i.queue = o, oh(fm.bind(null, r, o, e), [e]), r.flags |= 2048, nh(9, { destroy: void 0 }, dm.bind(null, r, o, n, t), null), n;
		},
		useId: function() {
			var e = em(), t = G.identifierPrefix;
			if (N) {
				var n = wl, r = Cl;
				n = (r & ~(1 << 32 - cn(r) - 1)).toString(32) + n, t = "_" + t + "R_" + n, n = hp++, 0 < n && (t += "H" + n.toString(32)), t += "_";
			} else n = vp++, t = "_" + t + "r_" + n.toString(32) + "_";
			return e.memoizedState = t;
		},
		useHostTransitionStatus: Ch,
		useFormState: wm,
		useActionState: wm,
		useOptimistic: function(e) {
			var t = em();
			t.memoizedState = t.baseState = e;
			var n = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			return t.queue = n, t = rg.bind(null, F, !0, n), n.dispatch = t, [e, t];
		},
		useMemoCache: im,
		useCacheRefresh: function() {
			return em().memoizedState = Eh.bind(null, F);
		},
		useEffectEvent: function(e) {
			var t = em(), n = { impl: e };
			return t.memoizedState = n, function() {
				if (W & 2) throw Error(a(440));
				return n.impl.apply(void 0, arguments);
			};
		}
	}, lg = {
		readContext: wu,
		use: rm,
		useCallback: mh,
		useContext: wu,
		useEffect: sh,
		useImperativeHandle: fh,
		useInsertionEffect: lh,
		useLayoutEffect: uh,
		useMemo: hh,
		useReducer: om,
		useRef: rh,
		useState: function() {
			return om(am);
		},
		useDebugValue: ph,
		useDeferredValue: function(e, t) {
			return _h(z(), I.memoizedState, e, t);
		},
		useTransition: function() {
			var e = om(am)[0], t = z().memoizedState;
			return [typeof e == "boolean" ? e : nm(e), t];
		},
		useSyncExternalStore: lm,
		useId: wh,
		useHostTransitionStatus: Ch,
		useFormState: Tm,
		useActionState: Tm,
		useOptimistic: function(e, t) {
			return gm(z(), I, e, t);
		},
		useMemoCache: im,
		useCacheRefresh: Th,
		useEffectEvent: ch
	}, ug = {
		readContext: wu,
		use: rm,
		useCallback: mh,
		useContext: wu,
		useEffect: sh,
		useImperativeHandle: fh,
		useInsertionEffect: lh,
		useLayoutEffect: uh,
		useMemo: hh,
		useReducer: cm,
		useRef: rh,
		useState: function() {
			return cm(am);
		},
		useDebugValue: ph,
		useDeferredValue: function(e, t) {
			var n = z();
			return I === null ? gh(n, e, t) : _h(n, I.memoizedState, e, t);
		},
		useTransition: function() {
			var e = cm(am)[0], t = z().memoizedState;
			return [typeof e == "boolean" ? e : nm(e), t];
		},
		useSyncExternalStore: lm,
		useId: wh,
		useHostTransitionStatus: Ch,
		useFormState: th,
		useActionState: th,
		useOptimistic: function(e, t) {
			var n = z();
			return I === null ? (n.baseState = e, [e, n.queue.dispatch]) : gm(n, I, e, t);
		},
		useMemoCache: im,
		useCacheRefresh: Th,
		useEffectEvent: ch
	};
	function dg(e, t, n, r) {
		t = e.memoizedState, n = n(r, t), n = n == null ? t : x({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
	}
	var fg = {
		enqueueSetState: function(e, t, n) {
			e = e._reactInternals;
			var r = _2(), i = pf(r);
			i.payload = t, n != null && (i.callback = n), (t = mf(e, i, r)) !== null && (b2(t, e, r), hf(t, e, r));
		},
		enqueueReplaceState: function(e, t, n) {
			e = e._reactInternals;
			var r = _2(), i = pf(r);
			i.tag = 1, i.payload = t, n != null && (i.callback = n), (t = mf(e, i, r)) !== null && (b2(t, e, r), hf(t, e, r));
		},
		enqueueForceUpdate: function(e, t) {
			e = e._reactInternals;
			var n = _2(), r = pf(n);
			r.tag = 2, t != null && (r.callback = t), (t = mf(e, r, n)) !== null && (b2(t, e, n), hf(t, e, n));
		}
	};
	function pg(e, t, n, r, i, a, o) {
		return typeof (e = e.stateNode).shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !hs(n, r) || !hs(i, a) : !0;
	}
	function mg(e, t, n, r) {
		e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && fg.enqueueReplaceState(t, t.state, null);
	}
	function hg(e, t) {
		var n = t;
		if ("ref" in t) for (var r in n = {}, t) r !== "ref" && (n[r] = t[r]);
		if (e = e.defaultProps) for (var i in n === t && (n = x({}, n)), e) n[i] === void 0 && (n[i] = e[i]);
		return n;
	}
	function gg(e) {
		bc(e);
	}
	function _g(e) {
		console.error(e);
	}
	function vg(e) {
		bc(e);
	}
	function yg(e, t) {
		try {
			(0, e.onUncaughtError)(t.value, { componentStack: t.stack });
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function bg(e, t, n) {
		try {
			(0, e.onCaughtError)(n.value, {
				componentStack: n.stack,
				errorBoundary: t.tag === 1 ? t.stateNode : null
			});
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function xg(e, t, n) {
		return n = pf(n), n.tag = 3, n.payload = { element: null }, n.callback = function() {
			yg(e, t);
		}, n;
	}
	function Sg(e) {
		return e = pf(e), e.tag = 3, e;
	}
	function Cg(e, t, n, r) {
		var i = n.type.getDerivedStateFromError;
		if (typeof i == "function") {
			var a = r.value;
			e.payload = function() {
				return i(a);
			}, e.callback = function() {
				bg(t, n, r);
			};
		}
		var o = n.stateNode;
		o !== null && typeof o.componentDidCatch == "function" && (e.callback = function() {
			bg(t, n, r), typeof i != "function" && (a2 === null ? a2 = /* @__PURE__ */ new Set([this]) : a2.add(this));
			var e = r.stack;
			this.componentDidCatch(r.value, { componentStack: e === null ? "" : e });
		});
	}
	function wg(e, t, n, r, i) {
		if (n.flags |= 32768, typeof r == "object" && r && typeof r.then == "function") {
			if ((t = n.alternate) !== null && xu(t, n, i, !0), (n = ep.current) !== null) {
				switch (n.tag) {
					case 31:
					case 13:
					case 19: return tp === null ? a4() : n.alternate === null && Y === 0 && (Y = 3), n.flags &= -257, n.flags |= 65536, n.lanes = i, r === xd ? n.flags |= 16384 : ((t = n.updateQueue) === null ? n.updateQueue = /* @__PURE__ */ new Set([r]) : t.add(r), w4(e, r, i)), !1;
					case 22: return n.flags |= 65536, r === xd ? n.flags |= 16384 : ((t = n.updateQueue) === null ? (t = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([r])
					}, n.updateQueue = t) : (n = t.retryQueue) === null ? t.retryQueue = /* @__PURE__ */ new Set([r]) : n.add(r), w4(e, r, i)), !1;
				}
				throw Error(a(435, n.tag));
			}
			return w4(e, r, i), a4(), !1;
		}
		if (N) return (t = ep.current) === null ? (r !== ou && (t = Error(a(423), { cause: r }), pu(hl(t, n))), e = e.current.alternate, e.flags |= 65536, i &= -i, e.lanes |= i, r = hl(r, n), i = xg(e.stateNode, r, i), gf(e, i), Y !== 4 && (Y = 2)) : (!(t.flags & 65536) && (t.flags |= 256), t.flags |= 65536, t.lanes = i, r !== ou && (e = Error(a(422), { cause: r }), pu(hl(e, n)))), !1;
		var o = Error(a(520), { cause: r });
		if (o = hl(o, n), Ty === null ? Ty = [o] : Ty.push(o), Y !== 4 && (Y = 2), t === null) return !0;
		r = hl(r, n), n = t;
		do {
			switch (n.tag) {
				case 3: return n.flags |= 65536, e = i & -i, n.lanes |= e, e = xg(n.stateNode, r, e), gf(n, e), !1;
				case 1:
					if (t = n.type, o = n.stateNode, !(n.flags & 128) && (typeof t.getDerivedStateFromError == "function" || o !== null && typeof o.componentDidCatch == "function" && (a2 === null || !a2.has(o)))) return n.flags |= 65536, i &= -i, n.lanes |= i, i = Sg(i), Cg(i, e, n, r), gf(n, i), !1;
					break;
				case 22: if (n.memoizedState !== null) return n.flags |= 65536, !1;
			}
			n = n.return;
		} while (n !== null);
		return !1;
	}
	var Tg = Error(a(461)), B = !1;
	function Eg(e, t, n, r) {
		t.child = e === null ? lf(t, null, n, r) : cf(t, e.child, n, r);
	}
	function e_(e, t, n, r, i) {
		n = n.render;
		var a = t.ref;
		if ("ref" in r) {
			var o = {};
			for (var s in r) s !== "ref" && (o[s] = r[s]);
		} else o = r;
		return Cu(t), r = bp(e, t, n, o, a, i), s = wp(), e !== null && !B ? (Tp(e, t, i), e1(e, t, i)) : (N && s && eu(t), t.flags |= 1, Eg(e, t, r, i), t.child);
	}
	function t_(e, t, n, r, i) {
		if (e === null) {
			var a = n.type;
			return typeof a == "function" && !ol(a) && a.defaultProps === void 0 && n.compare === null ? (t.tag = 15, t.type = a, n_(e, t, a, r, i)) : (e = ll(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e);
		}
		if (a = e.child, !t1(e, i)) {
			var o = a.memoizedProps;
			if (n = n.compare, n = n === null ? hs : n, n(o, r) && e.ref === t.ref) return e1(e, t, i);
		}
		return t.flags |= 1, e = sl(a, r), e.ref = t.ref, e.return = t, t.child = e;
	}
	function n_(e, t, n, r, i) {
		if (e !== null) {
			var a = e.memoizedProps;
			if (hs(a, r) && e.ref === t.ref) {
				if (B = !1, t.pendingProps = r = a, t1(e, i)) e.flags & 131072 && (B = !0);
				else return t.lanes = e.lanes, e1(e, t, i);
			}
		}
		return u_(e, t, n, r, i);
	}
	function r_(e, t, n, r) {
		var i = r.children, a = e === null ? null : e.memoizedState;
		if (e === null && t.stateNode === null && (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), r.mode === "hidden") {
			if (t.flags & 128) {
				if (a = a === null ? n : a.baseLanes | n, e !== null) {
					for (r = t.child = e.child, i = 0; r !== null;) i = i | r.lanes | r.childLanes, r = r.sibling;
					r = i & ~a;
				} else r = 0, t.child = null;
				return a_(e, t, a, n, r);
			}
			if (n & 536870912) t.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, e !== null && gd(t, a === null ? null : a.cachePool), a === null ? Tf() : wf(t, a), ip(t);
			else return r = t.lanes = 536870912, a_(e, t, a === null ? n : a.baseLanes | n, n, r);
		} else a === null ? (e !== null && gd(t, null), Tf(), ap()) : (gd(t, a.cachePool), wf(t, a), ap(), t.memoizedState = null);
		return Eg(e, t, i, n), t.child;
	}
	function i_(e, t) {
		return e !== null && e.tag === 22 || t.stateNode !== null || (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), t.sibling;
	}
	function a_(e, t, n, r, i) {
		var a = hd();
		return a = a === null ? null : {
			parent: P._currentValue,
			pool: a
		}, t.memoizedState = {
			baseLanes: n,
			cachePool: a
		}, e !== null && gd(t, null), Tf(), ip(t), e !== null && xu(e, t, r, !0), t.childLanes = i, null;
	}
	function o_(e, t) {
		return t = y_({
			mode: t.mode,
			children: t.children
		}, e.mode), t.ref = e.ref, e.child = t, t.return = e, t;
	}
	function s_(e, t, n) {
		return cf(t, e.child, null, n), e = o_(t, t.pendingProps), e.flags |= 2, op(t), t.memoizedState = null, e;
	}
	function c_(e, t, n) {
		var r = t.pendingProps, i = !!(t.flags & 128);
		if (t.flags &= -129, e === null) {
			if (N) {
				if (r.mode === "hidden") return e = o_(t, r), t.lanes = 536870912, e.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, i_(null, e);
				if (rp(t), (e = M) ? (e = s8(e, au), (e = e !== null && e.data === "&" ? e : null) !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Sl === null ? null : {
						id: Cl,
						overflow: wl
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = fl(e), n.return = t, t.child = n, ru = t, M = null)) : e = null, e === null) throw su(t);
				return t.lanes = 536870912, null;
			}
			return o_(t, r);
		}
		var o = e.memoizedState;
		if (o !== null) {
			var s = o.dehydrated;
			if (rp(t), i) {
				if (t.flags & 256) t.flags &= -257, t = s_(e, t, n);
				else if (t.memoizedState !== null) t.child = e.child, t.flags |= 128, t = null;
				else throw Error(a(558));
			} else if (B || xu(e, t, n, !1), i = (n & e.childLanes) !== 0, B || i) {
				if (Sf.current === null) {
					if ((r = G) !== null && (s = wn(r, n)) !== 0 && s !== o.retryLane) throw o.retryLane = s, el(e, s), b2(r, e, s), Tg;
					a4();
				}
				t = s_(e, t, n);
			} else e = o.treeContext, M = d8(s.nextSibling), ru = t, N = !0, iu = null, au = !1, e !== null && nu(t, e), t = o_(t, r), t.flags |= 0x8001000;
			return t;
		}
		return e = sl(e.child, {
			mode: r.mode,
			children: r.children
		}), e.ref = t.ref, t.child = e, e.return = t, e;
	}
	function l_(e, t) {
		var n = t.ref;
		if (n === null) e !== null && e.ref !== null && (t.flags |= 4194816);
		else {
			if (typeof n != "function" && typeof n != "object") throw Error(a(284));
			(e === null || e.ref !== n) && (t.flags |= 4194816);
		}
	}
	function u_(e, t, n, r, i) {
		return Cu(t), n = bp(e, t, n, r, void 0, i), r = wp(), e !== null && !B ? (Tp(e, t, i), e1(e, t, i)) : (N && r && eu(t), t.flags |= 1, Eg(e, t, n, i), t.child);
	}
	function d_(e, t, n, r, i, a) {
		return Cu(t), t.updateQueue = null, n = Sp(t, r, n, i), xp(e), r = wp(), e !== null && !B ? (Tp(e, t, a), e1(e, t, a)) : (N && r && eu(t), t.flags |= 1, Eg(e, t, n, a), t.child);
	}
	function f_(e, t, n, r, i) {
		if (Cu(t), t.stateNode === null) {
			var a = rl, o = n.contextType;
			typeof o == "object" && o && (a = wu(o)), a = new n(r, a), t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, a.updater = fg, t.stateNode = a, a._reactInternals = t, a = t.stateNode, a.props = r, a.state = t.memoizedState, a.refs = {}, df(t), o = n.contextType, a.context = typeof o == "object" && o ? wu(o) : rl, a.state = t.memoizedState, typeof (o = n.getDerivedStateFromProps) == "function" && (dg(t, n, o, r), a.state = t.memoizedState), typeof n.getDerivedStateFromProps == "function" || typeof a.getSnapshotBeforeUpdate == "function" || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (o = a.state, typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount(), o !== a.state && fg.enqueueReplaceState(a, a.state, null), yf(t, r, a, i), vf(), a.state = t.memoizedState), typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !0;
		} else if (e === null) {
			a = t.stateNode;
			var s = t.memoizedProps, c = hg(n, s);
			a.props = c;
			var l = a.context, u = n.contextType;
			o = rl, typeof u == "object" && u && (o = wu(u));
			var d = n.getDerivedStateFromProps;
			u = typeof d == "function" || typeof a.getSnapshotBeforeUpdate == "function", s = t.pendingProps !== s, u || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (s || l !== o) && mg(t, a, r, o), uf = !1;
			var f = t.memoizedState;
			a.state = f, yf(t, r, a, i), vf(), l = t.memoizedState, s || f !== l || uf ? (typeof d == "function" && (dg(t, n, d, r), l = t.memoizedState), (c = uf || pg(t, n, c, r, f, l, o)) ? (u || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount()), typeof a.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = l), a.props = r, a.state = l, a.context = o, r = c) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
		} else {
			a = t.stateNode, ff(e, t), o = t.memoizedProps, u = hg(n, o), a.props = u, d = t.pendingProps, f = a.context, l = n.contextType, c = rl, typeof l == "object" && l && (c = wu(l)), s = n.getDerivedStateFromProps, (l = typeof s == "function" || typeof a.getSnapshotBeforeUpdate == "function") || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (o !== d || f !== c) && mg(t, a, r, c), uf = !1, f = t.memoizedState, a.state = f, yf(t, r, a, i), vf();
			var p = t.memoizedState;
			o !== d || f !== p || uf || e !== null && e.dependencies !== null && Su(e.dependencies) ? (typeof s == "function" && (dg(t, n, s, r), p = t.memoizedState), (u = uf || pg(t, n, u, r, f, p, c) || e !== null && e.dependencies !== null && Su(e.dependencies)) ? (l || typeof a.UNSAFE_componentWillUpdate != "function" && typeof a.componentWillUpdate != "function" || (typeof a.componentWillUpdate == "function" && a.componentWillUpdate(r, p, c), typeof a.UNSAFE_componentWillUpdate == "function" && a.UNSAFE_componentWillUpdate(r, p, c)), typeof a.componentDidUpdate == "function" && (t.flags |= 4), typeof a.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = p), a.props = r, a.state = p, a.context = c, r = u) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1);
		}
		return a = r, l_(e, t), r = !!(t.flags & 128), a || r ? (a = t.stateNode, n = r && typeof n.getDerivedStateFromError != "function" ? null : a.render(), t.flags |= 1, e !== null && r ? (t.child = cf(t, e.child, null, i), t.child = cf(t, null, n, i)) : Eg(e, t, n, i), t.memoizedState = a.state, e = t.child) : e = e1(e, t, i), e;
	}
	function p_(e, t, n, r) {
		return du(), t.flags |= 256, Eg(e, t, n, r), t.child;
	}
	var m_ = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function h_(e) {
		return {
			baseLanes: e,
			cachePool: _d()
		};
	}
	function g_(e, t, n) {
		return e = e === null ? 0 : e.childLanes & ~n, t && (e |= Cy), e;
	}
	function __(e, t, n) {
		var r = t.pendingProps, i = !1, o = !!(t.flags & 128), s;
		if ((s = o) || (s = e !== null && e.memoizedState === null ? !1 : !!(sp.current & 2)), s && (i = !0, t.flags &= -129), s = !!(t.flags & 32), t.flags &= -33, e === null) {
			if (N) {
				if (i ? np(t) : ap(), (e = M) ? (e = s8(e, au), (e = e !== null && e.data !== "&" ? e : null) !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Sl === null ? null : {
						id: Cl,
						overflow: wl
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = fl(e), n.return = t, t.child = n, ru = t, M = null)) : e = null, e === null) throw su(t);
				return t.lanes = l8(e) ? 32 : 536870912, null;
			}
			return o = r.children, r = r.fallback, i ? (ap(), i = t.mode, o = y_({
				mode: "hidden",
				children: o
			}, i), r = ul(r, i, n, null), o.return = t, r.return = t, o.sibling = r, t.child = o, r = t.child, r.memoizedState = h_(n), r.childLanes = g_(e, s, n), t.memoizedState = m_, i_(null, r)) : (np(t), v_(t, o));
		}
		var c = e.memoizedState;
		if (c !== null) {
			var l = c.dehydrated;
			if (l !== null) return function(e, t, n, r, i, o, s, c) {
				if (n) return t.flags & 256 ? (np(t), t.flags &= -257, b_(e, t, c)) : t.memoizedState === null ? (ap(), o = i.fallback, s = t.mode, i = y_({
					mode: "visible",
					children: i.children
				}, s), o = ul(o, s, c, null), o.flags |= 2, i.return = t, o.return = t, i.sibling = o, t.child = i, cf(t, e.child, null, c), i = t.child, i.memoizedState = h_(c), i.childLanes = g_(e, r, c), t.memoizedState = m_, i_(null, i)) : (ap(), t.child = e.child, t.flags |= 128, null);
				if (np(t), l8(o)) {
					if (r = o.nextSibling && o.nextSibling.dataset) var l = r.dgst;
					return (r = l) !== "" && (i = Error(a(419)), i.stack = "", i.digest = r, pu({
						value: i,
						source: null,
						stack: null
					})), b_(e, t, c);
				}
				if (B || xu(e, t, c, !1), r = (c & e.childLanes) !== 0, B || r) {
					if (Sf.current !== null) return b_(e, t, c);
					if ((r = G) !== null && (i = wn(r, c)) !== 0 && i !== s.retryLane) throw s.retryLane = i, el(e, i), b2(r, e, i), Tg;
					return c8(o) || a4(), b_(e, t, c);
				}
				return c8(o) ? (t.flags |= 192, t.child = e.child, null) : (e = s.treeContext, M = d8(o.nextSibling), ru = t, N = !0, iu = null, au = !1, e !== null && nu(t, e), t = v_(t, i.children), t.flags |= 0x8001000, t);
			}(e, t, o, s, r, l, c, n);
		}
		return i ? (ap(), i = r.fallback, o = t.mode, c = e.child, l = c.sibling, r = sl(c, {
			mode: "hidden",
			children: r.children
		}), r.subtreeFlags = c.subtreeFlags & 0x47f00000, l === null ? (i = ul(i, o, n, null), i.flags |= 2) : i = sl(l, i), i.return = t, r.return = t, r.sibling = i, t.child = r, i_(null, r), r = t.child, (i = e.child.memoizedState) === null ? i = h_(n) : ((o = i.cachePool) === null ? o = _d() : (c = P._currentValue, o = o.parent === c ? o : {
			parent: c,
			pool: c
		}), i = {
			baseLanes: i.baseLanes | n,
			cachePool: o
		}), r.memoizedState = i, r.childLanes = g_(e, s, n), t.memoizedState = m_, i_(e.child, r)) : (np(t), n = e.child, e = n.sibling, n = sl(n, {
			mode: "visible",
			children: r.children
		}), n.return = t, n.sibling = null, e !== null && ((s = t.deletions) === null ? (t.deletions = [e], t.flags |= 16) : s.push(e)), t.child = n, t.memoizedState = null, n);
	}
	function v_(e, t) {
		return t = y_({
			mode: "visible",
			children: t
		}, e.mode), t.return = e, e.child = t;
	}
	function y_(e, t) {
		return e = al(22, e, null, t), e.lanes = 0, e;
	}
	function b_(e, t, n) {
		return cf(t, e.child, null, n), e = v_(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
	}
	function x_(e, t, n) {
		e.lanes |= t;
		var r = e.alternate;
		r !== null && (r.lanes |= t), yu(e.return, t, n);
	}
	function S_(e) {
		for (var t = null; e !== null;) {
			var n = e.alternate;
			n !== null && up(n) === null && (t = e), e = e.sibling;
		}
		return t;
	}
	function C_(e, t, n, r, i, a) {
		var o = e.memoizedState;
		o === null ? e.memoizedState = {
			isBackwards: t,
			rendering: null,
			renderingStartTime: 0,
			last: r,
			tail: n,
			tailMode: i,
			treeForkCount: a
		} : (o.isBackwards = t, o.rendering = null, o.renderingStartTime = 0, o.last = r, o.tail = n, o.tailMode = i, o.treeForkCount = a);
	}
	function w_(e) {
		var t = e.child;
		for (e.child = null; t !== null;) {
			var n = t.sibling;
			t.sibling = e.child, e.child = t, t = n;
		}
	}
	function T_(e, t, n) {
		var r = t.pendingProps, i = r.revealOrder, a = r.tail;
		r = r.children;
		var o = sp.current;
		if (t.flags & 128) return cp(t, o), null;
		var s = !!(o & 2);
		if (s ? (o = o & 1 | 2, t.flags |= 128) : o &= 1, cp(t, o), i === "backwards" && e !== null ? (w_(e), Eg(e, t, r, n), w_(e)) : Eg(e, t, r, n), r = N ? yl : 0, !s && e !== null && e.flags & 128) e: for (e = t.child; e !== null;) {
			if (e.tag === 13) e.memoizedState !== null && x_(e, n, t);
			else if (e.tag === 19) x_(e, n, t);
			else if (e.child !== null) {
				e.child.return = e, e = e.child;
				continue;
			}
			if (e === t) break;
			for (; e.sibling === null;) {
				if (e.return === null || e.return === t) break e;
				e = e.return;
			}
			e.sibling.return = e.return, e = e.sibling;
		}
		switch (i) {
			case "backwards":
				(n = S_(t.child)) === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null, w_(t)), C_(t, !0, i, null, a, r);
				break;
			case "unstable_legacy-backwards":
				for (n = null, i = t.child, t.child = null; i !== null;) {
					if ((e = i.alternate) !== null && up(e) === null) {
						t.child = i;
						break;
					}
					e = i.sibling, i.sibling = n, n = i, i = e;
				}
				C_(t, !0, n, null, a, r);
				break;
			case "together":
				C_(t, !1, null, null, void 0, r);
				break;
			case "independent":
				t.memoizedState = null;
				break;
			default: (n = S_(t.child)) === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), C_(t, !1, i, n, a, r);
		}
		return t.child;
	}
	function E_(e, t, n) {
		var r = t.pendingProps;
		return _u(t, t.type, r.value), Eg(e, t, r.children, n), t.child;
	}
	function e1(e, t, n) {
		if (e !== null && (t.dependencies = e.dependencies), by |= t.lanes, (n & t.childLanes) === 0) {
			if (e !== null) {
				if (xu(e, t, n, !1), (n & t.childLanes) === 0) return null;
			} else return null;
		}
		if (e !== null && t.child !== e.child) throw Error(a(153));
		if (t.child !== null) {
			for (e = t.child, n = sl(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = sl(e, e.pendingProps), n.return = t;
			n.sibling = null;
		}
		return t.child;
	}
	function t1(e, t) {
		return (e.lanes & t) !== 0 || !!((e = e.dependencies) !== null && Su(e));
	}
	function n1(e, t, n) {
		if (e !== null) {
			if (e.memoizedProps !== t.pendingProps) B = !0;
			else {
				if (!t1(e, n) && !(t.flags & 128)) return B = !1, function(e, t, n) {
					switch (t.tag) {
						case 3:
							at(t, t.stateNode.containerInfo), _u(t, P, e.memoizedState.cache), du();
							break;
						case 27:
						case 5:
							st(t);
							break;
						case 4:
							at(t, t.stateNode.containerInfo);
							break;
						case 10:
							_u(t, t.type, t.memoizedProps.value);
							break;
						case 31:
							if (t.memoizedState !== null) return t.flags |= 128, rp(t), null;
							break;
						case 13:
							var r = t.memoizedState;
							if (r !== null) {
								if (r.dehydrated !== null) return np(t), t.flags |= 128, null;
								r = xu(e, t, n, !1);
								var i = t.child.childLanes;
								return r || (n & i) !== 0 ? __(e, t, n) : (np(t), (e = e1(e, t, n)) === null ? null : e.sibling);
							}
							np(t);
							break;
						case 19:
							if (t.flags & 128) return T_(e, t, n);
							if (i = !!(e.flags & 128), r = (n & t.childLanes) !== 0, r ||= (xu(e, t, n, !1), (n & t.childLanes) !== 0), i) {
								if (r) return T_(e, t, n);
								t.flags |= 128;
							}
							if ((i = t.memoizedState) !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), cp(t, sp.current), r) break;
							return null;
						case 22: return t.lanes = 0, r_(e, t, n, t.pendingProps);
						case 24: _u(t, P, e.memoizedState.cache);
					}
					return e1(e, t, n);
				}(e, t, n);
				B = !!(e.flags & 131072);
			}
		} else B = !1, N && t.flags & 1048576 && El(t, yl, t.index);
		switch (t.lanes = 0, t.tag) {
			case 16:
				e: {
					var r = t.pendingProps;
					if (e = wd(t.elementType), t.type = e, typeof e == "function") ol(e) ? (r = hg(e, r), t.tag = 1, t = f_(null, t, e, r, n)) : (t.tag = 0, t = u_(null, t, e, r, n));
					else {
						if (e != null) {
							var i = e.$$typeof;
							if (i === S) {
								t.tag = 11, t = e_(null, t, e, r, n);
								break e;
							}
							if (i === pe) {
								t.tag = 14, t = t_(null, t, e, r, n);
								break e;
							}
							if (i === ue) {
								t.tag = 10, t.type = e, t = E_(null, t, n);
								break e;
							}
						}
						throw t = Se(e) || e, Error(a(306, t, ""));
					}
				}
				return t;
			case 0: return u_(e, t, t.type, t.pendingProps, n);
			case 1: return r = t.type, i = hg(r, t.pendingProps), f_(e, t, r, i, n);
			case 3:
				e: {
					if (at(t, t.stateNode.containerInfo), e === null) throw Error(a(387));
					r = t.pendingProps;
					var o = t.memoizedState;
					i = o.element, ff(e, t), yf(t, r, null, n);
					var s = t.memoizedState;
					if (r = s.cache, _u(t, P, r), r !== o.cache && bu(t, [P], n, !0), vf(), r = s.element, o.isDehydrated) {
						if (o = {
							element: r,
							isDehydrated: !1,
							cache: s.cache
						}, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
							t = p_(e, t, r, n);
							break e;
						}
						if (r !== i) {
							i = hl(Error(a(424)), t), pu(i), t = p_(e, t, r, n);
							break e;
						}
						for (e = (e = t.stateNode.containerInfo).nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, M = d8(e.firstChild), ru = t, N = !0, iu = null, au = !0, n = lf(t, null, r, n), t.child = n; n;) n.flags = n.flags & -3 | 0x8001000, n = n.sibling;
					} else {
						if (du(), r === i) {
							t = e1(e, t, n);
							break e;
						}
						Eg(e, t, r, n);
					}
					t = t.child;
				}
				return t;
			case 26: return l_(e, t), e === null ? (n = w8(t.type, null, t.pendingProps, null)) ? t.memoizedState = n : N || (t.stateNode = v6(t.type, t.pendingProps, rt.current, t)) : t.memoizedState = w8(t.type, e.memoizedProps, t.pendingProps, e.memoizedState), null;
			case 27: return st(t), e === null && N && (r = t.stateNode = h8(t.type, t.pendingProps, rt.current), ru = t, au = !0, i = M, eb(t.type) ? (f8 = i, M = d8(r.firstChild)) : M = i), Eg(e, t, t.pendingProps.children, n), l_(e, t), e === null && (t.flags |= 4194304), t.child;
			case 5: return e === null && N && ((i = r = M) && ((r = a8(r, t.type, t.pendingProps, au)) === null ? i = !1 : (t.stateNode = r, ru = t, M = d8(r.firstChild), au = !1, i = !0)), i || su(t)), st(t), i = t.type, o = t.pendingProps, s = e === null ? null : e.memoizedProps, r = o.children, y6(i, o) ? r = null : s !== null && y6(i, s) && (t.flags |= 32), t.memoizedState !== null && (i = bp(e, t, Cp, null, null, n), Cx._currentValue = i), l_(e, t), Eg(e, t, r, n), t.child;
			case 6: return e === null && N && ((e = n = M) && ((n = o8(n, t.pendingProps, au)) === null ? e = !1 : (t.stateNode = n, ru = t, M = null, e = !0)), e || su(t)), null;
			case 13: return __(e, t, n);
			case 4: return at(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = cf(t, null, r, n) : Eg(e, t, r, n), t.child;
			case 11: return e_(e, t, t.type, t.pendingProps, n);
			case 7: return r = t.pendingProps, l_(e, t), Eg(e, t, r, n), t.child;
			case 8:
			case 12: return Eg(e, t, t.pendingProps.children, n), t.child;
			case 10: return E_(e, t, n);
			case 9: return i = t.type._context, r = t.pendingProps.children, Cu(t), i = wu(i), r = r(i), t.flags |= 1, Eg(e, t, r, n), t.child;
			case 14: return t_(e, t, t.type, t.pendingProps, n);
			case 15: return n_(e, t, t.type, t.pendingProps, n);
			case 19: return T_(e, t, n);
			case 31: return c_(e, t, n);
			case 22: return r_(e, t, n, t.pendingProps);
			case 24: return Cu(t), r = wu(P), e === null ? ((i = hd()) === null && (i = G, o = rd(), i.pooledCache = o, o.refCount++, o !== null && (i.pooledCacheLanes |= n), i = o), t.memoizedState = {
				parent: r,
				cache: i
			}, df(t), _u(t, P, i)) : ((e.lanes & n) !== 0 && (ff(e, t), yf(t, null, null, n), vf()), i = e.memoizedState, o = t.memoizedState, i.parent === r ? (r = o.cache, _u(t, P, r), r !== i.cache && bu(t, [P], n, !0)) : (i = {
				parent: r,
				cache: r
			}, t.memoizedState = i, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = i), _u(t, P, r))), Eg(e, t, t.pendingProps.children, n), t.child;
			case 30: return t.stateNode === null && (t.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), (r = t.pendingProps).name != null && r.name !== "auto" ? t.flags |= e === null ? 18882560 : 18874368 : N && eu(t), e !== null && e.memoizedProps.name !== r.name ? t.flags |= 4194816 : l_(e, t), Eg(e, t, r.children, n), t.child;
			case 29: throw t.pendingProps;
		}
		throw Error(a(156, t.tag));
	}
	function r1(e) {
		e.flags |= 4;
	}
	function i1(e, t, n, r, i) {
		var a;
		if ((a = !!(e.mode & 32)) && (a = n === null ? dx(t, r) : dx(t, r) && (r.src !== n.src || r.srcSet !== n.srcSet)), a) {
			if (e.flags |= 16777216, (i & 335544128) === i) {
				if (e.stateNode.complete) e.flags |= 8192;
				else if (n4()) e.flags |= 8192;
				else throw Td = xd, yd;
			}
		} else e.flags &= -16777217;
	}
	function a1(e, t) {
		if (t.type !== "stylesheet" || t.state.loading & 4) e.flags &= -16777217;
		else if (e.flags |= 16777216, !fx(t)) {
			if (n4()) e.flags |= 8192;
			else throw Td = xd, yd;
		}
	}
	function o1(e, t) {
		t !== null && (e.flags |= 4), e.flags & 16384 && (t = e.tag === 22 ? 536870912 : yn(), e.lanes |= t, wy |= t);
	}
	function s1(e, t) {
		if (!N) switch (e.tailMode) {
			case "visible": break;
			case "collapsed":
				for (var n = e.tail, r = null; n !== null;) n.alternate !== null && (r = n), n = n.sibling;
				r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
				break;
			default:
				for (t = e.tail, n = null; t !== null;) t.alternate !== null && (n = t), t = t.sibling;
				n === null ? e.tail = null : n.sibling = null;
		}
	}
	function V(e) {
		var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
		if (t) for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 0x47f00000, r |= i.flags & 0x47f00000, i.return = e, i = i.sibling;
		else for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
		return e.subtreeFlags |= r, e.childLanes = n, t;
	}
	function c1(e, t, n) {
		var r = t.pendingProps;
		switch (tu(t), t.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14:
			case 1: return V(t), null;
			case 3: return n = t.stateNode, r = null, e !== null && (r = e.memoizedState.cache), t.memoizedState.cache !== r && (t.flags |= 2048), vu(P), ot(), n.pendingContext && (n.context = n.pendingContext, n.pendingContext = null), (e === null || e.child === null) && (uu(t) ? r1(t) : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, fu())), V(t), null;
			case 26:
				var i = t.type, o = t.memoizedState;
				return e === null ? (r1(t), o === null ? (V(t), i1(t, i, null, r, n)) : (V(t), a1(t, o))) : o ? o === e.memoizedState ? (V(t), t.flags &= -16777217) : (r1(t), V(t), a1(t, o)) : ((e = e.memoizedProps) !== r && r1(t), V(t), i1(t, i, e, r, n)), null;
			case 27:
				if (ct(t), n = rt.current, i = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && r1(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(a(166));
						return V(t), t.subtreeFlags &= -33554433, null;
					}
					e = tt.current, uu(t) ? cu(t, e) : (e = h8(i, r, n), t.stateNode = e, r1(t));
				}
				return V(t), t.subtreeFlags &= -33554433, null;
			case 5:
				if (ct(t), i = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && r1(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(a(166));
						return V(t), t.subtreeFlags &= -33554433, null;
					}
					if (o = tt.current, uu(t)) cu(t, o);
					else {
						var s = h6(rt.current);
						switch (o) {
							case 1:
								o = s.createElementNS("http://www.w3.org/2000/svg", i);
								break;
							case 2:
								o = s.createElementNS("http://www.w3.org/1998/Math/MathML", i);
								break;
							default: switch (i) {
								case "svg":
									o = s.createElementNS("http://www.w3.org/2000/svg", i);
									break;
								case "math":
									o = s.createElementNS("http://www.w3.org/1998/Math/MathML", i);
									break;
								case "script":
									o = s.createElement("div"), o.innerHTML = "<script><\/script>", o = o.removeChild(o.firstChild);
									break;
								case "select":
									o = typeof r.is == "string" ? s.createElement("select", { is: r.is }) : s.createElement("select"), r.multiple ? o.multiple = !0 : r.size && (o.size = r.size);
									break;
								default: o = typeof r.is == "string" ? s.createElement(i, { is: r.is }) : s.createElement(i);
							}
						}
						o[O] = t, o[rr] = r;
						e: for (s = t.child; s !== null;) {
							if (s.tag === 5 || s.tag === 6) o.appendChild(s.stateNode);
							else if (s.tag !== 4 && s.tag !== 27 && s.child !== null) {
								s.child.return = s, s = s.child;
								continue;
							}
							if (s === t) break;
							for (; s.sibling === null;) {
								if (s.return === null || s.return === t) break e;
								s = s.return;
							}
							s.sibling.return = s.return, s = s.sibling;
						}
						switch (t.stateNode = o, l6(o, i, r), i) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								r = !!r.autoFocus;
								break;
							case "img":
								r = !0;
								break;
							default: r = !1;
						}
						r && r1(t);
					}
				}
				return V(t), t.subtreeFlags &= -33554433, i1(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n), null;
			case 6:
				if (e && t.stateNode != null) e.memoizedProps !== r && r1(t);
				else {
					if (typeof r != "string" && t.stateNode === null) throw Error(a(166));
					if (e = rt.current, uu(t)) {
						if (e = t.stateNode, n = t.memoizedProps, r = null, (i = ru) !== null) switch (i.tag) {
							case 27:
							case 5: r = i.memoizedProps;
						}
						e[O] = t, (e = !!(e.nodeValue === n || r !== null && !0 === r.suppressHydrationWarning || s6(e.nodeValue, n))) || su(t, !0);
					} else e = h6(e).createTextNode(r), e[O] = t, t.stateNode = e;
				}
				return V(t), null;
			case 31:
				if (n = t.memoizedState, e === null || e.memoizedState !== null) {
					if (r = uu(t), n !== null) {
						if (e === null) {
							if (!r) throw Error(a(318));
							if (e = t.memoizedState, !(e = e === null ? null : e.dehydrated)) throw Error(a(557));
							e[O] = t;
						} else du(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						V(t), e = !1;
					} else n = fu(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n), e = !0;
					if (!e) return t.flags & 256 ? (op(t), t) : (op(t), null);
					if (t.flags & 128) throw Error(a(558));
				}
				return V(t), null;
			case 13:
				if (r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
					if (i = uu(t), r !== null && r.dehydrated !== null) {
						if (e === null) {
							if (!i) throw Error(a(318));
							if (i = t.memoizedState, !(i = i === null ? null : i.dehydrated)) throw Error(a(317));
							i[O] = t;
						} else du(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						V(t), i = !1;
					} else i = fu(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = i), i = !0;
					if (!i) return t.flags & 256 ? (op(t), t) : (op(t), null);
				}
				return op(t), t.flags & 128 ? (t.lanes = n, t) : (n = r !== null, e = e !== null && e.memoizedState !== null, n && (r = t.child, i = null, r.alternate !== null && r.alternate.memoizedState !== null && r.alternate.memoizedState.cachePool !== null && (i = r.alternate.memoizedState.cachePool.pool), o = null, r.memoizedState !== null && r.memoizedState.cachePool !== null && (o = r.memoizedState.cachePool.pool), o !== i && (r.flags |= 2048)), n !== e && n && (t.child.flags |= 8192), o1(t, t.updateQueue), V(t), null);
			case 4: return ot(), e === null && w3(t.stateNode.containerInfo), t.flags |= 67108864, V(t), null;
			case 10: return vu(t.type), V(t), null;
			case 19:
				if (lp(t), (r = t.memoizedState) === null) return V(t), null;
				if (i = !!(t.flags & 128), (o = r.rendering) === null) {
					if (i) s1(r, !1);
					else {
						if (Y !== 0 || e !== null && e.flags & 128) for (e = t.child; e !== null;) {
							if ((o = up(e)) !== null) {
								for (t.flags |= 128, s1(r, !1), e = o.updateQueue, t.updateQueue = e, o1(t, e), t.subtreeFlags = 0, e = n, n = t.child; n !== null;) cl(n, e), n = n.sibling;
								return cp(t, sp.current & 1 | 2), N && Tl(t, r.treeForkCount), t.child;
							}
							e = e.sibling;
						}
						r.tail !== null && xt() > r2 && (t.flags |= 128, i = !0, s1(r, !1), t.lanes = 4194304);
					}
				} else {
					if (!i) {
						if ((e = up(o)) !== null) {
							if (t.flags |= 128, i = !0, e = e.updateQueue, t.updateQueue = e, o1(t, e), s1(r, !0), r.tail === null && r.tailMode !== "collapsed" && r.tailMode !== "visible" && !o.alternate && !N) return V(t), null;
						} else 2 * xt() - r.renderingStartTime > r2 && n !== 536870912 && (t.flags |= 128, i = !0, s1(r, !1), t.lanes = 4194304);
					}
					r.isBackwards ? (o.sibling = t.child, t.child = o) : ((e = r.last) === null ? t.child = o : e.sibling = o, r.last = o);
				}
				if (r.tail !== null) {
					e = r.tail;
					e: {
						for (n = e; n !== null;) {
							if (n.alternate !== null) {
								n = !1;
								break e;
							}
							n = n.sibling;
						}
						n = !0;
					}
					return r.rendering = e, r.tail = e.sibling, r.renderingStartTime = xt(), e.sibling = null, o = sp.current, o = i ? o & 1 | 2 : o & 1, r.tailMode === "visible" || r.tailMode === "collapsed" || !n || N ? cp(t, o) : (n = o, D(ep, t), D(sp, n), tp === null && (tp = t)), N && Tl(t, r.treeForkCount), e;
				}
				return V(t), null;
			case 22:
			case 23: return op(t), Ef(), r = t.memoizedState !== null, e === null ? r && (t.flags |= 8192) : e.memoizedState !== null !== r && (t.flags |= 8192), r ? n & 536870912 && !(t.flags & 128) && (V(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : V(t), (n = t.updateQueue) !== null && o1(t, n.retryQueue), n = null, e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), r = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (r = t.memoizedState.cachePool.pool), r !== n && (t.flags |= 2048), e !== null && E(md), null;
			case 24: return n = null, e !== null && (n = e.memoizedState.cache), t.memoizedState.cache !== n && (t.flags |= 2048), vu(P), V(t), null;
			case 25: return null;
			case 30: return t.flags |= 33554432, V(t), null;
		}
		throw Error(a(156, t.tag));
	}
	function l1(e, t) {
		switch (tu(t), t.tag) {
			case 1: return (e = t.flags) & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 3: return vu(P), ot(), (e = t.flags) & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
			case 26:
			case 27:
			case 5: return ct(t), null;
			case 31:
				if (t.memoizedState !== null) {
					if (op(t), t.alternate === null) throw Error(a(340));
					du();
				}
				return (e = t.flags) & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 13:
				if (op(t), (e = t.memoizedState) !== null && e.dehydrated !== null) {
					if (t.alternate === null) throw Error(a(340));
					du();
				}
				return (e = t.flags) & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 19: return lp(t), (e = t.flags) & 65536 ? (t.flags = e & -65537 | 128, (e = t.memoizedState) !== null && (e.rendering = null, e.tail = null), t.flags |= 4, t) : null;
			case 4: return ot(), null;
			case 10: return vu(t.type), null;
			case 22:
			case 23: return op(t), Ef(), e !== null && E(md), (e = t.flags) & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 24: return vu(P), null;
			default: return null;
		}
	}
	function u1(e, t) {
		switch (tu(t), t.tag) {
			case 3:
				vu(P), ot();
				break;
			case 26:
			case 27:
			case 5:
				ct(t);
				break;
			case 4:
				ot();
				break;
			case 31:
				t.memoizedState !== null && op(t);
				break;
			case 13:
				op(t);
				break;
			case 19:
				lp(t);
				break;
			case 10:
				vu(t.type);
				break;
			case 22:
			case 23:
				op(t), Ef(), e !== null && E(md);
				break;
			case 24: vu(P);
		}
	}
	function d1(e, t) {
		try {
			var n = t.updateQueue, r = n === null ? null : n.lastEffect;
			if (r !== null) {
				var i = r.next;
				n = i;
				do {
					if ((n.tag & e) === e) {
						r = void 0;
						var a = n.create, o = n.inst;
						r = a(), o.destroy = r;
					}
					n = n.next;
				} while (n !== i);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function f1(e, t, n) {
		try {
			var r = t.updateQueue, i = r === null ? null : r.lastEffect;
			if (i !== null) {
				var a = i.next;
				r = a;
				do {
					if ((r.tag & e) === e) {
						var o = r.inst, s = o.destroy;
						if (s !== void 0) {
							o.destroy = void 0, i = t;
							var c = n, l = s;
							try {
								l();
							} catch (e) {
								Z(i, c, e);
							}
						}
					}
					r = r.next;
				} while (r !== a);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function p1(e) {
		var t = e.updateQueue;
		if (t !== null) {
			var n = e.stateNode;
			try {
				xf(t, n);
			} catch (t) {
				Z(e, e.return, t);
			}
		}
	}
	function m1(e, t, n) {
		n.props = hg(e.type, e.memoizedProps), n.state = e.memoizedState;
		try {
			n.componentWillUnmount();
		} catch (n) {
			Z(e, t, n);
		}
	}
	function h1(e, t) {
		try {
			var n = e.ref;
			if (n !== null) {
				switch (e.tag) {
					case 26:
					case 27:
					case 5:
						var r = e.stateNode;
						break;
					case 30:
						var i = e.stateNode, a = _c(e.memoizedProps, i);
						(i.ref === null || i.ref.name !== a) && (i.ref = db(a)), r = i.ref;
						break;
					case 7:
						if (e.stateNode === null) {
							var o = new fb(e);
							f(e.child, !1, e8, o, void 0, void 0), e.stateNode = o;
						}
						r = e.stateNode;
						break;
					default: r = e.stateNode;
				}
				typeof n == "function" ? e.refCleanup = n(r) : n.current = r;
			}
		} catch (n) {
			Z(e, t, n);
		}
	}
	function g1(e, t) {
		var n = e.ref, r = e.refCleanup;
		if (n !== null) {
			if (typeof r == "function") try {
				r();
			} catch (n) {
				Z(e, t, n);
			} finally {
				e.refCleanup = null, (e = e.alternate) != null && (e.refCleanup = null);
			}
			else if (typeof n == "function") try {
				n(null);
			} catch (n) {
				Z(e, t, n);
			}
			else n.current = null;
		}
	}
	function _1(e, t) {
		if ((e.tag === 5 || e.tag === 27 || e.tag === 6) && e.alternate === null && t !== null) for (var n = 0; n < t.length; n++) n8(e.stateNode, t[n]);
	}
	function v1(e) {
		for (var t = e.return; t !== null && (x1(t) && n8(e.stateNode, t.stateNode), !b1(t));) t = t.return;
	}
	function y1(e) {
		for (var t = e.return; t !== null && (x1(t) && r8(e.stateNode, t.stateNode), !b1(t));) t = t.return;
	}
	function b1(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 27;
	}
	function x1(e) {
		return e && e.tag === 7 && e.stateNode !== null;
	}
	function S1(e) {
		var t = e.type, n = e.memoizedProps, r = e.stateNode;
		try {
			switch (t) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					n.autoFocus && r.focus();
					break;
				case "img": n.src ? r.src = n.src : n.srcSet && (r.srcset = n.srcSet);
			}
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function C1(e, t, n) {
		try {
			var r = e.stateNode;
			d6(r, e.type, n, t), r[rr] = t;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function w1(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 26 || e.tag === 27 && eb(e.type) || e.tag === 4;
	}
	function T1(e) {
		e: for (;;) {
			for (; e.sibling === null;) {
				if (e.return === null || w1(e.return)) return null;
				e = e.return;
			}
			for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
				if (e.tag === 27 && eb(e.type) || e.flags & 2 || e.child === null || e.tag === 4) continue e;
				e.child.return = e, e = e.child;
			}
			if (!(e.flags & 2)) return e.stateNode;
		}
	}
	function E1(e, t, n, r) {
		var i = e.tag;
		if (i === 5 || i === 6) i = e.stateNode, t ? (n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).insertBefore(i, t) : ((t = n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).appendChild(i), (n = n._reactRootContainer) != null || t.onclick !== null || (t.onclick = bi)), _1(e, r), k = !0;
		else if (i !== 4 && (i === 27 && (_1(e, r), r = null, eb(e.type) && (n = e.stateNode, t = null)), (e = e.child) !== null)) for (E1(e, t, n, r), e = e.sibling; e !== null;) E1(e, t, n, r), e = e.sibling;
	}
	function e0(e, t, n, r) {
		var i = e.tag;
		if (i === 5 || i === 6) i = e.stateNode, t ? n.insertBefore(i, t) : n.appendChild(i), _1(e, r), k = !0;
		else if (i !== 4 && (i === 27 && (_1(e, r), r = null, eb(e.type) && (n = e.stateNode)), (e = e.child) !== null)) for (e0(e, t, n, r), e = e.sibling; e !== null;) e0(e, t, n, r), e = e.sibling;
	}
	function t0(e) {
		var t = e.stateNode, n = e.memoizedProps;
		try {
			for (var r = e.type, i = t.attributes; i.length;) t.removeAttributeNode(i[0]);
			l6(t, r, n), t[O] = e, t[rr] = n;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	var n0 = !1, r0 = null;
	function i0(e) {
		(e.tag === 30 || e.subtreeFlags & 33554432) && (n0 = !0);
	}
	var a0 = null;
	function o0() {
		var e = a0;
		return a0 = null, e;
	}
	var s0 = 0;
	function c0(e, t, n, r, i) {
		return s0 = 0, l0(e.child, t, n, r, i);
	}
	function l0(e, t, n, r, i) {
		for (var a = !1; e !== null;) {
			if (e.tag === 5) {
				var o = e.stateNode;
				if (r !== null) {
					var s = ob(o);
					r.push(s), s.view && (a = !0);
				} else a || ob(o).view && (a = !0);
				n0 = !0, rb(o, s0 === 0 ? t : t + "_" + s0, n), s0++;
			} else e.tag === 22 && e.memoizedState !== null || e.tag === 30 && i || l0(e.child, t, n, r, i) && (a = !0);
			e = e.sibling;
		}
		return a;
	}
	function u0(e, t) {
		for (; e !== null;) e.tag === 5 ? ib(e.stateNode, e.memoizedProps) : e.tag === 22 && e.memoizedState !== null || e.tag === 30 && t || u0(e.child, t), e = e.sibling;
	}
	function d0(e) {
		if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
			if ((e.tag !== 22 || e.memoizedState === null) && (d0(e), e.tag === 30 && e.flags & 18874368 && e.stateNode.paired)) {
				var t = e.memoizedProps;
				if (t.name == null || t.name === "auto") throw Error(a(544));
				var n = t.name;
				(t = yc(t.default, t.share)) !== "none" && (c0(e, n, t, null, !1) || u0(e.child, !1));
			}
			e = e.sibling;
		}
	}
	function f0(e, t) {
		if (e.tag === 30) {
			var n = e.stateNode, r = e.memoizedProps, i = _c(r, n), a = yc(r.default, n.paired ? r.share : r.enter);
			a === "none" ? d0(e) : c0(e, i, a, null, !1) ? (d0(e), n.paired || t || y2(e, r.onEnter)) : u0(e.child, !1);
		} else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) f0(e, t), e = e.sibling;
		else d0(e);
	}
	function p0(e) {
		if (r0 !== null && r0.size !== 0) {
			var t = r0;
			if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
				if (e.tag !== 22 || e.memoizedState === null) {
					if (e.tag === 30 && e.flags & 18874368) {
						var n = e.memoizedProps, r = n.name;
						if (r != null && r !== "auto") {
							var i = t.get(r);
							if (i !== void 0) {
								var a = yc(n.default, n.share);
								if (a !== "none" && (c0(e, r, a, null, !1) ? (a = e.stateNode, i.paired = a, a.paired = i, y2(e, n.onShare)) : u0(e.child, !1)), t.delete(r), t.size === 0) break;
							}
						}
					}
					p0(e);
				}
				e = e.sibling;
			}
		}
	}
	function m0(e) {
		if (e.tag === 30) {
			var t = e.memoizedProps, n = _c(t, e.stateNode), r = r0 === null ? void 0 : r0.get(n), i = yc(t.default, r === void 0 ? t.exit : t.share);
			i !== "none" && (c0(e, n, i, null, !1) ? r === void 0 ? y2(e, t.onExit) : (i = e.stateNode, r.paired = i, i.paired = r, r0.delete(n), y2(e, t.onShare)) : u0(e.child, !1)), r0 !== null && p0(e);
		} else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) m0(e), e = e.sibling;
		else r0 !== null && p0(e);
	}
	function h0(e) {
		for (e = e.child; e !== null;) {
			if (e.tag === 30) {
				var t = e.memoizedProps, n = _c(t, e.stateNode);
				t = yc(t.default, t.update), e.flags &= -5, t !== "none" && c0(e, n, t, e.memoizedState = [], !1);
			} else e.subtreeFlags & 33554432 && h0(e);
			e = e.sibling;
		}
	}
	function g0(e) {
		if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
			if (e.tag !== 22 || e.memoizedState === null) {
				if (e.tag === 30 && e.flags & 18874368) {
					var t = e.stateNode;
					t.paired !== null && (t.paired = null, u0(e.child, !1));
				}
				g0(e);
			}
			e = e.sibling;
		}
	}
	function _0(e) {
		if (e.tag === 30) e.stateNode.paired = null, u0(e.child, !1), g0(e);
		else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) _0(e), e = e.sibling;
		else g0(e);
	}
	function v0(e) {
		for (e = e.child; e !== null;) e.tag === 30 ? u0(e.child, !1) : e.subtreeFlags & 33554432 && v0(e), e = e.sibling;
	}
	function y0(e, t, n, r, i, a, o) {
		for (var s = !1; t !== null;) {
			if (t.tag === 5) {
				var c = t.stateNode;
				if (a !== null && s0 < a.length) {
					var l = a[s0], u = ob(c);
					(l.view || u.view) && (s = !0);
					var d;
					if (d = !(e.flags & 4)) {
						if (u.clip) d = !0;
						else {
							d = l.rect;
							var f = u.rect;
							d = d.y !== f.y || d.x !== f.x || d.height !== f.height || d.width !== f.width;
						}
					}
					d && (e.flags |= 4), u.abs ? u = !l.abs : (l = l.rect, u = u.rect, u = l.height !== u.height || l.width !== u.width), u && (e.flags |= 32);
				} else e.flags |= 32;
				e.flags & 4 && rb(c, s0 === 0 ? n : n + "_" + s0, i), s && e.flags & 4 || (a0 === null && (a0 = []), a0.push(c, s0 === 0 ? r : r + "_" + s0, t.memoizedProps)), s0++;
			} else (t.tag !== 22 || t.memoizedState === null) && (t.tag === 30 && o ? e.flags |= t.flags & 32 : y0(e, t.child, n, r, i, a, o) && (s = !0));
			t = t.sibling;
		}
		return s;
	}
	function b0(e, t) {
		for (e = e.child; e !== null;) {
			if (e.tag === 30) {
				var n = e.memoizedProps, r = e.stateNode, i = _c(n, r), a = yc(n.default, n.update);
				if (t) {
					r = r.clones;
					var o = r === null ? null : r.map(sb);
				} else o = e.memoizedState, e.memoizedState = null;
				r = e;
				var s = e.child;
				s0 = 0, i = y0(r, s, i, i, a, o, !1), e.flags & 4 && i && (t || y2(e, n.onUpdate));
			} else e.subtreeFlags & 33554432 && b0(e, t);
			e = e.sibling;
		}
	}
	var x0 = !1, H = !1, S0 = !1, C0 = !1, w0 = typeof WeakSet == "function" ? WeakSet : Set, T0 = null, E0 = !1, ev = !1, tv = !1, nv = !1;
	function rv(e, t, n) {
		if (e = e.containerInfo, p6 = r5, e = bs(e), xs(e)) {
			if ("selectionStart" in e) var r = {
				start: e.selectionStart,
				end: e.selectionEnd
			};
			else e: {
				r = (r = e.ownerDocument) && r.defaultView || window;
				var i = r.getSelection && r.getSelection();
				if (i && i.rangeCount !== 0) {
					r = i.anchorNode;
					var a = i.anchorOffset, o = i.focusNode;
					i = i.focusOffset;
					try {
						r.nodeType, o.nodeType;
					} catch {
						r = null;
						break e;
					}
					var s = 0, c = -1, l = -1, u = 0, d = 0, f = e, p = null;
					t: for (;;) {
						for (var m; f !== r || a !== 0 && f.nodeType !== 3 || (c = s + a), f !== o || i !== 0 && f.nodeType !== 3 || (l = s + i), f.nodeType === 3 && (s += f.nodeValue.length), (m = f.firstChild) !== null;) p = f, f = m;
						for (;;) {
							if (f === e) break t;
							if (p === r && ++u === a && (c = s), p === o && ++d === i && (l = s), (m = f.nextSibling) !== null) break;
							f = p, p = f.parentNode;
						}
						f = m;
					}
					r = c === -1 || l === -1 ? null : {
						start: c,
						end: l
					};
				} else r = null;
			}
			r ||= {
				start: 0,
				end: 0
			};
		} else r = null;
		for (m6 = {
			focusedElem: e,
			selectionRange: r
		}, r5 = !1, n = (n & 335544064) === n, T0 = t, t = n ? 9270 : 1024; T0 !== null;) {
			if (e = T0, n && (r = e.deletions) !== null) for (a = 0; a < r.length; a++) n && m0(r[a]);
			if (e.alternate === null && e.flags & 2) n && i0(e), iv(n);
			else {
				if (e.tag === 22) {
					if (r = e.alternate, e.memoizedState !== null) {
						r !== null && r.memoizedState === null && n && m0(r), iv(n);
						continue;
					}
					if (r !== null && r.memoizedState !== null) {
						n && i0(e), iv(n);
						continue;
					}
				}
				r = e.child, (e.subtreeFlags & t) !== 0 && r !== null ? (r.return = e, T0 = r) : (n && h0(e), iv(n));
			}
		}
		r0 = null;
	}
	function iv(e) {
		for (; T0 !== null;) {
			var t = T0, n = e, r = t.alternate, i = t.flags;
			switch (t.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (i & 1024 && r !== null) {
						n = void 0, i = r.memoizedProps, r = r.memoizedState;
						var o = t.stateNode;
						try {
							var s = hg(t.type, i);
							n = o.getSnapshotBeforeUpdate(s, r), o.__reactInternalSnapshotBeforeUpdate = n;
						} catch (e) {
							Z(t, t.return, e);
						}
					}
					break;
				case 3:
					if (i & 1024) {
						if (r = t.stateNode.containerInfo, (n = r.nodeType) === 9) i8(r);
						else if (n === 1) switch (r.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								i8(r);
								break;
							default: r.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				case 30:
					n && r !== null && (n = _c(r.memoizedProps, r.stateNode), i = t.memoizedProps, (i = yc(i.default, i.update)) !== "none" && c0(r, n, i, r.memoizedState = [], !0));
					break;
				default: if (i & 1024) throw Error(a(163));
			}
			if ((r = t.sibling) !== null) {
				r.return = t.return, T0 = r;
				break;
			}
			T0 = t.return;
		}
	}
	function av(e, t, n) {
		var r = n.flags;
		switch (n.tag) {
			case 0:
			case 11:
			case 15:
				Cv(e, n), r & 4 && d1(5, n);
				break;
			case 1:
				if (Cv(e, n), r & 4) {
					if (e = n.stateNode, t === null) try {
						e.componentDidMount();
					} catch (e) {
						Z(n, n.return, e);
					}
					else {
						var i = hg(n.type, t.memoizedProps);
						t = t.memoizedState;
						try {
							e.componentDidUpdate(i, t, e.__reactInternalSnapshotBeforeUpdate);
						} catch (e) {
							Z(n, n.return, e);
						}
					}
				}
				r & 64 && p1(n), r & 512 && h1(n, n.return);
				break;
			case 3:
				if (Cv(e, n), r & 64 && (e = n.updateQueue) !== null) {
					if (t = null, n.child !== null) switch (n.child.tag) {
						case 27:
						case 5:
						case 1: t = n.child.stateNode;
					}
					try {
						xf(e, t);
					} catch (e) {
						Z(n, n.return, e);
					}
				}
				break;
			case 27: t === null && r & 4 && t0(n);
			case 26:
			case 5:
				Cv(e, n), t === null && r & 4 && S1(n), r & 512 && h1(n, n.return);
				break;
			case 12:
				Cv(e, n);
				break;
			case 31:
				Cv(e, n), r & 4 && pv(e, n);
				break;
			case 13:
				Cv(e, n), r & 4 && mv(e, n), r & 64 && (e = n.memoizedState) !== null && (e = e.dehydrated) !== null && (n = e3.bind(null, n), u8(e, n));
				break;
			case 22:
				if (!(r = n.memoizedState !== null || x0)) {
					var a = t !== null && t.memoizedState !== null || H;
					t = x0, i = H, x0 = r, (H = a) && !i ? (r = 2, n.subtreeFlags & 8772 && (r |= 1), Tv(e, n, r)) : Cv(e, n), x0 = t, H = i;
				}
				break;
			case 30:
				Cv(e, n), r & 512 && h1(n, n.return);
				break;
			case 7: r & 512 && h1(n, n.return);
			default: Cv(e, n);
		}
	}
	function ov(e, t) {
		for (e = e.child; e !== null;) sv(e, t), e = e.sibling;
	}
	function sv(e, t) {
		switch (e.tag) {
			case 5:
			case 26:
				try {
					var n = e.stateNode;
					if (t) {
						var r = n.style;
						typeof r.setProperty == "function" ? r.setProperty("display", "none", "important") : r.display = "none";
					} else {
						var i = e.stateNode, a = e.memoizedProps.style, o = a != null && a.hasOwnProperty("display") ? a.display : null;
						i.style.display = o == null || typeof o == "boolean" ? "" : ("" + o).trim();
					}
				} catch (t) {
					Z(e, e.return, t);
				}
				cv(e, t);
				break;
			case 6:
				try {
					e.stateNode.nodeValue = t ? "" : e.memoizedProps, k = !0;
				} catch (t) {
					Z(e, e.return, t);
				}
				break;
			case 18:
				try {
					var s = e.stateNode;
					t ? nb(s, !0) : nb(e.stateNode, !1);
				} catch (t) {
					Z(e, e.return, t);
				}
				break;
			case 22:
			case 23:
				e.memoizedState === null && ov(e, t);
				break;
			default: ov(e, t);
		}
	}
	function cv(e, t) {
		if (e.subtreeFlags & 67108864) for (e = e.child; e !== null;) {
			e: {
				var n = e, r = t;
				switch (n.tag) {
					case 4:
						sv(n, r);
						break e;
					case 22:
						n.memoizedState === null && cv(n, r);
						break e;
					default: cv(n, r);
				}
			}
			e = e.sibling;
		}
	}
	function lv(e) {
		var t = e.alternate;
		t !== null && (e.alternate = null, lv(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode) !== null && dr(t), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
	}
	var U = null, uv = !1;
	function dv(e, t, n) {
		for (n = n.child; n !== null;) fv(e, t, n), n = n.sibling;
	}
	function fv(e, t, n) {
		if (on && typeof on.onCommitFiberUnmount == "function") try {
			on.onCommitFiberUnmount(rn, n);
		} catch {}
		switch (n.tag) {
			case 26:
				H || g1(n, t), dv(e, t, n), n.memoizedState ? n.memoizedState.count-- : n.stateNode && !H && (n = n.stateNode).parentNode.removeChild(n);
				break;
			case 27:
				H || g1(n, t), y1(n);
				var r = U, i = uv;
				eb(n.type) && (U = n.stateNode, uv = !1), dv(e, t, n), g8(n.stateNode, n.type, n.memoizedProps), U = r, uv = i;
				break;
			case 5: H || g1(n, t), y1(n);
			case 6:
				if (n.tag === 6 && y1(n), r = U, i = uv, U = null, dv(e, t, n), U = r, uv = i, U !== null) {
					if (uv) try {
						(U.nodeType === 9 ? U.body : U.nodeName === "HTML" ? U.ownerDocument.body : U).removeChild(n.stateNode), k = !0;
					} catch (e) {
						Z(n, t, e);
					}
					else try {
						U.removeChild(n.stateNode), k = !0;
					} catch (e) {
						Z(n, t, e);
					}
				}
				break;
			case 18:
				U !== null && (uv ? (e = U, tb(e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, n.stateNode), t7(e)) : tb(U, n.stateNode));
				break;
			case 4:
				r = U, i = uv, U = n.stateNode.containerInfo, uv = !0, dv(e, t, n), U = r, uv = i;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				f1(2, n, t), H || f1(4, n, t), dv(e, t, n);
				break;
			case 1:
				H || (g1(n, t), typeof (r = n.stateNode).componentWillUnmount == "function" && m1(n, t, r)), dv(e, t, n);
				break;
			case 21:
				dv(e, t, n);
				break;
			case 22:
				H = (r = H) || n.memoizedState !== null, dv(e, t, n), H = r;
				break;
			case 30:
				g1(n, t), dv(e, t, n);
				break;
			case 7:
				H || g1(n, t), dv(e, t, n);
				break;
			default: dv(e, t, n);
		}
	}
	function pv(e, t) {
		if (t.memoizedState === null && (e = t.alternate) !== null && (e = e.memoizedState) !== null) {
			e = e.dehydrated;
			try {
				t7(e);
			} catch (e) {
				Z(t, t.return, e);
			}
		}
	}
	function mv(e, t) {
		if (t.memoizedState === null && (e = t.alternate) !== null && (e = e.memoizedState) !== null && (e = e.dehydrated) !== null) try {
			t7(e);
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function hv(e, t) {
		var n = function(e) {
			switch (e.tag) {
				case 31:
				case 13:
				case 19:
					var t = e.stateNode;
					return t === null && (t = e.stateNode = new w0()), t;
				case 22: return e = e.stateNode, (t = e._retryCache) === null && (t = e._retryCache = new w0()), t;
				default: throw Error(a(435, e.tag));
			}
		}(e);
		t.forEach(function(t) {
			if (!n.has(t)) {
				n.add(t);
				var r = t3.bind(null, e, t);
				t.then(r, r);
			}
		});
	}
	function gv(e, t, n) {
		var r = t.deletions;
		if (r !== null) for (var i = 0; i < r.length; i++) {
			var o = r[i], s = e, c = t, l = c;
			e: for (; l !== null;) {
				switch (l.tag) {
					case 27:
						if (eb(l.type)) {
							U = l.stateNode, uv = !1;
							break e;
						}
						break;
					case 5:
						U = l.stateNode, uv = !1;
						break e;
					case 3:
					case 4:
						U = l.stateNode.containerInfo, uv = !0;
						break e;
				}
				l = l.return;
			}
			if (U === null) throw Error(a(160));
			fv(s, c, o), U = null, uv = !1, (s = o.alternate) !== null && (s.return = null), o.return = null;
		}
		if (t.subtreeFlags & 13886) for (t = t.child; t !== null;) vv(t, e, n), t = t.sibling;
	}
	var _v = null;
	function vv(e, t, n) {
		var r = e.alternate, i = e.flags;
		switch (e.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (i & 4 && (r = e.updateQueue, (r = r === null ? null : r.events) !== null)) for (var o = 0; o < r.length; o++) {
					var s = r[o];
					s.ref.impl = s.nextImpl;
				}
				gv(t, e, n), yv(e), i & 4 && (f1(3, e, e.return), d1(3, e), f1(5, e, e.return));
				break;
			case 1:
				gv(t, e, n), yv(e), i & 512 && (H || r === null || g1(r, r.return)), i & 64 && x0 && (e = e.updateQueue) !== null && (t = e.callbacks) !== null && (n = e.shared.hiddenCallbacks, e.shared.hiddenCallbacks = n === null ? t : n.concat(t));
				break;
			case 26:
				if (o = _v, gv(t, e, n), yv(e), i & 512 && (H || r === null || g1(r, r.return)), i & 4) {
					if (i = r === null ? null : r.memoizedState, n = e.memoizedState, r === null) {
						if (n === null) {
							if (e.stateNode === null) {
								if (x0) e.stateNode = v6(e.type, e.memoizedProps, t.containerInfo, e);
								else {
									e: {
										t = e.type, n = e.memoizedProps, i = o.ownerDocument || o;
										t: switch (t) {
											case "title":
												(!(r = i.getElementsByTagName("title")[0]) || r[lr] || r[O] || r.namespaceURI === "http://www.w3.org/2000/svg" || r.hasAttribute("itemprop")) && (r = i.createElement(t), i.head.insertBefore(r, i.querySelector("head > title"))), l6(r, t, n), r[O] = e, gr(r), t = r;
												break e;
											case "link":
												if (o = lx("link", "href", i).get(t + (n.href || ""))) {
													for (s = 0; s < o.length; s++) if ((r = o[s]).getAttribute("href") === (n.href == null || n.href === "" ? null : n.href) && r.getAttribute("rel") === (n.rel == null ? null : n.rel) && r.getAttribute("title") === (n.title == null ? null : n.title) && r.getAttribute("crossorigin") === (n.crossOrigin == null ? null : n.crossOrigin)) {
														o.splice(s, 1);
														break t;
													}
												}
												r = i.createElement(t), l6(r, t, n), i.head.appendChild(r);
												break;
											case "meta":
												if (o = lx("meta", "content", i).get(t + (n.content || ""))) {
													for (s = 0; s < o.length; s++) if ((r = o[s]).getAttribute("content") === (n.content == null ? null : "" + n.content) && r.getAttribute("name") === (n.name == null ? null : n.name) && r.getAttribute("property") === (n.property == null ? null : n.property) && r.getAttribute("http-equiv") === (n.httpEquiv == null ? null : n.httpEquiv) && r.getAttribute("charset") === (n.charSet == null ? null : n.charSet)) {
														o.splice(s, 1);
														break t;
													}
												}
												r = i.createElement(t), l6(r, t, n), i.head.appendChild(r);
												break;
											default: throw Error(a(468, t));
										}
										r[O] = e, gr(r), t = r;
									}
									e.stateNode = t;
								}
							} else x0 || ux(o, e.type, e.stateNode);
						} else e.stateNode = ix(o, n, e.memoizedProps);
					} else i === n ? n === null && e.stateNode !== null && C1(e, e.memoizedProps, r.memoizedProps) : (i === null ? (t = r.stateNode) === null || H || t.parentNode.removeChild(t) : i.count--, n === null ? x0 || ux(o, e.type, e.stateNode) : ix(o, n, e.memoizedProps));
				}
				break;
			case 27:
				gv(t, e, n), yv(e), i & 512 && (H || r === null || g1(r, r.return)), r !== null && i & 4 && C1(e, e.memoizedProps, r.memoizedProps);
				break;
			case 5:
				if (o = S0, S0 = !1, gv(t, e, n), S0 = o, yv(e), i & 512 && (H || r === null || g1(r, r.return)), e.flags & 32) {
					t = e.stateNode;
					try {
						fi(t, ""), k = !0;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				i & 4 && e.stateNode != null && (t = e.memoizedProps, C1(e, t, r === null ? t : r.memoizedProps)), i & 1024 && (C0 = !0);
				break;
			case 6:
				if (gv(t, e, n), yv(e), i & 4) {
					if (e.stateNode === null) throw Error(a(162));
					t = e.memoizedProps, n = e.stateNode;
					try {
						n.nodeValue = t, k = !0;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				break;
			case 3:
				if (k = !1, cx = null, o = _v, _v = b8(t.containerInfo), gv(t, e, n), _v = o, yv(e), i & 4 && r !== null && r.memoizedState.isDehydrated) try {
					t7(t.containerInfo);
				} catch (t) {
					Z(e, e.return, t);
				}
				C0 && (C0 = !1, bv(e)), k = !1;
				break;
			case 4:
				i = S0, S0 = x0, r = Tr(), o = _v, _v = b8(e.stateNode.containerInfo), gv(t, e, n), yv(e), _v = o, k && ev && (tv = !0), k = r, S0 = i;
				break;
			case 12:
				gv(t, e, n), yv(e);
				break;
			case 31:
				gv(t, e, n), yv(e), i & 4 && (t = e.updateQueue) !== null && (e.updateQueue = null, hv(e, t));
				break;
			case 13:
				gv(t, e, n), yv(e), e.child.flags & 8192 && e.memoizedState !== null != (r !== null && r.memoizedState !== null) && (t2 = xt()), i & 4 && (t = e.updateQueue) !== null && (e.updateQueue = null, hv(e, t));
				break;
			case 22:
				o = e.memoizedState !== null, s = r !== null && r.memoizedState !== null;
				var c = x0, l = H, u = S0;
				x0 = c || o, S0 = u || o, H = l || s, gv(t, e, n), H = l, S0 = u, x0 = c, yv(e), i & 8192 && (t = e.stateNode, t._visibility = o ? t._visibility & -2 : t._visibility | 1, !o || r === null || s || x0 || H || (t = s || H, n = x0, r = H, x0 = o || x0, H = t, wv(e, 2), x0 = n, H = r), !o && S0 || ov(e, o)), i & 4 && (t = e.updateQueue) !== null && (n = t.retryQueue) !== null && (t.retryQueue = null, hv(e, n));
				break;
			case 19:
				gv(t, e, n), yv(e), i & 4 && (t = e.updateQueue) !== null && (e.updateQueue = null, hv(e, t));
				break;
			case 30:
				i & 512 && (H || r === null || g1(r, r.return)), i = Tr(), o = ev, s = (n & 335544064) === n, c = e.memoizedProps, ev = s && yc(c.default, c.update) !== "none", gv(t, e, n), yv(e), s && r !== null && k && (e.flags |= 4), ev = o, k = i;
				break;
			case 21: break;
			case 7: i & 512 && (H || r === null || g1(r, r.return)), r && r.stateNode !== null && (r.stateNode._fragmentFiber = e);
			default: gv(t, e, n), yv(e);
		}
	}
	function yv(e) {
		var t = e.flags;
		if (t & 2) {
			try {
				for (var n, r = e.return; r !== null;) {
					if (w1(r)) {
						n = r;
						break;
					}
					r = r.return;
				}
				r = null;
				for (var i = e.return; i !== null;) {
					if (x1(i)) {
						var o = i.stateNode;
						r === null ? r = [o] : r.push(o);
					}
					if (b1(i)) break;
					i = i.return;
				}
				var s = r;
				if (n == null) throw Error(a(160));
				switch (n.tag) {
					case 27:
						var c = n.stateNode;
						e0(e, T1(e), c, s);
						break;
					case 5:
						var l = n.stateNode;
						n.flags & 32 && (fi(l, ""), n.flags &= -33), e0(e, T1(e), l, s);
						break;
					case 3:
					case 4:
						var u = n.stateNode.containerInfo;
						E1(e, T1(e), u, s);
						break;
					default: throw Error(a(161));
				}
			} catch (t) {
				Z(e, e.return, t);
			}
			e.flags &= -3;
		}
		t & 4096 && (e.flags &= -4097);
	}
	function bv(e) {
		if (e.subtreeFlags & 1024) for (e = e.child; e !== null;) {
			var t = e;
			bv(t), t.tag === 5 && t.flags & 1024 && (t = t.stateNode, r5 = !0, t.reset(), r5 = !1), e = e.sibling;
		}
	}
	function xv(e, t) {
		if (t.subtreeFlags & 9270) for (t = t.child; t !== null;) Sv(t, e), t = t.sibling;
		else b0(t, !1);
	}
	function Sv(e, t) {
		var n = e.alternate;
		if (n === null) f0(e, !1);
		else switch (e.tag) {
			case 3:
				if (nv = E0 = !1, o0(), xv(t, e), !E0 && !tv) {
					if ((e = a0) !== null) for (var r = 0; r < e.length; r += 3) {
						n = e[r];
						var i = e[r + 1];
						ib(n, e[r + 2]), (n = n.ownerDocument.documentElement) !== null && n.animate({
							opacity: [0, 0],
							pointerEvents: ["none", "none"]
						}, {
							duration: 0,
							fill: "forwards",
							pseudoElement: "::view-transition-group(" + i + ")"
						});
					}
					e = t.containerInfo, (e = e.nodeType === 9 ? e.documentElement : e.ownerDocument.documentElement) !== null && e.style.viewTransitionName === "" && (e.style.viewTransitionName = "none", e.animate({
						opacity: [0, 0],
						pointerEvents: ["none", "none"]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition-group(root)"
					}), e.animate({
						width: [0, 0],
						height: [0, 0]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition"
					})), nv = !0;
				}
				a0 = null;
				break;
			case 5:
				xv(t, e);
				break;
			case 4:
				r = E0, E0 = !1, xv(t, e), E0 && (tv = !0), E0 = r;
				break;
			case 22:
				e.memoizedState === null && (n.memoizedState === null ? xv(t, e) : f0(e, !1));
				break;
			case 30:
				r = E0, i = o0(), E0 = !1, xv(t, e), E0 && (e.flags |= 4);
				var a = e.memoizedProps, o = e.stateNode;
				t = _c(a, o), o = _c(n.memoizedProps, o);
				var s = yc(a.default, a.update);
				s === "none" ? t = !1 : (a = n.memoizedState, n.memoizedState = null, n = e.child, s0 = 0, t = y0(e, n, t, o, s, a, !0), s0 !== (a === null ? 0 : a.length) && (e.flags |= 32)), e.flags & 4 && t ? (y2(e, e.memoizedProps.onUpdate), a0 = i) : i !== null && (i.push.apply(i, a0), a0 = i), E0 = e.flags & 32 ? !0 : r;
				break;
			default: xv(t, e);
		}
	}
	function Cv(e, t) {
		if (t.subtreeFlags & 8772) for (t = t.child; t !== null;) av(e, t.alternate, t), t = t.sibling;
	}
	function wv(e, t) {
		for (e = e.child; e !== null;) {
			var n = e, r = t;
			switch (n.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					f1(4, n, n.return), wv(n, r);
					break;
				case 1:
					g1(n, n.return);
					var i = n.stateNode;
					typeof i.componentWillUnmount == "function" && m1(n, n.return, i), wv(n, r);
					break;
				case 27: r & 2 && g8(n.stateNode, n.type, n.memoizedProps);
				case 5:
					g1(n, n.return), n.tag !== 5 && n.tag !== 27 || y1(n), wv(n, r);
					break;
				case 6:
					y1(n);
					break;
				case 26:
					g1(n, n.return), i = n.stateNode, n.memoizedState !== null || i === null || H || i.parentNode.removeChild(i), wv(n, r);
					break;
				case 22:
					n.memoizedState === null && wv(n, r);
					break;
				case 30:
					g1(n, n.return), wv(n, r);
					break;
				case 7: g1(n, n.return);
				default: wv(n, r);
			}
			e = e.sibling;
		}
	}
	function Tv(e, t, n) {
		for (n = t.subtreeFlags & 8772 ? n : n & -2, t = t.child; t !== null;) {
			var r = t.alternate, i = e, a = t, o = a.flags, s = !!(n & 1);
			switch (a.tag) {
				case 0:
				case 11:
				case 15:
					Tv(i, a, n), d1(4, a);
					break;
				case 1:
					if (Tv(i, a, n), r = a, typeof (i = r.stateNode).componentDidMount == "function") try {
						i.componentDidMount();
					} catch (e) {
						Z(r, r.return, e);
					}
					if (r = a, (i = r.updateQueue) !== null) {
						var c = r.stateNode;
						try {
							var l = i.shared.hiddenCallbacks;
							if (l !== null) for (i.shared.hiddenCallbacks = null, i = 0; i < l.length; i++) bf(l[i], c);
						} catch (e) {
							Z(r, r.return, e);
						}
					}
					s && o & 64 && p1(a), h1(a, a.return);
					break;
				case 27: n & 2 && t0(a);
				case 5:
					a.tag !== 5 && a.tag !== 27 || v1(a), Tv(i, a, n), s && r === null && o & 4 && S1(a), h1(a, a.return);
					break;
				case 6:
					v1(a);
					break;
				case 26:
					c = a.stateNode, a.memoizedState !== null || c === null || x0 || ux(b8(c.ownerDocument), a.type, c), Tv(i, a, n), s && r === null && o & 4 && S1(a), h1(a, a.return);
					break;
				case 12:
					Tv(i, a, n);
					break;
				case 31:
					Tv(i, a, n), s && o & 4 && pv(i, a);
					break;
				case 13:
					Tv(i, a, n), s && o & 4 && mv(i, a);
					break;
				case 22:
					a.memoizedState === null && Tv(i, a, n), h1(a, a.return);
					break;
				case 30:
					Tv(i, a, n), h1(a, a.return);
					break;
				case 7: h1(a, a.return);
				default: Tv(i, a, n);
			}
			t = t.sibling;
		}
	}
	function Ev(e, t) {
		var n = null;
		e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== n && (e != null && e.refCount++, n != null && id(n));
	}
	function ey(e, t) {
		e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), (t = t.memoizedState.cache) !== e && (t.refCount++, e != null && id(e));
	}
	function ty(e, t, n, r) {
		var i = (n & 335544064) === n;
		if (t.subtreeFlags & (i ? 10262 : 10256)) for (t = t.child; t !== null;) ny(e, t, n, r), t = t.sibling;
		else i && v0(t);
	}
	function ny(e, t, n, r) {
		var i = (n & 335544064) === n;
		i && t.alternate === null && t.return !== null && t.return.alternate !== null && _0(t);
		var a = t.flags;
		switch (t.tag) {
			case 0:
			case 11:
			case 15:
				ty(e, t, n, r), a & 2048 && d1(9, t);
				break;
			case 1:
				ty(e, t, n, r);
				break;
			case 3:
				ty(e, t, n, r), i && nv && (e = e.containerInfo, (e = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e).style.viewTransitionName === "root" && (e.style.viewTransitionName = ""), (e = e.ownerDocument.documentElement) !== null && e.style.viewTransitionName === "none" && (e.style.viewTransitionName = "")), a & 2048 && (a = null, t.alternate !== null && (a = t.alternate.memoizedState.cache), (t = t.memoizedState.cache) !== a && (t.refCount++, a != null && id(a)));
				break;
			case 12:
				if (a & 2048) {
					ty(e, t, n, r), a = t.stateNode;
					try {
						var o = t.memoizedProps, s = o.id, c = o.onPostCommit;
						typeof c == "function" && c(s, t.alternate === null ? "mount" : "update", a.passiveEffectDuration, -0);
					} catch (e) {
						Z(t, t.return, e);
					}
				} else ty(e, t, n, r);
				break;
			case 31:
			case 13:
				ty(e, t, n, r);
				break;
			case 23: break;
			case 22:
				o = t.stateNode, s = t.alternate, t.memoizedState === null ? (i && s !== null && s.memoizedState !== null && _0(t), o._visibility & 2 ? ty(e, t, n, r) : (o._visibility |= 2, ry(e, t, n, r, !!(t.subtreeFlags & 10256)))) : (i && s !== null && s.memoizedState === null && _0(s), o._visibility & 2 ? ty(e, t, n, r) : iy(e, t)), a & 2048 && Ev(s, t);
				break;
			case 24:
				ty(e, t, n, r), a & 2048 && ey(t.alternate, t);
				break;
			case 30:
				i && (a = t.alternate) !== null && (u0(a.child, !0), u0(t.child, !0)), ty(e, t, n, r);
				break;
			default: ty(e, t, n, r);
		}
	}
	function ry(e, t, n, r, i) {
		for (i &&= !!(t.subtreeFlags & 10256), t = t.child; t !== null;) {
			var a = e, o = t, s = n, c = r, l = o.flags;
			switch (o.tag) {
				case 0:
				case 11:
				case 15:
					ry(a, o, s, c, i), d1(8, o);
					break;
				case 23: break;
				case 22:
					var u = o.stateNode;
					o.memoizedState === null ? (u._visibility |= 2, ry(a, o, s, c, i)) : u._visibility & 2 ? ry(a, o, s, c, i) : iy(a, o), i && l & 2048 && Ev(o.alternate, o);
					break;
				case 24:
					ry(a, o, s, c, i), i && l & 2048 && ey(o.alternate, o);
					break;
				default: ry(a, o, s, c, i);
			}
			t = t.sibling;
		}
	}
	function iy(e, t) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) {
			var n = e, r = t, i = r.flags;
			switch (r.tag) {
				case 22:
					iy(n, r), i & 2048 && Ev(r.alternate, r);
					break;
				case 24:
					iy(n, r), i & 2048 && ey(r.alternate, r);
					break;
				default: iy(n, r);
			}
			t = t.sibling;
		}
	}
	var ay = 8192;
	function oy(e, t, n) {
		if (e.subtreeFlags & ay) for (e = e.child; e !== null;) sy(e, t, n), e = e.sibling;
	}
	function sy(e, t, n) {
		switch (e.tag) {
			case 26:
				oy(e, t, n), e.flags & ay && (e.memoizedState === null ? (e = e.stateNode, (t & 335544128) === t && mx(n, e)) : hx(n, _v, e.memoizedState, e.memoizedProps));
				break;
			case 5:
				oy(e, t, n), e.flags & ay && (e = e.stateNode, (t & 335544128) === t && mx(n, e));
				break;
			case 3:
			case 4:
				var r = _v;
				_v = b8(e.stateNode.containerInfo), oy(e, t, n), _v = r;
				break;
			case 22:
				e.memoizedState === null && ((r = e.alternate) !== null && r.memoizedState !== null ? (r = ay, ay = 16777216, oy(e, t, n), ay = r) : oy(e, t, n));
				break;
			case 30:
				if ((e.flags & ay) !== 0 && (r = e.memoizedProps.name) != null && r !== "auto") {
					var i = e.stateNode;
					i.paired = null, r0 === null && (r0 = /* @__PURE__ */ new Map()), r0.set(r, i);
				}
				oy(e, t, n);
				break;
			default: oy(e, t, n);
		}
	}
	function cy(e) {
		var t = e.alternate;
		if (t !== null && (e = t.child) !== null) {
			t.child = null;
			do
				t = e.sibling, e.sibling = null, e = t;
			while (e !== null);
		}
	}
	function ly(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				T0 = r, fy(r, e);
			}
			cy(e);
		}
		if (e.subtreeFlags & 10256) for (e = e.child; e !== null;) uy(e), e = e.sibling;
	}
	function uy(e) {
		switch (e.tag) {
			case 0:
			case 11:
			case 15:
				ly(e), e.flags & 2048 && f1(9, e, e.return);
				break;
			case 3:
			case 12:
				ly(e);
				break;
			case 22:
				var t = e.stateNode;
				e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13) ? (t._visibility &= -3, dy(e)) : ly(e);
				break;
			default: ly(e);
		}
	}
	function dy(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				T0 = r, fy(r, e);
			}
			cy(e);
		}
		for (e = e.child; e !== null;) {
			switch ((t = e).tag) {
				case 0:
				case 11:
				case 15:
					f1(8, t, t.return), dy(t);
					break;
				case 22:
					(n = t.stateNode)._visibility & 2 && (n._visibility &= -3, dy(t));
					break;
				default: dy(t);
			}
			e = e.sibling;
		}
	}
	function fy(e, t) {
		for (; T0 !== null;) {
			var n = T0;
			switch (n.tag) {
				case 0:
				case 11:
				case 15:
					f1(8, n, t);
					break;
				case 23:
				case 22:
					if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
						var r = n.memoizedState.cachePool.pool;
						r != null && r.refCount++;
					}
					break;
				case 24: id(n.memoizedState.cache);
			}
			if ((r = n.child) !== null) r.return = n, T0 = r;
			else for (n = e; T0 !== null;) {
				r = T0;
				var i = r.sibling, a = r.return;
				if (lv(r), r === n) {
					T0 = null;
					break;
				}
				if (i !== null) {
					i.return = a, T0 = i;
					break;
				}
				T0 = a;
			}
		}
	}
	var py = {
		getCacheForType: function(e) {
			var t = wu(P), n = t.data.get(e);
			return n === void 0 && (n = e(), t.data.set(e, n)), n;
		},
		cacheSignal: function() {
			return wu(P).controller.signal;
		}
	}, my = typeof WeakMap == "function" ? WeakMap : Map, W = 0, G = null, K = null, q = 0, J = 0, hy = null, gy = !1, _y = !1, vy = !1, yy = 0, Y = 0, by = 0, xy = 0, Sy = 0, Cy = 0, wy = 0, Ty = null, Ey = null, e2 = !1, t2 = 0, n2 = 0, r2 = 1e400, i2 = null, a2 = null, X = 0, o2 = null, s2 = null, c2 = 0, l2 = 0, u2 = null, d2 = null, f2 = null, p2 = null, m2 = null, h2 = 0, g2 = null;
	function _2() {
		return W & 2 && q !== 0 ? q & -q : w.T === null ? er() : h3();
	}
	function v2() {
		if (Cy === 0) {
			if (!(q & 536870912) || N) {
				var e = fn;
				!((fn <<= 1) & 3932160) && (fn = 262144), Cy = e;
			} else Cy = 536870912;
		}
		return (e = ep.current) !== null && (e.flags |= 32), Cy;
	}
	function y2(e, t) {
		if (t != null) {
			var n = e.stateNode, r = n.ref;
			r === null && (r = n.ref = db(_c(e.memoizedProps, n))), p2 === null && (p2 = []), p2.push(t.bind(null, r));
		}
	}
	function b2(e, t, n) {
		(e === G && (J === 2 || J === 9) || e.cancelPendingCommit !== null) && (e4(e, 0), w2(e, q, Cy, !1)), xn(e, n), W & 2 && e === G || (e === G && (!(W & 2) && (xy |= n), Y === 4 && w2(e, q, Cy, !1)), c3(e));
	}
	function x2(e, t, n) {
		if (W & 6) throw Error(a(327));
		var r = !n && !(t & 127) && (t & e.expiredLanes) === 0 || gn(e, t), i = r ? function(e, t) {
			var n = W;
			W |= 2;
			var r = r4(), i = i4();
			G !== e || q !== t ? (i2 = null, r2 = xt() + 500, e4(e, t)) : _y = gn(e, t);
			e: do
				try {
					if (J !== 0 && K !== null) {
						t = K;
						var o = hy;
						t: switch (J) {
							case 1:
								J = 0, hy = null, d4(e, t, o, 1);
								break;
							case 2:
							case 9:
								if (Sd(o)) {
									J = 0, hy = null, u4(t);
									break;
								}
								t = function() {
									J !== 2 && J !== 9 || G !== e || (J = 7), c3(e);
								}, o.then(t, t);
								break e;
							case 3:
								J = 7;
								break e;
							case 4:
								J = 5;
								break e;
							case 7:
								Sd(o) ? (J = 0, hy = null, u4(t)) : (J = 0, hy = null, d4(e, t, o, 7));
								break;
							case 5:
								var s = null;
								switch (K.tag) {
									case 26: s = K.memoizedState;
									case 5:
									case 27:
										var c = K;
										if (s ? fx(s) : c.stateNode.complete) {
											J = 0, hy = null;
											var l = c.sibling;
											if (l !== null) K = l;
											else {
												var u = c.return;
												u === null ? K = null : (K = u, f4(u));
											}
											break t;
										}
								}
								J = 0, hy = null, d4(e, t, o, 5);
								break;
							case 6:
								J = 0, hy = null, d4(e, t, o, 6);
								break;
							case 8:
								E2(), Y = 6;
								break e;
							default: throw Error(a(462));
						}
					}
					c4();
					break;
				} catch (t) {
					t4(e, t);
				}
			while (1);
			return gu = hu = null, w.H = r, w.A = i, W = n, K === null ? (G = null, q = 0, wc(), Y) : 0;
		}(e, t) : o4(e, t, !0), o = r;
		do {
			if (i === 0) {
				_y && !r && w2(e, t, 0, !1);
				break;
			}
			if (n = e.current.alternate, o && !C2(n)) i = o4(e, t, !1), o = !1;
			else {
				if (i === 2) {
					if (o = t, e.errorRecoveryDisabledLanes & o) var s = 0;
					else s = e.pendingLanes & -536870913, s = s === 0 ? s & 536870912 ? 536870912 : 0 : s;
					if (s !== 0) {
						t = s;
						e: {
							var c = e;
							i = Ty;
							var l = c.current.memoizedState.isDehydrated;
							if (l && (e4(c, s).flags |= 256), (s = o4(c, s, !1)) !== 2 && s !== 6) {
								if (vy && !l) {
									c.errorRecoveryDisabledLanes |= o, xy |= o, i = 4;
									break e;
								}
								o = Ey, Ey = i, o !== null && (Ey === null ? Ey = o : Ey.push.apply(Ey, o));
							}
							i = s;
						}
						if (o = !1, i !== 2) continue;
					}
				}
				if (i === 1) {
					e4(e, 0), w2(e, t, 0, !0);
					break;
				}
				e: {
					switch (r = e, o = i) {
						case 0:
						case 1: throw Error(a(345));
						case 4: if ((t & 4194048) !== t && (t & 62914560) !== t) break;
						case 6:
							w2(r, t, Cy, !gy);
							break e;
						case 2:
							Ey = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(a(329));
					}
					if ((t & 62914560) === t && (i = t2 + 300 - xt(), 10 < i)) {
						if (w2(r, t, Cy, !gy), hn(r, 0, !0) !== 0) break e;
						c2 = t, r.timeoutHandle = x6(S2.bind(null, r, n, Ey, i2, e2, t, Cy, xy, wy, gy, o, "Throttled", -0, 0), i);
						break e;
					}
					S2(r, n, Ey, i2, e2, t, Cy, xy, wy, gy, o, null, -0, 0);
				}
				break;
			}
		} while (1);
		c3(e);
	}
	function S2(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
		e.timeoutHandle = -1;
		var m = t.subtreeFlags, h = (a & 335544064) === a;
		d = null, (h || m & 8192 || (m & 16785408) == 16785408) && (d = {
			stylesheets: null,
			count: 0,
			imgCount: 0,
			imgBytes: 0,
			suspenseyImages: [],
			waitingForImages: !0,
			waitingForViewTransition: !1,
			unsuspend: bi
		}, r0 = null, sy(t, a, d), h && (m = d, h = e.containerInfo, (h = (h.nodeType === 9 ? h : h.ownerDocument).__reactViewTransition) != null && (m.count++, m.waitingForViewTransition = !0, m = vx.bind(m), h.finished.then(m, m))), m = (a & 62914560) === a ? t2 - xt() : (a & 4194048) === a ? n2 - xt() : 0, (m = function(e, t) {
			return e.stylesheets && e.count === 0 && xx(e, e.stylesheets), 0 < e.count || 0 < e.imgCount ? function(n) {
				var r = setTimeout(function() {
					if (e.stylesheets && xx(e, e.stylesheets), e.unsuspend) {
						var t = e.unsuspend;
						e.unsuspend = null, t();
					}
				}, 6e4 + t);
				0 < e.imgBytes && gx === 0 && (gx = 62500 * function() {
					if (typeof performance.getEntriesByType == "function") {
						for (var e = 0, t = 0, n = performance.getEntriesByType("resource"), r = 0; r < n.length; r++) {
							var i = n[r], a = i.transferSize, o = i.initiatorType, s = i.duration;
							if (a && s && f6(o)) {
								for (o = 0, s = i.responseEnd, r += 1; r < n.length; r++) {
									var c = n[r], l = c.startTime;
									if (l > s) break;
									var u = c.transferSize, d = c.initiatorType;
									u && f6(d) && (c = c.responseEnd, o += u * (c < s ? 1 : (s - l) / (c - l)));
								}
								if (--r, t += 8 * (a + o) / (i.duration / 1e3), e++, 10 < e) break;
							}
						}
						if (0 < e) return t / e / 1e6;
					}
					return navigator.connection && typeof (e = navigator.connection.downlink) == "number" ? e : 5;
				}());
				var i = setTimeout(function() {
					if (e.waitingForImages = !1, e.count === 0 && (e.stylesheets && xx(e, e.stylesheets), e.unsuspend)) {
						var t = e.unsuspend;
						e.unsuspend = null, t();
					}
				}, (e.imgBytes > gx ? 50 : 800) + t);
				return e.unsuspend = n, function() {
					e.unsuspend = null, clearTimeout(r), clearTimeout(i);
				};
			} : null;
		}(d, m)) !== null) ? (c2 = a, e.cancelPendingCommit = m(m4.bind(null, e, t, a, n, r, i, o, s, c, l, u, d, null, f, p)), w2(e, a, o, !l)) : m4(e, t, a, n, r, i, o, s, c, l, u, d);
	}
	function C2(e) {
		for (var t = e;;) {
			var n = t.tag;
			if ((n === 0 || n === 11 || n === 15) && t.flags & 16384 && (n = t.updateQueue) !== null && (n = n.stores) !== null) for (var r = 0; r < n.length; r++) {
				var i = n[r], a = i.getSnapshot;
				i = i.value;
				try {
					if (!ms(a(), i)) return !1;
				} catch {
					return !1;
				}
			}
			if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
			else {
				if (t === e) break;
				for (; t.sibling === null;) {
					if (t.return === null || t.return === e) return !0;
					t = t.return;
				}
				t.sibling.return = t.return, t = t.sibling;
			}
		}
		return !0;
	}
	function w2(e, t, n, r) {
		t = _n(e, t), t &= ~Sy, t &= ~xy, e.suspendedLanes |= t, e.pingedLanes &= ~t, r && (e.warmLanes |= t), r = e.expirationTimes;
		for (var i = t; 0 < i;) {
			var a = 31 - cn(i), o = 1 << a;
			r[a] = -1, i &= ~o;
		}
		n !== 0 && Sn(e, n, t);
	}
	function T2() {
		return W & 6 ? !0 : (l3(0, !1), !1);
	}
	function E2() {
		if (K !== null) {
			if (J === 0) var e = K.return;
			else e = K, gu = hu = null, Ep(e), tf = null, nf = 0, e = K;
			for (; e !== null;) u1(e.alternate, e), e = e.return;
			K = null;
		}
	}
	function e4(e, t) {
		var n = e.timeoutHandle;
		return n !== -1 && (e.timeoutHandle = -1, S6(n)), (n = e.cancelPendingCommit) !== null && (e.cancelPendingCommit = null, n()), c2 = 0, E2(), G = e, K = n = sl(e.current, null), q = t, J = 0, hy = null, gy = !1, _y = gn(e, t), vy = !1, wy = Cy = Sy = xy = by = Y = 0, Ey = Ty = null, e2 = !1, yy = _n(e, t), wc(), n;
	}
	function t4(e, t) {
		F = null, w.H = sg, t === vd || t === bd ? (t = Ed(), J = 3) : t === yd ? (t = Ed(), J = 4) : J = t === Tg ? 8 : typeof t == "object" && t && typeof t.then == "function" ? 6 : 1, hy = t, K === null && (Y = 1, yg(e, hl(t, e.current)));
	}
	function n4() {
		var e = ep.current;
		return e === null ? !0 : (q & 4194048) === q ? tp === null : (q & 62914560) === q || q & 536870912 ? e === tp : !1;
	}
	function r4() {
		var e = w.H;
		return w.H = sg, e === null ? sg : e;
	}
	function i4() {
		var e = w.A;
		return w.A = py, e;
	}
	function a4() {
		Y = 4, gy || (q & 4194048) !== q && ep.current !== null || (_y = !0), !(by & 0x7ffffff) && !(xy & 0x7ffffff) || G === null || w2(G, q, Cy, !1);
	}
	function o4(e, t, n) {
		var r = W;
		W |= 2;
		var i = r4(), a = i4();
		(G !== e || q !== t) && (i2 = null, e4(e, t)), t = !1;
		var o = Y;
		e: do
			try {
				if (J !== 0 && K !== null) {
					var s = K, c = hy;
					switch (J) {
						case 8:
							E2(), o = 6;
							break e;
						case 3:
						case 2:
						case 9:
						case 6:
							ep.current === null && (t = !0);
							var l = J;
							if (J = 0, hy = null, d4(e, s, c, l), n && _y) {
								o = 0;
								break e;
							}
							break;
						default: l = J, J = 0, hy = null, d4(e, s, c, l);
					}
				}
				s4(), o = Y;
				break;
			} catch (t) {
				t4(e, t);
			}
		while (1);
		return t && e.shellSuspendCounter++, gu = hu = null, W = r, w.H = i, w.A = a, K === null && (G = null, q = 0, wc()), o;
	}
	function s4() {
		for (; K !== null;) l4(K);
	}
	function c4() {
		for (; K !== null && !yt();) l4(K);
	}
	function l4(e) {
		var t = n1(e.alternate, e, yy);
		e.memoizedProps = e.pendingProps, t === null ? f4(e) : K = t;
	}
	function u4(e) {
		var t = e, n = t.alternate;
		switch (t.tag) {
			case 15:
			case 0:
				t = d_(n, t, t.pendingProps, t.type, void 0, q);
				break;
			case 11:
				t = d_(n, t, t.pendingProps, t.type.render, t.ref, q);
				break;
			case 5:
				Ep(t);
				var r = t;
				r === ru && (N ? (lu(r), r.tag === 5 && r.stateNode != null && (M = r.stateNode)) : (lu(r), N = !0));
			default: u1(n, t), t = K = cl(t, yy), t = n1(n, t, yy);
		}
		e.memoizedProps = e.pendingProps, t === null ? f4(e) : K = t;
	}
	function d4(e, t, n, r) {
		gu = hu = null, Ep(t), tf = null, nf = 0;
		var i = t.return;
		try {
			if (wg(e, i, t, n, q)) {
				Y = 1, yg(e, hl(n, e.current)), K = null;
				return;
			}
		} catch (t) {
			if (i !== null) throw K = i, t;
			Y = 1, yg(e, hl(n, e.current)), K = null;
			return;
		}
		t.flags & 32768 ? (N || r === 1 ? e = !0 : _y || q & 536870912 ? e = !1 : (gy = e = !0, (r === 2 || r === 9 || r === 3 || r === 6) && (r = ep.current) !== null && r.tag === 13 && (r.flags |= 16384)), p4(t, e)) : f4(t);
	}
	function f4(e) {
		var t = e;
		do {
			if (t.flags & 32768) {
				p4(t, gy);
				return;
			}
			e = t.return;
			var n = c1(t.alternate, t, yy);
			if (n !== null) {
				K = n;
				return;
			}
			if ((t = t.sibling) !== null) {
				K = t;
				return;
			}
			K = t = e;
		} while (t !== null);
		Y === 0 && (Y = 5);
	}
	function p4(e, t) {
		do {
			var n = l1(e.alternate, e);
			if (n !== null) {
				n.flags &= 32767, K = n;
				return;
			}
			if ((n = e.return) !== null && (n.flags |= 32768, n.subtreeFlags = 0, n.deletions = null), !t && (e = e.sibling) !== null) {
				K = e;
				return;
			}
			K = e = n;
		} while (e !== null);
		Y = 6, K = null;
	}
	function m4(e, t, n, r, i, o, s, c, l, u, d, f) {
		e.cancelPendingCommit = null;
		do
			x4();
		while (X !== 0);
		if (W & 6) throw Error(a(327));
		if (t !== null) {
			if (t === e.current) throw Error(a(177));
			e === G && (K = G = null, q = 0), s2 = t, o2 = e, c2 = n, u2 = i, d2 = r, function(e, t, n, r, i, a, o) {
				var s = t.lanes | t.childLanes;
				if (l2 = s, s |= Cc, function(e, t, n, r, i, a) {
					var o = e.pendingLanes;
					e.pendingLanes = n, e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0, e.expiredLanes &= n, e.entangledLanes &= n, e.errorRecoveryDisabledLanes &= n, e.shellSuspendCounter = 0;
					var s = e.entanglements, c = e.expirationTimes, l = e.hiddenUpdates;
					for (n = o & ~n; 0 < n;) {
						var u = 31 - cn(n), d = 1 << u;
						s[u] = 0, c[u] = -1;
						var f = l[u];
						if (f !== null) for (l[u] = null, u = 0; u < f.length; u++) {
							var p = f[u];
							p !== null && (p.lane &= -536870913);
						}
						n &= ~d;
					}
					r !== 0 && Sn(e, r, 0), a !== 0 && i === 0 && e.tag !== 0 && (e.suspendedLanes |= a & ~(o & ~t));
				}(e, n, s, r, i, a), p2 = null, (n & 335544064) === n ? (m2 = function(e) {
					var t = e.transitionTypes;
					return e.transitionTypes = null, t;
				}(e), r = 10262) : (m2 = null, r = 10256), (t.subtreeFlags & r) !== 0 || (t.flags & r) !== 0 ? (e.callbackNode = null, e.callbackPriority = 0, function(e, t) {
					return _t(e, t);
				}(Tt, function() {
					return S4(), null;
				})) : (e.callbackNode = null, e.callbackPriority = 0), n0 = !1, r = !!(t.flags & 13878), t.subtreeFlags & 13878 || r) {
					r = w.T, w.T = null, i = T.p, T.p = 2, a = W, W |= 4;
					try {
						rv(e, t, n);
					} finally {
						W = a, T.p = i, w.T = r;
					}
				}
				X = 1, n0 ? f2 = function(e, t, n, r, i, a, o, s, c) {
					var l = t.nodeType === 9 ? t : t.ownerDocument;
					try {
						var u = l.startViewTransition({
							update: function() {
								var t = l.defaultView, n = t.navigation && t.navigation.transition, o = l.fonts.status;
								r();
								var s = [];
								if (o === "loaded" && (cb(l), l.fonts.status === "loading" && s.push(l.fonts.ready)), o = s.length, e !== null) for (var c = e.suspenseyImages, u = 0, d = 0; d < c.length; d++) {
									var f = c[d];
									if (!f.complete) {
										var p = f.getBoundingClientRect();
										if (0 < p.bottom && 0 < p.right && p.top < t.innerHeight && p.left < t.innerWidth) {
											if ((u += px(f)) > gx) {
												s.length = o;
												break;
											}
											f = new Promise(lb.bind(f)), s.push(f);
										}
									}
								}
								if (0 < s.length) return t = Promise.race([Promise.all(s), new Promise(function(e) {
									return setTimeout(e, 500);
								})]).then(i, i), (n ? Promise.allSettled([n.finished, t]) : t).then(a, a);
								if (i(), n) return n.finished.then(a, a);
								a();
							},
							types: n
						});
						l.__reactViewTransition = u;
						var d = [];
						return u.ready.then(function() {
							for (var e = l.documentElement.getAnimations({ subtree: !0 }), t = 0; t < e.length; t++) {
								var n = e[t], r = n.effect, i = r.pseudoElement;
								if (i != null && i.startsWith("::view-transition")) {
									d.push(n), n = r.getKeyframes();
									for (var a = i = void 0, s = !0, c = 0; c < n.length; c++) {
										var u = n[c], f = u.width;
										if (i === void 0) i = f;
										else if (i !== f) {
											s = !1;
											break;
										}
										if (f = u.height, a === void 0) a = f;
										else if (a !== f) {
											s = !1;
											break;
										}
										delete u.width, delete u.height, u.transform === "none" && delete u.transform;
									}
									s && i !== void 0 && a !== void 0 && (r.setKeyframes(n), (s = getComputedStyle(r.target, r.pseudoElement)).width !== i || s.height !== a) && (s = n[0], s.width = i, s.height = a, s = n[n.length - 1], s.width = i, s.height = a, r.setKeyframes(n));
								}
							}
							o();
						}, function(e) {
							l.__reactViewTransition === u && (l.__reactViewTransition = null);
							try {
								if (typeof e == "object" && e) switch (e.name) {
									case "InvalidStateError": (e.message === "View transition was skipped because document visibility state is hidden." || e.message === "Skipping view transition because document visibility state has become hidden." || e.message === "Skipping view transition because viewport size changed." || e.message === "Transition was aborted because of invalid state") && (e = null);
								}
								e !== null && c(e);
							} finally {
								r(), i(), o();
							}
						}), u.finished.finally(function() {
							for (var e = 0; e < d.length; e++) d[e].cancel();
							l.__reactViewTransition === u && (l.__reactViewTransition = null), s();
						}), u;
					} catch {
						return r(), i(), o(), null;
					}
				}(o, e.containerInfo, m2, _4, v4, g4, y4, S4, h4, null, null) : (_4(), v4(), y4());
			}(e, t, n, s, c, l, f);
		}
	}
	function h4(e) {
		X !== 0 && (0, o2.onRecoverableError)(e, { componentStack: null });
	}
	function g4() {
		X === 3 && (X = 0, Sv(s2, o2), X = 4);
	}
	function _4() {
		if (X === 1) {
			X = 0;
			var e = o2, t = s2, n = c2, r = !!(t.flags & 13878);
			if (t.subtreeFlags & 13878 || r) {
				r = w.T, w.T = null;
				var i = T.p;
				T.p = 2;
				var a = W;
				W |= 4;
				try {
					ev = tv = !1, vv(t, e, n), n = m6;
					var o = bs(e.containerInfo), s = n.focusedElem, c = n.selectionRange;
					if (o !== s && s && s.ownerDocument && ys(s.ownerDocument.documentElement, s)) {
						if (c !== null && xs(s)) {
							var l = c.start, u = c.end;
							if (u === void 0 && (u = l), "selectionStart" in s) s.selectionStart = l, s.selectionEnd = Math.min(u, s.value.length);
							else {
								var d = s.ownerDocument || document, f = d && d.defaultView || window;
								if (f.getSelection) {
									var p = f.getSelection(), m = s.textContent.length, h = Math.min(c.start, m), g = c.end === void 0 ? h : Math.min(c.end, m);
									!p.extend && h > g && (o = g, g = h, h = o);
									var _ = vs(s, h), v = vs(s, g);
									if (_ && v && (p.rangeCount !== 1 || p.anchorNode !== _.node || p.anchorOffset !== _.offset || p.focusNode !== v.node || p.focusOffset !== v.offset)) {
										var y = d.createRange();
										y.setStart(_.node, _.offset), p.removeAllRanges(), h > g ? (p.addRange(y), p.extend(v.node, v.offset)) : (y.setEnd(v.node, v.offset), p.addRange(y));
									}
								}
							}
						}
						for (d = [], p = s; p = p.parentNode;) p.nodeType === 1 && d.push({
							element: p,
							left: p.scrollLeft,
							top: p.scrollTop
						});
						for (typeof s.focus == "function" && s.focus(), s = 0; s < d.length; s++) {
							var b = d[s];
							b.element.scrollLeft = b.left, b.element.scrollTop = b.top;
						}
					}
					r5 = !!p6, m6 = p6 = null;
				} finally {
					W = a, T.p = i, w.T = r;
				}
			}
			e.current = t, X = 2;
		}
	}
	function v4() {
		if (X === 2) {
			X = 0;
			var e = o2, t = s2, n = !!(t.flags & 8772);
			if (t.subtreeFlags & 8772 || n) {
				n = w.T, w.T = null;
				var r = T.p;
				T.p = 2;
				var i = W;
				W |= 4;
				try {
					av(e, t.alternate, t);
				} finally {
					W = i, T.p = r, w.T = n;
				}
			}
			X = 3;
		}
	}
	function y4() {
		if (X === 4 || X === 3) {
			X = 0;
			var e = f2;
			f2 = null, bt();
			var t = o2, n = s2, r = c2, i = d2, a = (r & 335544064) === r ? 10262 : 10256;
			if ((n.subtreeFlags & a) !== 0 || (n.flags & a) !== 0 ? X = 5 : (X = 0, s2 = o2 = null, b4(t, t.pendingLanes)), (a = t.pendingLanes) === 0 && (a2 = null), En(r), n = n.stateNode, on && typeof on.onCommitFiberRoot == "function") try {
				on.onCommitFiberRoot(rn, n, void 0, (n.current.flags & 128) == 128);
			} catch {}
			if (i !== null) {
				n = w.T, a = T.p, T.p = 2, w.T = null;
				try {
					for (var o = t.onRecoverableError, s = 0; s < i.length; s++) {
						var c = i[s];
						o(c.value, { componentStack: c.stack });
					}
				} finally {
					w.T = n, T.p = a;
				}
			}
			if (i = p2, o = m2, m2 = null, i !== null && (p2 = null, o === null && (o = []), e !== null)) for (c = 0; c < i.length; c++) (n = (0, i[c])(o)) !== void 0 && e.finished.finally(n);
			c2 & 3 && x4(), c3(t), a = t.pendingLanes, r & 261930 && a & 42 ? t === g2 ? h2++ : (h2 = 0, g2 = t) : (h2 = 0, g2 = null), l3(0, !1);
		}
	}
	function b4(e, t) {
		(e.pooledCacheLanes &= t) === 0 && (t = e.pooledCache) != null && (e.pooledCache = null, id(t));
	}
	function x4() {
		return f2 !== null && (f2.skipTransition(), f2 = null), _4(), v4(), y4(), S4();
	}
	function S4() {
		if (X !== 5) return !1;
		var e = o2, t = l2;
		l2 = 0;
		var n = En(c2), r = w.T, i = T.p;
		try {
			T.p = 32 > n ? 32 : n, w.T = null, n = u2, u2 = null;
			var o = o2, s = c2;
			if (X = 0, s2 = o2 = null, c2 = 0, W & 6) throw Error(a(331));
			var c = W;
			if (W |= 4, uy(o.current), ny(o, o.current, s, n), W = c, l3(0, !1), on && typeof on.onPostCommitFiberRoot == "function") try {
				on.onPostCommitFiberRoot(rn, o);
			} catch {}
			return !0;
		} finally {
			T.p = i, w.T = r, b4(e, t);
		}
	}
	function C4(e, t, n) {
		t = hl(n, t), t = xg(e.stateNode, t, 2), (e = mf(e, t, 2)) !== null && (xn(e, 2), c3(e));
	}
	function Z(e, t, n) {
		if (e.tag === 3) C4(e, e, n);
		else for (; t !== null;) {
			if (t.tag === 3) {
				C4(t, e, n);
				break;
			}
			if (t.tag === 1) {
				var r = t.stateNode;
				if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (a2 === null || !a2.has(r))) {
					e = hl(n, e), n = Sg(2), (r = mf(t, n, 2)) !== null && (Cg(n, r, t, e), xn(r, 2), c3(r));
					break;
				}
			}
			t = t.return;
		}
	}
	function w4(e, t, n) {
		var r = e.pingCache;
		if (r === null) {
			r = e.pingCache = new my();
			var i = /* @__PURE__ */ new Set();
			r.set(t, i);
		} else (i = r.get(t)) === void 0 && (i = /* @__PURE__ */ new Set(), r.set(t, i));
		i.has(n) || (vy = !0, i.add(n), e = T4.bind(null, e, t, n), t.then(e, e));
	}
	function T4(e, t, n) {
		var r = e.pingCache;
		r !== null && r.delete(t), e.pingedLanes |= e.suspendedLanes & n, e.warmLanes &= ~n, G === e && (q & n) === n && (Y === 4 || Y === 3 && (q & 62914560) === q && 300 > xt() - t2 ? W & 2 ? Sy |= n : e4(e, 0) : Sy |= n, wy === q && (wy = 0)), c3(e);
	}
	function E4(e, t) {
		t === 0 && (t = yn()), (e = el(e, t)) !== null && (xn(e, t), c3(e));
	}
	function e3(e) {
		var t = e.memoizedState, n = 0;
		t !== null && (n = t.retryLane), E4(e, n);
	}
	function t3(e, t) {
		var n = 0;
		switch (e.tag) {
			case 31:
			case 13:
				var r = e.stateNode, i = e.memoizedState;
				i !== null && (n = i.retryLane);
				break;
			case 19:
				r = e.stateNode;
				break;
			case 22:
				r = e.stateNode._retryCache;
				break;
			default: throw Error(a(314));
		}
		r !== null && r.delete(t), E4(e, n);
	}
	var n3 = null, r3 = null, i3 = !1, a3 = !1, o3 = !1, s3 = 0;
	function c3(e) {
		e !== r3 && e.next === null && (r3 === null ? n3 = r3 = e : r3 = r3.next = e), a3 = !0, i3 || (i3 = !0, T6(function() {
			W & 6 ? _t(Ct, u3) : d3();
		}));
	}
	function l3(e, t) {
		if (!o3 && a3) {
			o3 = !0;
			do
				for (var n = !1, r = n3; r !== null;) {
					if (!t) {
						if (e !== 0) {
							var i = r.pendingLanes;
							if (i === 0) var a = 0;
							else {
								var o = r.suspendedLanes, s = r.pingedLanes;
								a = (1 << 31 - cn(42 | e) + 1) - 1, a &= i & ~(o & ~s), a = a & 0xc000095 ? a & 0xc000095 | 1 : a ? a | 2 : 0;
							}
							a !== 0 && (n = !0, m3(r, a));
						} else a = q, !((a = hn(r, r === G ? a : 0, r.cancelPendingCommit !== null || r.timeoutHandle !== -1)) & 3) || gn(r, a) || (n = !0, m3(r, a));
					}
					r = r.next;
				}
			while (n);
			o3 = !1;
		}
	}
	function u3() {
		d3();
	}
	function d3() {
		a3 = i3 = !1;
		var e = 0;
		s3 !== 0 && function() {
			var e = window.event;
			return e && e.type === "popstate" ? e !== b6 && (b6 = e, !0) : (b6 = null, !1);
		}() && (e = s3);
		for (var t = xt(), n = null, r = n3; r !== null;) {
			var i = r.next, a = f3(r, t);
			a === 0 ? (r.next = null, n === null ? n3 = i : n.next = i, i === null && (r3 = n)) : (n = r, (e !== 0 || a & 3) && (a3 = !0)), r = i;
		}
		X !== 0 && X !== 5 || l3(e, !1), s3 !== 0 && (s3 = 0);
	}
	function f3(e, t) {
		for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes & -62914561; 0 < a;) {
			var o = 31 - cn(a), s = 1 << o, c = i[o];
			c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = vn(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s;
		}
		if (t = G, n = q, n = hn(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r = e.callbackNode, n === 0 || e === t && (J === 2 || J === 9) || e.cancelPendingCommit !== null) return r !== null && r !== null && vt(r), e.callbackNode = null, e.callbackPriority = 0;
		if (!(n & 3) || gn(e, n)) {
			if ((t = n & -n) === e.callbackPriority) return t;
			switch (r !== null && vt(r), En(n)) {
				case 2:
				case 8:
					n = wt;
					break;
				case 32:
					n = Tt;
					break;
				case 268435456:
					n = en;
					break;
				default: n = Tt;
			}
			return r = p3.bind(null, e), n = _t(n, r), e.callbackPriority = t, e.callbackNode = n, t;
		}
		return r !== null && r !== null && vt(r), e.callbackPriority = 2, e.callbackNode = null, 2;
	}
	function p3(e, t) {
		if (X !== 0 && X !== 5) return e.callbackNode = null, e.callbackPriority = 0, null;
		var n = e.callbackNode;
		if (x4() && e.callbackNode !== n) return null;
		var r = q;
		return (r = hn(e, e === G ? r : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1)) === 0 ? null : (x2(e, r, t), f3(e, xt()), e.callbackNode != null && e.callbackNode === n ? p3.bind(null, e) : null);
	}
	function m3(e, t) {
		if (x4()) return null;
		x2(e, t, !0);
	}
	function h3() {
		if (s3 === 0) {
			var e = ld;
			e === 0 && (e = dn, !((dn <<= 1) & 261888) && (dn = 256)), s3 = e;
		}
		return s3;
	}
	function g3(e) {
		return e == null || typeof e == "symbol" || typeof e == "boolean" ? null : typeof e == "function" ? e : yi(e);
	}
	for (var _3 = 0; _3 < mc.length; _3++) {
		var v3 = mc[_3];
		hc(v3.toLowerCase(), "on" + (v3[0].toUpperCase() + v3.slice(1)));
	}
	hc(oc, "onAnimationEnd"), hc(sc, "onAnimationIteration"), hc(cc, "onAnimationStart"), hc("dblclick", "onDoubleClick"), hc("focusin", "onFocus"), hc("focusout", "onBlur"), hc(lc, "onTransitionRun"), hc(uc, "onTransitionStart"), hc(dc, "onTransitionCancel"), hc(fc, "onTransitionEnd"), xr("onMouseEnter", ["mouseout", "mouseover"]), xr("onMouseLeave", ["mouseout", "mouseover"]), xr("onPointerEnter", ["pointerout", "pointerover"]), xr("onPointerLeave", ["pointerout", "pointerover"]), br("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), br("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), br("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]), br("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), br("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), br("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var y3 = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), b3 = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(y3));
	function x3(e, t) {
		t = !!(t & 4);
		for (var n = 0; n < e.length; n++) {
			var r = e[n], i = r.event;
			r = r.listeners;
			e: {
				var a = void 0;
				if (t) for (var o = r.length - 1; 0 <= o; o--) {
					var s = r[o], c = s.instance, l = s.currentTarget;
					if (s = s.listener, c !== a && i.isPropagationStopped()) break e;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						bc(e);
					}
					i.currentTarget = null, a = c;
				}
				else for (o = 0; o < r.length; o++) {
					if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break e;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						bc(e);
					}
					i.currentTarget = null, a = c;
				}
			}
		}
	}
	function Q(e, t) {
		var n = t[ar];
		n === void 0 && (n = t[ar] = /* @__PURE__ */ new Set());
		var r = e + "__bubble";
		n.has(r) || (T3(t, e, 2, !1), n.add(r));
	}
	function S3(e, t, n) {
		var r = 0;
		t && (r |= 4), T3(n, e, r, t);
	}
	var C3 = "_reactListening" + Math.random().toString(36).slice(2);
	function w3(e) {
		if (!e[C3]) {
			e[C3] = !0, vr.forEach(function(t) {
				t !== "selectionchange" && (b3.has(t) || S3(t, !1, e), S3(t, !0, e));
			});
			var t = e.nodeType === 9 ? e : e.ownerDocument;
			t === null || t[C3] || (t[C3] = !0, S3("selectionchange", !1, t));
		}
	}
	function T3(e, t, n, r) {
		switch (u5(t)) {
			case 2:
				var i = i5;
				break;
			case 8:
				i = a5;
				break;
			default: i = o5;
		}
		n = i.bind(null, t, n, e), i = void 0, !ra || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
			capture: !0,
			passive: i
		}) : i === void 0 ? e.addEventListener(t, n, !1) : e.addEventListener(t, n, { passive: i });
	}
	function E3(e, t, n, r, i) {
		var a = r;
		if (!(t & 1) && !(t & 2) && r !== null) e: for (;;) {
			if (r === null) return;
			var o = r.tag;
			if (o === 3 || o === 4) {
				var c = r.stateNode.containerInfo;
				if (c === i) break;
				if (o === 4) for (o = r.return; o !== null;) {
					var l = o.tag;
					if ((l === 3 || l === 4) && o.stateNode.containerInfo === i) return;
					o = o.return;
				}
				for (; c !== null;) {
					if ((o = fr(c)) === null) return;
					if ((l = o.tag) === 5 || l === 6 || l === 26 || l === 27) {
						r = a = o;
						continue e;
					}
					c = c.parentNode;
				}
			}
			r = r.return;
		}
		ea(function() {
			var r = a, i = Si(n), o = [];
			e: {
				var c = pc.get(e);
				if (c !== void 0) {
					var l = ma, u = e;
					switch (e) {
						case "keypress": if (la(n) === 0) break e;
						case "keydown":
						case "keyup":
							l = ao;
							break;
						case "focusin":
							u = "focus", l = Ca;
							break;
						case "focusout":
							u = "blur", l = Ca;
							break;
						case "beforeblur":
						case "afterblur":
							l = Ca;
							break;
						case "click": if (n.button === 2) break e;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							l = xa;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							l = Sa;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							l = co;
							break;
						case oc:
						case sc:
						case cc:
							l = wa;
							break;
						case fc:
							l = lo;
							break;
						case "scroll":
						case "scrollend":
							l = ga;
							break;
						case "wheel":
							l = uo;
							break;
						case "copy":
						case "cut":
						case "paste":
							l = Ta;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							l = oo;
							break;
						case "submit":
							l = so;
							break;
						case "toggle":
						case "beforetoggle": l = fo;
					}
					var d = !!(t & 4), f = !d && (e === "scroll" || e === "scrollend"), p = d ? c === null ? null : c + "Capture" : c;
					d = [];
					for (var m = r, h; m !== null;) {
						var g = m;
						if (h = g.stateNode, (g = g.tag) !== 5 && g !== 26 && g !== 27 || h === null || p === null || (g = ta(m, p)) != null && d.push(e6(m, g, h)), f) break;
						m = m.return;
					}
					0 < d.length && (c = new l(c, u, null, n, i), o.push({
						event: c,
						listeners: d
					}));
				}
			}
			if (!(t & 7)) {
				e: {
					if (l = e === "mouseover" || e === "pointerover", c = e === "mouseout" || e === "pointerout", l && n !== xi && (u = n.relatedTarget || n.fromElement) && (fr(u) || u[ir])) break e;
					(c || l) && (u = i.window === i ? i : (l = i.ownerDocument) ? l.defaultView || l.parentWindow : window, c ? (l = n.relatedTarget || n.toElement, c = r, (l = l ? fr(l) : null) !== null && (f = s(l), d = l.tag, l !== f || d !== 5 && d !== 27 && d !== 6) && (l = null)) : (c = null, l = r), c !== l && (d = xa, g = "onMouseLeave", p = "onMouseEnter", m = "mouse", (e === "pointerout" || e === "pointerover") && (d = oo, g = "onPointerLeave", p = "onPointerEnter", m = "pointer"), f = c == null ? u : mr(c), h = l == null ? u : mr(l), u = new d(g, m + "leave", c, n, i), u.target = f, u.relatedTarget = h, g = null, fr(i) === r && (d = new d(p, m + "enter", l, n, i), d.target = h, d.relatedTarget = f, g = d), f = g, d = c && l ? ne(c, l, n6) : null, c !== null && r6(o, u, c, d, !1), l !== null && f !== null && r6(o, f, l, d, !0)));
				}
				e: {
					if (c = r ? mr(r) : window, (l = c.nodeName && c.nodeName.toLowerCase()) === "select" || l === "input" && c.type === "file") var _ = rs;
					else if (wo(c)) {
						if (is) _ = ps;
						else {
							_ = ds;
							var v = us;
						}
					} else !(l = c.nodeName) || l.toLowerCase() !== "input" || c.type !== "checkbox" && c.type !== "radio" ? r && gi(r.elementType) && (_ = rs) : _ = fs;
					if (_ &&= _(e, r)) {
						To(o, _, n, i);
						break e;
					}
					v && v(e, c, r);
				}
				switch (v = r ? mr(r) : window, e) {
					case "focusin":
						(wo(v) || v.contentEditable === "true") && (Cs = v, ws = r, Ts = null);
						break;
					case "focusout":
						Ts = ws = Cs = null;
						break;
					case "mousedown":
						Es = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						Es = !1, ec(o, n, i);
						break;
					case "selectionchange": if (Ss) break;
					case "keydown":
					case "keyup": ec(o, n, i);
				}
				var y;
				if (mo) e: {
					switch (e) {
						case "compositionstart":
							var b = "onCompositionStart";
							break e;
						case "compositionend":
							b = "onCompositionEnd";
							break e;
						case "compositionupdate":
							b = "onCompositionUpdate";
							break e;
					}
					b = void 0;
				}
				else So ? bo(e, n) && (b = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (b = "onCompositionStart");
				b && (_o && n.locale !== "ko" && (So || b !== "onCompositionStart" ? b === "onCompositionEnd" && So && (y = ca()) : (aa = i, oa = "value" in aa ? aa.value : aa.textContent, So = !0)), v = t6(r, b), 0 < v.length && (b = new Ea(b, e, null, n, i), o.push({
					event: b,
					listeners: v
				}), (y || (y = xo(n)) !== null) && (b.data = y))), (y = go ? function(e, t) {
					switch (e) {
						case "compositionend": return xo(t);
						case "keypress": return t.which === 32 ? (yo = !0, vo) : null;
						case "textInput": return (e = t.data) === vo && yo ? null : e;
						default: return null;
					}
				}(e, n) : function(e, t) {
					if (So) return e === "compositionend" || !mo && bo(e, t) ? (e = ca(), sa = oa = aa = null, So = !1, e) : null;
					switch (e) {
						case "paste": return null;
						case "keypress":
							if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
								if (t.char && 1 < t.char.length) return t.char;
								if (t.which) return String.fromCharCode(t.which);
							}
							return null;
						case "compositionend": return _o && t.locale !== "ko" ? null : t.data;
						default: return null;
					}
				}(e, n)) && (b = t6(r, "onBeforeInput"), 0 < b.length && (v = new Ea("onBeforeInput", "beforeinput", null, n, i), o.push({
					event: v,
					listeners: b
				}), v.data = y)), function(e, t, n, r, i) {
					if (t === "submit" && n && n.stateNode === i) {
						var a = g3((i[rr] || null).action), o = r.submitter;
						o && (t = (t = o[rr] || null) ? g3(t.formAction) : o.getAttribute("formAction")) !== null && (a = t, o = null);
						var s = new ma("action", "action", null, r, i);
						e.push({
							event: s,
							listeners: [{
								instance: null,
								listener: function() {
									if (r.defaultPrevented) {
										if (s3 !== 0) {
											var e = new FormData(i, o);
											bh(n, {
												pending: !0,
												data: e,
												method: i.method,
												action: a
											}, null, e);
										}
									} else typeof a == "function" && (s.preventDefault(), e = new FormData(i, o), bh(n, {
										pending: !0,
										data: e,
										method: i.method,
										action: a
									}, a, e));
								},
								currentTarget: i
							}]
						});
					}
				}(o, e, r, n, i);
			}
			x3(o, t);
		});
	}
	function e6(e, t, n) {
		return {
			instance: e,
			listener: t,
			currentTarget: n
		};
	}
	function t6(e, t) {
		for (var n = t + "Capture", r = []; e !== null;) {
			var i = e, a = i.stateNode;
			if ((i = i.tag) !== 5 && i !== 26 && i !== 27 || a === null || ((i = ta(e, n)) != null && r.unshift(e6(e, i, a)), (i = ta(e, t)) != null && r.push(e6(e, i, a))), e.tag === 3) return r;
			e = e.return;
		}
		return [];
	}
	function n6(e) {
		if (e === null) return null;
		do
			e = e.return;
		while (e && e.tag !== 5 && e.tag !== 27);
		return e || null;
	}
	function r6(e, t, n, r, i) {
		for (var a = t._reactName, o = []; n !== null && n !== r;) {
			var s = n, c = s.alternate, l = s.stateNode;
			if (s = s.tag, c !== null && c === r) break;
			s !== 5 && s !== 26 && s !== 27 || l === null || (c = l, i ? (l = ta(n, a)) != null && o.unshift(e6(n, l, c)) : i || (l = ta(n, a)) != null && o.push(e6(n, l, c))), n = n.return;
		}
		o.length !== 0 && e.push({
			event: t,
			listeners: o
		});
	}
	var i6 = /\r\n?/g, a6 = /\u0000|\uFFFD/g;
	function o6(e) {
		return (typeof e == "string" ? e : "" + e).replace(i6, "\n").replace(a6, "");
	}
	function s6(e, t) {
		return t = o6(t), o6(e) === t;
	}
	function $(e, t, n, r, i, o) {
		switch (n) {
			case "children":
				if (typeof r == "string") t === "body" || t === "textarea" && r === "" || fi(e, r);
				else if (typeof r == "number" || typeof r == "bigint") t !== "body" && fi(e, "" + r);
				else return;
				break;
			case "className":
				ei(e, "class", r);
				break;
			case "tabIndex":
				ei(e, "tabindex", r);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				ei(e, n, r);
				break;
			case "style":
				hi(e, r, o);
				return;
			case "data": if (t !== "object") {
				ei(e, "data", r);
				break;
			}
			case "src":
			case "href":
				if (r === "" && (t !== "a" || n !== "href") || r == null || typeof r == "function" || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = yi(r), e.setAttribute(n, r);
				break;
			case "action":
			case "formAction":
				if (typeof r == "function") {
					e.setAttribute(n, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				}
				if (typeof o == "function" && (n === "formAction" ? (t !== "input" && $(e, t, "name", i.name, i, null), $(e, t, "formEncType", i.formEncType, i, null), $(e, t, "formMethod", i.formMethod, i, null), $(e, t, "formTarget", i.formTarget, i, null)) : ($(e, t, "encType", i.encType, i, null), $(e, t, "method", i.method, i, null), $(e, t, "target", i.target, i, null))), r == null || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = yi(r), e.setAttribute(n, r);
				break;
			case "onClick":
				r != null && (e.onclick = bi);
				return;
			case "onScroll":
				r != null && Q("scroll", e);
				return;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				return;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(a(61));
					if ((n = r.__html) != null) {
						if (i.children != null) throw Error(a(60));
						o?.__html !== n && (e.innerHTML = n);
					}
				}
				break;
			case "multiple":
				e.multiple = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "muted":
				e.muted = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref":
			case "autoFocus": break;
			case "xlinkHref":
				if (r == null || typeof r == "function" || typeof r == "boolean" || typeof r == "symbol") {
					e.removeAttribute("xlink:href");
					break;
				}
				n = yi(r), e.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", n);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "credentialless":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				r && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "") : e.removeAttribute(n);
				break;
			case "capture":
			case "download":
				!0 === r ? e.setAttribute(n, "") : !1 !== r && r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				r != null && typeof r != "function" && typeof r != "symbol" && !isNaN(r) && 1 <= r ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "rowSpan":
			case "start":
				r == null || typeof r == "function" || typeof r == "symbol" || isNaN(r) ? e.removeAttribute(n) : e.setAttribute(n, r);
				break;
			case "popover":
				Q("beforetoggle", e), Q("toggle", e), Er(e, "popover", r);
				break;
			case "xlinkActuate":
				ti(e, "http://www.w3.org/1999/xlink", "xlink:actuate", r);
				break;
			case "xlinkArcrole":
				ti(e, "http://www.w3.org/1999/xlink", "xlink:arcrole", r);
				break;
			case "xlinkRole":
				ti(e, "http://www.w3.org/1999/xlink", "xlink:role", r);
				break;
			case "xlinkShow":
				ti(e, "http://www.w3.org/1999/xlink", "xlink:show", r);
				break;
			case "xlinkTitle":
				ti(e, "http://www.w3.org/1999/xlink", "xlink:title", r);
				break;
			case "xlinkType":
				ti(e, "http://www.w3.org/1999/xlink", "xlink:type", r);
				break;
			case "xmlBase":
				ti(e, "http://www.w3.org/XML/1998/namespace", "xml:base", r);
				break;
			case "xmlLang":
				ti(e, "http://www.w3.org/XML/1998/namespace", "xml:lang", r);
				break;
			case "xmlSpace":
				ti(e, "http://www.w3.org/XML/1998/namespace", "xml:space", r);
				break;
			case "is":
				Er(e, "is", r);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < n.length) || n[0] !== "o" && n[0] !== "O" || n[1] !== "n" && n[1] !== "N") n = _i.get(n) || n, Er(e, n, r);
			else return;
		}
		k = !0;
	}
	function c6(e, t, n, r, i, o) {
		switch (n) {
			case "style":
				hi(e, r, o);
				return;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(a(61));
					if ((n = r.__html) != null) {
						if (i.children != null) throw Error(a(60));
						o?.__html !== n && (e.innerHTML = n);
					}
				}
				break;
			case "children":
				if (typeof r == "string") fi(e, r);
				else if (typeof r == "number" || typeof r == "bigint") fi(e, "" + r);
				else return;
				break;
			case "onScroll":
				r != null && Q("scroll", e);
				return;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				return;
			case "onClick":
				r != null && (e.onclick = bi);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref":
			case "innerText":
			case "textContent": return;
			default:
				if (!yr.hasOwnProperty(n)) e: {
					if (n[0] === "o" && n[1] === "n" && (i = n.endsWith("Capture"), o = n.slice(2, i ? n.length - 7 : void 0), t = e[rr] || null, typeof (t = t == null ? null : t[n]) == "function" && e.removeEventListener(o, t, i), typeof r == "function")) {
						typeof t != "function" && t !== null && (n in e ? e[n] = null : e.hasAttribute(n) && e.removeAttribute(n)), e.addEventListener(o, r, i);
						break e;
					}
					k = !0, n in e ? e[n] = r : !0 === r ? e.setAttribute(n, "") : Er(e, n, r);
				}
				return;
		}
		k = !0;
	}
	function l6(e, t, n) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				Q("error", e), Q("load", e);
				var r = !1, i = !1, o;
				for (o in n) if (n.hasOwnProperty(o)) {
					var s = n[o];
					if (s != null) switch (o) {
						case "src":
							r = !0;
							break;
						case "srcSet":
							i = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(a(137, t));
						default: $(e, t, o, s, n, null);
					}
				}
				i && $(e, t, "srcSet", n.srcSet, n, null), r && $(e, t, "src", n.src, n, null);
				return;
			case "input":
				Q("invalid", e);
				var c = o = s = i = null, l = null, u = null;
				for (r in n) if (n.hasOwnProperty(r)) {
					var d = n[r];
					if (d != null) switch (r) {
						case "name":
							i = d;
							break;
						case "type":
							s = d;
							break;
						case "checked":
							l = d;
							break;
						case "defaultChecked":
							u = d;
							break;
						case "value":
							o = d;
							break;
						case "defaultValue":
							c = d;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (d != null) throw Error(a(137, t));
							break;
						default: $(e, t, r, d, n, null);
					}
				}
				si(e, o, c, l, u, s, i, !1);
				return;
			case "select":
				for (i in Q("invalid", e), r = s = o = null, n) if (n.hasOwnProperty(i) && (c = n[i]) != null) switch (i) {
					case "value":
						o = c;
						break;
					case "defaultValue":
						s = c;
						break;
					case "multiple": r = c;
					default: $(e, t, i, c, n, null);
				}
				t = o, n = s, e.multiple = !!r, t == null ? n != null && li(e, !!r, n, !0) : li(e, !!r, t, !1);
				return;
			case "textarea":
				for (s in Q("invalid", e), o = i = r = null, n) if (n.hasOwnProperty(s) && (c = n[s]) != null) switch (s) {
					case "value":
						r = c;
						break;
					case "defaultValue":
						i = c;
						break;
					case "children":
						o = c;
						break;
					case "dangerouslySetInnerHTML":
						if (c != null) throw Error(a(91));
						break;
					default: $(e, t, s, c, n, null);
				}
				di(e, r, i, o);
				return;
			case "option":
				for (l in n) n.hasOwnProperty(l) && (r = n[l]) != null && (l === "selected" ? e.selected = r && typeof r != "function" && typeof r != "symbol" : $(e, t, l, r, n, null));
				return;
			case "dialog":
				Q("beforetoggle", e), Q("toggle", e), Q("cancel", e), Q("close", e);
				break;
			case "iframe":
			case "object":
				Q("load", e);
				break;
			case "video":
			case "audio":
				for (r = 0; r < y3.length; r++) Q(y3[r], e);
				break;
			case "image":
				Q("error", e), Q("load", e);
				break;
			case "details":
				Q("toggle", e);
				break;
			case "embed":
			case "source":
			case "link": Q("error", e), Q("load", e);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (u in n) if (n.hasOwnProperty(u) && (r = n[u]) != null) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(a(137, t));
					default: $(e, t, u, r, n, null);
				}
				return;
			default: if (gi(t)) {
				for (d in n) n.hasOwnProperty(d) && (r = n[d]) !== void 0 && c6(e, t, d, r, n, void 0);
				return;
			}
		}
		for (c in n) n.hasOwnProperty(c) && (r = n[c]) != null && $(e, t, c, r, n, null);
	}
	var u6 = {};
	function d6(e, t, n, r) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var i = null, o = null, s = null, c = null, l = null, u = null, d = null;
				for (m in n) {
					var f = n[m];
					if (n.hasOwnProperty(m) && f != null) switch (m) {
						case "checked":
						case "value": break;
						case "defaultValue": l = f;
						default: r.hasOwnProperty(m) || $(e, t, m, null, r, f);
					}
				}
				for (var p in r) {
					var m = r[p];
					if (f = n[p], r.hasOwnProperty(p) && (m != null || f != null)) switch (p) {
						case "type":
							m !== f && (k = !0), o = m;
							break;
						case "name":
							m !== f && (k = !0), i = m;
							break;
						case "checked":
							m !== f && (k = !0), u = m;
							break;
						case "defaultChecked":
							m !== f && (k = !0), d = m;
							break;
						case "value":
							m !== f && (k = !0), s = m;
							break;
						case "defaultValue":
							m !== f && (k = !0), c = m;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (m != null) throw Error(a(137, t));
							break;
						default: m !== f && $(e, t, p, m, r, f);
					}
				}
				j(e, s, c, l, u, d, o, i);
				return;
			case "select":
				for (o in m = s = c = p = null, n) if (l = n[o], n.hasOwnProperty(o) && l != null) switch (o) {
					case "value": break;
					case "multiple": m = l;
					default: r.hasOwnProperty(o) || $(e, t, o, null, r, l);
				}
				for (i in r) if (o = r[i], l = n[i], r.hasOwnProperty(i) && (o != null || l != null)) switch (i) {
					case "value":
						o !== l && (k = !0), p = o;
						break;
					case "defaultValue":
						o !== l && (k = !0), c = o;
						break;
					case "multiple": o !== l && (k = !0), s = o;
					default: o !== l && $(e, t, i, o, r, l);
				}
				t = c, n = s, r = m, p == null ? !!r != !!n && (t == null ? li(e, !!n, n ? [] : "", !1) : li(e, !!n, t, !0)) : li(e, !!n, p, !1);
				return;
			case "textarea":
				for (c in m = p = null, n) if (i = n[c], n.hasOwnProperty(c) && i != null && !r.hasOwnProperty(c)) switch (c) {
					case "value":
					case "children": break;
					default: $(e, t, c, null, r, i);
				}
				for (s in r) if (i = r[s], o = n[s], r.hasOwnProperty(s) && (i != null || o != null)) switch (s) {
					case "value":
						i !== o && (k = !0), p = i;
						break;
					case "defaultValue":
						i !== o && (k = !0), m = i;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (i != null) throw Error(a(91));
						break;
					default: i !== o && $(e, t, s, i, r, o);
				}
				ui(e, p, m);
				return;
			case "option":
				for (var h in n) p = n[h], n.hasOwnProperty(h) && p != null && !r.hasOwnProperty(h) && (h === "selected" ? e.selected = !1 : $(e, t, h, null, r, p));
				for (l in r) p = r[l], m = n[l], r.hasOwnProperty(l) && p !== m && (p != null || m != null) && (l === "selected" ? (p !== m && (k = !0), e.selected = p && typeof p != "function" && typeof p != "symbol") : $(e, t, l, p, r, m));
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var g in n) p = n[g], n.hasOwnProperty(g) && p != null && !r.hasOwnProperty(g) && $(e, t, g, null, r, p);
				for (u in r) if (p = r[u], m = n[u], r.hasOwnProperty(u) && p !== m && (p != null || m != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (p != null) throw Error(a(137, t));
						break;
					default: $(e, t, u, p, r, m);
				}
				return;
			default: if (gi(t)) {
				for (var _ in n) p = n[_], n.hasOwnProperty(_) && p !== void 0 && !r.hasOwnProperty(_) && c6(e, t, _, void 0, r, p);
				for (d in r) p = r[d], m = n[d], !r.hasOwnProperty(d) || p === m || p === void 0 && m === void 0 || c6(e, t, d, p, r, m);
				return;
			}
		}
		for (var v in n) p = n[v], n.hasOwnProperty(v) && p != null && !r.hasOwnProperty(v) && $(e, t, v, null, r, p);
		for (f in r) p = r[f], m = n[f], !r.hasOwnProperty(f) || p === m || p == null && m == null || $(e, t, f, p, r, m);
	}
	function f6(e) {
		switch (e) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	var p6 = null, m6 = null;
	function h6(e) {
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	function g6(e) {
		switch (e) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function _6(e, t) {
		if (e === 0) switch (t) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return e === 1 && t === "foreignObject" ? 0 : e;
	}
	function v6(e, t, n, r) {
		return n = h6(n).createElement(e), n[O] = r, n[rr] = t, l6(n, e, t), gr(n), n;
	}
	function y6(e, t) {
		return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
	}
	var b6 = null, x6 = typeof setTimeout == "function" ? setTimeout : void 0, S6 = typeof clearTimeout == "function" ? clearTimeout : void 0, C6 = typeof Promise == "function" ? Promise : void 0, w6 = typeof requestAnimationFrame == "function" ? requestAnimationFrame : x6, T6 = typeof queueMicrotask == "function" ? queueMicrotask : C6 === void 0 ? x6 : function(e) {
		return C6.resolve(null).then(e).catch(E6);
	};
	function E6(e) {
		setTimeout(function() {
			throw e;
		});
	}
	function eb(e) {
		return e === "head";
	}
	function tb(e, t) {
		var n = t, r = 0;
		do {
			var i = n.nextSibling;
			if (e.removeChild(n), i && i.nodeType === 8) {
				if ((n = i.data) === "/$" || n === "/&") {
					if (r === 0) {
						e.removeChild(i), t7(t);
						return;
					}
					r--;
				} else if (n === "$" || n === "$?" || n === "$~" || n === "$!" || n === "&") r++;
				else if (n === "html") _8(e.ownerDocument.documentElement);
				else if (n === "head") {
					n = e.ownerDocument.head, _8(n);
					for (var a = n.firstChild; a;) {
						var o = a.nextSibling, s = a.nodeName;
						a[lr] || s === "SCRIPT" || s === "STYLE" || s === "LINK" && a.rel.toLowerCase() === "stylesheet" || n.removeChild(a), a = o;
					}
				} else n === "body" && _8(e.ownerDocument.body);
			}
			n = i;
		} while (n);
		t7(t);
	}
	function nb(e, t) {
		var n = e;
		e = 0;
		do {
			var r = n.nextSibling;
			if (n.nodeType === 1 ? t ? (n._stashedDisplay = n.style.display, n.style.display = "none") : (n.style.display = n._stashedDisplay || "", n.getAttribute("style") === "" && n.removeAttribute("style")) : n.nodeType === 3 && (t ? (n._stashedText = n.nodeValue, n.nodeValue = "") : n.nodeValue = n._stashedText || ""), r && r.nodeType === 8) {
				if ((n = r.data) === "/$") {
					if (e === 0) break;
					e--;
				} else n !== "$" && n !== "$?" && n !== "$~" && n !== "$!" || e++;
			}
			n = r;
		} while (n);
	}
	function rb(e, t, n) {
		if (t = CSS.escape(t) === t ? t : "r-" + btoa(t).replace(/=/g, ""), e.style.viewTransitionName = t, n != null && (e.style.viewTransitionClass = n), (n = getComputedStyle(e)).display === "inline") {
			if ((t = e.getClientRects()).length === 1) var r = 1;
			else for (var i = r = 0; i < t.length; i++) {
				var a = t[i];
				0 < a.width && 0 < a.height && r++;
			}
			r === 1 && (e = e.style, e.display = t.length === 1 ? "inline-block" : "block", e.marginTop = "-" + n.paddingTop, e.marginBottom = "-" + n.paddingBottom);
		}
	}
	function ib(e, t) {
		e = e.style, t = t.style;
		var n = t == null ? null : t.hasOwnProperty("viewTransitionName") ? t.viewTransitionName : t.hasOwnProperty("view-transition-name") ? t["view-transition-name"] : null;
		e.viewTransitionName = n == null || typeof n == "boolean" ? "" : ("" + n).trim(), n = t == null ? null : t.hasOwnProperty("viewTransitionClass") ? t.viewTransitionClass : t.hasOwnProperty("view-transition-class") ? t["view-transition-class"] : null, e.viewTransitionClass = n == null || typeof n == "boolean" ? "" : ("" + n).trim(), e.display === "inline-block" && (t == null ? e.display = e.margin = "" : (n = t.display, e.display = n == null || typeof n == "boolean" ? "" : n, (n = t.margin) == null ? (n = t.hasOwnProperty("marginTop") ? t.marginTop : t["margin-top"], e.marginTop = n == null || typeof n == "boolean" ? "" : n, t = t.hasOwnProperty("marginBottom") ? t.marginBottom : t["margin-bottom"], e.marginBottom = t == null || typeof t == "boolean" ? "" : t) : e.margin = n));
	}
	function ab(e, t, n) {
		return n = n.ownerDocument.defaultView, {
			rect: e,
			abs: t.position === "absolute" || t.position === "fixed",
			clip: t.clipPath !== "none" || t.overflow !== "visible" || t.filter !== "none" || t.mask !== "none" || t.mask !== "none" || t.borderRadius !== "0px",
			view: 0 <= e.bottom && 0 <= e.right && e.top <= n.innerHeight && e.left <= n.innerWidth
		};
	}
	function ob(e) {
		return ab(e.getBoundingClientRect(), getComputedStyle(e), e);
	}
	function sb(e) {
		var t = e.getBoundingClientRect();
		t = new DOMRect(t.x + 2e4, t.y + 2e4, t.width, t.height);
		var n = getComputedStyle(e);
		return ab(t, n, e);
	}
	function cb(e) {
		return e.documentElement.clientHeight;
	}
	function lb(e) {
		this.addEventListener("load", e), this.addEventListener("error", e);
	}
	function ub(e, t) {
		this._scope = document.documentElement, this._selector = "::view-transition-" + e + "(" + t + ")";
	}
	function db(e) {
		return {
			name: e,
			group: new ub("group", e),
			imagePair: new ub("image-pair", e),
			old: new ub("old", e),
			new: new ub("new", e)
		};
	}
	function fb(e) {
		this._fragmentFiber = e, this._observers = this._eventListeners = null;
	}
	function pb(e, t, n, r) {
		return _(e).addEventListener(t, n, r), !1;
	}
	function mb(e, t, n, r) {
		return _(e).removeEventListener(t, n, r), !1;
	}
	function hb(e) {
		return e != null && typeof e != "boolean" && (!0 === e.once || e.signal instanceof AbortSignal) ? {
			capture: e.capture,
			passive: e.passive
		} : e;
	}
	function gb(e) {
		return e == null ? "c=0" : typeof e == "boolean" ? "c=" + (e ? "1" : "0") : "c=" + (e.capture ? "1" : "0");
	}
	function _b(e, t, n, r) {
		if (e.length === 0) return -1;
		r = gb(r);
		for (var i = 0; i < e.length; i++) {
			var a = e[i];
			if (a.type === t && a.listener === n && gb(a.optionsOrUseCapture) === r) return i;
		}
		return -1;
	}
	function vb(e, t) {
		return e.tag !== 6 && (e = _(e), function(e, t) {
			function n() {
				r = !0;
			}
			if (e.ownerDocument.activeElement === e) return !0;
			var r = !1;
			try {
				e.ownerDocument.addEventListener("focus", n, !0), (e.focus || HTMLElement.prototype.focus).call(e, t);
			} finally {
				e.ownerDocument.removeEventListener("focus", n, !0);
			}
			return r;
		}(e, t));
	}
	function yb(e, t) {
		return t.push(e), !1;
	}
	function bb(e, t) {
		return e.tag === 6 ? !1 : (e = _(e)) === t || e.contains(t) ? (t.blur(), !0) : !1;
	}
	function xb(e, t) {
		return e.tag === 6 || (e = _(e), t.observe(e)), !1;
	}
	ub.prototype.animate = function(e, t) {
		return t = typeof t == "number" ? { duration: t } : x({}, t), t.pseudoElement = this._selector, this._scope.animate(e, t);
	}, ub.prototype.getAnimations = function() {
		for (var e = this._scope, t = this._selector, n = e.getAnimations({ subtree: !0 }), r = [], i = 0; i < n.length; i++) {
			var a = n[i].effect;
			a !== null && a.target === e && a.pseudoElement === t && r.push(n[i]);
		}
		return r;
	}, ub.prototype.getComputedStyle = function() {
		return getComputedStyle(this._scope, this._selector);
	}, fb.prototype.addEventListener = function(e, t, n) {
		var r = null, i = null;
		if (!(n != null && typeof n != "boolean" && (r = n.signal || null) !== null && r.aborted)) {
			this._eventListeners === null && (this._eventListeners = []);
			var a = this._eventListeners;
			if (_b(a, e, t, n) === -1) {
				var o = this, s = t;
				n != null && typeof n != "boolean" && !0 === n.once && (s = function(r) {
					o.removeEventListener(e, t, n), typeof t == "function" ? t.call(this, r) : t.handleEvent(r);
				}), r !== null && (i = o.removeEventListener.bind(o, e, t, n), r.addEventListener("abort", i, { once: !0 }), i = r.removeEventListener.bind(r, "abort", i)), r = hb(n), a.push({
					type: e,
					listener: t,
					optionsOrUseCapture: n,
					attachedListener: s,
					cleanup: i
				}), f(this._fragmentFiber.child, !1, pb, e, s, r);
			}
			this._eventListeners = a;
		}
	}, fb.prototype.removeEventListener = function(e, t, n) {
		var r = this._eventListeners;
		if (r !== null && (t = _b(r, e, t, n)) !== -1) {
			var i = r[t];
			n = i.attachedListener;
			var a = i.cleanup;
			i = hb(i.optionsOrUseCapture), f(this._fragmentFiber.child, !1, mb, e, n, i), r.splice(t, 1), a !== null && a();
		}
	}, fb.prototype.dispatchEvent = function(e) {
		var t = p(this._fragmentFiber);
		if (t === null) return !0;
		t = _(t);
		var n = this._eventListeners;
		if (n !== null && 0 < n.length || !e.bubbles) {
			var r = t.nodeType === 9 ? t.createComment("") : document.createTextNode("");
			if (n) for (var i = 0; i < n.length; i++) {
				var a = n[i];
				r.addEventListener(a.type, a.attachedListener, hb(a.optionsOrUseCapture));
			}
			if (t.appendChild(r), e = r.dispatchEvent(e), n) for (i = 0; i < n.length; i++) a = n[i], r.removeEventListener(a.type, a.attachedListener, hb(a.optionsOrUseCapture));
			return t.removeChild(r), e;
		}
		return t.dispatchEvent(e);
	}, fb.prototype.focus = function(e) {
		f(this._fragmentFiber.child, !0, vb, e, void 0, void 0);
	}, fb.prototype.focusLast = function(e) {
		var t = [];
		f(this._fragmentFiber.child, !0, yb, t, void 0, void 0);
		for (var n = t.length - 1; 0 <= n && !vb(t[n], e); n--);
	}, fb.prototype.blur = function() {
		var e = p(this._fragmentFiber);
		e !== null && (e = _(e), (e = h6(e).activeElement) !== null && f(this._fragmentFiber.child, !1, bb, e, void 0, void 0));
	}, fb.prototype.observeUsing = function(e) {
		this._observers === null && (this._observers = /* @__PURE__ */ new Set()), this._observers.add(e), f(this._fragmentFiber.child, !1, xb, e, void 0, void 0);
	}, fb.prototype.unobserveUsing = function(e) {
		var t = this._observers;
		if (t !== null && t.has(e)) {
			t.delete(e), f(this._fragmentFiber.child, !1, Sb, e, void 0, void 0);
			for (var n = t = 0; n < Cb.length; n++) {
				var r = Cb[n];
				r.fragmentInstance === this && r.observer === e ? e.unobserve(r.instance) : Cb[t++] = r;
			}
			Cb.length = t;
		}
	};
	function Sb(e, t) {
		return e.tag === 6 || (e = _(e), t.unobserve(e)), !1;
	}
	var Cb = [], wb = !1;
	function Tb(e, t) {
		if (e.tag === 6) {
			e = e.stateNode;
			var n = e.ownerDocument.createRange();
			n.selectNodeContents(e), t.push.apply(t, n.getClientRects());
		} else e = _(e), t.push.apply(t, e.getClientRects());
		return !1;
	}
	function Eb(e, t) {
		var n = e.ownerDocument.createRange();
		n.selectNodeContents(e), e = n.getBoundingClientRect(), window.scrollTo(window.scrollX + e.left, t ? window.scrollY + e.top : window.scrollY + e.bottom - window.innerHeight);
	}
	fb.prototype.getClientRects = function() {
		var e = [];
		return f(this._fragmentFiber.child, !1, Tb, e, void 0, void 0), e;
	}, fb.prototype.getRootNode = function(e) {
		var t = p(this._fragmentFiber);
		return t === null ? this : _(t).getRootNode(e);
	}, fb.prototype.compareDocumentPosition = function(e) {
		var t = p(this._fragmentFiber);
		if (t === null) return Node.DOCUMENT_POSITION_DISCONNECTED;
		var n = [];
		f(this._fragmentFiber.child, !1, yb, n, void 0, void 0);
		var r = _(t);
		if (n.length === 0) {
			if (n = r, m(this._fragmentFiber)) {
				e: {
					for (t = this._fragmentFiber.return; t !== null;) {
						if (t.tag === 4) {
							t = t.stateNode.containerInfo;
							break e;
						}
						if (t.tag === 3 || t.tag === 5 || t.tag === 27) break;
						t = t.return;
					}
					t = null;
				}
				t != null && (n = t);
			}
			t = this._fragmentFiber;
			var i = r = n.compareDocumentPosition(e);
			return n === e ? i = Node.DOCUMENT_POSITION_CONTAINS : r & Node.DOCUMENT_POSITION_CONTAINED_BY && ((n = h(t)[1]) === null ? i = Node.DOCUMENT_POSITION_PRECEDING : (e = _(n).compareDocumentPosition(e), i = e === 0 || e & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)), i |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
		}
		t = _(n[0]), i = _(n[n.length - 1]);
		var a = m(this._fragmentFiber) ? t.parentElement : r;
		if (a == null) return Node.DOCUMENT_POSITION_DISCONNECTED;
		r = a.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_CONTAINED_BY, a = a.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		var o = t.compareDocumentPosition(e), s = i.compareDocumentPosition(e), c = o & Node.DOCUMENT_POSITION_CONTAINED_BY || s & Node.DOCUMENT_POSITION_CONTAINED_BY;
		return s = r && a && o & Node.DOCUMENT_POSITION_FOLLOWING && s & Node.DOCUMENT_POSITION_PRECEDING, (t = r && t === e || a && i === e || c || s ? Node.DOCUMENT_POSITION_CONTAINED_BY : !r && t === e || !a && i === e ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : o) & Node.DOCUMENT_POSITION_DISCONNECTED || t & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || function(e, t, n, r, i) {
			var a = fr(i);
			if (e & Node.DOCUMENT_POSITION_CONTAINED_BY) {
				if (n = !!a) e: {
					for (; a !== null;) {
						if (a.tag === 7 && (a === t || a.alternate === t)) {
							n = !0;
							break e;
						}
						a = a.return;
					}
					n = !1;
				}
				return n;
			}
			if (e & Node.DOCUMENT_POSITION_CONTAINS) {
				if (a === null) return a = i.ownerDocument, i === a || i === a.documentElement || i === a.body;
				e: {
					for (a = t, t = p(t); a !== null;) {
						if (!(a.tag !== 5 && a.tag !== 3 && a.tag !== 27 || a !== t && a.alternate !== t)) {
							a = !0;
							break e;
						}
						a = a.return;
					}
					a = !1;
				}
				return a;
			}
			return e & Node.DOCUMENT_POSITION_PRECEDING ? ((t = !!a) && !(t = a === n) && ((t = ne(n, a, te)) === null ? t = !1 : (f(t, !0, b, a, n), a = v, v = null, t = a !== null)), t) : e & Node.DOCUMENT_POSITION_FOLLOWING ? ((t = !!a) && !(t = a === r) && ((t = ne(r, a, te)) === null ? t = !1 : (f(t, !0, ee, a, r), a = v, y = v = null, t = a !== null)), t) : !1;
		}(t, this._fragmentFiber, n[0], n[n.length - 1], e) ? t : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
	}, fb.prototype.scrollIntoView = function(e) {
		if (typeof e == "object") throw Error(a(566));
		var t = [];
		f(this._fragmentFiber.child, !1, yb, t, void 0, void 0);
		var n = !1 !== e;
		if (t.length === 0) {
			var r = h(this._fragmentFiber);
			if ((r = n ? r[1] || r[0] || p(this._fragmentFiber) : r[0] || r[1]) === null) return;
			if (r.tag === 6) {
				e = _(r), Eb(e, n);
				return;
			}
			if ((r = _(r)).nodeType !== 9) {
				if (r.nodeType === 11) {
					(n = "host" in r ? r.host : null) !== null && n.scrollIntoView(e);
					return;
				}
				r.scrollIntoView(e);
			}
		}
		for (r = n ? t.length - 1 : 0; r !== (n ? -1 : t.length);) {
			var i = t[r];
			i.tag === 6 ? (i = _(i), Eb(i, n)) : _(i).scrollIntoView(e), r += n ? -1 : 1;
		}
	};
	function e8(e, t) {
		return e = _(e), t8(e, t), !1;
	}
	function t8(e, t) {
		e.reactFragments ??= /* @__PURE__ */ new Set(), e.reactFragments.add(t);
	}
	function n8(e, t) {
		var n = t._eventListeners;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = n[r];
			e.addEventListener(i.type, i.attachedListener, hb(i.optionsOrUseCapture));
		}
		e.nodeType !== 3 && ((n = t._observers) !== null && n.forEach(function(n) {
			for (var r = 0, i = 0; i < Cb.length; i++) {
				var a = Cb[i];
				(a.fragmentInstance !== t || a.observer !== n || a.instance !== e) && (Cb[r++] = a);
			}
			Cb.length = r, n.observe(e);
		}), t8(e, t));
	}
	function r8(e, t) {
		var n = t._eventListeners;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = n[r];
			e.removeEventListener(i.type, i.attachedListener, hb(i.optionsOrUseCapture));
		}
		e.nodeType !== 3 && ((n = t._observers) !== null && n.forEach(function(n) {
			typeof n.rootMargin == "string" ? function(e, t, n) {
				Cb.push({
					fragmentInstance: e,
					observer: t,
					instance: n
				}), wb || (wb = !0, function(e) {
					w6(function() {
						w6(function(t) {
							return e(t);
						});
					});
				}(function() {
					wb = !1;
					var e = Cb;
					Cb = [];
					for (var t = 0; t < e.length; t++) {
						var n = e[t];
						n.observer.unobserve(n.instance);
					}
				}));
			}(t, n, e) : n.unobserve(e);
		}), e.reactFragments != null && e.reactFragments.delete(t));
	}
	function i8(e) {
		var t = e.firstChild;
		for (t && t.nodeType === 10 && (t = t.nextSibling); t;) {
			var n = t;
			switch (t = t.nextSibling, n.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					i8(n), dr(n);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if (n.rel.toLowerCase() === "stylesheet") continue;
			}
			e.removeChild(n);
		}
	}
	function a8(e, t, n, r) {
		for (; e.nodeType === 1;) {
			var i = n;
			if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
				if (!r && (e.nodeName !== "INPUT" || e.type !== "hidden")) break;
			} else if (!r) {
				if (t === "input" && e.type === "hidden") {
					var a = i.name == null ? null : "" + i.name;
					if (i.type === "hidden" && e.getAttribute("name") === a) return e;
				} else return e;
			} else if (!e[lr]) switch (t) {
				case "meta":
					if (!e.hasAttribute("itemprop")) break;
					return e;
				case "link":
					if ((a = e.getAttribute("rel")) === "stylesheet" && e.hasAttribute("data-precedence") || a !== i.rel || e.getAttribute("href") !== (i.href == null || i.href === "" ? null : i.href) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin) || e.getAttribute("title") !== (i.title == null ? null : i.title)) break;
					return e;
				case "style":
					if (e.hasAttribute("data-precedence")) break;
					return e;
				case "script":
					if (((a = e.getAttribute("src")) !== (i.src == null ? null : i.src) || e.getAttribute("type") !== (i.type == null ? null : i.type) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin)) && a && e.hasAttribute("async") && !e.hasAttribute("itemprop")) break;
					return e;
				default: return e;
			}
			if ((e = d8(e.nextSibling)) === null) break;
		}
		return null;
	}
	function o8(e, t, n) {
		if (t === "") return null;
		for (; e.nodeType !== 3;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !n || (e = d8(e.nextSibling)) === null) return null;
		return e;
	}
	function s8(e, t) {
		for (; e.nodeType !== 8;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !t || (e = d8(e.nextSibling)) === null) return null;
		return e;
	}
	function c8(e) {
		return e.data === "$?" || e.data === "$~";
	}
	function l8(e) {
		return e.data === "$!" || e.data === "$?" && e.ownerDocument.readyState !== "loading";
	}
	function u8(e, t) {
		var n = e.ownerDocument;
		if (e.data === "$~") e._reactRetry = t;
		else if (e.data !== "$?" || n.readyState !== "loading") t();
		else {
			var r = function() {
				t(), n.removeEventListener("DOMContentLoaded", r);
			};
			n.addEventListener("DOMContentLoaded", r), e._reactRetry = r;
		}
	}
	function d8(e) {
		for (; e != null; e = e.nextSibling) {
			var t = e.nodeType;
			if (t === 1 || t === 3) break;
			if (t === 8) {
				if ((t = e.data) === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F") break;
				if (t === "/$" || t === "/&") return null;
			}
		}
		return e;
	}
	var f8 = null;
	function p8(e) {
		e = e.nextSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "/$" || n === "/&") {
					if (t === 0) return d8(e.nextSibling);
					t--;
				} else n !== "$" && n !== "$!" && n !== "$?" && n !== "$~" && n !== "&" || t++;
			}
			e = e.nextSibling;
		}
		return null;
	}
	function m8(e) {
		e = e.previousSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "$" || n === "$!" || n === "$?" || n === "$~" || n === "&") {
					if (t === 0) return e;
					t--;
				} else n !== "/$" && n !== "/&" || t++;
			}
			e = e.previousSibling;
		}
		return null;
	}
	function h8(e, t, n) {
		switch (t = h6(n), e) {
			case "html":
				if (!(e = t.documentElement)) throw Error(a(452));
				return e;
			case "head":
				if (!(e = t.head)) throw Error(a(453));
				return e;
			case "body":
				if (!(e = t.body)) throw Error(a(454));
				return e;
			default: throw Error(a(451));
		}
	}
	function g8(e, t, n) {
		for (var r in n) {
			var i = n[r];
			n.hasOwnProperty(r) && i != null && $(e, t, r, null, u6, i);
		}
		n.dangerouslySetInnerHTML != null && (e.textContent = ""), e.onclick === bi && (e.onclick = null), dr(e);
	}
	function _8(e) {
		for (var t = e.attributes; t.length;) e.removeAttributeNode(t[0]);
		dr(e);
	}
	var v8 = /* @__PURE__ */ new Map(), y8 = /* @__PURE__ */ new Set();
	function b8(e) {
		if (typeof e.getRootNode == "function") {
			var t = e.getRootNode();
			if (t.nodeType === 9 || t.nodeType === 11) return t;
		}
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	var x8 = T.d;
	T.d = {
		f: function() {
			var e = x8.f(), t = T2();
			return e || t;
		},
		r: function(e) {
			var t = pr(e);
			t !== null && t.tag === 5 && t.type === "form" ? Sh(t) : x8.r(e);
		},
		D: function(e) {
			x8.D(e), C8("dns-prefetch", e, null);
		},
		C: function(e, t) {
			x8.C(e, t), C8("preconnect", e, t);
		},
		L: function(e, t, n) {
			x8.L(e, t, n);
			var r = S8;
			if (r && e && t) {
				var i = "link[rel=\"preload\"][as=\"" + oi(t) + "\"]";
				t === "image" && n && n.imageSrcSet ? (i += "[imagesrcset=\"" + oi(n.imageSrcSet) + "\"]", typeof n.imageSizes == "string" && (i += "[imagesizes=\"" + oi(n.imageSizes) + "\"]")) : i += "[href=\"" + oi(e) + "\"]";
				var a = i;
				switch (t) {
					case "style":
						a = T8(e);
						break;
					case "script": a = nx(e);
				}
				if (!(v8.has(a) || (e = x({
					rel: "preload",
					href: t === "image" && n && n.imageSrcSet ? void 0 : e,
					as: t
				}, n), v8.set(a, e), r.querySelector(i) !== null || t === "style" && r.querySelector(E8(a)) || t === "script" && r.querySelector(rx(a))))) {
					var o = r.createElement("link");
					l6(o, "link", e), t === "style" && (o[ur] = !0, o.onload = o.onerror = function() {
						_r(o);
					}), gr(o), r.head.appendChild(o);
				}
			}
		},
		m: function(e, t) {
			x8.m(e, t);
			var n = S8;
			if (n && e) {
				var r = t && typeof t.as == "string" ? t.as : "script", i = "link[rel=\"modulepreload\"][as=\"" + oi(r) + "\"][href=\"" + oi(e) + "\"]", a = i;
				switch (r) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": a = nx(e);
				}
				if (!v8.has(a) && (e = x({
					rel: "modulepreload",
					href: e
				}, t), v8.set(a, e), n.querySelector(i) === null)) {
					switch (r) {
						case "audioworklet":
						case "paintworklet":
						case "serviceworker":
						case "sharedworker":
						case "worker":
						case "script": if (n.querySelector(rx(a))) return;
					}
					r = n.createElement("link"), l6(r, "link", e), gr(r), n.head.appendChild(r);
				}
			}
		},
		X: function(e, t) {
			x8.X(e, t);
			var n = S8;
			if (n && e) {
				var r = hr(n).hoistableScripts, i = nx(e), a = r.get(i);
				a || ((a = n.querySelector(rx(i))) || (e = x({
					src: e,
					async: !0
				}, t), (t = v8.get(i)) && sx(e, t), a = n.createElement("script"), gr(a), l6(a, "link", e), n.head.appendChild(a)), a = {
					type: "script",
					instance: a,
					count: 1,
					state: null
				}, r.set(i, a));
			}
		},
		S: function(e, t, n) {
			x8.S(e, t, n);
			var r = S8;
			if (r && e) {
				var i = hr(r).hoistableStyles, a = T8(e);
				t ||= "default";
				var o = i.get(a);
				if (!o) {
					var s = {
						loading: 0,
						preload: null
					};
					if (o = r.querySelector(E8(a))) s.loading = 5;
					else {
						e = x({
							rel: "stylesheet",
							href: e,
							"data-precedence": t
						}, n), (n = v8.get(a)) && ox(e, n);
						var c = o = r.createElement("link");
						gr(c), l6(c, "link", e), c._p = new Promise(function(e, t) {
							c.onload = e, c.onerror = t;
						}), c.addEventListener("load", function() {
							s.loading |= 1;
						}), c.addEventListener("error", function() {
							s.loading |= 2;
						}), s.loading |= 4, ax(o, t, r);
					}
					o = {
						type: "stylesheet",
						instance: o,
						count: 1,
						state: s
					}, i.set(a, o);
				}
			}
		},
		M: function(e, t) {
			x8.M(e, t);
			var n = S8;
			if (n && e) {
				var r = hr(n).hoistableScripts, i = nx(e), a = r.get(i);
				a || ((a = n.querySelector(rx(i))) || (e = x({
					src: e,
					async: !0,
					type: "module"
				}, t), (t = v8.get(i)) && sx(e, t), a = n.createElement("script"), gr(a), l6(a, "link", e), n.head.appendChild(a)), a = {
					type: "script",
					instance: a,
					count: 1,
					state: null
				}, r.set(i, a));
			}
		}
	};
	var S8 = typeof document > "u" ? null : document;
	function C8(e, t, n) {
		var r = S8;
		if (r && typeof t == "string" && t) {
			var i = oi(t);
			i = "link[rel=\"" + e + "\"][href=\"" + i + "\"]", typeof n == "string" && (i += "[crossorigin=\"" + n + "\"]"), y8.has(i) || (y8.add(i), e = {
				rel: e,
				crossOrigin: n,
				href: t
			}, r.querySelector(i) === null && (t = r.createElement("link"), l6(t, "link", e), gr(t), r.head.appendChild(t)));
		}
	}
	function w8(e, t, n, r) {
		var i = (i = rt.current) ? b8(i) : null;
		if (!i) throw Error(a(446));
		switch (e) {
			case "meta":
			case "title": return null;
			case "style": return typeof n.precedence == "string" && typeof n.href == "string" ? (n = T8(n.href), t = hr(i).hoistableStyles, (r = t.get(n)) || (r = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, t.set(n, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if (n.rel === "stylesheet" && typeof n.href == "string" && typeof n.precedence == "string") {
					e = T8(n.href);
					var o = hr(i).hoistableStyles, s = o.get(e);
					if (s || (i = i.ownerDocument || i, s = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, o.set(e, s), (o = i.querySelector(E8(e))) ? o._p || (s.instance = o, s.state.loading = 5) : ((o = v8.get(e)) || (o = {
						rel: "preload",
						as: "style",
						href: n.href,
						crossOrigin: n.crossOrigin,
						integrity: n.integrity,
						media: n.media,
						hrefLang: n.hrefLang,
						referrerPolicy: n.referrerPolicy
					}, v8.set(e, o)), tx(i, e, o, s.state))), t && r === null) throw Error(a(528, ""));
					return s;
				}
				if (t && r !== null) throw Error(a(529, ""));
				return null;
			case "script": return t = n.async, typeof (n = n.src) == "string" && t && typeof t != "function" && typeof t != "symbol" ? (n = nx(n), t = hr(i).hoistableScripts, (r = t.get(n)) || (r = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, t.set(n, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(a(444, e));
		}
	}
	function T8(e) {
		return "href=\"" + oi(e) + "\"";
	}
	function E8(e) {
		return "link[rel=\"stylesheet\"][" + e + "]";
	}
	function ex(e) {
		return x({}, e, {
			"data-precedence": e.precedence,
			precedence: null
		});
	}
	function tx(e, t, n, r) {
		if (t = e.querySelector("link[rel=\"preload\"][as=\"style\"][" + t + "]")) {
			if (!0 !== t[ur]) {
				r.loading = 1;
				return;
			}
		} else t = e.createElement("link"), t[ur] = !0, t.onload = t.onerror = _r.bind(null, t), l6(t, "link", n), gr(t), e.head.appendChild(t);
		r.preload = t, t.addEventListener("load", function() {
			return r.loading |= 1;
		}), t.addEventListener("error", function() {
			return r.loading |= 2;
		});
	}
	function nx(e) {
		return "[src=\"" + oi(e) + "\"]";
	}
	function rx(e) {
		return "script[async]" + e;
	}
	function ix(e, t, n) {
		if (t.count++, t.instance === null) switch (t.type) {
			case "style":
				var r = e.querySelector("style[data-href~=\"" + oi(n.href) + "\"]");
				if (r) return t.instance = r, gr(r), r;
				var i = x({}, n, {
					"data-href": n.href,
					"data-precedence": n.precedence,
					href: null,
					precedence: null
				});
				return r = (e.ownerDocument || e).createElement("style"), gr(r), l6(r, "style", i), ax(r, n.precedence, e), t.instance = r;
			case "stylesheet":
				i = T8(n.href);
				var o = e.querySelector(E8(i));
				if (o) return t.state.loading |= 4, t.instance = o, gr(o), o;
				r = ex(n), (i = v8.get(i)) && ox(r, i), o = (e.ownerDocument || e).createElement("link"), gr(o);
				var s = o;
				return s._p = new Promise(function(e, t) {
					s.onload = e, s.onerror = t;
				}), l6(o, "link", r), t.state.loading |= 4, ax(o, n.precedence, e), t.instance = o;
			case "script": return o = nx(n.src), (i = e.querySelector(rx(o))) ? (t.instance = i, gr(i), i) : (r = n, (i = v8.get(o)) && (r = x({}, n), sx(r, i)), e = e.ownerDocument || e, i = e.createElement("script"), gr(i), l6(i, "link", r), e.head.appendChild(i), t.instance = i);
			case "void": return null;
			default: throw Error(a(443, t.type));
		}
		else t.type === "stylesheet" && !(t.state.loading & 4) && (r = t.instance, t.state.loading |= 4, ax(r, n.precedence, e));
		return t.instance;
	}
	function ax(e, t, n) {
		for (var r = n.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), i = r.length ? r[r.length - 1] : null, a = i, o = 0; o < r.length; o++) {
			var s = r[o];
			if (s.dataset.precedence === t) a = s;
			else if (a !== i) break;
		}
		a ? a.parentNode.insertBefore(e, a.nextSibling) : (t = n.nodeType === 9 ? n.head : n).insertBefore(e, t.firstChild);
	}
	function ox(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.title ??= t.title;
	}
	function sx(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.integrity ??= t.integrity;
	}
	var cx = null;
	function lx(e, t, n) {
		if (cx === null) {
			var r = /* @__PURE__ */ new Map(), i = cx = /* @__PURE__ */ new Map();
			i.set(n, r);
		} else i = cx, (r = i.get(n)) || (r = /* @__PURE__ */ new Map(), i.set(n, r));
		if (r.has(e)) return r;
		for (r.set(e, null), n = n.getElementsByTagName(e), i = 0; i < n.length; i++) {
			var a = n[i];
			if (!(a[lr] || a[O] || e === "link" && a.getAttribute("rel") === "stylesheet") && a.namespaceURI !== "http://www.w3.org/2000/svg") {
				var o = a.getAttribute(t) || "";
				o = e + o;
				var s = r.get(o);
				s ? s.push(a) : r.set(o, [a]);
			}
		}
		return r;
	}
	function ux(e, t, n) {
		(e = e.ownerDocument || e).head.insertBefore(n, t === "title" ? e.querySelector("head > title") : null);
	}
	function dx(e, t) {
		return e === "img" && t.src != null && t.src !== "" && t.onLoad == null && t.loading !== "lazy";
	}
	function fx(e) {
		return !(e.type === "stylesheet" && !(e.state.loading & 3));
	}
	function px(e) {
		return (e.width || 100) * (e.height || 100) * (typeof devicePixelRatio == "number" ? devicePixelRatio : 1) * .25;
	}
	function mx(e, t) {
		typeof t.decode == "function" && (e.imgCount++, t.complete || (e.imgBytes += px(t), e.suspenseyImages.push(t)), e = yx.bind(e), t.decode().then(e, e));
	}
	function hx(e, t, n, r) {
		if (n.type === "stylesheet" && (typeof r.media != "string" || !1 !== matchMedia(r.media).matches) && !(n.state.loading & 4)) {
			if (n.instance === null) {
				var i = T8(r.href), a = t.querySelector(E8(i));
				if (a) {
					typeof (t = a._p) == "object" && t && typeof t.then == "function" && (e.count++, e = vx.bind(e), t.then(e, e)), n.state.loading |= 4, n.instance = a, gr(a);
					return;
				}
				a = t.ownerDocument || t, r = ex(r), (i = v8.get(i)) && ox(r, i), a = a.createElement("link"), gr(a);
				var o = a;
				o._p = new Promise(function(e, t) {
					o.onload = e, o.onerror = t;
				}), l6(a, "link", r), n.instance = a;
			}
			e.stylesheets === null && (e.stylesheets = /* @__PURE__ */ new Map()), e.stylesheets.set(n, t), (t = n.state.preload) && !(n.state.loading & 3) && (e.count++, n = vx.bind(e), t.addEventListener("load", n), t.addEventListener("error", n));
		}
	}
	var gx = 0;
	function _x(e) {
		if (e.count === 0 && (e.imgCount === 0 || !e.waitingForImages)) {
			if (e.stylesheets) xx(e, e.stylesheets);
			else if (e.unsuspend) {
				var t = e.unsuspend;
				e.unsuspend = null, t();
			}
		}
	}
	function vx() {
		this.count--, _x(this);
	}
	function yx() {
		this.imgCount--, _x(this);
	}
	var bx = null;
	function xx(e, t) {
		e.stylesheets = null, e.unsuspend !== null && (e.count++, bx = /* @__PURE__ */ new Map(), t.forEach(Sx, e), bx = null, vx.call(e));
	}
	function Sx(e, t) {
		if (!(t.state.loading & 4)) {
			var n = bx.get(e);
			if (n) var r = n.get(null);
			else {
				n = /* @__PURE__ */ new Map(), bx.set(e, n);
				for (var i = e.querySelectorAll("link[data-precedence],style[data-precedence]"), a = 0; a < i.length; a++) {
					var o = i[a];
					(o.nodeName === "LINK" || o.getAttribute("media") !== "not all") && (n.set(o.dataset.precedence, o), r = o);
				}
				r && n.set(null, r);
			}
			i = t.instance, o = i.getAttribute("data-precedence"), (a = n.get(o) || r) === r && n.set(null, i), n.set(o, i), this.count++, r = vx.bind(this), i.addEventListener("load", r), i.addEventListener("error", r), a ? a.parentNode.insertBefore(i, a.nextSibling) : (e = e.nodeType === 9 ? e.head : e).insertBefore(i, e.firstChild), t.state.loading |= 4;
		}
	}
	var Cx = {
		$$typeof: ue,
		Provider: null,
		Consumer: null,
		_currentValue: we,
		_currentValue2: we,
		_threadCount: 0
	};
	function wx(e, t, n, r, i, a, o, s, c) {
		this.tag = 1, this.containerInfo = e, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = bn(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = bn(0), this.hiddenUpdates = bn(null), this.identifierPrefix = r, this.onUncaughtError = i, this.onCaughtError = a, this.onRecoverableError = o, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = c, this.transitionTypes = null, this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function Tx(e, t, n, r, i, a) {
		i = function(e) {
			return e ? e = rl : rl;
		}(i), r.context === null ? r.context = i : r.pendingContext = i, r = pf(t), r.payload = { element: n }, (a = a === void 0 ? null : a) !== null && (r.callback = a), (n = mf(e, r, t)) !== null && (b2(n, e, t), hf(n, e, t));
	}
	function Ex(e, t) {
		if ((e = e.memoizedState) !== null && e.dehydrated !== null) {
			var n = e.retryLane;
			e.retryLane = n !== 0 && n < t ? n : t;
		}
	}
	function e5(e, t) {
		Ex(e, t), (e = e.alternate) && Ex(e, t);
	}
	function t5(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = el(e, 67108864);
			t !== null && b2(t, e, 67108864), e5(e, 67108864);
		}
	}
	function n5(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = _2();
			t = Tn(t);
			var n = el(e, t);
			n !== null && b2(n, e, t), e5(e, t);
		}
	}
	var r5 = !0;
	function i5(e, t, n, r) {
		var i = w.T;
		w.T = null;
		var a = T.p;
		try {
			T.p = 2, o5(e, t, n, r);
		} finally {
			T.p = a, w.T = i;
		}
	}
	function a5(e, t, n, r) {
		var i = w.T;
		w.T = null;
		var a = T.p;
		try {
			T.p = 8, o5(e, t, n, r);
		} finally {
			T.p = a, w.T = i;
		}
	}
	function o5(e, t, n, r) {
		if (r5) {
			var i = s5(r);
			if (i === null) E3(e, t, r, c5, n), y5(e, r);
			else if (function(e, t, n, r, i) {
				switch (t) {
					case "focusin": return f5 = b5(f5, e, t, n, r, i), !0;
					case "dragenter": return p5 = b5(p5, e, t, n, r, i), !0;
					case "mouseover": return m5 = b5(m5, e, t, n, r, i), !0;
					case "pointerover":
						var a = i.pointerId;
						return h5.set(a, b5(h5.get(a) || null, e, t, n, r, i)), !0;
					case "gotpointercapture": return a = i.pointerId, g5.set(a, b5(g5.get(a) || null, e, t, n, r, i)), !0;
				}
				return !1;
			}(i, e, t, n, r)) r.stopPropagation();
			else if (y5(e, r), t & 4 && -1 < v5.indexOf(e)) {
				for (; i !== null;) {
					var a = pr(i);
					if (a !== null) switch (a.tag) {
						case 3:
							if ((a = a.stateNode).current.memoizedState.isDehydrated) {
								var o = mn(a.pendingLanes);
								if (o !== 0) {
									var s = a;
									for (s.pendingLanes |= 2, s.entangledLanes |= 2; o;) {
										var c = 1 << 31 - cn(o);
										s.entanglements[1] |= c, o &= ~c;
									}
									c3(a), !(W & 6) && (r2 = xt() + 500, l3(0, !1));
								}
							}
							break;
						case 31:
						case 13: (s = el(a, 2)) !== null && b2(s, a, 2), T2(), e5(a, 2);
					}
					if ((a = s5(r)) === null && E3(e, t, r, c5, n), a === i) break;
					i = a;
				}
				i !== null && r.stopPropagation();
			} else E3(e, t, r, null, n);
		}
	}
	function s5(e) {
		return e = Si(e), l5(e);
	}
	var c5 = null;
	function l5(e) {
		if (c5 = null, (e = fr(e)) !== null) {
			var t = s(e);
			if (t === null) e = null;
			else {
				var n = t.tag;
				if (n === 13) {
					if ((e = c(t)) !== null) return e;
					e = null;
				} else if (n === 31) {
					if ((e = l(t)) !== null) return e;
					e = null;
				} else if (n === 3) {
					if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
					e = null;
				} else t !== e && (e = null);
			}
		}
		return c5 = e, null;
	}
	function u5(e) {
		switch (e) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "fullscreenerror":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "resize":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (St()) {
				case Ct: return 2;
				case wt: return 8;
				case Tt:
				case Et: return 32;
				case en: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var d5 = !1, f5 = null, p5 = null, m5 = null, h5 = /* @__PURE__ */ new Map(), g5 = /* @__PURE__ */ new Map(), _5 = [], v5 = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function y5(e, t) {
		switch (e) {
			case "focusin":
			case "focusout":
				f5 = null;
				break;
			case "dragenter":
			case "dragleave":
				p5 = null;
				break;
			case "mouseover":
			case "mouseout":
				m5 = null;
				break;
			case "pointerover":
			case "pointerout":
				h5.delete(t.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": g5.delete(t.pointerId);
		}
	}
	function b5(e, t, n, r, i, a) {
		return e === null || e.nativeEvent !== a ? (e = {
			blockedOn: t,
			domEventName: n,
			eventSystemFlags: r,
			nativeEvent: a,
			targetContainers: [i]
		}, t !== null && (t = pr(t)) !== null && t5(t)) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i)), e;
	}
	function x5(e) {
		var t = fr(e.target);
		if (t !== null) {
			var n = s(t);
			if (n !== null) {
				if ((t = n.tag) === 13) {
					if ((t = c(n)) !== null) {
						e.blockedOn = t, tr(e.priority, function() {
							n5(n);
						});
						return;
					}
				} else if (t === 31) {
					if ((t = l(n)) !== null) {
						e.blockedOn = t, tr(e.priority, function() {
							n5(n);
						});
						return;
					}
				} else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
					e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
					return;
				}
			}
		}
		e.blockedOn = null;
	}
	function S5(e) {
		if (e.blockedOn !== null) return !1;
		for (var t = e.targetContainers; 0 < t.length;) {
			var n = s5(e.nativeEvent);
			if (n === null) {
				n = e.nativeEvent;
				var r = new n.constructor(n.type, n);
				xi = r, n.target.dispatchEvent(r), xi = null;
			} else return (t = pr(n)) !== null && t5(t), e.blockedOn = n, !1;
			t.shift();
		}
		return !0;
	}
	function C5(e, t, n) {
		S5(e) && n.delete(t);
	}
	function w5() {
		d5 = !1, f5 !== null && S5(f5) && (f5 = null), p5 !== null && S5(p5) && (p5 = null), m5 !== null && S5(m5) && (m5 = null), h5.forEach(C5), g5.forEach(C5);
	}
	function T5(e, n) {
		e.blockedOn === n && (e.blockedOn = null, d5 || (d5 = !0, t.unstable_scheduleCallback(t.unstable_NormalPriority, w5)));
	}
	var E5 = null;
	function e7(e) {
		E5 !== e && (E5 = e, t.unstable_scheduleCallback(t.unstable_NormalPriority, function() {
			E5 === e && (E5 = null);
			for (var t = 0; t < e.length; t += 3) {
				var n = e[t], r = e[t + 1], i = e[t + 2];
				if (typeof r != "function") {
					if (l5(r || n) === null) continue;
					break;
				}
				var a = pr(n);
				a !== null && (e.splice(t, 3), t -= 3, bh(a, {
					pending: !0,
					data: i,
					method: n.method,
					action: r
				}, r, i));
			}
		}));
	}
	function t7(e) {
		function t(t) {
			return T5(t, e);
		}
		f5 !== null && T5(f5, e), p5 !== null && T5(p5, e), m5 !== null && T5(m5, e), h5.forEach(t), g5.forEach(t);
		for (var n = 0; n < _5.length; n++) {
			var r = _5[n];
			r.blockedOn === e && (r.blockedOn = null);
		}
		for (; 0 < _5.length && (n = _5[0]).blockedOn === null;) x5(n), n.blockedOn === null && _5.shift();
		if ((n = (e.ownerDocument || e).$$reactFormReplay) != null) for (r = 0; r < n.length; r += 3) {
			var i = n[r], a = n[r + 1], o = i[rr] || null;
			if (typeof a == "function") o || e7(n);
			else if (o) {
				var s = null;
				if (a && a.hasAttribute("formAction")) {
					if (i = a, o = a[rr] || null) s = o.formAction;
					else if (l5(i) !== null) continue;
				} else s = o.action;
				typeof s == "function" ? n[r + 1] = s : (n.splice(r, 3), r -= 3), e7(n);
			}
		}
	}
	function n7() {
		function e(e) {
			e.canIntercept && e.info === "react-transition" && e.intercept({
				handler: function() {
					return new Promise(function(e) {
						return i = e;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function t() {
			i !== null && (i(), i = null), r || setTimeout(n, 20);
		}
		function n() {
			if (!r && !navigation.transition) {
				var e = navigation.currentEntry;
				e && e.url != null && navigation.navigate(e.url, {
					state: e.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if (typeof navigation == "object") {
			var r = !1, i = null;
			return navigation.addEventListener("navigate", e), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(n, 100), function() {
				r = !0, navigation.removeEventListener("navigate", e), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), i !== null && (i(), i = null);
			};
		}
	}
	function r7(e) {
		this._internalRoot = e;
	}
	function i7(e) {
		this._internalRoot = e;
	}
	i7.prototype.render = r7.prototype.render = function(e) {
		var t = this._internalRoot;
		if (t === null) throw Error(a(409));
		Tx(t.current, _2(), e, t, null, null);
	}, i7.prototype.unmount = r7.prototype.unmount = function() {
		var e = this._internalRoot;
		if (e !== null) {
			this._internalRoot = null;
			var t = e.containerInfo;
			Tx(e.current, 2, null, e, null, null), T2(), t[ir] = null;
		}
	}, i7.prototype.unstable_scheduleHydration = function(e) {
		if (e) {
			var t = er();
			e = {
				blockedOn: null,
				target: e,
				priority: t
			};
			for (var n = 0; n < _5.length && t !== 0 && t < _5[n].priority; n++);
			_5.splice(n, 0, e), n === 0 && x5(e);
		}
	};
	var a7 = n.version;
	if (a7 !== "19.3.1") throw Error(a(527, a7, "19.3.1"));
	T.findDOMNode = function(e) {
		var t = e._reactInternals;
		if (t === void 0) throw typeof e.render == "function" ? Error(a(188)) : (e = Object.keys(e).join(","), Error(a(268, e)));
		return e = function(e) {
			var t = e.alternate;
			if (!t) {
				if ((t = s(e)) === null) throw Error(a(188));
				return t === e ? e : null;
			}
			for (var n = e, r = t;;) {
				var i = n.return;
				if (i === null) break;
				var o = i.alternate;
				if (o === null) {
					if ((r = i.return) !== null) {
						n = r;
						continue;
					}
					break;
				}
				if (i.child === o.child) {
					for (o = i.child; o;) {
						if (o === n) return u(i), e;
						if (o === r) return u(i), t;
						o = o.sibling;
					}
					throw Error(a(188));
				}
				if (n.return !== r.return) n = i, r = o;
				else {
					for (var c = !1, l = i.child; l;) {
						if (l === n) {
							c = !0, n = i, r = o;
							break;
						}
						if (l === r) {
							c = !0, r = i, n = o;
							break;
						}
						l = l.sibling;
					}
					if (!c) {
						for (l = o.child; l;) {
							if (l === n) {
								c = !0, n = o, r = i;
								break;
							}
							if (l === r) {
								c = !0, r = o, n = i;
								break;
							}
							l = l.sibling;
						}
						if (!c) throw Error(a(189));
					}
				}
				if (n.alternate !== r) throw Error(a(190));
			}
			if (n.tag !== 3) throw Error(a(188));
			return n.stateNode.current === n ? e : t;
		}(t), e = e === null ? null : d(e), e = e === null ? null : e.stateNode;
	};
	var o7 = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: w,
		reconcilerVersion: "19.3.1"
	};
	if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
		var s7 = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!s7.isDisabled && s7.supportsFiber) try {
			rn = s7.inject(o7), on = s7;
		} catch {}
	}
	e.createRoot = function(e, t) {
		if (!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11) throw Error(a(299));
		var n = !1, r = "", i = gg, o = _g, s = vg;
		return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onUncaughtError !== void 0 && (i = t.onUncaughtError), t.onCaughtError !== void 0 && (o = t.onCaughtError), t.onRecoverableError !== void 0 && (s = t.onRecoverableError)), t = function(e, t, n, r, i, a, o, s, c, l, u, d) {
			return e = new wx(e, t, n, o, c, l, u, d, s), t = 1, !0 === a && (t |= 24), a = al(3, null, null, t), e.current = a, a.stateNode = e, t = rd(), t.refCount++, e.pooledCache = t, t.refCount++, a.memoizedState = {
				element: r,
				isDehydrated: n,
				cache: t
			}, df(a), e;
		}(e, 1, !1, null, null, n, r, null, i, o, s, n7), e[ir] = t.current, w3(e), new r7(t);
	};
})), 
// src/editor/libraries.js
t = (/* @__PURE__ */ e(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = s();
})))(), { LiteGraph: l, LGraphCanvas: u, ShaderGraph: d, ShaderGraphCanvas: f, LGraphTexture: p, LGraphCubemap: m, LGraphMaterial: h, EZShaderLib: g, hljs: _ } = window;
Object.assign(l, {
	NODE_TITLE_HEIGHT: 16,
	NODE_TITLE_TEXT_Y: 13,
	NODE_SLOT_HEIGHT: 15,
	NODE_TITLE_COLOR: "#222",
	NODE_SELECTED_TITLE_COLOR: "#000",
	NODE_DEFAULT_COLOR: "#6E6E6E",
	NODE_DEFAULT_BGCOLOR: "#444",
	NODE_DEFAULT_BOXCOLOR: "#AEF",
	LINK_COLOR: "#CAA"
});
// src/editor/palette.js
function v() {
	return l.getNodeTypesCategories().filter(Boolean).sort().map((e) => ({
		name: e,
		nodes: l.getNodeTypesInCategory(e).filter(({ skip_list: t }) => e !== "materials" || !t).map(({ title: t, desc: n }) => ({
			id: `${e}/${t}`,
			title: t,
			desc: n || ""
		})).sort((e, t) => e.title < t.title ? -1 : +(e.title > t.title))
	}));
}
// src/editor/properties.js
function y(e, t, { min: n, max: r, choices: i, color: a, graph: o, callback: s, reload: c } = {}) {
	let l = e[t];
	return {
		name: t,
		type: o ? "graph" : i ? "choice" : a ? "color" : typeof l,
		value: l,
		min: n,
		max: r,
		choices: i,
		callback: s,
		reload: !!c
	};
}
function b(e) {
	let t = [];
	for (let n in e.properties) {
		let r = e.options?.[n] || {};
		!r.hidden && Object.hasOwn(e.properties, n) && t.push(y(e.properties, n, {
			min: r.min,
			max: r.max,
			choices: r.multichoice,
			color: n === "color" || r.is_color,
			graph: r.is_graph,
			callback: r.callback,
			reload: r.reloadonchange
		}));
	}
	return t;
}
// src/editor/catalog.js
var ee = {
	use: "",
	inputs: [],
	outputs: [],
	properties: {}
}, te = (e) => l.registered_node_types[e]?.help || ee;
function ne() {
	return ["core/Output", ...v().flatMap(({ nodes: e }) => e.map(({ id: e }) => e)).filter((e) => e !== "tools/Reroute")];
}
var x = (e, t) => te(e.type).inputs[t]?.[0] ?? e.inputs[t].name, re = (e, t) => te(e.type).outputs[t]?.[0] ?? e.outputs[t].name;
function ie(e, t, n) {
	let r = n.trim().toLowerCase(), i = (e || []).map((e, n) => [t(n), e.name]);
	for (let e of [(e) => e === n, (e) => e.toLowerCase() === r]) for (let t of [0, 1]) {
		let n = i.findIndex((n) => e(n[t]));
		if (n !== -1) return n;
	}
	return -1;
}
var ae = (e, t) => ie(e.inputs, (t) => x(e, t), t), oe = (e, t) => ie(e.outputs, (t) => re(e, t), t), se = (e) => e.name !== "Texture" && e.name !== "Cubemap";
function ce(e, t) {
	return t.use_t && !Object.keys(e.T_in_types || {}).length ? "any" : Object.keys(t.use_t ? e.T_in_types : t.types || {}).join(" or ") || t.type || "any";
}
var le = (e) => b(e).filter(({ type: e }) => e !== "function");
function ue(e) {
	let t = l.createNode(e), n = te(e), r = le(t);
	return {
		type: e,
		what: l.registered_node_types[e].desc,
		use: n.use,
		inputs: (t.inputs || []).map((e, r) => ({
			name: x(t, r),
			takes: ce(t, e),
			...((e) => n.inputs[e]?.[2] && { required: !0 })(r),
			about: n.inputs[r]?.[1] || ""
		})),
		outputs: (t.outputs || []).map((e, r) => ({
			output: e,
			name: re(t, r),
			gives: ce(t, e),
			about: n.outputs[r]?.[1] || ""
		})).filter(({ output: e }) => se(e)).map(({ output: e, ...t }) => t),
		properties: r.map(({ name: e, value: t, min: r, max: i, choices: a }) => ({
			name: e,
			default: t,
			min: r,
			max: i,
			choices: a,
			about: n.properties[e] || ""
		}))
	};
}
// src/agent/names.js
var S = class extends Error {}, de = (e) => /^#?\d+$/.test(e), fe = (e) => e.title && e.title !== l.registered_node_types[e.type]?.title ? e.title.trim() : "", pe = (e) => e.findNodesByType("core/Output")[0];
function C(e) {
	if (e === pe(e.graph)) return "Output";
	let t = fe(e);
	return t && t !== "Output" && !de(t) && e.graph._nodes.every((n) => n === e || fe(n) !== t) ? t : `#${e.id}`;
}
function me(e, t) {
	if (typeof t != "string" && typeof t != "number") throw new S("The name of a node is missing");
	if ((t = String(t).trim()) === "Output" && pe(e)) return pe(e);
	if (de(t)) return e.getNodeById(Number(t.replace("#", ""))) || null;
	let n = e._nodes.filter((e) => fe(e) === t);
	if (n.length > 1) throw new S(`There are ${n.length} nodes called "${t}". Use their numbers: ${n.map(({ id: e }) => `#${e}`).join(", ")}`);
	return n[0] || null;
}
function he(e, t) {
	let n = me(e, t);
	if (!n) throw new S(`There is no node "${t}". The nodes are: ${e._nodes.map(C).join(", ")}`);
	return n;
}
function ge(e, t) {
	if (typeof t != "string" || !t.trim()) throw new S("Each new node needs a name, like \"Moss mask\"");
	if (de(t.trim())) throw new S(`"${t}" can't be the name of a node, it is a number`);
	if (t.trim() === "Output" || e._nodes.some((e) => fe(e) === t.trim())) throw new S(`There is already a node called "${t}"`);
}
var _e = (e) => e.map((e) => `"${e}"`).join(", ") || "none", ve = (e, t) => `${C(e)}.${re(e, t)}`;
function ye(e, t) {
	if (typeof t != "string") throw new S(`"${t}" is not a slot. Write the node and the slot, like "Moss mask.result"`);
	let n = me(e, t);
	if (n) return [n, ""];
	for (let n = t.lastIndexOf("."); n > 0; n = t.lastIndexOf(".", n - 1)) {
		let r = me(e, t.slice(0, n));
		if (r) return [r, t.slice(n + 1)];
	}
	return [he(e, t.includes(".") ? t.slice(0, t.lastIndexOf(".")) : t), ""];
}
function be(e, t) {
	let [n, r] = ye(e, t), i = n.outputs || [], a = r ? oe(n, r) : i.findIndex(se);
	if (a === -1 || !se(i[a])) {
		let e = i.map((e, t) => se(e) && re(n, t)).filter(Boolean);
		throw new S(`"${C(n)}" (${n.type}) has no output "${r}". Its outputs are: ${_e(e)}`);
	}
	return {
		node: n,
		slot: a
	};
}
function xe(e, t) {
	let n = typeof t == "string" ? ae(e, t) : -1;
	if (n === -1) throw new S(`"${C(e)}" (${e.type}) has no input "${t}". Its inputs are: ${_e((e.inputs || []).map((t, n) => x(e, n)))}`);
	return n;
}
function Se(e, t) {
	let [n, r] = ye(e, t);
	if (!r) throw new S(`"${t}" does not say which input. The ones of ${n.type} are: ${_e((n.inputs || []).map((e, t) => x(n, t)))}`);
	return {
		node: n,
		slot: xe(n, r)
	};
}
// src/editor/assets.js
var Ce = {
	texture: "assets/textures/texture/",
	cubemap: "assets/textures/cubemap/",
	graph: "graphs/"
};
async function w(e) {
	let t = await fetch(`${Ce[e]}list.txt`);
	if (!t.ok) throw Error(`${Ce[e]}list.txt: ${t.status}`);
	return (await t.text()).split(/\r?\n/);
}
async function T(e) {
	if (!(await w("graph")).includes(e)) throw Error(`${e} is not one of the examples`);
	return we(`${e.toLowerCase()}.json`);
}
async function we(e) {
	let t = await fetch(Ce.graph + e);
	if (!t.ok) throw Error(`${t.status}: ${e}`);
	return t.json();
}
var Te = { 0: () => {} }, Ee = [
	"last_node_id",
	"last_link_id",
	"nodes",
	"links",
	"groups",
	"config",
	"extra",
	"version",
	"material",
	"materials",
	"mesh",
	"camera",
	"show_grid",
	"show_skybox",
	"node_flags",
	"scene_properties"
];
function et(e) {
	return !!e && typeof e == "object" && !Array.isArray(e);
}
function E(e) {
	if (!et(e) || !Array.isArray(e.nodes)) throw Error("It is not a graph");
	let t = e.format ?? 0;
	if (!Number.isInteger(t) || t < 0) throw Error("The version of the graph is not valid");
	if (t > 1) throw Error("This graph was made with a newer version of the editor");
	let n = /* @__PURE__ */ new Set(), r = (e) => {
		if (!et(e) || !Array.isArray(e.nodes) || !e.nodes.every(et)) throw Error("It is not a graph");
		for (let n = t; n < 1; ++n) Te[n](e);
		for (let { type: t } of e.nodes) Object.hasOwn(l.registered_node_types, t) || n.add(String(t));
		for (let t of Object.values(e.materials || {})) r(t?.graph);
	};
	r(e);
	let i = Array.isArray(e.missing_nodes) ? e.missing_nodes : [], a = t === 0 ? [] : [...n].filter((e) => !i.includes(e));
	if (a.length) throw Error(`This editor does not have some of its nodes: ${a.slice(0, 10).join(", ")}`);
	return Object.fromEntries(Ee.filter((t) => Object.hasOwn(e, t)).map((t) => [t, e[t]]));
}
function D(e, t) {
	let n = { ...e };
	for (let e in n) et(t) && typeof t[e] == typeof n[e] && (n[e] = t[e]);
	return n;
}
// src/agent/look.js
var tt = 6, nt = (e) => Math.round(e * 1e3) / 1e3, rt = (e) => e <= .04045 ? e / 12.92 : ((e + .055) / 1.055) ** 2.4, it = (e) => e.reduce((e, t) => e + t, 0) / e.length;
function at({ width: e, height: t, data: n }, r) {
	for (let i = 0; i < t; ++i) for (let a = 0; a < e; ++a) {
		let o = (i * e + a) * 4;
		r([
			n[o],
			n[o + 1],
			n[o + 2]
		], (a + .5) / e, (i + .5) / t);
	}
}
var ot = (e) => e.getContext("2d").getImageData(0, 0, e.width, e.height);
function st(e, t, n, r, i) {
	let a = Array.from({ length: n }, () => Array.from({ length: t }, () => []));
	return at(e, (e, i, o) => {
		r(e, i, o) && a[Math.floor(o * n)][Math.floor(i * t)].push(e);
	}), a.map((e) => e.map((e) => e.length ? i(e) : null));
}
var ct = (e) => ((e) => `#${e.map((e) => Math.round(e).toString(16).padStart(2, "0")).join("")}`)([
	0,
	1,
	2
].map((t) => it(e.map((e) => e[t]))));
function lt({ image: e, shape: t }, n, r) {
	let i = ot(e), a = t === "sphere" ? (e, t, n) => Math.hypot(t - .5, n - .5) < .45 : () => !0, o = {
		float: 1,
		vec2: 2
	}[n] || 3, s = (e) => r ? rt(e / 255) : e / 255, c = Array.from({ length: o }, () => []);
	at(i, (e, t, n) => {
		a(e, t, n) && c.forEach((t, n) => t.push(s(e[n])));
	});
	let l = c.map((e) => ({
		min: nt(e.reduce((e, t) => Math.min(e, t))),
		average: nt(it(e)),
		max: nt(e.reduce((e, t) => Math.max(e, t)))
	})), u = l.every(({ min: e, max: t }) => t - e < .01), d = (e) => nt(it(c.map((t) => t.filter(e).length / t.length)));
	return {
		value: o === 1 ? l[0] : Object.fromEntries(l.map((e, t) => ["xyz"[t], e])),
		at_0_or_less: d((e) => e < .002),
		at_1_or_more: d((e) => e > .995),
		...u ? { same_everywhere: !0 } : { map: st(i, o === 1 ? 16 : 8, o === 1 ? 12 : 6, a, o === 1 ? (e) => String(Math.min(9, Math.floor(it(e.map(([e]) => s(e))) * 10))) : ct).map((e) => e.map((e) => e ?? ".").join(o === 1 ? "" : " ")) },
		seen_on: {
			plane: "a square with the texture coordinates of the mesh",
			sphere: "a sphere",
			scene: "the mesh of the preview",
			screen: "the whole preview"
		}[t]
	};
}
// src/agent/read.js
function ut(e, t) {
	let n = t.link != null && e.links[t.link], r = n && e.getNodeById(n.origin_id);
	return r?.outputs?.[n.origin_slot] ? {
		node: r,
		slot: n.origin_slot
	} : null;
}
function dt(e) {
	return e._nodes_in_order.map((t) => {
		let n = (t.inputs || []).map((n, r) => [x(t, r), ut(e, n)]).filter(([, e]) => e);
		return {
			name: C(t),
			type: t.type,
			...function(e) {
				let t = l.createNode(e.type)?.properties || {}, n = le(e).filter(({ name: e, value: n }) => n !== t[e]);
				return n.length ? { properties: Object.fromEntries(n.map(({ name: e, value: t }) => [e, t])) } : {};
			}(t),
			...n.length && { inputs: Object.fromEntries(n.map(([e, { node: t, slot: n }]) => [e, ve(t, n)])) }
		};
	});
}
function ft(e, t, n = /* @__PURE__ */ new Set()) {
	if (n.has(t)) return n;
	n.add(t);
	for (let r of t.inputs || []) {
		let t = ut(e, r);
		t && ft(e, t.node, n);
	}
	return n;
}
// src/agent/write.js
var pt = (e) => !!e && typeof e == "object" && !Array.isArray(e), mt = (e) => e.replace(/\.[^.]*$/, "");
function ht(e, t) {
	let n = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(typeof e == "string" ? e.trim() : "")?.[1].toLowerCase();
	if (!n) throw new S(`${t} has to be a color like "#ff8800", and it is ${JSON.stringify(e)}`);
	return `#${n.length === 3 ? [...n].map((e) => e + e).join("") : n}`;
}
function gt(e, t, n) {
	let { type: r, min: i, max: a, choices: o } = e, s = (e) => {
		throw new S(`${n} has to be ${e}, and it is ${JSON.stringify(t)}`);
	};
	return r === "color" ? ht(t, n) : r === "choice" ? o.includes(t) ? t : s(`one of ${o.map((e) => JSON.stringify(e)).join(", ")}`) : r === "number" ? (typeof t == "number" && Number.isFinite(t) || s("a number"), (t < i || t > a) && s(`from ${i} to ${a}`), t) : r === "boolean" ? typeof t == "boolean" ? t : s("true or false") : typeof t == "string" ? t : s("a text");
}
var _t = (e) => e === "materials/Material";
async function vt(e, t) {
	let n = /* @__PURE__ */ new Set();
	for (let { properties: e, type: r, node: i } of t) pt(e) && typeof e.material == "string" && (_t(r) || i !== void 0 && r === void 0) && n.add(e.material);
	let r = /* @__PURE__ */ new Map();
	if (!n.size) return r;
	let i = (await w("graph")).filter(Boolean);
	for (let e of n) {
		let t = yt(i, e);
		t && r.set(e, {
			name: t.replace(/_/g, " "),
			source: t,
			data: E(await T(t))
		});
	}
	return r;
}
function yt(e, t) {
	let n = (e) => String(e).toLowerCase().replace(/[\s_]+/g, "_");
	return e.find((e) => n(e) === n(t));
}
function bt(e, t, n, r) {
	let i = t.is_cube ? "cubemap" : "texture", a = e.images[i] || [], o = a.find((e) => e === n || mt(e) === n), s = t.is_cube && n === "cube_default";
	if (!o && !s) throw new S(`${r} has to be one of ${[...t.is_cube ? ["cube_default"] : [], ...a.map(mt)].map((e) => JSON.stringify(e)).join(", ")}`);
	t.properties.name = o ? mt(o) : n, t.properties.texture_url = o ? Ce[i] + o : "";
}
var xt = [
	"is_global",
	"material",
	"stops",
	"texture_type"
];
function St(e, t, n, r) {
	let i = be(e, t), a = n.inputs[r], o = `"${C(n)}.${x(n, r)}"`;
	if (ft(e, i.node).has(n)) throw new S(`"${t}" can't be connected to ${o}: it would be a loop`);
	let s = i.node.outputs[i.slot];
	if (!(n.acceptsConnection(i.node, s, r) && i.node.connect(i.slot, n, r)) || n.inputs[r].link == null) throw new S(`"${ve(i.node, i.slot)}" gives ${ce(i.node, s)}, and ${o} takes ${ce(n, a)}. VecToComps takes one number of a vector, CompsToVec makes a vector and VecToVec changes its size`);
}
function Ct(e, t) {
	if (!pt(t)) throw new S(`The inputs of "${C(e)}" have to be an object, like {"A": "Noise.result"}`);
	return Object.entries(t).map(([t, n]) => {
		if (n !== null && typeof n != "string") throw new S(`The input "${t}" of "${C(e)}" needs the name of another node. For a fixed value use a property of the node if it has one, or a node constants/Number or constants/Color`);
		return {
			from: n,
			node: e,
			slot: xe(e, t)
		};
	});
}
function wt(e, { name: t, type: n }, r) {
	if (ge(e, t), n === "core/Output") {
		if (pe(e)) throw new S("The graph already has its Output");
	} else if (!ne().includes(n)) throw new S(`There is no type "${n}", see list_nodes. They are like "math/Mix"`);
	let i = l.createNode(n);
	n !== "core/Output" && (i.title = t.trim()), i.pos = r, e.add(i), i.size[0] = Math.max(i.size[0], i.computeSize()[0]);
}
var Tt = [
	"add",
	"set",
	"connect",
	"disconnect",
	"remove",
	"rename"
], Et = [
	"light_dir_x",
	"light_dir_y",
	"light_dir_z"
];
function en(e, { mesh: t, material: n, light_color: r, light_direction: i, environment: a, alpha_threshold: o, show_grid: s, show_skybox: c, ...l }, u) {
	let { scene_properties: d, view: f } = e, p = (e, t, n) => gt({
		type: "choice",
		choices: t
	}, e, n);
	if (n !== void 0) {
		if (!e.materials) throw new S("Only node materials have a kind, and the editor is showing a raw shader. The person can change it in \"Export as\"");
		e.graph.material = p(n, e.materials.map(({ id: e }) => e), "material");
	}
	if (r !== void 0 && (d.color = ht(r, "light_color")), i !== void 0) {
		if (!(Array.isArray(i) && i.length === 3 && i.every((e) => Number.isFinite(e) && Math.abs(e) <= 1) && i.some(Boolean))) throw new S("light_direction has to be three numbers from -1 to 1, like [1, 1, 1]. It goes from the object to the light");
		Et.forEach((e, t) => {
			d[e] = i[t];
		});
	}
	o !== void 0 && (d.alpha_threshold = gt({
		type: "number",
		min: 0,
		max: 1
	}, o, "alpha_threshold"));
	for (let [e, t] of Object.entries(l)) {
		if (!Object.hasOwn(f.flags, e)) throw new S(`set_scene has nothing called "${e}"`);
		let n = e === "blending_mode" ? {
			type: "choice",
			choices: [
				"additive",
				"substractive",
				"multiplicative",
				"alpha_blended",
				"screen"
			]
		} : { type: "boolean" };
		f.flags[e] = gt(n, t, e);
	}
	if (a !== void 0) {
		let t = (e.images.cubemap || []).find((e) => mt(e) === a);
		if (!t) throw new S(`environment has to be one of ${(e.images.cubemap || []).map(mt).join(", ")}`);
		e.setEnvironment(t);
	}
	t !== void 0 && e.setMesh(p(t, u, "mesh")), s !== void 0 && gt({ type: "boolean" }, s, "show_grid") !== f.show_grid && e.toggleGrid(), c !== void 0 && gt({ type: "boolean" }, c, "show_skybox") !== f.show_skybox && e.toggleSkybox(), e.reloadSettings();
}
// src/agent/tools.js
var tn = [
	"sphere",
	"box",
	"plane",
	"floor",
	"pool",
	"torus",
	"lee",
	"suzanne",
	"grass"
], nn = 512, rn = [
	"A material is a graph of nodes that ends in the node Output. Work in this order: see the nodes here, read the ones that you need with describe_nodes, make the graph with edit_graph, and check it with look_at_preview.",
	"If something does not look right, use look_at_nodes from the first nodes to the last ones: it says which step is wrong. A mask that is all 0 or all 1 is the most common problem.",
	"Build in layers: a pattern (Noise, Voronoi or an image), a mask from it (SmoothStep with close limits), and Mix with that same mask for the color, the roughness and the metalness.",
	"Real surfaces are never the same everywhere. Give the color at least two or three tones with Gradient or Mix, change the roughness with a noise, and add relief with HeightToNormal from the same height.",
	"Use the material \"standard\", or \"physical\" for glass, water, varnish and cloth. It is changed with set_scene. Colors of real things are not pure: avoid 0 and 255.",
	"Give each node a short name that says what it is, like \"Moss mask\": the person reads them, and they are in the exported code.",
	"The numbers of the nodes have three decimals."
], n = (e, t = []) => ({
	type: "object",
	properties: e,
	required: t,
	additionalProperties: !1
}), r = (e) => ({
	type: "string",
	description: e
});
function sn(e) {
	return {
		compiles: !e.material_error,
		...e.material_error && { error: String(e.material_error).slice(0, 2e3) },
		warnings: function(e) {
			let { graph: t } = e, n = pe(t);
			if (!n) return ["There is no Output node, so there is no material"];
			let r = ft(t, n), i = [], a = t._nodes.filter((e) => !r.has(e));
			a.length && i.push(`Not connected to Output, so they do nothing: ${a.map(C).join(", ")}`);
			for (let a of r) for (let [r, o] of (a.inputs || []).entries()) {
				let s = `"${C(a)}.${x(a, r)}"`, c = o.link != null && t.links[o.link];
				if (c?.color && i.push(`${s} takes ${ce(a, o)} and what is connected to it is of another type now`), !c && te(a.type).inputs[r]?.[2] && i.push(`${s} has nothing connected, and "${C(a)}" gives nothing without it`), c && a === n && !n.isInputUsed(r)) {
					let t = e.materials?.find(({ id: t }) => t === e.material_id)?.label || "this kind of";
					i.push(`${s} is ignored by a ${t} material. Use set_scene to change the kind of material`);
				}
			}
			return i;
		}(e)
	};
}
function cn(e) {
	let { view: t, scene_properties: n } = e;
	return {
		mesh: t.mesh,
		material: e.materials ? e.material_id : "raw shader",
		light_color: n.color,
		light_direction: [
			n.light_dir_x,
			n.light_dir_y,
			n.light_dir_z
		],
		environment: e.textures.environment,
		alpha_threshold: n.alpha_threshold,
		blending: t.flags.blending,
		blending_mode: t.flags.blending_mode,
		two_sided: t.flags.two_sided,
		show_grid: t.show_grid,
		show_skybox: t.show_skybox
	};
}
var ln = async () => (await w("graph")).filter(Boolean);
async function un(e) {
	let t = await ln(), n = yt(t, e);
	if (!n) throw new S(`There is no example "${e}". The examples are: ${t.join(", ")}`);
	return n;
}
var dn = [
	{
		name: "list_nodes",
		title: "List the nodes",
		description: "Start here. How to make a material in this shader editor, and all the types of nodes with what each one does.",
		input: n({}),
		reads: !0,
		run() {
			let e = v().filter(({ name: e }) => e !== "tools").map(({ name: e, nodes: t }) => [e, Object.fromEntries(t.map(({ id: e, desc: t }) => [e, t]))]);
			return {
				guide: rn,
				nodes: {
					core: { "core/Output": l.registered_node_types["core/Output"].desc },
					...Object.fromEntries(e)
				}
			};
		}
	},
	{
		name: "describe_nodes",
		title: "Explain some nodes",
		description: "Everything about some types of nodes: when to use them, and what each input, output and property means. Read core/Output before the first material.",
		input: n({ types: {
			type: "array",
			items: { type: "string" },
			minItems: 1,
			description: "like [\"core/Output\", \"procedural/Noise\", \"math/SmoothStep\"]"
		} }, ["types"]),
		reads: !0,
		run({ types: e }, t) {
			let n = ne(), r = e.filter((e) => !n.includes(e));
			if (r.length) throw new S(`There are no types ${r.join(", ")}. See list_nodes, they are like "math/Mix"`);
			return {
				nodes: e.map(ue),
				...e.includes("core/Output") && t.materials && { inputs_of_each_material: t.getMaterialInputs() }
			};
		}
	},
	{
		name: "list_assets",
		title: "List the images, meshes and examples",
		description: "The images, environments, meshes and example materials that come with the editor.",
		input: n({}),
		reads: !0,
		async run(e, t) {
			let n = (e) => (t.images[e] || []).map((e) => e.replace(/\.[^.]*$/, ""));
			return {
				textures: n("texture"),
				environments: n("cubemap"),
				meshes: tn,
				examples: await ln()
			};
		}
	},
	{
		name: "get_graph",
		title: "Read the graph",
		description: "The graph that is open: its nodes, with the properties that were changed and what is connected to each input, the scene, and its problems. With `example` it reads one of the examples without opening it, to learn how it is made.",
		input: n({ example: r("one of the examples of list_assets. Leave it out for the graph that is open") }),
		reads: !0,
		async run({ example: e }, t) {
			if (e === void 0) return {
				nodes: dt(t.graph),
				scene: cn(t),
				...sn(t)
			};
			let n = await un(e), r = E(await T(n)), i = d.createTemporary(r);
			return {
				example: n,
				nodes: dt(i),
				scene: {
					mesh: r.mesh,
					material: i.material
				}
			};
		}
	},
	{
		name: "edit_graph",
		title: "Change the graph",
		description: "Changes the graph that is open with a list of changes. If one of them is not valid nothing is changed, and the error says why. All of them are one step for Undo. Write a slot as \"node.slot\", like \"Moss mask.Result\". The order is not important, and nodes of the same list can be used. Returns if it compiles, and what is not right.",
		input: n({
			changes: {
				type: "array",
				minItems: 1,
				description: "{\"do\":\"add\",\"name\":\"Moss mask\",\"type\":\"math/SmoothStep\",\"properties\":{\"lower\":0.5,\"upper\":0.55},\"inputs\":{\"C\":\"Stains.result\"}} adds a node. {\"do\":\"set\",\"node\":\"Stains\",\"properties\":{\"Scale\":8},\"inputs\":{\"coordinate\":null}} changes one, and null disconnects an input. {\"do\":\"connect\",\"from\":\"Moss color.Result\",\"to\":\"Output.albedo\"}, {\"do\":\"disconnect\",\"to\":\"Output.alpha\"}, {\"do\":\"remove\",\"node\":\"#12\"} and {\"do\":\"rename\",\"node\":\"#12\",\"name\":\"Rust\"}.",
				items: n({
					do: {
						type: "string",
						enum: [
							"add",
							"set",
							"connect",
							"disconnect",
							"remove",
							"rename"
						]
					},
					name: r("the name of the new node, or the new name"),
					type: r("the type of the new node, like \"procedural/Noise\""),
					node: r("the node to set, remove or rename"),
					properties: {
						type: "object",
						description: "values by name of the property"
					},
					inputs: {
						type: "object",
						description: "for each input, the output that is connected to it, or null"
					},
					from: r("an output"),
					to: r("an input")
				}, ["do"])
			},
			arrange: {
				type: "boolean",
				description: "false to leave the nodes where they are. By default they are placed again when there are new ones"
			}
		}, ["changes"]),
		async run({ changes: e, arrange: t = !0 }, n) {
			let r = await vt(n.graph, e);
			return n.edit(() => {
				(function(e, t, n) {
					let { graph: r } = e, i = (e, n) => t.forEach((t, r) => {
						e.includes(t?.do) && a(r, () => n(t, r));
					}), a = (e, n) => {
						try {
							n();
						} catch (n) {
							throw n instanceof S ? new S(`Change ${e + 1} (${t[e]?.do}): ${n.message}`) : n;
						}
					};
					t.forEach((e, t) => a(t, () => {
						if (!pt(e) || !Tt.includes(e.do)) throw new S(`"do" has to be one of ${Tt.join(", ")}`);
						for (let t of ["properties", "inputs"]) if (e[t] !== void 0 && e.do !== "add" && e.do !== "set") throw new S(`only "add" and "set" can have ${t}`);
					})), i(["remove"], ({ node: e }) => {
						let t = he(r, e);
						if (t === pe(r)) throw new S("Output can't be removed");
						r.remove(t);
					});
					let [o, s, , c] = r.getArea() || [
						0,
						0,
						0,
						0
					], l = 0;
					i(["add"], (e) => {
						wt(r, e, [o + l % 6 * 200, s + c + 60 + 220 * Math.floor(l / 6)]), ++l;
					});
					let u = (e) => he(r, e.do === "set" ? e.node : e.type === "core/Output" ? "Output" : e.name);
					i(["add", "set"], (t) => {
						let r = u(t);
						t.properties !== void 0 && function(e, t, n, r) {
							if (!pt(n)) throw new S(`The properties of "${C(t)}" have to be an object, like {"Scale": 5}`);
							let i = Object.keys(n).sort((e, t) => xt.includes(t) - xt.includes(e));
							for (let a of i) {
								let i = n[a], o = `The property "${a}" of "${C(t)}"`, s = le(t), c = s.find((e) => e.name === a);
								if (!c) throw new S(`"${C(t)}" (${t.type}) has no property "${a}". It has: ${s.map((e) => `"${e.name}"`).join(", ") || "none"}`);
								if (c.type === "graph") {
									let n = r.get(i);
									if (!n) throw new S(`${o} has to be the name of one of the examples, see list_assets`);
									t.setMaterial(e.graph.addMaterial(n.name, n.data, n.source)), e.graph.updateExecutionOrder();
								} else t.getTextureUniform && a === "name" ? bt(e, t, i, o) : e.setNodeProperty(t, c, gt(c, i, o));
							}
						}(e, r, t.properties, n);
					});
					let d = [], f = (e, t) => e.forEach((e) => {
						e.node.disconnectInput(e.slot), d = d.filter(({ node: t, slot: n }) => t !== e.node || n !== e.slot), e.from != null && d.push({
							...e,
							i: t
						});
					});
					for (i(["disconnect"], ({ to: e }, t) => f([Se(r, e)], t)), i(["add", "set"], (e, t) => {
						e.inputs !== void 0 && f(Ct(u(e), e.inputs), t);
					}), i(["connect"], ({ from: e, to: t }, n) => f([{
						...Se(r, t),
						from: e
					}], n)); d.length;) {
						let e = d.find(({ from: e, i: t }) => {
							let n = null;
							return a(t, () => {
								n = be(r, e).node;
							}), !d.some(({ node: e }) => e === n);
						}) || d[0];
						d = d.filter((t) => t !== e), a(e.i, () => St(r, e.from, e.node, e.slot));
					}
					return i(["rename"], ({ node: e, name: t }) => {
						let n = he(r, e);
						ge(r, t), n.setTitle(t);
					}), l;
				})(n, e, r) && t && n.arrange();
			}), await n.settle(), {
				done: !0,
				...sn(n)
			};
		}
	},
	{
		name: "set_scene",
		title: "Change the scene",
		description: "Changes the kind of material, the mesh of the preview, the light, the environment and how it is blended. Only what is given is changed.",
		input: n({
			material: {
				type: "string",
				enum: [
					"standard",
					"physical",
					"phong",
					"lambert",
					"toon",
					"basic"
				],
				description: "standard is the normal one, and physical also has clearcoat, transmission, sheen and iridescence"
			},
			mesh: {
				type: "string",
				enum: tn,
				description: "sphere is good for most materials, plane and box to see a pattern, pool for water"
			},
			light_color: r("like \"#ffffff\""),
			light_direction: {
				type: "array",
				items: { type: "number" },
				minItems: 3,
				maxItems: 3,
				description: "from the object to the light, each number from -1 to 1"
			},
			environment: r("one of the environments of list_assets, it is what the material reflects"),
			alpha_threshold: {
				type: "number",
				minimum: 0,
				maximum: 1,
				description: "for the alpha clip of Output"
			},
			blending: {
				type: "boolean",
				description: "true to see the alpha"
			},
			blending_mode: {
				type: "string",
				enum: [
					"alpha_blended",
					"additive",
					"substractive",
					"multiplicative",
					"screen"
				]
			},
			two_sided: { type: "boolean" },
			flip_normals: { type: "boolean" },
			show_grid: { type: "boolean" },
			show_skybox: { type: "boolean" }
		}),
		async run(e, t) {
			return t.edit(() => en(t, e, tn)), await t.settle(), {
				done: !0,
				scene: cn(t),
				...sn(t)
			};
		}
	},
	{
		name: "open_graph",
		title: "Open an example or an empty graph",
		description: "Replaces the graph that is open with one of the examples, or with an empty one. The person can go back with Undo. Use it for a new material, and not to change the one that is open.",
		input: n({ example: r("one of the examples of list_assets, or \"empty\"") }, ["example"]),
		async run({ example: e }, t) {
			let n = e === "empty" ? await we("empty_graph.json") : await T(await un(e));
			return t.setContent(n), await t.settle(), {
				done: !0,
				nodes: dt(t.graph),
				scene: cn(t),
				...sn(t)
			};
		}
	},
	{
		name: "look_at_preview",
		title: "Look at the preview",
		description: "How the material looks now, seen by the camera of the preview: a small map of its colors, its brightness, and the errors. The image itself is in the tab Prompt of the page and in the panel Preview, take a screenshot if you can.",
		input: n({}),
		reads: !0,
		async run(e, t) {
			let n = await t.capturePreview(nn, !0);
			return {
				mesh: t.view.mesh,
				...function(e) {
					let t = ot(e), n = [...t.data.slice(0, 3)], r = (e) => e.some((e, t) => Math.abs(e - n[t]) > tt), i = [];
					if (at(t, (e) => {
						r(e) && i.push(e);
					}), !i.length) return {
						visible: !1,
						note: "Nothing is seen: the material can be transparent, clipped, or exactly of the color of the background"
					};
					let a = i.map(([e, t, n]) => (.2126 * e + .7152 * t + .0722 * n) / 255).sort((e, t) => e - t), o = (e) => nt(a[Math.min(a.length - 1, Math.floor(e * a.length))]);
					return {
						visible: !0,
						covers: nt(i.length / (t.width * t.height)),
						average_color: ct(i),
						brightness: {
							dark_parts: o(.05),
							middle: o(.5),
							bright_parts: o(.95)
						},
						white_part: nt(a.filter((e) => e > .98).length / a.length),
						colors: st(t, 10, 8, r, ct).map((e) => e.map((e) => e || ".").join(" "))
					};
				}(n),
				...sn(t),
				images: [{
					title: "Preview",
					canvas: await t.capturePreview(nn, !1)
				}]
			};
		}
	},
	{
		name: "look_at_nodes",
		title: "Look at the value of some nodes",
		description: "The value of any nodes of the graph, before the light: its minimum, average and maximum, how much of it is 0 or 1, and a small map of it, where 0 is black and 9 is white. To find in which step something goes wrong, or to choose the limits of a mask. Values under 0 are seen as 0, and over 1 as 1: use a Remap to see them. The images are in the tab Prompt of the page.",
		input: n({ nodes: {
			type: "array",
			items: { type: "string" },
			minItems: 1,
			maxItems: 12,
			description: "names of nodes, or of one of their outputs, like [\"Stains\", \"Cells.edge\"]"
		} }, ["nodes"]),
		reads: !0,
		async run({ nodes: e }, t) {
			if (!t.has_previews) throw new S("This renderer can't draw the values of the nodes");
			let n = e.map((e) => {
				let { node: n, slot: r } = be(t.graph, e);
				return {
					node: n,
					slot: r,
					name: n.outputs.filter(se).length > 1 ? `${C(n)}.${re(n, r)}` : C(n)
				};
			}), r = await t.captureNodes(n), i = [];
			return {
				values: n.map(({ node: e, slot: n, name: a }, o) => {
					if (!r[o]) return {
						node: a,
						note: "It has no value to show: something that it needs is not connected, or it is a whole material"
					};
					let s = e.outputs[n], c = l.getOtputTypeFromMap(s.use_t ? e.T_out_types : s.types);
					return i.push({
						title: a,
						canvas: r[o].image
					}), {
						node: a,
						type: c,
						...lt(r[o], c, t.graph.shader_target === g.targets["three-nodes"])
					};
				}),
				images: i
			};
		}
	},
	{
		name: "get_code",
		title: "Read the code",
		description: "The code of the material, as it is exported. It is long, and it is only needed if the person asks for it or if there is an error in it.",
		input: n({}),
		reads: !0,
		run(e, t) {
			return {
				kind: t.code?.label,
				parts: (t.code?.parts || []).map(({ title: e, language: t, text: n }) => ({
					title: e,
					language: t,
					code: n
				}))
			};
		}
	},
	{
		name: "undo",
		title: "Undo",
		description: "Undoes the last change of the graph, also if the person made it. Each call of edit_graph is one change.",
		input: n({}),
		async run(e, t) {
			if (!t.history.can_undo) throw new S("There is nothing to undo");
			return t.history.undo(), await t.settle(), {
				done: !0,
				nodes: dt(t.graph),
				...sn(t)
			};
		}
	}
], 
// src/agent/agent.js
fn = 50, pn = 3e4;
function mn({ name: e, title: t }, n) {
	if (e === "edit_graph" && Array.isArray(n.changes)) {
		let e = (...e) => n.changes.filter((t) => e.includes(t?.do)).length;
		return `${t}: ${[
			[e("add"), "new"],
			[e("set", "connect", "disconnect", "rename"), "changed"],
			[e("remove"), "removed"]
		].filter(([e]) => e).map(([e, t]) => `${e} ${t}`).join(", ")}`;
	}
	if (e === "set_scene") return `${t}: ${Object.keys(n).join(", ").replace(/_/g, " ")}`;
	if (e === "look_at_nodes" && Array.isArray(n.nodes)) return `${t}: ${n.nodes.join(", ")}`;
	let r = n.example ?? (Array.isArray(n.types) ? n.types.join(", ") : "");
	return r ? `${t}: ${r}` : t;
}
function hn(e, t, n) {
	let r = (e) => {
		throw new S(`${n || "The input"} has to be ${e}`);
	};
	if (e.type === "object") {
		(!t || typeof t != "object" || Array.isArray(t)) && r("an object");
		for (let r of e.required || []) if (t[r] === void 0) throw new S(`${n ? `${n}.` : ""}${r} is missing`);
		for (let [r, i] of Object.entries(t)) {
			let t = Object.hasOwn(e.properties || {}, r) ? e.properties[r] : null;
			if (t && i !== void 0) hn(t, i, n ? `${n}.${r}` : r);
			else if (!t && e.additionalProperties === !1) throw new S(`${n || "The input"} has nothing called "${r}", only ${Object.keys(e.properties).join(", ") || "an empty object"}`);
		}
	} else e.type === "array" ? (Array.isArray(t) || r("a list"), (t.length < (e.minItems ?? 0) || t.length > (e.maxItems ?? 1e400)) && r(`a list with ${e.minItems ?? 0} to ${e.maxItems ?? "any number of"} items`), t.forEach((t, r) => hn(e.items, t, `${n}[${r}]`))) : typeof t === e.type ? e.enum && !e.enum.includes(t) && r(`one of ${e.enum.join(", ")}`) : r(`a ${e.type}`);
}
function gn(e) {
	let t = null, n = new Promise((e, n) => {
		t = setTimeout(() => n(new S("The editor did not finish. The tab of the editor has to be visible")), pn);
	});
	return Promise.race([e, n]).finally(() => clearTimeout(t));
}
var _n = class {
	tools = dn;
	actions = [];
	connection = null;
	#e;
	#t = Promise.resolve();
	#n = 0;
	#r = 0;
	#i = /* @__PURE__ */ new Set();
	constructor(e) {
		this.#e = e;
	}
	subscribe = (e) => (this.#i.add(e), () => this.#i.delete(e));
	getVersion = () => this.#r;
	#a() {
		++this.#r;
		for (let e of this.#i) e();
	}
	setConnection(e) {
		this.connection = e, this.#a();
	}
	forget() {
		this.actions = [], this.#a();
	}
	run(e, t) {
		let n = this.#t.then(() => this.#o(e, t ?? {}));
		return this.#t = n, n;
	}
	async #o(e, t) {
		let n = dn.find((t) => t.name === e), r = null, i = [];
		try {
			if (!n) throw new S(`There is no tool "${e}"`);
			hn(n.input, t, ""), {images: i = [], ...r} = await gn((async () => n.run(t, this.#e))());
		} catch (e) {
			e instanceof S || console.warn(e), r = { error: e.message || String(e) };
		}
		return this.#s({
			text: n ? mn(n, t) : e,
			error: r.error || null,
			is_change: !!n && !n.reads && !r.error,
			images: i.map(({ title: e, canvas: t }) => ({
				title: e,
				url: t.toDataURL("image/jpeg", .85)
			}))
		}), {
			result: r,
			images: i
		};
	}
	#s(e) {
		this.actions = [{
			id: ++this.#n,
			...e
		}, ...this.actions].slice(0, fn), this.#a();
	}
}, 
// src/editor/autosave.js
vn = "ez-shader-editor.graph", yn = 1e3, bn = class {
	#e;
	#t = null;
	constructor(e) {
		this.#e = e, window.addEventListener("pagehide", () => {
			this.#t && this.#n();
		});
	}
	read() {
		try {
			return JSON.parse(localStorage.getItem(vn));
		} catch {
			return null;
		}
	}
	schedule() {
		clearTimeout(this.#t), this.#t = setTimeout(() => this.#n(), yn);
	}
	forget() {
		try {
			localStorage.removeItem(vn);
		} catch {}
	}
	#n() {
		clearTimeout(this.#t), this.#t = null;
		try {
			localStorage.setItem(vn, JSON.stringify(this.#e()));
		} catch (e) {
			console.warn("The graph could not be saved in the browser", e);
		}
	}
}, 
// src/editor/history.js
xn = 100, Sn = 100, Cn = class {
	#e;
	#t = [];
	#n = [];
	#r = null;
	#i = 0;
	#a = null;
	#o = !1;
	#s = !1;
	#c = 0;
	#l = /* @__PURE__ */ new Set();
	constructor(e) {
		this.#e = e;
	}
	start() {
		let e = () => {
			this.#o = !0;
		}, t = () => {
			this.#o = !1, this.look();
		};
		window.addEventListener("pointerdown", e, !0);
		for (let e of [
			"pointerup",
			"pointercancel",
			"dragend"
		]) window.addEventListener(e, t, !0);
		window.addEventListener("blur", t);
		for (let e of [
			"keyup",
			"focusout",
			"drop"
		]) window.addEventListener(e, () => this.look(), !0);
	}
	subscribe = (e) => (this.#l.add(e), () => this.#l.delete(e));
	getVersion = () => this.#c;
	get can_undo() {
		return this.#t.length > 0;
	}
	get can_redo() {
		return this.#n.length > 0;
	}
	onResize() {
		this.#s = !0, this.look();
	}
	look() {
		clearTimeout(this.#a), this.#a = setTimeout(() => {
			!this.#o && !er() && this.#d();
		}, Sn);
	}
	finish() {
		clearTimeout(this.#a), this.#r && this.#d();
	}
	open() {
		let e = this.#r;
		++this.#i, this.#r = this.#p(), e && this.#f(e);
	}
	undo() {
		this.finish(), this.#u(this.#t, this.#n);
	}
	redo() {
		this.finish(), this.#u(this.#n, this.#t);
	}
	#u(e, t) {
		let n = e.pop();
		n && (t.push(this.#r), this.#e.restore(JSON.parse(n.json), n.document === this.#r.document), this.#i = n.document, this.#r = this.#p(), this.#e.onEdit(), this.#m());
	}
	#d() {
		if (!this.#r) return;
		let e = this.#p(), t = e.key === this.#r.key && (!this.#s || e.sizes === this.#r.sizes);
		this.#s = !1;
		let n = this.#r;
		this.#r = e, t || (this.#f(n), this.#e.onEdit());
	}
	#f(e) {
		this.#t.push(e), this.#t.length > xn && this.#t.shift(), this.#n = [], this.#m();
	}
	#p() {
		let e = this.#e.getContent();
		return {
			json: JSON.stringify(e),
			...wn(e),
			document: this.#i
		};
	}
	#m() {
		++this.#c;
		for (let e of this.#l) e();
	}
};
function wn({ nodes: e, links: t, groups: n, material: r, materials: i, node_flags: a, scene_properties: o }) {
	let s = e.toSorted((e, t) => e.id - t.id);
	return {
		key: JSON.stringify([
			s.map(({ id: e, type: t, pos: n, title: r, flags: i, properties: a }) => [
				e,
				t,
				n,
				r,
				i,
				a
			]),
			t.map(([, ...e]) => e.slice(0, 4)).toSorted((e, t) => e[2] - t[2] || e[3] - t[3]),
			n,
			r,
			i,
			a,
			o
		]),
		sizes: JSON.stringify(s.map(({ size: e }) => e))
	};
}
function Tn() {
	let e = document.activeElement;
	return !!e && (e.localName === "textarea" || e.localName === "input" && ["text", "search"].includes(e.type));
}
var En = null;
window.addEventListener("input", ({ target: e }) => {
	En = e;
}, !0), window.addEventListener("focusout", () => {
	En = null;
}, !0);
function er() {
	return Tn() && document.activeElement === En;
}
// src/editor/preferences.js
var tr = "ez-shader-editor.";
function nr(e, t) {
	return Object.hasOwn(t, e) ? e : null;
}
function O(e, t) {
	try {
		return nr(localStorage.getItem(tr + e), t);
	} catch {
		return null;
	}
}
function rr(e, t) {
	try {
		localStorage.setItem(tr + e, t);
	} catch {}
}
// src/editor/renderers.js
function ir(e) {
	return () => import(
		/* @vite-ignore */
		new URL(`js/renderers/${e}`, document.baseURI).href
);
}
var ar = {
	"three-nodes": {
		label: "Node material",
		target: "three-nodes",
		fallback: "three",
		load: ir("three-nodes.js")
	},
	three: {
		label: "Raw shader (expert)",
		target: "three",
		load: ir("three.js")
	},
	ez: {
		label: "ez-render",
		target: "webgl",
		hidden: !0,
		load: ir("ez.js")
	}
};
function or(e, t) {
	return e.createLive ? e.createLive(t) : t;
}
// src/editor/share.js
var sr = 1e6, cr = 5e6, lr = "#graph=";
async function ur(e, t) {
	let n = [], r = 0;
	for (let i = e.getReader();;) {
		let { done: e, value: a } = await i.read();
		if (e) return new Blob(n);
		if ((r += a.length) > t) throw i.cancel().catch(() => {}), Error("it is too big");
		n.push(a);
	}
}
async function dr(e) {
	let t = await ur(new Blob([e]).stream().pipeThrough(new CompressionStream("deflate-raw")), 1e400), n = new Uint8Array(await t.arrayBuffer()), r = "";
	for (let e of n) r += String.fromCharCode(e);
	return btoa(r).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function fr(e) {
	if (e.length > sr) throw Error("it is too big");
	let t = atob(e.replace(/-/g, "+").replace(/_/g, "/")), n = Uint8Array.from(t, (e) => e.charCodeAt(0));
	return (await ur(new Blob([n]).stream().pipeThrough(new DecompressionStream("deflate-raw")), cr)).text();
}
function pr(e, t) {
	if (e && typeof e == "object") {
		Object.hasOwn(e, "texture_url") && t(e);
		for (let n of Object.values(e)) pr(n, t);
	}
}
function mr(e, t) {
	for (let n of ["texture", "cubemap"]) {
		let r = e[n].find((e) => e.replace(/\.\w+$/, "") === t);
		if (r) return Ce[n] + r;
	}
	return null;
}
var hr = (e) => e === "cube_default";
async function gr(e, t) {
	let n = /* @__PURE__ */ new Set();
	pr(e, (e) => {
		let { name: r, texture_url: i } = e;
		if (e.texture_url = "", !r || hr(r)) return;
		let a = mr(t, r);
		a && a === i || (n.add(r), a && (e.name = `${r}_2`));
	});
	let r = e.mesh === "drop_mesh";
	return r && (e.mesh = "lee"), {
		snippet: await dr(JSON.stringify(e)),
		missing: [...n],
		has_mesh: r
	};
}
async function _r(e, t) {
	e = e.trim();
	let n = e.indexOf(lr), r = (n === -1 ? e : e.slice(n + 7)).replace(/=+$/, ""), i, a;
	if (!/^[\w+/-]+$/.test(r)) throw Error("it is not the link of a graph");
	try {
		i = await fr(r);
	} catch (e) {
		throw Error(e.message === "it is too big" ? e.message : "it is not complete, or it is not the link of a graph");
	}
	try {
		a = JSON.parse(i);
	} catch {
		throw Error("it is not complete, or it is not the link of a graph");
	}
	if (!a || typeof a != "object") throw Error("it is not a graph");
	let o = /* @__PURE__ */ new Set();
	return pr(a, (e) => {
		let n = typeof e.name == "string" ? e.name : "", r = hr(n) ? "" : mr(t, n);
		e.texture_url = r || "", n && r === null && o.add(n);
	}), a.mesh === "drop_mesh" && (a.mesh = "lee"), {
		content: a,
		missing: [...o]
	};
}
function vr() {
	return location.hash.startsWith(lr);
}
function yr() {
	vr() && window.history.replaceState(null, "", location.pathname + location.search);
}
// src/editor/previews.js
var br = 128, xr = 30, Sr = 2, Cr = 1e3 / 15, wr = .2, k = class {
	enabled = !0;
	#e = /* @__PURE__ */ new Map();
	#t = 0;
	#n = null;
	#r = 0;
	#i = 0;
	constructor(e, t) {
		this.graph = e, this.textures = t;
	}
	setRenderer(e) {
		for (let e of this.#e.values()) this.#o(e);
		this.#e.clear(), this.#n = e?.drawPreview ? e : null, this.#a();
	}
	setEnabled(e) {
		this.enabled = e, this.#a(), this.update();
	}
	#a() {
		this.graph.show_previews = this.enabled && !!this.#n;
	}
	update() {
		this.#r ||= performance.now() + (this.#e.size ? xr : 0);
	}
	getImage(e) {
		return this.#e.get(e.id)?.image || null;
	}
	#o(e) {
		e.material && this.#n?.disposePreview(e.material), e.material = null;
	}
	#s() {
		let e = this.graph.show_previews ? this.graph.generatePreviews(this.graph.shader_target) : {};
		for (let [t, n] of this.#e) e[t] || (this.#o(n), this.#e.delete(t));
		for (let t of this.graph._nodes) {
			if (!e[t.id]) continue;
			let n = or(this.graph.shader_target, e[t.id]), r = n.samplers.map(({ uniform: e, name: t, color: n }) => [
				e,
				t,
				n,
				this.textures.getState(t)
			]), i = JSON.stringify([
				n.shape,
				n.material_code || n.vertex_code + n.fragment_code,
				r
			]), a = this.#e.get(t.id) || {
				material: null,
				image: null
			};
			Object.assign(a, {
				key: i,
				shader: n
			}), a.material_key === i && (a.material_shader = n), this.#e.set(t.id, a);
		}
	}
	async #c(e) {
		let { key: t, shader: n } = e, r = this.#n;
		e.making = !0, ++this.#t;
		let i = await r.createPreview(n);
		--this.#t, e.making = !1, r !== this.#n || ![...this.#e.values()].includes(e) ? i && !r.is_disposed && r.disposePreview(i) : (this.#o(e), Object.assign(e, {
			material: i,
			material_key: t,
			material_shader: e.key === t ? e.shader : n,
			values: null
		}), i || (e.image = null), e.is_made = !0);
	}
	async capture(e, t) {
		let n = this.#n, r = [];
		if (!n) return e.map(() => null);
		for (let i of this.graph.generateOutputPreviews(this.graph.shader_target, e)) {
			if (r.push(null), !i) continue;
			let a = or(this.graph.shader_target, i);
			await this.textures.wait(i.samplers.map(({ name: e }) => e));
			let o = await n.createPreview(a);
			if (n !== this.#n) return e.map(() => null);
			if (!o) continue;
			let s = {}, c = n.drawPreview(o, a, br);
			c && this.#l(s, c), t(), n.disposePreview(o), s.image && (r[r.length - 1] = {
				image: s.image,
				shape: i.shape
			});
		}
		return r;
	}
	draw(e) {
		if (!this.#n) return !1;
		let t = performance.now();
		if (this.#r && t >= this.#r && (this.#r = 0, this.#s()), !this.#e.size || e.ds.scale < wr) return !1;
		let n = t - this.#i >= Cr;
		n && (this.#i = t);
		let r = !1;
		for (let t of e.visible_nodes) {
			let e = this.#e.get(t.id);
			if (!e || t.flags.collapsed || (e.material_key !== e.key && !e.making && this.#t < Sr && this.#c(e), e.is_made && (e.is_made = !1, r = !0), !e.material)) continue;
			let i = e.material_shader, a = JSON.stringify([i.values, Object.values(i.globals).map((e) => EZShaderLib.getGlobalValue(e))]);
			if (i.shape === "scene" || i.shape === "screen") {
				if (e.values && !n) continue;
				a += this.#n.getSceneState();
			}
			if (e.values === a && !(i.is_animated && n)) continue;
			let o = this.#n.drawPreview(e.material, i, br);
			o && (e.values = a, this.#l(e, o), r = !0);
		}
		return r;
	}
	#l(e, { canvas: t, x: n, y: r, side: i, size: a = i }) {
		e.image ||= document.createElement("canvas"), e.image.width !== a && (e.image.width = e.image.height = a), e.image.getContext("2d").drawImage(t, n, r, i, i, 0, 0, a, a);
	}
}, 
// src/editor/textures.js
Tr = class {
	entries = {};
	renderer = null;
	last_id = 0;
	environment = null;
	constructor(e) {
		this.onLoad = e;
	}
	add(e, t) {
		let n = this.entries[e] = {
			id: ++this.last_id,
			cube: !!t,
			source: null
		};
		return this.update(e), n;
	}
	update(e) {
		this.renderer?.setTexture(e, this.entries[e].source, this.entries[e].cube);
	}
	loadImage(e, t, n, r) {
		let i = new Image();
		i.onload = () => {
			this.entries[e] === t && (t.source = i, this.update(e), this.onLoad()), r?.();
		}, i.onerror = r || null, i.src = n;
	}
	load(e, t, n) {
		!this.entries[e] && t && e !== "cube_default" && this.loadImage(e, this.add(e, n), t);
	}
	loadFile(e, t, n) {
		let r = this.add(e, n);
		if (/\.dds$/i.test(t.name)) {
			let n = new FileReader();
			n.onload = () => {
				r.source = n.result, this.update(e);
			}, n.readAsArrayBuffer(t);
			return;
		}
		let i = URL.createObjectURL(t);
		this.loadImage(e, r, i, () => URL.revokeObjectURL(i));
	}
	async wait(e, t = 5e3) {
		let n = () => e.some((e) => {
			let t = this.entries[e === "cube_default" ? this.environment : e];
			return t && !t.source;
		});
		if (!n()) return !1;
		for (let e = performance.now() + t; n() && performance.now() < e;) await new Promise((e) => setTimeout(e, 50));
		return !0;
	}
	getImage(e) {
		let t = this.entries[e === "cube_default" ? this.environment : e];
		return t && !t.cube && t.source instanceof Image ? t.source : null;
	}
	getState(e) {
		return e = e === "cube_default" ? this.environment : e, [e, this.entries[e]?.source ? this.entries[e].id : 0];
	}
	setEnvironment(e, t) {
		this.environment = e, this.load(e, t, !0), this.renderer?.setEnvironment(e);
	}
	setRenderer(e) {
		this.renderer = e, Object.keys(this.entries).forEach((e) => this.update(e)), this.environment && e.setEnvironment(this.environment);
	}
}, 
// src/editor/editor.js
Er = "miramar_large", ei = g.targets["three-nodes"], ti = class {
	view = {
		mesh: "lee",
		camera: null,
		flags: {
			flip_normals: !1,
			depth_test: !0,
			depth_write: !0,
			blending: !1,
			blending_mode: "additive",
			two_sided: !1
		},
		show_grid: !0,
		show_skybox: !0,
		show_light: !0,
		show_environment: !0
	};
	default_scene_properties = {
		color: "#ffffff",
		light_dir_x: 1,
		light_dir_y: 1,
		light_dir_z: 1,
		alpha_threshold: .5,
		environment_name: "default"
	};
	scene_properties = this.default_scene_properties;
	material_error = null;
	live_update = !0;
	code = null;
	images = {
		texture: [],
		cubemap: []
	};
	details = {
		id: 0,
		node: null,
		rows: []
	};
	globals = [];
	settings_id = 0;
	missing_images = [];
	saved_content = null;
	history = new Cn({
		getContent: () => this.getContent(),
		restore: (e, t) => this.#x(e, t),
		onEdit: () => this.#e.schedule()
	});
	#e = new bn(() => this.getContent());
	#t = 0;
	#n = /* @__PURE__ */ new Set();
	#r = {};
	#i = 0;
	#a = null;
	#o = null;
	ready = Promise.resolve();
	#s = null;
	#c = 0;
	#l = window.devicePixelRatio;
	#u = {
		show_grid: !0,
		show_skybox: !0
	};
	#d = null;
	#f = null;
	#p = null;
	constructor() {
		this.graph = new d(), this.graph.scene_properties = this.scene_properties, this.graph.onUpdateExecutionOrder = () => this.compile(!1, !0), this.graph.onNodeRemoved = (e) => this.#k(e), this.textures = new Tr(() => {
			this.previews.update(), this.draw();
		}), this.previews = new k(this.graph, this.textures), this.previews.enabled = O("previews", {
			on: 1,
			off: 1
		}) !== "off", this.graph.onPreviewToggled = () => this.previews.update(), l.shader_textures = this.textures;
		let e = this;
		l.extendNodeTypeProperties(p, "Texture", function() {
			e.#r.pick?.({
				kind: "texture",
				properties: this
			});
		}), l.extendNodeTypeProperties(m, "Cubemap", function() {
			e.#r.pick?.({
				kind: "cubemap",
				properties: this
			});
		}), Object.assign(h.actions, {
			pickImage: (e, t) => this.#r.pick?.({
				kind: e,
				properties: t
			}),
			chooseGraph: (e) => this.pickGraph(e),
			update: (e) => this.updateMaterial(e),
			turnIntoNodes: (e) => {
				this.graph.turnIntoNodes(e), this.#A(this.graph._nodes), this.live_update || this.draw();
			}
		});
	}
	subscribe = (e) => (this.#n.add(e), () => this.#n.delete(e));
	getVersion = () => this.#i;
	on(e, t) {
		this.#r[e] = t;
	}
	#m() {
		++this.#i;
		for (let e of this.#n) e();
		this.history.look();
	}
	async start(e, t) {
		this.#h(e), this.#p = t, this.textures.setEnvironment(Er, `${Ce.cubemap}${Er}.jpg`);
		let n = Promise.all(["texture", "cubemap"].map((e) => w(e).then((t) => {
			this.images = {
				...this.images,
				[e]: t.filter(Boolean)
			}, this.#m();
		}, console.error)));
		window.addEventListener("contentChange", () => {
			this.live_update ? this.compile() : this.draw(), this.history.look();
		}), this.graph.onAfterChange = (e, t) => t && this.history.onResize(), this.saved_content = this.#e.read();
		let r = () => {
			requestAnimationFrame(r), this.#a && (this.previews.draw(this.#f) && this.#f.setDirty(!0), this.#a.render(this.view));
		};
		r();
		let i = new URLSearchParams(document.location.search);
		await this.setRenderer(nr(i.get("renderer"), ar) || O("export", ar) || "three-nodes"), await n, vr() && await this.openLink(location.hash) || await this.openGraph(i.get("graph") || "lee.json"), this.history.start(), window.addEventListener("hashchange", () => {
			vr() && this.openLink(location.hash);
		});
	}
	#h(e) {
		let t = document.createElement("canvas");
		t.id = "graph", t.className = "graph", e.append(t);
		let n = this.#f = new f(t, this.graph);
		n.background_image = "img/grid.png", n.getPreviewImage = (e) => this.previews.getImage(e), this.resizeGraph(...ri(e)), n.onSearchBox = (e, t) => Object.keys(l.registered_node_types).filter((e) => !l.registered_node_types[e].skip_list && e.toLowerCase().includes(t.toLowerCase())), n.onNodeSelected = (e) => this.select(e), n.onDropFile = (e, t) => {
			u.getFileExtension(t) === "json" && this.#v(t, () => JSON.parse(e));
		};
	}
	zoomToFit() {
		this.#f.zoomToFit();
	}
	edit(e) {
		this.history.finish();
		let t = JSON.stringify(this.getContent()), { live_update: n } = this;
		this.live_update = !1;
		try {
			e();
		} catch (e) {
			throw this.#y(JSON.parse(t)), this.#x(JSON.parse(t), !0), e;
		} finally {
			this.live_update = n, this.compile(!0, !0);
		}
		this.history.finish();
	}
	readPreview(e, t) {
		let n = this.#f;
		if (!n) return null;
		let { left: r, top: i } = n.canvas.getBoundingClientRect(), a = n.ds.convertOffsetToCanvas([e - r, t - i]), o = this.graph.getNodeOnPos(...a, n.visible_nodes), s = o && o.preview_height && !o.flags.collapsed && this.previews.getImage(o);
		if (!s) return null;
		let [c, l, u] = o.getPreviewArea(), [d, f] = [a[0] - o.pos[0] - c, a[1] - o.pos[1] - l].map((e) => Math.floor(e / u * s.width));
		return d >= 0 && f >= 0 && d < s.width && f < s.height ? [...s.getContext("2d").getImageData(d, f, 1, 1).data].slice(0, 3) : null;
	}
	arrange() {
		this.graph.arrange(), this.#f.showArea(this.graph.getArea()), this.draw(), this.history.look();
	}
	findNodes(e) {
		return (e = e.trim().toLowerCase()) ? this.graph._nodes.filter(({ title: t, type: n, properties: r }) => [
			t,
			n,
			r.is_global && r.global_name
		].some((t) => t && String(t).toLowerCase().includes(e))).sort((e, t) => e.pos[0] - t.pos[0] || e.pos[1] - t.pos[1]) : [];
	}
	showNode(e) {
		this.#f.selectNodes([e]), this.#f.centerOnNode(e), this.select(e);
	}
	resizeGraph(e, t) {
		e > 0 && t > 0 && this.#f?.resize(e, t);
	}
	resizePreview(e, t) {
		let n = this.#a?.canvas;
		n && e > 0 && t > 0 && (e !== n.clientWidth || t !== n.clientHeight || window.devicePixelRatio !== this.#l) && (this.#l = window.devicePixelRatio, this.#a.resize(e, t));
	}
	getRenderers() {
		let e = new URLSearchParams(document.location.search).get("renderer");
		return Object.entries(ar).filter(([t, { hidden: n }]) => !n || t === e).map(([e, { label: t }]) => ({
			id: e,
			label: t
		}));
	}
	get renderer_id() {
		return this.#s;
	}
	async setRenderer(e) {
		let t = ++this.#c;
		try {
			let n = await (await ar[e].load()).create(...ri(this.#p));
			if (t !== this.#c) {
				n.dispose();
				return;
			}
			this.previews.setRenderer(null), this.#a?.dispose(), this.#a = n, this.#s = e, this.#p.append(n.canvas), this.resizePreview(...ri(this.#p)), this.#d && n.addMesh("drop_mesh", this.#d), this.textures.setRenderer(n), this.previews.setRenderer(n), this.graph.shader_target = g.targets[ar[e].target], this.#g(), this.compile(!0, !0);
		} catch (n) {
			if (console.error(n), t !== this.#c) return;
			let { fallback: r, label: i } = ar[e];
			if (!this.#a && r) return this.setRenderer(r);
			this.#r.error?.(`${i} could not start: ${n.message || n}`);
		}
	}
	chooseRenderer(e) {
		return rr("export", e), this.setRenderer(e);
	}
	get materials() {
		return this.graph.shader_target === ei ? Object.entries(ei.materials).map(([e, { label: t }]) => ({
			id: e,
			label: t
		})) : null;
	}
	get material_id() {
		return this.graph.material;
	}
	getMaterialInputs() {
		return Object.fromEntries(Object.entries(ei.materials).map(([e, { inputs: t }]) => [e, [...t, "material"]]));
	}
	chooseMaterial(e) {
		this.graph.material = e, this.compile(!0, !0);
	}
	#g() {
		ei.materials[this.graph.material] || (this.graph.material = ei.default_material), this.#m();
	}
	get is_compiling() {
		return !!this.#o;
	}
	compile(e, t) {
		if (this.#a && (this.live_update || e)) {
			let e = null;
			this.graph.shader_output = null;
			try {
				this.graph.runStep(1);
			} catch (t) {
				e = t.message || String(t);
			}
			let n = this.graph.shader_output;
			n && this.#_(n);
			let r = this.#a.setMaterial(n && or(this.graph.shader_target, n)), i = this.#o = {}, a = (t) => {
				if (i !== this.#o) return;
				this.#o = null;
				let r = this.material_error;
				this.material_error = e || t, this.material_error !== r && this.#m(), e && console.error(e), n && this.material_error && (console.log(n.material_code || `vertex:
${n.vertex_code}
fragment:
${n.fragment_code}`), console.error(this.material_error));
			};
			r instanceof Promise ? this.ready = r.then(a) : a(r), n && (this.code = function(e, t) {
				return {
					label: t,
					parts: (e.material_code ? [{
						id: "material_code",
						title: "Material Code",
						language: "javascript"
					}] : [{
						id: "vertex_code",
						title: "Vertex Code",
						language: "glsl"
					}, {
						id: "fragment_code",
						title: "Fragment Code",
						language: "glsl"
					}]).map((t) => ({
						...t,
						text: e[t.id]
					}))
				};
			}(n, this.graph.shader_target.label)), this.previews.update(), t && this.draw();
		}
		this.#m();
	}
	draw() {
		this.#f?.draw(!0, !0);
	}
	#_(e) {
		let t = this.scene_properties;
		e.globals.light_dir = {
			name: "u_light_dir",
			value: t,
			getValue() {
				return [
					this.value.light_dir_x,
					this.value.light_dir_y,
					this.value.light_dir_z
				];
			}
		}, e.globals.light_color = {
			name: "u_light_color",
			is_color: !0,
			value: t,
			getValue() {
				return l.hexToColor(this.value.color, !0);
			}
		}, e.globals.alpha_threshold = {
			name: "u_alpha_threshold",
			value: t,
			getValue() {
				return this.value.alpha_threshold;
			}
		};
	}
	get show_previews() {
		return this.previews.enabled;
	}
	get has_previews() {
		return !!this.#a?.drawPreview;
	}
	togglePreviews() {
		this.previews.setEnabled(!this.previews.enabled), rr("previews", this.previews.enabled ? "on" : "off"), this.draw(), this.#m();
	}
	setLiveUpdate(e) {
		this.live_update = e, e ? this.compile() : this.#m();
	}
	async openGraph(e) {
		let t = ++this.#t;
		await this.#v(e, async () => {
			let n = await we(e);
			return t === this.#t ? n : null;
		});
	}
	async createLink() {
		let { snippet: e, ...t } = await gr(JSON.parse(JSON.stringify(this.getContent())), this.images);
		return {
			url: function(e) {
				return `${location.origin}${location.pathname}${lr}${e}`;
			}(e),
			...t
		};
	}
	async openLink(e) {
		let t = ++this.#t, n = [], r = await this.#v("The link", async () => {
			let { content: r, missing: i } = await _r(e, this.images);
			return n = i, t === this.#t ? r : null;
		}, e === location.hash);
		return r && n.length && (this.missing_images = n, this.#m()), r;
	}
	forgetMissing() {
		this.missing_images = [], this.#m();
	}
	restoreSaved() {
		let e = this.saved_content;
		return this.forgetSaved(!0), this.#v("The last graph", () => e);
	}
	forgetSaved(e) {
		this.saved_content = null, e || this.#e.forget(), this.#m();
	}
	async #v(e, t, n) {
		try {
			let e = await t();
			return e ? (this.setContent(e), this.missing_images = [], n || yr(), this.#m(), !0) : !1;
		} catch (t) {
			return console.warn(t), this.#r.error?.(`${e} could not be opened: ${t.message || t}`), !1;
		}
	}
	getContent() {
		let e = this.graph.serialize();
		e.format = 1;
		let t = new Set(this.graph._nodes.filter(({ has_errors: e }) => e).map(({ last_serialization: e }) => e.type));
		t.size && (e.missing_nodes = [...t]), e.mesh = this.view.mesh, this.view.camera && (e.camera = this.view.camera);
		for (let t of Object.keys(this.#u)) this.view[t] || (e[t] = !1);
		return e.node_flags = this.view.flags, e.scene_properties = this.graph.scene_properties, e;
	}
	setContent(e) {
		let t = E(e);
		this.history.finish();
		let n = JSON.stringify(this.getContent());
		try {
			this.#y(t), this.#b(t);
		} catch (e) {
			let t = JSON.parse(n);
			throw this.#y(t), this.#b(t), e;
		}
		this.live_update || this.compile(!0, !0), this.history.open();
	}
	#y(e) {
		this.view.mesh = typeof e.mesh == "string" ? e.mesh : this.view.mesh, this.view.camera = ni(e), this.#T(e);
	}
	#b(e) {
		e.node_flags && (this.view.flags = D(this.view.flags, e.node_flags)), this.scene_properties = this.graph.scene_properties = e.scene_properties ? D(this.default_scene_properties, e.scene_properties) : this.default_scene_properties, this.graph.configure({
			...e,
			scene_properties: this.scene_properties
		}), this.#E(), this.#g(), this.#A(this.graph._nodes);
	}
	#x(e, t) {
		let n = this.#f, { scale: r, offset: [i, a] } = n.ds, o = Object.keys(n.selected_nodes);
		if (t || this.#y(e), this.#b(e), t) {
			n.ds.scale = r, n.ds.offset[0] = i, n.ds.offset[1] = a;
			let e = o.map((e) => this.graph.getNodeById(e)).filter(Boolean);
			e.length && (n.selectNodes(e), this.select(e.at(-1)));
		}
		this.draw();
	}
	pickGraph(e) {
		this.#r.graph?.({ node: e });
	}
	async setMaterial(e, t) {
		await this.#w(t, async () => this.#S(e, t.replace(/_/g, " "), E(await T(t)), t));
	}
	async setMaterialFromFile(e, t) {
		await this.#w(t.name, async () => this.#S(e, l.removeExtension(t.name), E(JSON.parse(await t.text())), ""));
	}
	#S(e, t, n, r) {
		e.graph === this.graph && (e.setMaterial(this.graph.addMaterial(t, n, r)), this.graph.updateExecutionOrder(), this.select(e), this.draw());
	}
	async updateMaterial(e) {
		let t = e.properties.material, n = this.graph.getMaterial(t)?.source || (await w("graph")).find((e) => e.replace(/_/g, " ") === t);
		n ? await this.#w(t, async () => this.#C(e, E(await T(n)))) : this.#r.file?.({ node: e });
	}
	async updateMaterialFromFile(e, t) {
		await this.#w(t.name, async () => this.#C(e, E(JSON.parse(await t.text()))));
	}
	#C(e, t) {
		e.graph === this.graph && (this.graph.updateMaterial(e.properties.material, t), this.select(e), this.draw());
	}
	async #w(e, t) {
		try {
			await t();
		} catch (t) {
			console.warn(t), this.#r.error?.(`${e} could not be used as a material: ${t.message || t}`);
		}
	}
	clear() {
		return this.openGraph("empty_graph.json");
	}
	#T(e) {
		for (let [t, n] of Object.entries(this.#u)) this.view[t] = typeof e[t] == "boolean" ? e[t] : n;
	}
	get based_on() {
		let e = this.graph.findNodesByType("core/Output")[0]?.properties.based_on;
		return typeof e == "string" ? e.trim() : "";
	}
	saveGraph() {
		return {
			name: "graph.json",
			url: `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(this.getContent()))}`
		};
	}
	exportShader() {
		let e = this.graph.shader_output;
		if (!e) return null;
		this.live_update && (e = this.graph.generateShader(this.graph.shader_target), this.#_(e));
		let { name: t, content: n } = this.graph.shader_target.exportFile(e, this.view.flags);
		return {
			name: t,
			url: `data:text/javascript;charset=utf-8,${encodeURIComponent(n)}`
		};
	}
	setMesh(e) {
		this.view.mesh = e;
	}
	toggleGrid() {
		this.view.show_grid = this.#u.show_grid = !this.view.show_grid;
	}
	toggleSkybox() {
		this.view.show_skybox = this.#u.show_skybox = !this.view.show_skybox;
	}
	get has_lighting() {
		return !!this.#a?.has_lighting;
	}
	toggleLight() {
		this.view.show_light = !this.view.show_light, this.#m();
	}
	toggleEnvironment() {
		this.view.show_environment = !this.view.show_environment, this.#m();
	}
	async dropMesh(e) {
		if (!e || !this.#a || !/\.obj$/i.test(e.name)) return;
		let t = await e.text();
		this.#a.addMesh("drop_mesh", t), this.#d = t, this.view.mesh = "drop_mesh";
	}
	#E() {
		let e = this.scene_properties.environment_name, t = this.images.cubemap.find((t) => l.removeExtension(t) === e) || `${Er}.jpg`;
		l.removeExtension(t) !== this.textures.environment && this.textures.setEnvironment(l.removeExtension(t), Ce.cubemap + t);
	}
	setEnvironment(e) {
		this.scene_properties.environment_name = l.removeExtension(e), this.textures.setEnvironment(this.scene_properties.environment_name, Ce.cubemap + e), this.previews.update(), this.#m();
	}
	async settle() {
		await this.ready;
		let e = (this.graph.shader_output?.samplers || []).map(({ name: e }) => e);
		await this.textures.wait(e) && await this.#a.material_result;
	}
	async capturePreview(e, t) {
		await this.settle(), this.#a.render(t ? {
			...this.view,
			show_grid: !1,
			show_skybox: !1
		} : this.view);
		let n = this.#a.canvas, r = document.createElement("canvas");
		r.width = Math.min(e, n.width), r.height = Math.max(1, Math.round(r.width * n.height / n.width));
		let i = r.getContext("2d");
		return i.imageSmoothingQuality = "high", i.drawImage(n, 0, 0, r.width, r.height), this.#a.render(this.view), r;
	}
	async captureNodes(e) {
		return this.has_previews ? (await this.settle(), this.previews.capture(e, () => this.#a.render(this.view))) : e.map(() => null);
	}
	select(e) {
		this.details = {
			id: this.details.id + 1,
			node: e,
			rows: e ? b(e) : []
		}, this.#m();
	}
	setNodeProperty(e, t, n) {
		e.properties[t.name] = n, t.callback && e[t.callback](), t.name === "is_global" ? (n ? this.#D(e) : this.#O(e), this.compile(!1, !0)) : e.properties.is_global !== !0 && !e.isLiveProperty?.(t.name) ? this.compile(!1, !0) : this.draw(), this.#m();
	}
	setSetting(e, t, n) {
		e[t] = n, this.#m();
	}
	reloadSettings() {
		++this.settings_id, this.#m();
	}
	setTexture({ kind: e, properties: t }, n) {
		t.name = l.removeExtension(n), t.texture_url = Ce[e] + n, this.compile(!1, !0);
	}
	#D(e) {
		this.globals = [...this.globals, {
			node: e,
			title: e.properties.global_name || e.title + e.id,
			rows: b(e)
		}];
	}
	#O(e) {
		this.globals = this.globals.filter((t) => t.node !== e);
	}
	#k(e) {
		this.#O(e), this.select(null);
	}
	#A(e) {
		this.scene_properties.environment_name ??= "default", this.globals = [];
		for (let t of e) {
			if (!t.properties.is_global) continue;
			this.#D(t);
			let e = t.options?.is_global?.callback;
			e && t[e]();
		}
		++this.settings_id, this.select(null);
	}
};
function ni({ camera: e }) {
	return Array.isArray(e) && e.length === 3 && e.every(Number.isFinite) ? e : null;
}
function ri(e) {
	let { paddingLeft: t, paddingRight: n, paddingTop: r, paddingBottom: i } = getComputedStyle(e);
	return [e.clientWidth - parseFloat(t) - parseFloat(n), e.clientHeight - parseFloat(r) - parseFloat(i)];
}
// src/ui/useEditor.js
var A = i(), ii = A.createContext(null);
function ai() {
	let e = A.useContext(ii);
	return A.useSyncExternalStore(e.subscribe, e.getVersion), e;
}
// node_modules/react/cjs/react-jsx-runtime.production.js
var oi = /* @__PURE__ */ e(((e) => {
	var t = Symbol.for("react.transitional.element");
	function n(e, n, r) {
		var i = null;
		if (r !== void 0 && (i = "" + r), n.key !== void 0 && (i = "" + n.key), "key" in n) for (var a in r = {}, n) a !== "key" && (r[a] = n[a]);
		else r = n;
		return n = r.ref, {
			$$typeof: t,
			type: e,
			key: i,
			ref: n === void 0 ? null : n,
			props: r
		};
	}
	e.Fragment = Symbol.for("react.fragment"), e.jsx = n, e.jsxs = n;
})), 
// src/ui/layout/Panel.jsx
j = (/* @__PURE__ */ e(((e, t) => {
	t.exports = oi();
})))();
function si({ area: e, tabs: t, active: n, onSelect: r, className: i = "", onDrop: a, children: o }) {
	let s = e ? {
		left: e.x,
		top: e.y,
		width: e.width,
		height: e.height
	} : { display: "none" };
	return /* @__PURE__ */ j.jsxs("div", {
		className: "absolute z-120 flex flex-col",
		style: s,
		onDragOver: a && ((e) => e.preventDefault()),
		onDrop: a,
		children: [/* @__PURE__ */ j.jsx("div", {
			className: "shrink-0 cursor-default overflow-hidden pt-[4px] pr-[5px] font-tab text-[11px] leading-none",
			children: /* @__PURE__ */ j.jsx("div", {
				className: "flex border-b border-line px-[7px]",
				children: t.map((e) => /* @__PURE__ */ j.jsx(ci, {
					...e,
					active: e.id === n,
					is_narrow: t.length > 2,
					onSelect: () => r?.(e.id)
				}, e.id))
			})
		}), /* @__PURE__ */ j.jsx("div", {
			className: `relative min-h-0 flex-1 overflow-hidden rounded-[4px] bg-panel text-light ${i}`,
			children: o
		})]
	});
}
function ci({ title: e, active: t, is_narrow: n, onSelect: r, onClose: i }) {
	return /* @__PURE__ */ j.jsxs("div", {
		className: "relative -mb-px shrink-0 pt-px pr-px",
		children: [/* @__PURE__ */ j.jsx("div", {
			className: `rounded-t-[4px] border whitespace-nowrap text-center ${n ? "py-[6px] pr-[26px] pl-[11px]" : i ? "py-[6px] pr-[50px] pl-[20px]" : "pt-[3px] pr-[56px] pb-[5px] pl-[21px]"}
            ${t ? "border-line border-b-transparent bg-panel text-text" : "border-[#999] border-b-line bg-button text-light"}`,
			onClick: r,
			children: e
		}), i && /* @__PURE__ */ j.jsx("div", {
			className: "absolute top-[6px] right-[4px] h-[16px] w-[16px] rounded-[9px] border-t-3 border-transparent pl-[5px] text-line opacity-90\n            text-shadow-[1px_1px_1px_#bbb] hover:bg-button hover:text-white",
			title: `Minimize ${e}`,
			onClick: i,
			children: /* @__PURE__ */ j.jsx("span", {
				className: "relative -top-[2px] opacity-60",
				children: "x"
			})
		})]
	});
}
function li({ area: e, side: t, tabs: n }) {
	let r = t === "left" ? "mt-[50px] mb-[105px] -ml-[8px] w-[106px] rotate-90" : "mt-[90px] mb-[110px] -ml-[26px] w-[110px] -rotate-90";
	return /* @__PURE__ */ j.jsx("div", {
		className: "absolute z-120 overflow-hidden",
		style: {
			left: e.x,
			top: e.y,
			width: e.width,
			height: e.height
		},
		children: /* @__PURE__ */ j.jsx("div", {
			className: `absolute h-full overflow-hidden rounded-[4px] bg-back ${t === "left" ? "left-0 p-[6px]" : "right-0"}`,
			style: { width: e.inner_width },
			children: n.map(({ id: e, title: t, onRestore: n }) => /* @__PURE__ */ j.jsx("div", {
				className: `relative z-125 origin-[25%_0%] cursor-default overflow-hidden bg-back font-tab text-[11px] leading-none ${r}`,
				children: /* @__PURE__ */ j.jsx("div", {
					className: "mt-px mr-px -mb-px rounded-t-[4px] border border-line border-b-transparent bg-panel py-[6px] pr-[50px] pl-[20px] text-center whitespace-nowrap text-text",
					onClick: n,
					children: t
				})
			}, e))
		})
	});
}
// src/ui/followMouse.js
function ui(e, t) {
	let n = (t) => {
		t.preventDefault(), e(t);
	}, r = (e) => {
		window.removeEventListener("mousemove", n), window.removeEventListener("mouseup", r), t?.(e);
	};
	window.addEventListener("mousemove", n), window.addEventListener("mouseup", r);
}
// src/ui/layout/Splitter.jsx
function di({ area: e, horizontal: t, limits: n, onMove: r }) {
	let [i, a] = A.useState(null), o = {
		left: e.x,
		top: e.y,
		width: e.width,
		height: e.height
	};
	return i && (o[t ? "top" : "left"] += i), /* @__PURE__ */ j.jsxs(j.Fragment, { children: [/* @__PURE__ */ j.jsx("div", {
		className: `absolute z-121 bg-back ${t ? "cursor-ns-resize" : "cursor-ew-resize"}`,
		style: o,
		onMouseDown: function(e) {
			e.preventDefault();
			let i = t ? e.screenY : e.screenX, [o, s] = n, c = (e) => Math.max(o, Math.min(s, (t ? e.screenY : e.screenX) - i));
			a(0), ui((e) => a(c(e)), (e) => {
				a(null), r(c(e));
			});
		}
	}), i !== null && /* @__PURE__ */ j.jsx("div", { className: `fixed inset-0 z-122 ${t ? "cursor-ns-resize" : "cursor-ew-resize"}` })] });
}
var fi = 27, pi = {
	full_screen: null,
	center: !0,
	columns: {
		left: {
			size: "25%",
			stored: "25%",
			strip: 30,
			groups: ["preview", "details"]
		},
		right: {
			size: 300,
			stored: 300,
			strip: 30,
			groups: ["side"]
		}
	},
	groups: {
		preview: {
			column: "left",
			tabs: ["Preview"],
			active: "Preview",
			minimized: [],
			size: "50%"
		},
		details: {
			column: "left",
			tabs: ["Details"],
			active: "Details",
			minimized: [],
			size: "50%"
		},
		side: {
			column: "right",
			tabs: [
				"Palette",
				"Properties",
				"Prompt"
			],
			active: "Palette",
			minimized: [],
			size: "50%"
		}
	}
}, mi = (e) => e.minimized.length === e.tabs.length;
function hi(e, t) {
	let n = structuredClone(e);
	return t(n), n;
}
function gi(e, t, n) {
	let r = e.groups[t], i = e.columns[r.column];
	r.minimized.includes(n) || r.minimized.push(n), r.active === n && (r.active = r.tabs.find((e) => !r.minimized.includes(e)) || n), mi(r) && r.size !== 20 && (r.stored = r.size, r.size = 20), i.groups.every((t) => mi(e.groups[t])) && i.size !== fi && (i.stored = i.size, i.size = fi);
}
function _i(e, t, n, r = !0) {
	let i = e.groups[t], a = e.columns[i.column];
	i.minimized = i.minimized.filter((e) => e !== n), i.active = n, i.size = i.stored ?? i.size;
	let o = a.groups.length === 1 || a.groups.some((t) => mi(e.groups[t]));
	r && o && (a.size = a.stored);
}
var vi = (e, t, n) => hi(e, (e) => _i(e, t, n));
function yi(e, t) {
	let n = typeof e == "string" ? t * parseFloat(e) / 100 : e;
	return Math.max(Math.trunc(n), 20);
}
function bi(e, t, n) {
	let r = n - 51, i = yi(e.columns.left.size, t), a = yi(e.columns.right.size, t), o = {
		center: null,
		groups: {},
		strips: {},
		splitters: []
	};
	e.center && (o.center = {
		x: i + 7,
		y: 51,
		width: t - i - a - 14,
		height: r
	}), o.splitters.push({
		id: "left",
		x: i,
		y: 51,
		width: 7,
		height: r
	}), o.splitters.push({
		id: "right",
		x: t - a - 7,
		y: 51,
		width: 7,
		height: r
	});
	for (let [n, s, c] of [[
		"left",
		0,
		i
	], [
		"right",
		t - a,
		a
	]]) {
		let t = e.columns[n], i = t.groups.map((t) => [t, e.groups[t]]), a = {
			x: s,
			width: c
		};
		if (i.some(([, e]) => e.minimized.length)) {
			let e = Math.max(t.strip, 20), i = n === "left", l = Math.min(e, c);
			o.strips[n] = {
				x: i ? s : s + c - l,
				y: 51,
				width: l,
				inner_width: e,
				height: r
			}, c > e + 7 && o.splitters.push({
				id: `${n}_strip`,
				x: i ? s + e : s + c - e - 7,
				y: 51,
				width: 7,
				height: r
			}), i && (a.x += e + 7), a.width -= e + 7;
		}
		let [l, u] = i.filter(([, e]) => !mi(e));
		if (!l) continue;
		let d = u ? yi(u[1].size, r) : 0, f = u ? r - d - 7 : r;
		o.groups[l[0]] = {
			...a,
			y: 51,
			height: f
		}, u && (o.groups[u[0]] = {
			...a,
			y: 51 + f + 7,
			height: d
		}, o.splitters.push({
			id: "details",
			horizontal: !0,
			...a,
			y: 51 + f,
			height: 7
		}));
	}
	return o;
}
function xi(e, t, n) {
	let r = yi(e, n) + t;
	return typeof e == "string" ? `${Math.floor(r * 100 / n * 100) / 100}%` : r;
}
// src/ui/overlays/GraphTools.jsx
function Si({ id: e, icon: t, title: n, disabled: r, onClick: i }) {
	return /* @__PURE__ */ j.jsx("button", {
		type: "button",
		id: e,
		title: n,
		"aria-label": n,
		disabled: r,
		onClick: i,
		className: "h-[24px] w-[26px] cursor-pointer rounded-[3px] border-0 bg-back/80 bg-none! text-[14px] text-text hover:text-bright disabled:cursor-default disabled:opacity-40",
		children: /* @__PURE__ */ j.jsx("i", { className: `fa ${t}` })
	});
}
function Ci({ onClose: e }) {
	let t = ai(), [n, r] = A.useState(""), [i, a] = A.useState(0), o = A.useRef(null);
	A.useEffect(() => o.current.focus(), []);
	let s = t.findNodes(n);
	function c(e, n) {
		a(n), e.length && t.showNode(e[n]);
	}
	return /* @__PURE__ */ j.jsxs("div", {
		id: "find",
		className: "flex h-[24px] items-center rounded-[3px] bg-back/95 font-row text-[12px] text-text",
		children: [/* @__PURE__ */ j.jsx("input", {
			ref: o,
			type: "search",
			placeholder: "find a node",
			"aria-label": "Find a node",
			value: n,
			onKeyDown: function(t) {
				t.key === "Escape" && e(), t.key === "Enter" && s.length && c(s, (i + (t.shiftKey ? s.length - 1 : 1)) % s.length);
			},
			onChange: ({ target: e }) => {
				r(e.value), c(t.findNodes(e.value), 0);
			},
			className: "search h-full w-[150px] border-0 bg-transparent px-[8px] text-light outline-none"
		}), /* @__PURE__ */ j.jsx("span", {
			id: "find_count",
			className: "min-w-[38px] pr-[8px] text-right",
			children: n.trim() && (s.length ? `${Math.min(i, s.length - 1) + 1}/${s.length}` : "0")
		})]
	});
}
function wi({ hidden: e, is_finding: t, onFind: n }) {
	let r = ai(), { history: i } = r;
	return A.useSyncExternalStore(i.subscribe, i.getVersion), /* @__PURE__ */ j.jsxs("div", {
		id: "graph_tools",
		className: `absolute top-[12px] right-[12px] flex gap-[3px] ${e ? "hidden" : ""}`,
		children: [
			t && /* @__PURE__ */ j.jsx(Ci, { onClose: () => n(!1) }),
			/* @__PURE__ */ j.jsx(Si, {
				id: "undo",
				icon: "fa-undo",
				title: "Undo (Ctrl+Z)",
				disabled: !i.can_undo,
				onClick: () => i.undo()
			}),
			/* @__PURE__ */ j.jsx(Si, {
				id: "redo",
				icon: "fa-repeat",
				title: "Redo (Ctrl+Shift+Z)",
				disabled: !i.can_redo,
				onClick: () => i.redo()
			}),
			/* @__PURE__ */ j.jsx(Si, {
				id: "zoom_fit",
				icon: "fa-arrows-alt",
				title: "See everything, or what is selected (F)",
				onClick: () => r.zoomToFit()
			}),
			/* @__PURE__ */ j.jsx(Si, {
				id: "arrange",
				icon: "fa-sitemap",
				title: "Reorganize the nodes",
				onClick: () => r.arrange()
			}),
			/* @__PURE__ */ j.jsx(Si, {
				id: "find_node",
				icon: "fa-search",
				title: "Find a node (Ctrl+F)",
				onClick: () => n(!t)
			})
		]
	});
}
// src/ui/overlays/MaterialError.jsx
function Ti() {
	let { material_error: e } = ai();
	return e ? /* @__PURE__ */ j.jsxs("div", {
		id: "material_error",
		role: "alert",
		className: "absolute inset-x-[12px] top-[44px] max-h-[40%] overflow-auto rounded-[3px] border border-[#a33] bg-[#3a1c1c]/95 px-[8px] py-[6px]\n        font-row text-[11px] leading-[150%] text-[#f0b0b0] wrap-anywhere",
		children: [/* @__PURE__ */ j.jsx("div", {
			className: "font-bold",
			children: "The material does not compile"
		}), /* @__PURE__ */ j.jsx("div", {
			className: "whitespace-pre-wrap",
			children: String(e)
		})]
	}) : null;
}
// src/ui/overlays/Notice.jsx
function Ei({ id: e, children: t, action: n, onClose: r }) {
	return /* @__PURE__ */ j.jsxs("div", {
		id: e,
		role: "status",
		className: "flex items-center gap-[10px] rounded-[3px] border border-line bg-back/95 px-[10px] py-[6px] font-row text-[12px] text-light",
		children: [
			/* @__PURE__ */ j.jsx("span", {
				className: "min-w-0 wrap-anywhere",
				children: t
			}),
			n && /* @__PURE__ */ j.jsx("button", {
				type: "button",
				className: "shrink-0 cursor-pointer rounded-[3px] px-[8px] py-[3px]",
				onClick: n.onClick,
				children: n.label
			}),
			/* @__PURE__ */ j.jsx("button", {
				type: "button",
				title: "Close",
				"aria-label": "Close",
				className: "shrink-0 cursor-pointer border-0 bg-none! bg-transparent px-[4px] text-text hover:text-bright",
				onClick: r,
				children: "x"
			})
		]
	});
}
function ea({ area: e }) {
	let t = ai(), [n, r] = A.useState(null);
	if (A.useEffect(() => {
		let n = e.current, i = null, a = () => {
			let e = i && t.readPreview(i.x, i.y);
			r((t) => e ? {
				...i,
				color: e
			} : t && null);
		}, o = ({ clientX: e, clientY: t, buttons: n }) => {
			i = n ? null : {
				x: e,
				y: t
			}, a();
		}, s = () => {
			i = null, a();
		};
		n.addEventListener("mousemove", o, !0), n.addEventListener("mousedown", s, !0), n.addEventListener("mouseleave", s);
		let c = setInterval(() => {
			i && a();
		}, 100);
		return () => {
			clearInterval(c), n.removeEventListener("mousemove", o, !0), n.removeEventListener("mousedown", s, !0), n.removeEventListener("mouseleave", s);
		};
	}, [t]), !n) return null;
	let { x: i, y: a, color: o } = n;
	return /* @__PURE__ */ j.jsxs("div", {
		id: "pixel_value",
		className: "pointer-events-none fixed z-1000 flex items-center gap-[6px] rounded-[3px] border border-line bg-back/95 px-[7px] py-[3px] font-row text-[11px] whitespace-nowrap text-light",
		style: {
			left: Math.min(i + 14, window.innerWidth - 130),
			top: a > 40 ? a - 30 : a + 20
		},
		children: [/* @__PURE__ */ j.jsx("span", {
			className: "h-[10px] w-[10px] border border-line",
			style: { background: `rgb(${o})` }
		}), o.join(", ")]
	});
}
// src/ui/panels/Code.jsx
function ta({ id: e, language: t, text: n }) {
	let r = A.useRef(null);
	return A.useLayoutEffect(() => {
		r.current.className = t, r.current.textContent = n, _.highlightBlock(r.current);
	}, [t, n]), /* @__PURE__ */ j.jsx("pre", {
		className: "mt-0",
		children: /* @__PURE__ */ j.jsx("code", {
			id: e,
			ref: r
		})
	});
}
function na({ hidden: e }) {
	let { code: t } = ai();
	return /* @__PURE__ */ j.jsx("div", {
		id: "code",
		className: `scroll-thin h-[calc(100%+6px)] overflow-auto ${e ? "hidden" : ""}`,
		children: t && /* @__PURE__ */ j.jsx("div", {
			className: "font-row text-[11px] text-text",
			children: t.parts.map((e) => /* @__PURE__ */ j.jsxs("div", { children: [/* @__PURE__ */ j.jsxs("div", {
				className: "h-[27px] overflow-hidden border-b border-line bg-title pl-[22px] leading-[27px]",
				children: [
					e.title,
					" (",
					t.label,
					")"
				]
			}), /* @__PURE__ */ j.jsx(ta, { ...e })] }, e.id))
		})
	});
}
function ra({ title: e, nested: t, hidden: n, children: r }) {
	let [i, a] = A.useState(!1);
	return /* @__PURE__ */ j.jsx("li", {
		className: `folder ${t ? "pl-[20px]" : ""}`,
		children: /* @__PURE__ */ j.jsx("div", { children: /* @__PURE__ */ j.jsxs("ul", {
			className: `m-0 w-full list-none p-0 ${i ? "[&_li:not(.title)]:h-0 [&_li:not(.title)]:overflow-hidden [&_li:not(.title)]:border-x-0" : ""} ${n ? "hidden" : ""}`,
			children: [/* @__PURE__ */ j.jsx("li", {
				className: "title -ml-[4px] h-[27px] cursor-pointer overflow-hidden border-b border-line bg-title bg-no-repeat pl-[22px] leading-[27px]",
				style: {
					backgroundImage: "url(data:image/gif;base64,R0lGODlhBQAFAJEAAP////Pz8////////yH5BAEAAAIALAAAAAAFAAUAAAIIlI+hKgFxoCgAOw==)",
					backgroundPosition: "10px 10px"
				},
				onClick: () => a(!i),
				children: e
			}), r]
		}) })
	});
}
function ia({ id: e, className: t = "", children: n }) {
	return /* @__PURE__ */ j.jsx("div", {
		id: e,
		className: `font-row text-[11px] leading-[normal] text-text ${t}`,
		children: /* @__PURE__ */ j.jsx("ul", {
			className: "m-0 w-full list-none p-0",
			children: n
		})
	});
}
// src/ui/controls/Row.jsx
var aa = {
	number: "border-l-3 border-l-number",
	string: "border-l-3 border-l-string",
	choice: "border-l-3 border-l-string",
	graph: "border-l-3 border-l-string",
	color: "border-l-3 border-l-string",
	boolean: "border-l-3 border-l-boolean cursor-pointer"
};
function oa({ type: e, name: t, color: n, onClick: r, children: i }) {
	return /* @__PURE__ */ j.jsx("li", {
		className: `cr h-[27px] transition-[height] duration-100 ease-out overflow-hidden bg-panel leading-[27px] ${aa[e]}`,
		style: n && { borderLeftColor: n },
		onClick: r,
		children: /* @__PURE__ */ j.jsxs("div", {
			className: "flex",
			children: [/* @__PURE__ */ j.jsx("span", {
				className: `w-2/5 shrink-0 overflow-hidden pl-[12px] text-ellipsis ${r ? "cursor-pointer" : "cursor-default"}`,
				children: t
			}), /* @__PURE__ */ j.jsx("div", {
				className: "group w-3/5",
				children: i
			})]
		})
	});
}
function sa({ name: e, onClick: t, hidden: n, ...r }) {
	return /* @__PURE__ */ j.jsx("li", {
		className: `cr h-[27px] transition-[height] duration-100 ease-out cursor-pointer overflow-hidden border-y border-t-title border-b-button bg-button leading-[27px]
        hover:border-b-accent hover:bg-[#3a3a3a] ${n ? "hidden" : ""}`,
		onClick: t,
		children: /* @__PURE__ */ j.jsx("span", {
			className: "block w-full overflow-hidden pl-[12px] text-ellipsis",
			...r,
			children: e
		})
	});
}
// src/ui/controls/color.js
function ca(e) {
	let t = /^#([\da-f])([\da-f])([\da-f])$/i.exec(e);
	if (t) return `#${t.slice(1).map((e) => e + e).join("")}`.toLowerCase();
	if (/^#[\da-f]{6}$/i.test(e)) return e.toLowerCase();
	let n = /^rgb\(\s*(.+)\s*,\s*(.+)\s*,\s*(.+)\s*\)/.exec(e);
	if (!n) return null;
	let r = n.slice(1).map(parseFloat);
	return r.some(Number.isNaN) ? null : la(r);
}
function la(e) {
	return `#${e.map((e) => Math.max(0, Math.min(255, Math.trunc(e))).toString(16).padStart(2, "0")).join("")}`;
}
function ua({ h: e, s: t, v: n }) {
	let r = e / 60 - Math.floor(e / 60), i = n * (1 - t), a = n * (1 - r * t), o = n * (1 - (1 - r) * t);
	return la([
		[
			n,
			o,
			i
		],
		[
			a,
			n,
			i
		],
		[
			i,
			n,
			o
		],
		[
			i,
			a,
			n
		],
		[
			o,
			i,
			n
		],
		[
			n,
			i,
			a
		]
	][Math.floor(e / 60) % 6].map((e) => e * 255));
}
function da(e, t = 0) {
	let [n, r, i] = [
		1,
		3,
		5
	].map((t) => parseInt(e.slice(t, t + 2), 16)), a = Math.max(n, r, i), o = a - Math.min(n, r, i);
	if (!o) return {
		h: t,
		s: 0,
		v: a / 255
	};
	let s = n === a ? (r - i) / o : r === a ? 2 + (i - n) / o : 4 + (n - r) / o;
	return {
		h: (s < 0 ? s + 6 : s) * 60,
		s: o / a,
		v: a / 255
	};
}
function fa(e, t = -1e400, n = 1e400) {
	return Math.max(t, Math.min(n, e));
}
// src/ui/controls/fields.jsx
var pa = "text-[10px] rounded-[3px] border-0 bg-button text-field outline-none", ma = `${pa} float-right mt-[4px] p-[3px] hover:bg-title focus:bg-title focus:text-white`;
function ha({ value: e, onChange: t, onFinish: n }) {
	let r = A.useRef(null);
	return A.useLayoutEffect(() => {
		r.current !== document.activeElement && (r.current.value = e);
	}), /* @__PURE__ */ j.jsx("input", {
		ref: r,
		type: "text",
		className: `${ma} w-full`,
		defaultValue: e,
		onInput: (e) => t(e.target.value),
		onKeyDown: (e) => {
			e.key === "Enter" && e.target.blur();
		},
		onBlur: n
	});
}
function ga({ value: e, initial: t, min: n, max: r, onChange: i, onFinish: a, className: o = "w-full" }) {
	let s = ai(), c = A.useRef(null), l = A.useRef(!1), u = A.useRef(!1), d = A.useRef(-1), f = t === 0 || !Number.isFinite(t) ? 1 : 10 ** Math.floor(Math.log10(Math.abs(t))) / 10, p = A.useRef(e);
	p.current = e;
	let m = (e) => {
		let t = l.current || d.current === s.getVersion();
		c.current.value = t ? e : function(e, t) {
			return Math.round(e * 10 ** t) / 10 ** t;
		}(e, function(e) {
			return e.toString().split(".")[1]?.length || 0;
		}(f));
	};
	A.useLayoutEffect(() => m(e));
	function h(e) {
		let t = fa(e, n, r);
		p.current = t, i(t), m(t);
	}
	function g() {
		let e = parseFloat(c.current.value);
		Number.isNaN(e) || h(e);
	}
	return /* @__PURE__ */ j.jsx("input", {
		ref: c,
		type: "text",
		className: `${ma} ${o}`,
		onInput: () => {
			u.current = !0;
		},
		onKeyDown: function(e) {
			e.key === "Enter" && (l.current = !0, e.target.blur(), l.current = !1);
		},
		onBlur: function() {
			u.current && g(), g(), u.current = !1, a?.(), m(p.current), l.current && (d.current = s.getVersion());
		},
		onMouseDown: function(e) {
			let t = e.clientY;
			ui((e) => {
				h(p.current + (t - e.clientY) * f), t = e.clientY;
			});
		}
	});
}
function _a(e) {
	let { value: t, min: n, max: r, onChange: i, onFinish: a } = e, o = A.useRef(null);
	return /* @__PURE__ */ j.jsxs(j.Fragment, { children: [/* @__PURE__ */ j.jsx("div", {
		ref: o,
		className: "slider group/slider float-left mt-[4px] -ml-[5px] h-[19px] w-[66%] cursor-ew-resize overflow-hidden bg-line hover:bg-[#666]",
		onMouseDown: function(e) {
			let t = (e) => {
				let { left: t, width: a } = o.current.getBoundingClientRect();
				i(fa(n + (r - n) * (e.clientX - t) / a, n, r));
			};
			e.preventDefault(), t(e), ui(t, a);
		},
		children: /* @__PURE__ */ j.jsx("div", {
			className: "h-full bg-[#777] group-hover/slider:bg-[#999]",
			style: { width: `${(t - n) / (r - n) * 100}%` }
		})
	}), /* @__PURE__ */ j.jsx(ga, {
		...e,
		className: "w-[30%]"
	})] });
}
function va({ value: e, onChange: t }) {
	return /* @__PURE__ */ j.jsx("input", {
		type: "checkbox",
		className: "mt-[9px] cursor-pointer",
		checked: e === !0,
		onChange: () => t(!e),
		onClick: (e) => e.stopPropagation()
	});
}
function ya({ value: e, choices: t, onChange: n }) {
	return /* @__PURE__ */ j.jsx("select", {
		className: `${pa} mt-[5px] w-[99%]`,
		value: e,
		onChange: (e) => n(e.target.value),
		children: t.map((e) => /* @__PURE__ */ j.jsx("option", { children: e }, e))
	});
}
function ba({ value: e, onClick: t }) {
	return /* @__PURE__ */ j.jsx("button", {
		type: "button",
		className: `${pa} mt-[4px] h-[19px] w-[99%] cursor-pointer overflow-hidden px-[4px] text-left text-ellipsis whitespace-nowrap hover:bg-title`,
		onClick: t,
		children: e || "Choose a graph..."
	});
}
function xa({ value: e, onChange: t }) {
	let n = A.useRef(null), r = A.useRef(null), i = A.useRef(null), [a, o] = A.useState(!1), [s, c] = A.useState(() => da(ca(e) || "#000000")), l = ca(e) || ua(s), u = ua(s) === l ? s : da(l, s.h), d = u.v < .5 || u.s > .5;
	A.useLayoutEffect(() => {
		n.current.value = l;
	});
	function f() {
		let e = ca(n.current.value);
		e && t(e), n.current.value = e || l;
	}
	function p(e, n, r) {
		e.preventDefault();
		let i = u, a = (e) => {
			let { left: a, top: o } = n.current.getBoundingClientRect();
			i = {
				...i,
				...r(fa((e.clientX - a) / 102, 0, 1), 1 - fa((e.clientY - o) / 102, 0, 1))
			}, c(i), t(ua(i));
		};
		o(!0), a(e), ui(a, () => o(!1));
	}
	let m = (e) => p(e, r, (e, t) => ({
		s: e,
		v: t
	}));
	return /* @__PURE__ */ j.jsxs(j.Fragment, { children: [/* @__PURE__ */ j.jsx("input", {
		ref: n,
		type: "text",
		className: "float-right mt-[4px] w-full rounded-[3px] border-0 p-[3px] text-center text-[10px] font-bold outline-none",
		style: {
			backgroundColor: l,
			color: d ? "#fff" : "#000",
			textShadow: `0 1px 1px rgba(${d ? "0,0,0" : "255,255,255"},.7)`
		},
		onKeyDown: (e) => {
			e.key === "Enter" && f();
		},
		onBlur: f
	}), /* @__PURE__ */ j.jsxs("div", {
		className: `selector absolute z-10 mt-[20px] -ml-[9px] h-[102px] w-[122px] bg-back p-[3px] shadow-[0px_1px_3px_rgba(0,0,0,0.3)] group-hover:block ${a ? "block" : "hidden"}`,
		children: [
			/* @__PURE__ */ j.jsx("div", {
				className: "absolute z-1 h-[12px] w-[12px] rounded-[12px] border-2 shadow-[0px_1px_3px_rgba(0,0,0,0.5)]",
				onMouseDown: m,
				style: {
					marginLeft: 100 * u.s - 7,
					marginTop: 100 * (1 - u.v) - 7,
					backgroundColor: l,
					borderColor: d ? "#fff" : "#000"
				}
			}),
			/* @__PURE__ */ j.jsx("div", {
				ref: r,
				className: "saturation-field mr-px inline-block h-[100px] w-[100px] cursor-pointer border border-line",
				onMouseDown: m,
				style: { background: `linear-gradient(to right, #fff, ${ua({
					h: u.h,
					s: 1,
					v: 1
				})})` },
				children: /* @__PURE__ */ j.jsx("div", { className: "h-full w-full bg-[linear-gradient(to_bottom,rgba(0,0,0,0),#000)]" })
			}),
			/* @__PURE__ */ j.jsx("div", {
				ref: i,
				className: "hue-field inline-block h-[100px] w-[15px] cursor-ns-resize border border-line\n                bg-[linear-gradient(to_bottom,#f00_0%,#f0f_17%,#00f_34%,#0ff_50%,#0f0_67%,#ff0_84%,#f00_100%)]",
				onMouseDown: (e) => p(e, i, (e, t) => ({ h: t * 360 })),
				children: /* @__PURE__ */ j.jsx("div", {
					className: "absolute z-1 h-[2px] w-[15px] border-r-4 border-white",
					style: { marginTop: (1 - u.h / 360) * 100 }
				})
			})
		]
	})] });
}
// src/ui/controls/PropertyRow.jsx
function Sa({ object: e, row: t, onChange: n, onFinish: r, onPickGraph: i }) {
	let { name: a, type: o, min: s, max: c, choices: l } = t, u = e[a], d = (e) => {
		n(e), r?.();
	};
	return o === "function" ? /* @__PURE__ */ j.jsx(sa, {
		name: a,
		onClick: () => u.call(e)
	}) : o === "boolean" ? /* @__PURE__ */ j.jsx(oa, {
		type: o,
		name: a,
		onClick: () => d(!u),
		children: /* @__PURE__ */ j.jsx(va, {
			value: u,
			onChange: d
		})
	}) : o === "choice" ? /* @__PURE__ */ j.jsx(oa, {
		type: o,
		name: a,
		children: /* @__PURE__ */ j.jsx(ya, {
			value: u,
			choices: l,
			onChange: d
		})
	}) : o === "graph" ? /* @__PURE__ */ j.jsx(oa, {
		type: o,
		name: "graph",
		children: /* @__PURE__ */ j.jsx(ba, {
			value: u,
			onClick: i
		})
	}) : o === "color" ? /* @__PURE__ */ j.jsx(oa, {
		type: o,
		name: a,
		color: ca(u),
		children: /* @__PURE__ */ j.jsx(xa, {
			value: u,
			onChange: n
		})
	}) : o === "string" ? /* @__PURE__ */ j.jsx(oa, {
		type: o,
		name: a,
		children: /* @__PURE__ */ j.jsx(ha, {
			value: u,
			onChange: n,
			onFinish: r
		})
	}) : o === "number" ? /* @__PURE__ */ j.jsx(oa, {
		type: o,
		name: a,
		children: /* @__PURE__ */ j.jsx(s !== void 0 && c !== void 0 ? _a : ga, {
			value: u,
			initial: t.value,
			min: s,
			max: c,
			onChange: n,
			onFinish: r
		})
	}) : null;
}
// src/ui/panels/NodeHelp.jsx
function Ca({ title: e, rows: t }) {
	return t.length ? /* @__PURE__ */ j.jsxs(j.Fragment, { children: [/* @__PURE__ */ j.jsx("div", {
		className: "mt-[8px] font-bold text-light",
		children: e
	}), /* @__PURE__ */ j.jsx("dl", {
		className: "m-0",
		children: t.map(([e, t]) => /* @__PURE__ */ j.jsxs("div", {
			className: "mt-[3px]",
			children: [/* @__PURE__ */ j.jsx("dt", {
				className: "inline text-light",
				children: e
			}), /* @__PURE__ */ j.jsxs("dd", {
				className: "m-0 inline",
				children: [": ", t]
			})]
		}, e))
	})] }) : null;
}
function wa({ node: e }) {
	let { use: t, inputs: n, outputs: r, properties: i } = te(e.type);
	if (!t) return null;
	let a = (t, n, r) => (t || []).map((t, i) => [r(e, i), n[i]?.[1]]).filter(([, e]) => e);
	return /* @__PURE__ */ j.jsxs("div", {
		id: "node_help",
		className: "px-[12px] py-[10px] font-row text-[11px] leading-[1.45] text-text",
		children: [
			/* @__PURE__ */ j.jsx("div", {
				className: "font-bold text-light",
				children: l.registered_node_types[e.type].title
			}),
			/* @__PURE__ */ j.jsxs("p", {
				className: "my-[4px]",
				children: [t, "."]
			}),
			/* @__PURE__ */ j.jsx(Ca, {
				title: "Inputs",
				rows: a(e.inputs, n, x)
			}),
			/* @__PURE__ */ j.jsx(Ca, {
				title: "Outputs",
				rows: a(e.outputs, r, re).filter((t, n) => se(e.outputs[n]))
			}),
			/* @__PURE__ */ j.jsx(Ca, {
				title: "What can be changed",
				rows: Object.entries(i).filter(([t]) => t in e.properties)
			})
		]
	});
}
// src/ui/panels/Details.jsx
function Ta() {
	let e = ai(), { id: t, node: n, rows: r } = e.details;
	return /* @__PURE__ */ j.jsxs("div", {
		className: "scroll-thin h-full overflow-auto",
		children: [/* @__PURE__ */ j.jsx(ia, {
			id: "Details",
			children: r.map((r) => /* @__PURE__ */ j.jsx(Sa, {
				object: n.properties,
				row: r,
				onChange: (t) => e.setNodeProperty(n, r, t),
				onPickGraph: () => e.pickGraph(n),
				onFinish: () => {
					r.reload && e.select(n);
				}
			}, `${t} ${r.name}`))
		}), n && /* @__PURE__ */ j.jsx(wa, { node: n })]
	});
}
// src/ui/panels/Palette.jsx
function Ea({ hidden: e }) {
	let [t] = A.useState(v), [n, r] = A.useState(""), i = ({ title: e, desc: t }) => [e, t].some((e) => e.toLowerCase().includes(n.trim().toLowerCase()));
	return /* @__PURE__ */ j.jsxs("div", {
		id: "palette",
		className: `h-full flex-col ${e ? "hidden" : "flex"}`,
		children: [/* @__PURE__ */ j.jsx("input", {
			type: "search",
			placeholder: "search",
			value: n,
			onChange: (e) => r(e.target.value),
			className: "search mx-[23px] my-[14px] w-4/5 shrink-0 rounded-[3px] border border-title bg-title px-[8px] py-[7px] text-[12px] text-field outline-none\n                placeholder:text-[#777] focus:border-white/10 focus:bg-[#484848] focus:text-text"
		}), /* @__PURE__ */ j.jsx(ia, {
			className: "palette-list scroll-thin min-h-0 flex-1 overflow-auto shadow-[0_0_8px_rgba(0,0,0,0.7)]",
			children: t.map(({ name: e, nodes: t }) => /* @__PURE__ */ j.jsx(ra, {
				title: e,
				hidden: !t.some(i),
				children: t.map((e) => /* @__PURE__ */ j.jsx(sa, {
					name: e.title,
					hidden: !i(e),
					id: e.id,
					title: e.desc,
					draggable: !0,
					onDragStart: (t) => t.dataTransfer.setData("text", e.id)
				}, e.id))
			}, e))
		})]
	});
}
// src/ui/panels/Preview.jsx
var eo = [
	[
		"sphere",
		"fa-globe",
		"Sphere"
	],
	[
		"box",
		"fa-cube",
		"Cube"
	],
	[
		"plane",
		"fa-square-o",
		"Plane"
	],
	[
		"floor",
		"fa-minus",
		"Floor"
	],
	[
		"pool",
		"fa-tint",
		"Pool, to see through water"
	],
	[
		"torus",
		"fa-circle-o",
		"Torus"
	],
	[
		"lee",
		"fa-user",
		"Lee"
	],
	[
		"suzanne",
		"fa-smile-o",
		"Suzanne"
	],
	[
		"grass",
		"fa-leaf",
		"Blade of grass"
	]
];
function to({ id: e, icon: t, title: n, is_off: r, onClick: i }) {
	return /* @__PURE__ */ j.jsx("div", {
		className: "float-left mr-[7px] cursor-pointer font-bar text-[16px] font-bold text-text hover:text-bright",
		children: /* @__PURE__ */ j.jsx("a", {
			id: e,
			title: n,
			"aria-pressed": r === void 0 ? void 0 : !r,
			className: r ? "opacity-40" : "",
			onClick: i,
			children: /* @__PURE__ */ j.jsx("i", { className: `fa ${t}` })
		})
	});
}
function no() {
	let { based_on: e } = ai();
	return e ? /* @__PURE__ */ j.jsxs("div", {
		id: "credits",
		className: "absolute bottom-[12px] left-[12px] max-w-[calc(100%-24px)] rounded-[3px] bg-back/80 px-[7px] py-[4px] font-row text-[11px] text-light wrap-anywhere",
		children: ["based on: ", /^https?:\/\//i.test(e) ? /* @__PURE__ */ j.jsx("a", {
			href: e,
			target: "_blank",
			rel: "noopener noreferrer",
			className: "text-accent hover:text-bright",
			children: e
		}) : e]
	}) : null;
}
function ro() {
	let e = ai();
	return /* @__PURE__ */ j.jsxs("div", {
		id: "mesh-changer",
		className: "absolute top-[15px] right-[15px]",
		children: [
			eo.map(([t, n, r]) => /* @__PURE__ */ j.jsx(to, {
				id: t,
				icon: n,
				title: r,
				onClick: () => e.setMesh(t)
			}, t)),
			/* @__PURE__ */ j.jsx(to, {
				id: "grid",
				icon: "fa-th",
				title: "Toggle Grid",
				onClick: () => e.toggleGrid()
			}),
			/* @__PURE__ */ j.jsx(to, {
				id: "cubemap",
				icon: "fa-file-image-o",
				title: "Toggle Skybox",
				onClick: () => e.toggleSkybox()
			}),
			e.has_lighting && /* @__PURE__ */ j.jsxs(j.Fragment, { children: [/* @__PURE__ */ j.jsx(to, {
				id: "light",
				icon: "fa-lightbulb-o",
				title: "Light, only for the preview",
				is_off: !e.view.show_light,
				onClick: () => e.toggleLight()
			}), /* @__PURE__ */ j.jsx(to, {
				id: "environment",
				icon: "fa-cloud",
				title: "Environment, only for the preview",
				is_off: !e.view.show_environment,
				onClick: () => e.toggleEnvironment()
			})] }),
			/* @__PURE__ */ j.jsx(to, {
				id: "drop_mesh",
				icon: "fa-folder-open",
				title: "Mesh Dropped",
				onClick: () => e.setMesh("drop_mesh")
			})
		]
	});
}
// src/ui/panels/Prompt.jsx
var io = [
	"Old stone with moss on the parts that look up",
	"Painted metal, with rust where the paint is broken",
	"Green glazed ceramic with fine cracks",
	"Lava that moves slowly between dark rocks",
	"Brushed gold with fingerprints"
], ao = (e) => `Make this material with the tools of the shader editor that is open: ${e}. Look at the preview and improve it until it looks right.`;
function oo({ text: e, children: t }) {
	let [n, r] = A.useState(!1);
	return /* @__PURE__ */ j.jsx("button", {
		type: "button",
		className: "shrink-0 cursor-pointer rounded-[3px] px-[8px] py-[3px] text-[11px]",
		onClick: async () => {
			try {
				await navigator.clipboard.writeText(e), r(!0), setTimeout(() => r(!1), 1500);
			} catch {
				window.prompt("Copy this text", e);
			}
		},
		children: n ? "Copied" : t
	});
}
function so({ children: e, action: t }) {
	return /* @__PURE__ */ j.jsxs("div", {
		className: "mt-[14px] mb-[6px] flex items-center justify-between border-b border-line pb-[4px] font-bold text-light",
		children: [e, t]
	});
}
function co({ action: e }) {
	return /* @__PURE__ */ j.jsxs("li", {
		className: "border-b border-title py-[6px]",
		children: [
			/* @__PURE__ */ j.jsx("div", {
				className: e.is_change ? "text-light" : "",
				children: e.text
			}),
			e.error && /* @__PURE__ */ j.jsx("div", {
				className: "mt-[2px] text-[#e0a070] wrap-anywhere",
				children: e.error
			}),
			e.images.length > 0 && /* @__PURE__ */ j.jsx("div", {
				className: "mt-[6px] flex flex-wrap gap-[6px]",
				children: e.images.map(({ title: t, url: n }, r) => /* @__PURE__ */ j.jsxs("figure", {
					className: `m-0 ${e.images.length === 1 ? "w-full" : "w-[78px]"}`,
					children: [/* @__PURE__ */ j.jsx("img", {
						src: n,
						alt: t,
						className: "block w-full rounded-[3px]"
					}), /* @__PURE__ */ j.jsx("figcaption", {
						className: "overflow-hidden text-[10px] text-ellipsis whitespace-nowrap",
						title: t,
						children: t
					})]
				}, r))
			})
		]
	});
}
function lo({ agent: e, hidden: t }) {
	let n = ai();
	A.useSyncExternalStore(e.subscribe, e.getVersion), A.useSyncExternalStore(n.history.subscribe, n.history.getVersion);
	let { actions: r } = e, i = window.location.origin + window.location.pathname;
	return /* @__PURE__ */ j.jsxs("div", {
		id: "Prompt",
		className: `scroll-thin h-full overflow-auto px-[14px] pb-[14px] font-row text-[11px] leading-[1.5] text-text ${t ? "hidden" : ""}`,
		children: [
			/* @__PURE__ */ j.jsx(so, { children: "Make a material with your AI" }),
			e.connection === "ready" ? /* @__PURE__ */ j.jsx("p", {
				id: "agent_state",
				className: "my-[6px]",
				children: "This browser can give the editor to an agent. Ask it for a material, in its own chat."
			}) : /* @__PURE__ */ j.jsxs("div", {
				id: "agent_state",
				children: [
					/* @__PURE__ */ j.jsx("p", {
						className: "my-[6px]",
						children: "The ChatGPT that you already have can use this editor:"
					}),
					/* @__PURE__ */ j.jsxs("ol", {
						className: "my-[6px] pl-[18px]",
						children: [
							/* @__PURE__ */ j.jsx("li", { children: "Open the ChatGPT app of your computer" }),
							/* @__PURE__ */ j.jsx("li", { children: "Open this page in its browser" }),
							/* @__PURE__ */ j.jsx("li", { children: "Ask for a material in the chat" })
						]
					}),
					/* @__PURE__ */ j.jsxs("div", {
						className: "flex items-center gap-[6px]",
						children: [/* @__PURE__ */ j.jsx("code", {
							className: "min-w-0 flex-1 overflow-hidden rounded-[3px] bg-title px-[6px] py-[3px] text-ellipsis whitespace-nowrap",
							children: i
						}), /* @__PURE__ */ j.jsx(oo, {
							text: i,
							children: "Copy"
						})]
					}),
					/* @__PURE__ */ j.jsx("p", {
						className: "my-[6px]",
						children: "It also works with other agents that support WebMCP."
					})
				]
			}),
			/* @__PURE__ */ j.jsx(so, { children: "Ideas" }),
			/* @__PURE__ */ j.jsx("ul", {
				className: "m-0 list-none p-0",
				children: io.map((e) => /* @__PURE__ */ j.jsxs("li", {
					className: "flex items-center justify-between gap-[8px] py-[3px]",
					children: [/* @__PURE__ */ j.jsx("span", { children: e }), /* @__PURE__ */ j.jsx(oo, {
						text: ao(e),
						children: "Copy"
					})]
				}, e))
			}),
			/* @__PURE__ */ j.jsx(so, {
				action: r.length > 0 && /* @__PURE__ */ j.jsxs("span", {
					className: "flex gap-[6px]",
					children: [/* @__PURE__ */ j.jsx("button", {
						type: "button",
						id: "agent_undo",
						disabled: !n.history.can_undo,
						className: "cursor-pointer rounded-[3px] px-[8px] py-[2px] text-[11px] disabled:cursor-default disabled:opacity-40",
						title: "Undo the last change of the graph",
						onClick: () => n.history.undo(),
						children: "Undo"
					}), /* @__PURE__ */ j.jsx("button", {
						type: "button",
						className: "cursor-pointer rounded-[3px] px-[8px] py-[2px] text-[11px]",
						onClick: () => e.forget(),
						children: "Clear list"
					})]
				}),
				children: "What the agent did"
			}),
			r.length ? /* @__PURE__ */ j.jsx("ul", {
				id: "agent_actions",
				className: "m-0 list-none p-0",
				children: r.map((e) => /* @__PURE__ */ j.jsx(co, { action: e }, e.id))
			}) : /* @__PURE__ */ j.jsx("p", {
				className: "my-[6px]",
				children: "Nothing yet. Each thing that it does is written here, and you can undo it."
			})
		]
	});
}
// src/ui/panels/Properties.jsx
var uo = [
	"additive",
	"substractive",
	"multiplicative",
	"alpha_blended",
	"screen"
];
function fo({ object: e, rows: t }) {
	let n = ai();
	return t.map(([t, r]) => /* @__PURE__ */ j.jsx(po, {
		object: e,
		name: t,
		options: r,
		onChange: (r) => n.setSetting(e, t, r)
	}, `${n.settings_id} ${t}`));
}
function po({ object: e, name: t, options: n, onChange: r }) {
	let [i] = A.useState(() => y(e, t, n));
	return /* @__PURE__ */ j.jsx(Sa, {
		object: e,
		row: i,
		onChange: r
	});
}
function mo({ hidden: e, onEnvironment: t }) {
	let n = ai(), { scene_properties: r, view: i } = n, a = {
		min: -1,
		max: 1
	};
	return /* @__PURE__ */ j.jsxs(ia, {
		id: "Properties",
		className: e ? "hidden" : "",
		children: [
			/* @__PURE__ */ j.jsx(ra, {
				title: "Properties",
				children: n.globals.map(({ node: e, title: t, rows: r }) => /* @__PURE__ */ j.jsx(ra, {
					title: t,
					nested: !0,
					children: r.map((t) => /* @__PURE__ */ j.jsx(Sa, {
						object: e.properties,
						row: t,
						onChange: (r) => n.setNodeProperty(e, t, r),
						onFinish: () => {
							t.reload && n.reloadSettings();
						}
					}, t.name))
				}, e.id))
			}),
			/* @__PURE__ */ j.jsx(ra, {
				title: "Lighting",
				children: /* @__PURE__ */ j.jsx(fo, {
					object: r,
					rows: [
						["color", { color: !0 }],
						["light_dir_x", a],
						["light_dir_y", a],
						["light_dir_z", a]
					]
				})
			}),
			/* @__PURE__ */ j.jsxs(ra, {
				title: "Material",
				children: [/* @__PURE__ */ j.jsx(fo, {
					object: i.flags,
					rows: [
						["blending"],
						["blending_mode", { choices: uo }],
						["flip_normals"],
						["two_sided"]
					]
				}), /* @__PURE__ */ j.jsx(fo, {
					object: r,
					rows: [["alpha_threshold", {
						min: 0,
						max: 1
					}]]
				})]
			}),
			/* @__PURE__ */ j.jsxs(ra, {
				title: "Environment",
				children: [/* @__PURE__ */ j.jsx(sa, {
					name: "environment",
					onClick: t
				}), /* @__PURE__ */ j.jsx(fo, {
					object: r,
					rows: [["environment_name"]]
				})]
			})
		]
	});
}
// src/ui/panels/TopBar.jsx
var ho = "float-left box-border w-[96px] cursor-pointer border border-t-0 border-[#111] border-l-button bg-linear-to-b text-center font-bar text-[16px] font-bold leading-[normal]", go = "from-back to-panel text-text hover:from-[#3a3a3a] hover:to-[#4f4f4f] hover:text-bright";
function _o({ icon: e, active: t, children: n, ...r }) {
	return /* @__PURE__ */ j.jsx("div", {
		className: `${ho} ${t ? "from-[#3a3a3a] to-[#4f4f4f] text-bright" : go}`,
		children: /* @__PURE__ */ j.jsxs("a", {
			className: "block px-0 py-[4px] whitespace-nowrap text-inherit no-underline",
			...r,
			children: [/* @__PURE__ */ j.jsx("i", { className: `fa ${e} block! text-center` }), n]
		})
	});
}
function vo({ id: e, icon: t, title: n, value: r, options: i, onChange: a, className: o }) {
	return /* @__PURE__ */ j.jsxs("div", {
		className: `${ho} ${go} cursor-default`,
		children: [/* @__PURE__ */ j.jsx("i", { className: `fa ${t} block! pt-[4px] text-center` }), /* @__PURE__ */ j.jsx("select", {
			id: e,
			title: n,
			"aria-label": n,
			value: r ?? "",
			onChange: (e) => a(e.target.value),
			className: `mb-[4px] rounded-[3px] border border-line bg-button font-bar font-bold text-inherit ${o}`,
			children: i.map((e) => /* @__PURE__ */ j.jsx("option", {
				value: e.id,
				children: e.label
			}, e.id))
		})]
	});
}
function yo(e, t) {
	if (!t) return e.preventDefault();
	e.currentTarget.download = t.name, e.currentTarget.href = t.url;
}
function bo({ is_full_screen: e, onFullScreen: t, onLoad: n, onShare: r, onClear: i, onAbout: a }) {
	let o = ai(), { live_update: s, materials: c } = o;
	return /* @__PURE__ */ j.jsx("div", {
		className: "absolute inset-x-0 top-0 h-[44px] overflow-hidden rounded-[4px] bg-panel text-light",
		children: /* @__PURE__ */ j.jsxs("div", {
			id: "top-buttons",
			className: "ml-[10px]",
			children: [
				/* @__PURE__ */ j.jsx(_o, {
					id: "load_graph",
					icon: "fa-upload",
					onClick: n,
					children: "Load"
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "download_code",
					icon: "fa-download",
					onClick: (e) => yo(e, o.saveGraph()),
					children: "Download"
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "export_code",
					icon: "fa-file-code-o",
					onClick: (e) => yo(e, o.exportShader()),
					children: "Export"
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "share",
					icon: "fa-link",
					onClick: r,
					children: "Share"
				}),
				/* @__PURE__ */ j.jsx(vo, {
					id: "renderer_select",
					icon: "fa-cubes",
					title: "Export as",
					className: "w-[90px] text-[12px]",
					value: o.renderer_id,
					options: o.getRenderers(),
					onChange: (e) => o.chooseRenderer(e)
				}),
				c && /* @__PURE__ */ j.jsx(vo, {
					id: "material_select",
					icon: "fa-adjust",
					title: "Material",
					className: "w-[90px] text-[14px]",
					value: o.material_id,
					options: c,
					onChange: (e) => o.chooseMaterial(e)
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "live_update",
					icon: `fa-refresh ${s ? "fa-spin" : ""}`,
					active: s,
					onClick: () => o.setLiveUpdate(!s),
					children: "Live Update"
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "apply",
					icon: "fa-check-circle",
					onClick: () => o.compile(!0),
					children: "Apply"
				}),
				o.has_previews && /* @__PURE__ */ j.jsx(_o, {
					id: "node_previews",
					icon: o.show_previews ? "fa-eye" : "fa-eye-slash",
					active: o.show_previews,
					onClick: () => o.togglePreviews(),
					children: "Previews"
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "clean_graph",
					icon: "fa-trash-o",
					onClick: i,
					children: "Clean Up"
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "change_layout",
					icon: "fa-desktop",
					onClick: t,
					children: e ? "Edit Graph" : "Full Screen"
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "about",
					icon: "fa-info",
					onClick: a,
					children: "About"
				}),
				/* @__PURE__ */ j.jsx(_o, {
					id: "contact",
					icon: "fa-linkedin-square",
					href: "https://www.linkedin.com/in/victhorlopez/",
					children: "Contact"
				})
			]
		})
	});
}
function xo(e, t) {
	return e = Math.min(e, window.innerWidth - 10), t = Math.min(t, window.innerHeight - 10), {
		left: (window.innerWidth - e) / 2,
		top: (window.innerHeight - t) / 2 * .6,
		width: e,
		height: t
	};
}
function So({ title: e, position: t, onClick: n }) {
	return /* @__PURE__ */ j.jsx("div", {
		className: "float-right mr-[3px] h-[18px] w-[18px] cursor-pointer overflow-hidden rounded-[3px] border border-transparent bg-no-repeat text-transparent\n        hover:border-[#6677a2] hover:bg-[#6677a2]",
		style: {
			backgroundImage: "url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAQCAMAAABncAyDAAAABGdBTUEAAK/INwWK6QAAABl0RVh0U29mdHdhcmUAQWRvYmUgSW1hZ2VSZWFkeXHJZTwAAAAGUExURf///xAQEB6RcjsAAAABdFJOUwBA5thmAAAASUlEQVR42mJgGADAiATI0wDTh0s/QhyugRGJIkIDRCluB2JqYMDvISwaGPAGADU0oDkJRyji9jQhDRjBiqGB5IgjMWlQGQAEGADlpwCj7hljygAAAABJRU5ErkJggg==)",
			backgroundPosition: t
		},
		onMouseDown: (e) => e.stopPropagation(),
		onClick: n,
		children: e
	});
}
function Co({ title: e, width: t, height: n, modal: r, can_maximize: i, footer: a, onClosed: o, children: s }) {
	let [c, l] = A.useState(() => xo(t, n)), [u, d] = A.useState("opening"), [f, p] = A.useState(!1), [m, h] = A.useState(null), g = A.useRef(null);
	A.useEffect(() => {
		g.current.getBoundingClientRect(), d("open");
	}, []), A.useEffect(() => {
		if (u !== "closing") return;
		let e = setTimeout(o, 300);
		return () => clearTimeout(e);
	}, [u]);
	let _ = () => d("closing"), v = f ? "width, height, left, top" : "opacity, transform";
	return /* @__PURE__ */ j.jsxs(j.Fragment, { children: [/* @__PURE__ */ j.jsx("div", {
		className: "fixed inset-0 z-1199 bg-black transition-opacity",
		style: {
			opacity: u === "open" ? .4 : 0,
			transitionDuration: "300ms"
		},
		onMouseDown: r ? void 0 : _
	}), /* @__PURE__ */ j.jsxs("div", {
		id: "w2ui-popup",
		ref: g,
		role: "dialog",
		"aria-label": e,
		className: "fixed z-1600 overflow-hidden rounded-[6px] border border-[#252c39] bg-panel font-tab shadow-[0px_0px_25px_#000]",
		style: {
			...c,
			opacity: +(u === "open"),
			transform: {
				opening: "scale(0.8)",
				closing: "scale(0.9)"
			}[u],
			transitionProperty: v,
			transitionDuration: "300ms",
			transitionTimingFunction: "ease"
		},
		children: [
			/* @__PURE__ */ j.jsxs("div", {
				className: "absolute inset-x-0 top-0 z-300 h-[32px] cursor-move overflow-hidden rounded-t-[6px] border-b border-[#252c39] bg-linear-to-b from-button to-panel p-[6px]\n                text-center text-[15px] text-ellipsis text-text select-none",
				onMouseDown: function(e) {
					if (m) return;
					e.preventDefault();
					let { screenX: t, screenY: n } = e;
					ui((e) => l({
						...c,
						left: c.left + e.screenX - t,
						top: c.top + e.screenY - n
					}));
				},
				children: [
					!r && /* @__PURE__ */ j.jsx(So, {
						title: "Close",
						position: "-32px 0px",
						onClick: _
					}),
					i && /* @__PURE__ */ j.jsx(So, {
						title: "Max",
						position: "-16px 0px",
						onClick: function() {
							p(!0), setTimeout(() => p(!1), 350), h(m ? null : {
								width: c.width,
								height: c.height
							}), l(m ? xo(m.width, m.height) : xo(1e400, 1e400));
						}
					}),
					e
				]
			}),
			/* @__PURE__ */ j.jsx("div", {
				className: "absolute h-full w-full overflow-auto rounded-b-[6px] bg-panel px-[7px] pb-[7px] text-[13px] leading-[130%] text-light",
				children: typeof s == "function" ? s(_) : s
			}),
			a && /* @__PURE__ */ j.jsx("div", {
				className: "absolute inset-x-0 bottom-0 z-200 h-[42px] overflow-hidden rounded-b-[6px] border-t border-[#38425a] bg-button p-[8px] text-center text-text",
				children: a(_)
			})
		]
	})] });
}
// src/ui/popups/About.jsx
function wo({ onClosed: e }) {
	let [t, n] = A.useState("");
	return A.useEffect(() => {
		fetch("readme.html").then((e) => e.text()).then((e) => {
			n(new DOMParser().parseFromString(e, "text/html").querySelector("body > div").innerHTML);
		}, console.error);
	}, []), /* @__PURE__ */ j.jsx(Co, {
		title: "\xA0",
		width: 800,
		height: 600,
		can_maximize: !0,
		onClosed: e,
		children: /* @__PURE__ */ j.jsx("div", {
			className: "mt-[40px] h-4/5 w-full",
			dangerouslySetInnerHTML: { __html: t }
		})
	});
}
// src/ui/popups/dialogs.jsx
function To({ children: e }) {
	return /* @__PURE__ */ j.jsx("div", {
		className: "absolute inset-x-0 top-[46%] max-h-full -translate-y-1/2 px-[10px] text-center",
		children: e
	});
}
function Eo({ message: e, onClosed: t }) {
	return /* @__PURE__ */ j.jsx(Co, {
		title: "Notification",
		width: 450,
		height: 220,
		modal: !0,
		onClosed: t,
		footer: (e) => /* @__PURE__ */ j.jsx("button", {
			autoFocus: !0,
			onClick: e,
			children: "Ok"
		}),
		children: /* @__PURE__ */ j.jsx(To, { children: e })
	});
}
function es({ message: e, onYes: t, onClosed: n }) {
	return /* @__PURE__ */ j.jsx(Co, {
		title: "Confirmation",
		width: 450,
		height: 220,
		modal: !0,
		onClosed: n,
		footer: (e) => /* @__PURE__ */ j.jsxs(j.Fragment, { children: [/* @__PURE__ */ j.jsx("button", {
			onClick: () => {
				e(), t();
			},
			children: "Yes"
		}), /* @__PURE__ */ j.jsx("button", {
			autoFocus: !0,
			onClick: e,
			children: "No"
		})] }),
		children: /* @__PURE__ */ j.jsx(To, { children: e })
	});
}
// src/ui/popups/pickers.jsx
var ts = "m-0 w-full list-none p-0 font-row text-[11px] leading-[27px] text-text text-shadow-[0_-1px_0_#111]";
function ns({ kind: e, onPick: t, onClosed: n }) {
	let r = ai().images[e], i = Ce[e] + (e === "cubemap" ? "thumb_" : "");
	return /* @__PURE__ */ j.jsx(Co, {
		title: e === "cubemap" ? "Load Cubemap" : "Load Texture",
		width: 300,
		height: 700,
		onClosed: n,
		children: (e) => /* @__PURE__ */ j.jsx("div", {
			className: "mt-[40px] h-4/5 w-full",
			children: /* @__PURE__ */ j.jsx("ul", {
				id: "popup-list",
				className: ts,
				children: r.map((n) => /* @__PURE__ */ j.jsxs("li", {
					className: "h-[100px] cursor-pointer overflow-hidden border-y border-t-title border-b-button bg-button pr-[4px] pl-[5px] hover:border-b-accent hover:bg-[#3a3a3a]",
					onClick: () => {
						e(), t(n);
					},
					children: [/* @__PURE__ */ j.jsx("img", {
						src: i + n,
						alt: "",
						className: "float-right h-[100px] w-[100px]"
					}), /* @__PURE__ */ j.jsx("span", {
						className: "float-left h-[100px] w-3/5 overflow-hidden text-center leading-[100px] text-ellipsis",
						children: n
					})]
				}, n))
			})
		})
	});
}
function rs({ name: e, onClick: t }) {
	let [n, r] = A.useState(!0);
	return /* @__PURE__ */ j.jsxs("li", {
		id: e,
		className: "cursor-pointer overflow-hidden border border-title bg-button hover:border-accent hover:bg-[#3a3a3a]",
		onClick: t,
		children: [/* @__PURE__ */ j.jsx("div", {
			className: "graph-image aspect-square bg-line",
			children: n && /* @__PURE__ */ j.jsx("img", {
				src: `${Ce.graph}thumbs/${e.toLowerCase()}.jpg`,
				alt: "",
				loading: "lazy",
				className: "block h-full w-full",
				onError: () => r(!1)
			})
		}), /* @__PURE__ */ j.jsx("span", {
			className: "block overflow-hidden px-[4px] text-center text-ellipsis",
			children: e.replaceAll("_", " ")
		})]
	});
}
function is({ title: e, onPick: t, onLink: n, onFile: r, onClosed: i }) {
	let [a, o] = A.useState([]);
	return A.useEffect(() => {
		w("graph").then((e) => o(e.filter(Boolean)), console.error);
	}, []), /* @__PURE__ */ j.jsx(Co, {
		title: e,
		width: 640,
		height: 560,
		onClosed: i,
		children: (e) => /* @__PURE__ */ j.jsxs("div", {
			className: "mt-[40px] h-4/5 w-full",
			children: [n && /* @__PURE__ */ j.jsxs("form", {
				id: "graph_link",
				className: "mb-[8px] flex gap-[6px] px-[10px]",
				onSubmit: (t) => {
					t.preventDefault();
					let r = new FormData(t.currentTarget).get("link").trim();
					r && (e(), n(r));
				},
				children: [/* @__PURE__ */ j.jsx("input", {
					name: "link",
					autoComplete: "off",
					spellCheck: !1,
					placeholder: "paste the link of a graph",
					"aria-label": "Link of a graph",
					className: "min-w-0 flex-1 rounded-[3px] border border-line bg-back px-[8px] text-light outline-none"
				}), /* @__PURE__ */ j.jsx("button", { children: "Open" })]
			}), /* @__PURE__ */ j.jsxs("ul", {
				id: "popup-list",
				className: `${ts} grid! grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[10px] p-[10px]!`,
				children: [r && /* @__PURE__ */ j.jsx("li", {
					id: "material_file",
					className: "flex min-h-[140px] cursor-pointer items-center justify-center border border-title bg-button hover:border-accent hover:bg-[#3a3a3a]",
					onClick: () => {
						e(), r();
					},
					children: "From file..."
				}), a.map((n) => /* @__PURE__ */ j.jsx(rs, {
					name: n,
					onClick: () => {
						e(), t(n);
					}
				}, n))]
			})]
		})
	});
}
// src/ui/popups/Share.jsx
function as({ link: e, is_left: t, onCopy: n, onClosed: r }) {
	let { url: i, missing: a, has_mesh: o } = e;
	return /* @__PURE__ */ j.jsx(Co, {
		title: "Share",
		width: 450,
		height: 260,
		onClosed: r,
		footer: (r) => t ? /* @__PURE__ */ j.jsx("button", {
			onClick: r,
			children: "Close"
		}) : /* @__PURE__ */ j.jsxs(j.Fragment, { children: [/* @__PURE__ */ j.jsx("button", {
			autoFocus: !0,
			onClick: () => {
				r(), n(e);
			},
			children: "Copy Link"
		}), /* @__PURE__ */ j.jsx("button", {
			onClick: r,
			children: "Cancel"
		})] }),
		children: /* @__PURE__ */ j.jsxs("div", {
			id: "share",
			className: "mt-[44px] mb-[48px] flex flex-col gap-[10px] px-[10px]",
			children: [
				a.length > 0 && /* @__PURE__ */ j.jsxs("div", { children: ["These images are not in the link, because they do not come with the editor. They will be seen as a plain texture:", /* @__PURE__ */ j.jsx("ul", {
					className: "m-0 mt-[4px] pl-[18px]",
					children: a.map((e) => /* @__PURE__ */ j.jsx("li", {
						className: "wrap-anywhere",
						children: e
					}, e))
				})] }),
				o && /* @__PURE__ */ j.jsx("div", { children: "Your mesh is not in the link, it will be seen with Lee." }),
				t && /* @__PURE__ */ j.jsxs("label", { children: ["The browser did not let the page copy the link. Copy it from here:", /* @__PURE__ */ j.jsx("input", {
					id: "share_link",
					readOnly: !0,
					autoFocus: !0,
					value: i,
					onFocus: ({ target: e }) => e.select(),
					className: "mt-[6px] box-border w-full rounded-[3px] border border-line bg-back px-[6px] py-[4px] text-light"
				})] })
			]
		})
	});
}
// src/ui/App.jsx
var os = { Details: "Node Details" };
function ss(e, t) {
	A.useEffect(() => {
		let n = new ResizeObserver(([{ contentRect: e }]) => t(e.width, e.height));
		return n.observe(e.current), () => n.disconnect();
	}, []);
}
// src/main.jsx
var cs = new ti(), ls = new _n(cs);
window.vik = {
	app: cs,
	agent: ls,
	ui: { updateLeftPanel: (e) => cs.select(e) }
}, t.createRoot(document.getElementById("layout")).render(/* @__PURE__ */ j.jsx(function({ editor: e, agent: t }) {
	let [n, r] = A.useState(pi), [i, a] = A.useState("Graph"), [o, s] = A.useState(null), [c, l] = A.useState(!1), [u, d] = A.useState(!1), [f, p] = function() {
		let [e, t] = A.useState(() => [window.innerWidth, window.innerHeight]);
		return A.useEffect(() => {
			let e = () => t([window.innerWidth, window.innerHeight]);
			return window.addEventListener("resize", e), () => window.removeEventListener("resize", e);
		}, []), e;
	}(), m = A.useRef(null), h = A.useRef(null), g = A.useRef(null), _ = A.useRef(null);
	A.useEffect(() => {
		e.on("error", (e) => s({
			type: "alert",
			message: e
		})), e.on("pick", (t) => s({
			type: "image",
			kind: t.kind,
			onPick: (n) => e.setTexture(t, n)
		})), e.on("graph", ({ node: e }) => s({
			type: "material",
			node: e
		})), e.on("file", ({ node: t }) => v((n) => e.updateMaterialFromFile(t, n))), e.start(m.current, h.current);
	}, []), ss(m, (t, n) => e.resizeGraph(t, n)), ss(h, (t, n) => e.resizePreview(t, n));
	function v(e) {
		_.current = e, g.current.click();
	}
	async function y(e) {
		try {
			await navigator.clipboard.writeText(e.url), d(!0);
		} catch {
			s({
				type: "share",
				link: e,
				is_left: !0
			});
		}
	}
	let b = () => s((e) => e === o ? null : e);
	A.useSyncExternalStore(e.subscribe, e.getVersion), (
	// src/ui/shortcuts.js
	function(e, t) {
		A.useEffect(() => {
			let n = (n) => {
				if (t || n.altKey) return;
				let r = n.ctrlKey || n.metaKey;
				if (r ? er() : Tn()) return;
				let i = `${r ? "ctrl+" : ""}${n.shiftKey ? "shift+" : ""}${n.key.toLowerCase()}`;
				Object.hasOwn(e, i) && (n.preventDefault(), n.stopPropagation(), e[i]());
			};
			return window.addEventListener("keydown", n, !0), () => window.removeEventListener("keydown", n, !0);
		});
	})({
		"ctrl+z": () => e.history.undo(),
		"ctrl+shift+z": () => e.history.redo(),
		"ctrl+y": () => e.history.redo(),
		...i === "Graph" && !n.full_screen && {
			f: () => e.zoomToFit(),
			"ctrl+f": () => {
				l(!0), document.querySelector("#find input")?.select();
			}
		}
	}, !!o);
	let ee = bi(n, f, p);
	function te(e) {
		let t = n.groups[e];
		return {
			area: ee.groups[e],
			active: t.active,
			onSelect: (t) => r(((e, t, n) => hi(e, (e) => {
				e.groups[t].active = n;
			}))(n, e, t)),
			tabs: t.tabs.filter((e) => !t.minimized.includes(e)).map((t) => ({
				id: t,
				title: os[t] || t,
				onClose: () => r(((e, t, n) => hi(e, (e) => gi(e, t, n)))(n, e, t))
			}))
		};
	}
	let ne = {
		graph: () => /* @__PURE__ */ j.jsx(is, {
			title: "Load Graph",
			onPick: (t) => e.openGraph(`${t.toLowerCase()}.json`),
			onLink: (t) => e.openLink(t),
			onClosed: b
		}),
		material: ({ node: t }) => /* @__PURE__ */ j.jsx(is, {
			title: "Choose Material",
			onPick: (n) => e.setMaterial(t, n),
			onFile: () => v((n) => e.setMaterialFromFile(t, n)),
			onClosed: b
		}),
		image: ({ kind: e, onPick: t }) => /* @__PURE__ */ j.jsx(ns, {
			kind: e,
			onPick: t,
			onClosed: b
		}),
		clear: () => /* @__PURE__ */ j.jsx(es, {
			message: "Are you sure you want to delete the graph?",
			onYes: () => e.clear(),
			onClosed: b
		}),
		about: () => /* @__PURE__ */ j.jsx(wo, { onClosed: b }),
		share: ({ link: e, is_left: t }) => /* @__PURE__ */ j.jsx(as, {
			link: e,
			is_left: t,
			onCopy: y,
			onClosed: b
		}, String(!!t)),
		alert: ({ message: e }) => /* @__PURE__ */ j.jsx(Eo, {
			message: e,
			onClosed: b
		})
	};
	return /* @__PURE__ */ j.jsxs(ii, {
		value: e,
		children: [
			/* @__PURE__ */ j.jsx(bo, {
				is_full_screen: !!n.full_screen,
				onFullScreen: () => r(((e) => hi(e, (e) => {
					let { left: t, right: n } = e.columns, { preview: r, details: i, side: a } = e.groups;
					if (!e.full_screen) {
						e.full_screen = {
							left: t.size,
							right: n.size,
							preview: [...r.minimized],
							details: [...i.minimized],
							side: [...a.minimized]
						}, gi(e, "details", "Details"), e.center = !1, t.size = "80%", n.size = "19%";
						for (let t of a.tabs) gi(e, "side", t);
						_i(e, "side", "Properties"), _i(e, "preview", "Preview", !1);
						return;
					}
					let o = e.full_screen;
					e.full_screen = null, e.center = !0, t.size = o.left, n.size = o.right, o.details.includes("Details") || _i(e, "details", "Details"), o.preview.includes("Preview") && gi(e, "preview", "Preview");
					for (let t of a.tabs.toReversed()) o.side.includes(t) ? gi(e, "side", t) : _i(e, "side", t);
					t.size = o.left, n.size = o.right;
				}))(n)),
				onLoad: () => s({ type: "graph" }),
				onShare: async function() {
					d(!1);
					let t = await e.createLink();
					t.missing.length || t.has_mesh ? s({
						type: "share",
						link: t
					}) : y(t);
				},
				onClear: () => s({ type: "clear" }),
				onAbout: () => s({ type: "about" })
			}),
			/* @__PURE__ */ j.jsxs(si, {
				...te("preview"),
				className: "p-[6px]",
				onDrop: (t) => {
					t.preventDefault(), e.dropMesh(t.dataTransfer.files[0]);
				},
				children: [
					/* @__PURE__ */ j.jsx(ro, {}),
					/* @__PURE__ */ j.jsx(no, {}),
					/* @__PURE__ */ j.jsx(Ti, {}),
					/* @__PURE__ */ j.jsx("div", {
						ref: h,
						className: "h-full w-full"
					})
				]
			}),
			/* @__PURE__ */ j.jsx(si, {
				...te("details"),
				className: "p-[6px]",
				children: /* @__PURE__ */ j.jsx(Ta, {})
			}),
			/* @__PURE__ */ j.jsxs(si, {
				area: ee.center,
				active: i,
				onSelect: a,
				tabs: [{
					id: "Graph",
					title: "Graph"
				}, {
					id: "Code",
					title: "Code"
				}],
				className: "p-[5px]",
				children: [
					/* @__PURE__ */ j.jsx(na, { hidden: i !== "Code" }),
					/* @__PURE__ */ j.jsx("div", {
						ref: m,
						className: `h-full w-full ${i === "Graph" ? "" : "hidden"}`
					}),
					/* @__PURE__ */ j.jsx(ea, { area: m }),
					/* @__PURE__ */ j.jsx(wi, {
						hidden: i !== "Graph",
						is_finding: c,
						onFind: l
					}),
					/* @__PURE__ */ j.jsxs("div", {
						id: "notices",
						className: "absolute bottom-[12px] left-[12px] flex max-w-[calc(100%-24px)] flex-col items-start gap-[6px]",
						children: [
							e.saved_content && /* @__PURE__ */ j.jsx(Ei, {
								id: "saved_graph",
								action: {
									label: "Restore",
									onClick: () => e.restoreSaved()
								},
								onClose: () => e.forgetSaved(),
								children: "The graph of your last visit is saved"
							}),
							e.missing_images.length > 0 && /* @__PURE__ */ j.jsxs(Ei, {
								id: "missing_images",
								onClose: () => e.forgetMissing(),
								children: ["The link does not have some images: ", e.missing_images.join(", ")]
							}),
							u && /* @__PURE__ */ j.jsx(Ei, {
								id: "link_copied",
								onClose: () => d(!1),
								children: "The link of the graph is copied"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ j.jsxs(si, {
				...te("side"),
				children: [
					/* @__PURE__ */ j.jsx(Ea, { hidden: n.groups.side.active !== "Palette" }),
					/* @__PURE__ */ j.jsx(mo, {
						hidden: n.groups.side.active !== "Properties",
						onEnvironment: () => s({
							type: "image",
							kind: "cubemap",
							onPick: (t) => e.setEnvironment(t)
						})
					}),
					/* @__PURE__ */ j.jsx(lo, {
						agent: t,
						hidden: n.groups.side.active !== "Prompt"
					})
				]
			}),
			Object.entries(ee.strips).map(([e, t]) => /* @__PURE__ */ j.jsx(li, {
				side: e,
				area: t,
				tabs: function(e) {
					return n.columns[e].groups.toReversed().flatMap((e) => n.groups[e].minimized.toSorted().map((t) => ({
						id: t,
						title: os[t] || t,
						onRestore: () => r(vi(n, e, t))
					})));
				}(e)
			}, e)),
			ee.splitters.map(({ id: e, horizontal: t, ...i }) => /* @__PURE__ */ j.jsx(di, {
				area: i,
				horizontal: t,
				limits: function(e, t, n, r) {
					let { center: i, groups: a, strips: o } = bi(e, n, r);
					if (t === "details") return [20 - a.preview.height, a.details.height - 20];
					if (t.endsWith("_strip")) {
						let n = t.replace("_strip", ""), r = Object.values(a).find((t, r) => e.groups[Object.keys(a)[r]].column === n), [i, s] = n === "left" ? [o.left, r] : [r, o.right];
						return [20 - (i?.width ?? 20), (s?.width ?? 20) - 20];
					}
					let s = i ? i.width : 0, c = yi(e.columns.left.size, n), l = yi(e.columns.right.size, n), u = Math.max(s - 20, 0);
					return t === "left" ? [20 - c, u] : [-u, l - 20];
				}(n, e, f, p),
				onMove: (t) => r(((e, t, n, r, i) => hi(e, ({ columns: e, groups: a }) => {
					t === "left" ? e.left.size = xi(e.left.size, n, r) : t === "right" ? e.right.size = xi(e.right.size, -n, r) : t === "left_strip" ? e.left.strip += n : t === "right_strip" ? e.right.strip -= n : a.details.size = xi(a.details.size, -n, i - 44 - 7);
				}))(n, e, t, f, p))
			}, e)),
			/* @__PURE__ */ j.jsx("input", {
				ref: g,
				id: "material_file_input",
				type: "file",
				accept: ".json",
				className: "hidden",
				onChange: ({ target: e }) => {
					e.files[0] && _.current(e.files[0]), e.value = "";
				}
			}),
			o && ne[o.type](o)
		]
	});
}, {
	editor: cs,
	agent: ls
})), async function(e) {
	let t = [document.modelContext, navigator.modelContext].find((e) => typeof e?.registerTool == "function");
	if (!t) e.setConnection("none");
	else try {
		for (let { name: n, title: r, description: i, input: a, reads: o } of e.tools) await t.registerTool({
			name: n,
			title: r,
			description: i,
			inputSchema: a,
			annotations: {
				readOnlyHint: !!o,
				untrustedContentHint: !0
			},
			execute: async (t) => (await e.run(n, typeof t == "string" ? JSON.parse(t || "{}") : t)).result
		});
		e.setConnection("ready");
	} catch (t) {
		console.warn("The tools could not be registered", t), e.setConnection("none");
	}
}(ls);
