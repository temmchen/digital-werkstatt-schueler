// Orthogonal wire routing on a half-unit grid. Identical to +dw/+draw/route.m
// (same costs, same tie-breaking, 1-based state numbers), so MATLAB and the
// web draw the same wires. See route.m for the description.
const H = 0.5;
const MARGIN = 2;
const TW = 2.5;
const DX = [0, 1, -1, 0, 0];
const DY = [0, 0, 0, 1, -1];
const OPP = [0, 2, 1, 4, 3];

class Heap {
  constructor() { this.c = []; this.s = []; }
  get size() { return this.c.length; }
  push(c, s) {
    const C = this.c; const S = this.s;
    let i = C.length;
    C.push(c); S.push(s);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (C[p] < c || (C[p] === c && S[p] <= s)) break;
      C[i] = C[p]; S[i] = S[p];
      i = p;
    }
    C[i] = c; S[i] = s;
  }
  pop() {
    const C = this.c; const S = this.s;
    const c = C[0]; const s = S[0];
    const lc = C.pop(); const ls = S.pop();
    const n = C.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k >= n) break;
        if (k + 1 < n && (C[k + 1] < C[k] || (C[k + 1] === C[k] && S[k + 1] < S[k]))) k += 1;
        if (lc < C[k] || (lc === C[k] && ls <= S[k])) break;
        C[i] = C[k]; S[i] = S[k];
        i = k;
      }
      C[i] = lc; S[i] = ls;
    }
    return [c, s];
  }
}

