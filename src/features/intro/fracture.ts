/** Splits a cube into convex Voronoi shards, so a charcoal cube can crack open. */
import * as THREE from 'three';

type Face = { pts: THREE.Vector3[]; outer: boolean };
export type Shard = { geometry: THREE.BufferGeometry; center: THREE.Vector3 };

function cubeFaces(h: number): Face[] {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x * h, y * h, z * h);
  return [
    [v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1)],
    [v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1)],
    [v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1)],
    [v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1)],
    [v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1)],
    [v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1)],
  ].map((pts) => ({ pts, outer: true }));
}

/** Keeps the part of a convex solid behind the plane and caps the cut. */
function clip(faces: Face[], plane: THREE.Plane): Face[] {
  const out: Face[] = [];
  const cut: THREE.Vector3[] = [];
  for (const face of faces) {
    const kept: THREE.Vector3[] = [];
    face.pts.forEach((a, i) => {
      const b = face.pts[(i + 1) % face.pts.length];
      const da = plane.distanceToPoint(a);
      const db = plane.distanceToPoint(b);
      if (da <= 0) kept.push(a);
      if (da < 0 !== db < 0 && da !== db) {
        const p = a.clone().lerp(b, da / (da - db));
        kept.push(p);
        cut.push(p);
      }
    });
    if (kept.length >= 3) out.push({ pts: kept, outer: face.outer });
  }
  if (cut.length >= 3) {
    const c = cut.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(cut.length);
    const u = cut[0].clone().sub(c).normalize();
    const w = plane.normal.clone().cross(u);
    const angle = (p: THREE.Vector3) => Math.atan2(p.clone().sub(c).dot(w), p.clone().sub(c).dot(u));
    out.push({ pts: [...cut].sort((a, b) => angle(a) - angle(b)), outer: false });
  }
  return out;
}

/** Group 0 of each geometry is the charcoal skin, group 1 the glowing inside. */
export function fractureCube(size: number, count: number, rng: () => number): Shard[] {
  const h = size / 2;
  const seeds = Array.from(
    { length: count },
    () => new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(size),
  );
  return seeds.map((seed, i) => {
    let faces = cubeFaces(h);
    seeds.forEach((other, j) => {
      if (i === j) return;
      const normal = other.clone().sub(seed).normalize();
      const mid = other.clone().add(seed).multiplyScalar(0.5);
      faces = clip(faces, new THREE.Plane().setFromNormalAndCoplanarPoint(normal, mid));
    });
    const all = faces.flatMap((f) => f.pts);
    const center = all.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(Math.max(1, all.length));
    const pos: number[] = [];
    const uv: number[] = [];
    const geometry = new THREE.BufferGeometry();
    [true, false].forEach((outer, group) => {
      const start = pos.length / 3;
      for (const f of faces) {
        if (f.outer !== outer) continue;
        // Texture each face in its own plane, so oblique cuts do not smear.
        const e1 = f.pts[1].clone().sub(f.pts[0]);
        const n = e1.clone().cross(f.pts[2].clone().sub(f.pts[0])).normalize();
        const up = Math.abs(n.y) > 0.9 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
        const tu = up.clone().cross(n).normalize();
        const tv = n.clone().cross(tu);
        const fit = outer ? 1 : 0.57;
        for (let k = 1; k < f.pts.length - 1; k++) {
          for (const p of [f.pts[0], f.pts[k], f.pts[k + 1]]) {
            pos.push(p.x - center.x, p.y - center.y, p.z - center.z);
            uv.push((p.dot(tu) / size) * fit + 0.5, (p.dot(tv) / size) * fit + 0.5);
          }
        }
      }
      geometry.addGroup(start, pos.length / 3 - start, group);
    });
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    return { geometry, center };
  });
}
