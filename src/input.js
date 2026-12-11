(() => {
  const LEFT_KEYS = new Set(["ArrowLeft", "KeyA"]);
  const RIGHT_KEYS = new Set(["ArrowRight", "KeyD"]);

  function detectInitialMode() {
    try {
      if (matchMedia("(pointer: coarse)").matches && !matchMedia("(pointer: fine)").matches) {
        return "touch";
      }
    } catch {}
    return "keys";
  }

  class InputController {
    constructor(el, toWorldX) {
      this.el = el;
      this.toWorldX = toWorldX;
      this.mode = detectInitialMode();
      this.keys = new Set();
      this.touches = new Map();
      this.touchOrder = [];
      this.mouseX = null;
      this.lastMouse = null;
      this.enabled = true;
      this.cleanups = [];

      const on = (target, type, fn, opts) => {
        target.addEventListener(type, fn, opts);
        this.cleanups.push(() => target.removeEventListener(type, fn, opts));
      };

      on(window, "keydown", (e) => this.onKey(e, true));
      on(window, "keyup", (e) => this.onKey(e, false));
      on(window, "blur", () => this.reset());
      on(el, "pointerdown", (e) => this.onPointerDown(e), { passive: false });
      on(el, "pointermove", (e) => this.onPointerMove(e));
      on(window, "pointerup", (e) => this.onPointerUp(e));
      on(window, "pointercancel", (e) => this.onPointerUp(e));
      on(el, "contextmenu", (e) => e.preventDefault());
    }

    destroy() {
      for (const fn of this.cleanups) fn();
      this.cleanups.length = 0;
    }

    reset() {
      this.keys.clear();
      this.touches.clear();
      this.touchOrder = [];
    }

    onKey(e, down) {
      if ((!LEFT_KEYS.has(e.code) && !RIGHT_KEYS.has(e.code)) || !this.enabled) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      if (down) {
        this.keys.add(e.code);
        this.mouseX = null;
        this.mode = "keys";
      } else {
        this.keys.delete(e.code);
      }
    }

    onPointerDown(e) {
      if (!this.enabled || e.pointerType === "mouse") return;
      const rect = this.el.getBoundingClientRect();
      const dir = e.clientX < rect.left + rect.width / 2 ? -1 : 1;
      this.touches.set(e.pointerId, dir);
      this.touchOrder = [...this.touchOrder.filter((id) => id !== e.pointerId), e.pointerId];
      this.mouseX = null;
      this.mode = "touch";
      if (e.cancelable) e.preventDefault();
    }

    onPointerMove(e) {
      if (e.pointerType !== "mouse") {
        if (this.touches.has(e.pointerId)) {
          const rect = this.el.getBoundingClientRect();
          this.touches.set(e.pointerId, e.clientX < rect.left + rect.width / 2 ? -1 : 1);
        }
        return;
      }
      if (!this.enabled) return;
      if (this.lastMouse && Math.hypot(e.clientX - this.lastMouse.x, e.clientY - this.lastMouse.y) < 3) return;
      this.lastMouse = { x: e.clientX, y: e.clientY };
      const wx = this.toWorldX(e.clientX);
      if (wx !== null && Number.isFinite(wx)) {
        this.mouseX = wx;
        if (this.keys.size === 0) this.mode = "mouse";
      }
    }

    onPointerUp(e) {
      if (this.touches.delete(e.pointerId)) {
        this.touchOrder = this.touchOrder.filter((id) => id !== e.pointerId);
      }
    }

    read() {
      if (!this.enabled) return { dir: 0, targetX: null };
      let dir = 0;
      const left = [...this.keys].some((k) => LEFT_KEYS.has(k));
      const right = [...this.keys].some((k) => RIGHT_KEYS.has(k));
      if (left !== right) dir = left ? -1 : 1;
      if (dir === 0 && this.touchOrder.length > 0) {
        dir = this.touches.get(this.touchOrder[this.touchOrder.length - 1]) ?? 0;
      }
      if (dir !== 0) return { dir, targetX: null };
      if (this.mouseX !== null && this.mode === "mouse") {
        return { dir: 0, targetX: this.mouseX };
      }
      return { dir: 0, targetX: null };
    }
  }

  window.SkyHopInput = { InputController };
})();