export function route(inputs, outputs, blocks, wires, pinOut, pinIn) {
  const nW = wires.length;
  const paths = new Array(nW).fill(null).map(() => []);
  const failed = new Array(nW).fill(false);
  const xs = [...inputs.map((e) => e.x - 1.5), ...outputs.map((e) => e.x + TW + 1.5),
    ...blocks.map((e) => e.x - 0.5), ...blocks.map((e) => e.x + 3.5)];
  const ys = [...inputs.flatMap((e) => [e.y - 0.5, e.y + 0.5]), ...outputs.flatMap((e) => [e.y - 0.5, e.y + 0.5]),
    ...blocks.map((e) => e.y - 1), ...blocks.map((e) => e.y + e.h)];
  if (xs.length === 0) return { paths, failed };
  const x0 = Math.floor(Math.min(...xs)) - MARGIN;
  const y0 = Math.floor(Math.min(...ys)) - MARGIN;
  const NX = Math.round((Math.ceil(Math.max(...xs)) + MARGIN - x0) / H) + 1;
  const NY = Math.round((Math.ceil(Math.max(...ys)) + MARGIN - y0) / H) + 1;
  const N = NX * NY;
  const ixOf = (x) => Math.round((x - x0) / H) + 1;
  const iyOf = (y) => Math.round((y - y0) / H) + 1;
  const at = (ix, iy) => (ix - 1) * NY + (iy - 1);           // 0-based array slot
  const blocked = new Uint8Array(N);
  const block = (xa, xb, ya, yb) => {
    for (let ix = Math.max(1, ixOf(xa)); ix <= Math.min(NX, ixOf(xb)); ix++) {
      for (let iy = Math.max(1, iyOf(ya)); iy <= Math.min(NY, iyOf(yb)); iy++) blocked[at(ix, iy)] = 1;
    }
  };
  for (const e of inputs) block(e.x - 1.5, e.x + TW, e.y - 0.5, e.y + 0.5);
  for (const e of outputs) block(e.x, e.x + TW + 1.5, e.y - 0.5, e.y + 0.5);
  for (const e of blocks) block(e.x - 0.5, e.x + 3.5, e.y - 1, e.y + e.h);

  const ownH = new Int32Array(N);
  const ownV = new Int32Array(N);
  const netNodes = new Map();
  const netId = new Map();

  for (let w = 0; w < nW; w++) {
    const wire = wires[w];
    if (!pinOut.has(wire.from) || !pinIn.has(wire.to)) { failed[w] = true; continue; }
    const a = pinOut.get(wire.from);
    const b = pinIn.get(wire.to);
    const key = `${a[0]},${a[1]}`;
    if (!netId.has(key)) {
      netId.set(key, netId.size + 1);
      netNodes.set(key, [(ixOf(a[0]) - 1) * NY + iyOf(a[1])]);
    }
    const net = netId.get(key);
    const target = (ixOf(b[0]) - 1) * NY + iyOf(b[1]);
    const dist = new Float64Array(N * 5).fill(Infinity);   // slot (n-1) + (d-1)*N
    const prev = new Float64Array(N * 5);
    const heap = new Heap();
    const starts = netNodes.get(key);
    for (const s of starts) {
      dist[(s - 1) + 4 * N] = 0;
      heap.push(0, s + 4 * N);
    }
    let found = 0;
    while (heap.size > 0) {
      const [c, state] = heap.pop();
      const d = Math.floor((state - 1) / N) + 1;
      const n = state - (d - 1) * N;
      if (c > dist[(n - 1) + (d - 1) * N]) continue;
      if (n === target) { found = state; break; }
      const ix = Math.floor((n - 1) / NY) + 1;
      const iy = n - (ix - 1) * NY;
      let mustGoStraight = false;
      if (d <= 4) {
        const other = d <= 2 ? ownV[n - 1] : ownH[n - 1];
        mustGoStraight = other !== 0 && other !== net;
      }
      for (let e = 1; e <= 4; e++) {
        if (d <= 4 && (e === OPP[d] || (mustGoStraight && e !== d))) continue;
        const jx = ix + DX[e];
        const jy = iy + DY[e];
        if (jx < 1 || jx > NX || jy < 1 || jy > NY) continue;
        const m = (jx - 1) * NY + jy;
        if (blocked[m - 1] && m !== target) continue;
        let o1; let o2; let cross;
        if (e <= 2) { o1 = ownH[n - 1]; o2 = ownH[m - 1]; cross = ownV[m - 1]; } else { o1 = ownV[n - 1]; o2 = ownV[m - 1]; cross = ownH[m - 1]; }
        if ((o1 !== 0 && o1 !== net) || (o2 !== 0 && o2 !== net)) continue;
        let step = o1 === net && o2 === net ? 2 : 10;
        if (d <= 4 && e !== d) step += 30;
        if (cross !== 0 && cross !== net) {
          if (m === target) continue;
          step += 20;
        }
        const nc = c + step;
        const slot = (m - 1) + (e - 1) * N;
        if (nc < dist[slot]) {
          dist[slot] = nc;
          prev[slot] = state;
          heap.push(nc, m + (e - 1) * N);
        }
      }
    }
    if (found === 0) { paths[w] = [a, b]; failed[w] = true; continue; }
    const nodes = [];
    let state = found;
    while (state !== 0) {
      const d = Math.floor((state - 1) / N) + 1;
      const n = state - (d - 1) * N;
      nodes.push(n);
      state = prev[(n - 1) + (d - 1) * N];
    }
    nodes.reverse();
    const ixs = nodes.map((n) => Math.floor((n - 1) / NY) + 1);
    const iys = nodes.map((n, i) => n - (ixs[i] - 1) * NY);
    for (let i = 0; i < nodes.length - 1; i++) {
      if (iys[i] === iys[i + 1]) { ownH[nodes[i] - 1] = net; ownH[nodes[i + 1] - 1] = net; } else { ownV[nodes[i] - 1] = net; ownV[nodes[i + 1] - 1] = net; }
    }
    netNodes.set(key, [...new Set([...starts, ...nodes])]);
    const pts = nodes.map((n, i) => [x0 + (ixs[i] - 1) * H, y0 + (iys[i] - 1) * H]);
    paths[w] = pts.filter((p, i) => i === 0 || i === pts.length - 1
      || !((pts[i - 1][0] === p[0] && p[0] === pts[i + 1][0]) || (pts[i - 1][1] === p[1] && p[1] === pts[i + 1][1])));
  }
  return { paths, failed };
}
