/**
 * Gesture Wand V7 — in-app interaction controller.
 * Deliberately limited to this app; no Android AccessibilityService.
 */
export function createInteractionController({ root = document, onAction = () => {} } = {}) {
  const state = { enabled: false, method: "both", dwellMs: 900, stableRadius: 0.018,
    last: null, stableSince: 0, gestureOrigin: null, gesturePeak: 0,
    gestureStarted: 0, lastClick: 0, progress: 0 };
  const pointer = root.getElementById?.("pointer") || document.getElementById("pointer");
  const arm = document.getElementById("gwV7Arm");
  const mode = document.getElementById("gwV7Mode");
  const dwell = document.getElementById("gwV7Dwell");
  const stateLabel = document.getElementById("gwV7State");
  const progress = document.getElementById("gwV7Progress");
  const now = () => performance.now();
  const targetAt = (x, y) => {
    const el = document.elementFromPoint(x * innerWidth, y * innerHeight);
    return el?.closest?.('[data-gw-clickable="true"]') || null;
  };
  function fire(target, method) {
    const t = now();
    if (!target || t - state.lastClick < 850) return false;
    state.lastClick = t;
    target.click();
    onAction({ method, target: target.dataset.gwLabel || target.textContent.trim().slice(0, 48) });
    state.stableSince = 0; state.gestureOrigin = null; state.gesturePeak = 0;
    state.progress = 0;
    return true;
  }
  function setStatus(message) {
    if (stateLabel) stateLabel.textContent = message;
  }
  function resetTracking() {
    state.last = null; state.stableSince = 0; state.gestureOrigin = null;
    state.gesturePeak = 0; state.progress = 0;
    if (progress) progress.style.width = "0%";
  }
  function update(point) {
    if (!state.enabled || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
        (point.confidence ?? 0) < 0.22) {
      resetTracking();
      if (state.enabled) setStatus("Esperando seguimiento estable…");
      return;
    }
    const t = now();
    const target = targetAt(point.x, point.y);
    if (pointer) pointer.classList.toggle("gwV7Hover", !!target);
    if (!target) {
      state.stableSince = 0; state.gestureOrigin = null; state.gesturePeak = 0;
      if (progress) progress.style.width = "0%";
      setStatus("Apunta a un objetivo habilitado");
      state.last = { x: point.x, y: point.y, t };
      return;
    }
    const prev = state.last;
    const delta = prev ? Math.hypot(point.x - prev.x, point.y - prev.y) : 0;
    if (state.method === "dwell" || state.method === "both") {
      if (!prev || delta > state.stableRadius) state.stableSince = t;
      if (!state.stableSince) state.stableSince = t;
      state.progress = Math.min(1, (t - state.stableSince) / state.dwellMs);
      if (progress) progress.style.width = (state.progress * 100) + "%";
      if (state.progress >= 1 && fire(target, "dwell")) setStatus("Clic por permanencia");
      else setStatus("Mantén la punta quieta · " + Math.round(state.progress * 100) + "%");
    }
    if (state.method === "gesture" || state.method === "both") {
      if (!state.gestureOrigin) {
        state.gestureOrigin = { x: point.x, y: point.y, t };
      } else {
        const from = Math.hypot(point.x - state.gestureOrigin.x, point.y - state.gestureOrigin.y);
        state.gesturePeak = Math.max(state.gesturePeak, from);
        const returned = from < 0.045 && state.gesturePeak > 0.12 && t - state.gestureOrigin.t < 700;
        if (returned && fire(target, "gesture")) setStatus("Clic por gesto");
        if (t - state.gestureOrigin.t > 750) {
          state.gestureOrigin = { x: point.x, y: point.y, t };
          state.gesturePeak = 0;
        }
      }
    }
    state.last = { x: point.x, y: point.y, t };
  }
  function enable() {
    state.enabled = !state.enabled;
    if (arm) arm.textContent = state.enabled ? "Pausar selección" : "Activar selección";
    if (arm) arm.classList.toggle("primary", state.enabled);
    if (!state.enabled) {
      resetTracking();
      if (pointer) pointer.classList.remove("gwV7Hover");
      setStatus("Selección pausada");
    } else setStatus("Apunta a un objetivo habilitado");
  }
  arm?.addEventListener("click", enable);
  mode?.addEventListener("change", () => { state.method = mode.value; resetTracking(); });
  dwell?.addEventListener("change", () => { state.dwellMs = Number(dwell.value) || 900; resetTracking(); });
  window.addEventListener("gesturewand:pointer", event => update(event.detail));
  window.addEventListener("gesturewand:tracking-lost", resetTracking);
  return { enable, update, getState: () => ({ ...state }) };
}
