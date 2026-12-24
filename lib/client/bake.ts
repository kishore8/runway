// Baking: turning hundreds of small still things into a handful of big ones. Every tree, wall and roof in the city
// round the campus was a separate mesh, and each separate mesh is a separate instruction to the graphics card every
// frame (and again for the shadow pass). A city has a few thousand of them, and that count, not the number of
// triangles, is what slows a phone down. Things that never move can be joined: all the meshes that look the same
// (same material, same shadow settings) become one mesh with all their triangles in it. Nothing looks different.
//
// What is left alone, so nothing that moves or is looked up later gets frozen:
// - anything in `keep`, and everything inside it (the caller lists what it animates)
// - anything that carries a note in `userData`, and everything inside it (that is how the city marks wheels, vanes…)
// - hidden things, instanced meshes, sprites, lines, and meshes with several materials or a see-through one
//
// three.js is passed in (as plazas.ts does), so this is tested with the real library (tests/bake.test.ts).

type Batch = { material: any; cast: boolean; receive: boolean; pos: number[]; nor: number[]; uv: number[] };

/* Two plain materials that would draw identically can share a batch even when they are separate objects (trees make
   a new material for every crown). Anything with a texture, a glow or a custom shader is only ever matched with
   itself: those are the ones the game changes while it runs. */
function lookKey(T: any, m: any) {
  const plain =
    m.isMeshStandardMaterial &&
    !m.map &&
    !m.emissiveMap &&
    !m.normalMap &&
    !m.alphaMap &&
    !m.roughnessMap &&
    !m.metalnessMap &&
    !m.vertexColors &&
    m.emissive.getHex() === 0 &&
    m.side === 0 &&
    m.opacity === 1 &&
    Object.keys(m.userData || {}).length === 0 &&
    m.onBeforeCompile === T.Material.prototype.onBeforeCompile;
  return plain ? `plain|${m.color.getHex()}|${m.roughness}|${m.metalness}|${m.flatShading ? 1 : 0}` : m.uuid;
}

/**
 * Joins the still meshes under `root` into one mesh per look. Returns how many meshes went in and how many came out.
 * Safe to call again on the same root: what it made before is simply joined with anything new.
 */
export function bake(T: any, root: any, keep: Set<any> = new Set()) {
  root.updateMatrixWorld(true);
  const toRoot = new T.Matrix4().copy(root.matrixWorld).invert(),
    m4 = new T.Matrix4(),
    n3 = new T.Matrix3(),
    v = new T.Vector3();
  const batches = new Map<string, Batch>(),
    gone: any[] = [];
  const still = (o: any) => !keep.has(o) && o.visible && Object.keys(o.userData || {}).length === 0;
  const keyOf = (o: any) => lookKey(T, o.material) + (o.castShadow ? '|c' : '|-') + (o.receiveShadow ? 'r' : '-');
  const walk = (o: any) => {
    if (o !== root && !still(o)) return;
    if (o.isMesh) {
      const g = o.geometry,
        mat = o.material;
      if (o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(mat) || !mat || mat.transparent) return;
      if (!g || !g.attributes || !g.attributes.position || !g.attributes.normal || g.morphAttributes?.position) return;
      if (o.children.length) return;
      const key = keyOf(o);
      let b = batches.get(key);
      if (!b)
        batches.set(
          key,
          (b = { material: mat, cast: o.castShadow, receive: o.receiveShadow, pos: [], nor: [], uv: [] }),
        );
      m4.multiplyMatrices(toRoot, o.matrixWorld);
      n3.getNormalMatrix(m4);
      const P = g.attributes.position,
        N = g.attributes.normal,
        U = g.attributes.uv,
        I = g.index,
        count = I ? I.count : P.count;
      /* a mirrored object (a negative scale) has its triangles facing the wrong way once it is flattened: turn them back */
      const mirrored = m4.determinant() < 0;
      for (let i = 0; i < count; i++) {
        const j = mirrored ? i - (i % 3) + (2 - (i % 3)) : i,
          k = I ? I.getX(j) : j;
        v.fromBufferAttribute(P, k).applyMatrix4(m4);
        b.pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, k).applyMatrix3(n3).normalize();
        b.nor.push(v.x, v.y, v.z);
        if (U) b.uv.push(U.getX(k), U.getY(k));
        else b.uv.push(0, 0);
      }
      gone.push(o);
      return;
    }
    if (o.isSprite || o.isLine || o.isPoints || o.isLight || o.isCamera) return;
    for (const c of o.children) walk(c);
  };
  walk(root);
  /* a look with a single mesh gains nothing from being rebuilt: leave it as it is */
  const made: any[] = [];
  const solo = new Map<string, number>();
  for (const o of gone) solo.set(keyOf(o), (solo.get(keyOf(o)) || 0) + 1);
  let joined = 0;
  for (const o of gone) {
    if (solo.get(keyOf(o)) === 1) continue;
    o.parent.remove(o);
    o.geometry.dispose();
    joined++;
  }
  for (const [key, b] of batches) {
    if (solo.get(key) === 1) continue;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
    const mesh = new T.Mesh(g, b.material);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    root.add(mesh);
    made.push(mesh);
  }
  /* groups that are now empty are only weight for the frame's bookkeeping */
  const prune = (o: any) => {
    for (const c of [...o.children]) {
      if (!still(c) || c.isMesh) continue;
      prune(c);
      if (!c.children.length && c.isGroup) o.remove(c);
    }
  };
  prune(root);
  return { before: joined, after: made.length };
}
