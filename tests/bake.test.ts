import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { bake } from '../lib/client/bake.ts';

const meshes = (o: any) => {
  let n = 0;
  o.traverse((x: any) => {
    if (x.isMesh) n++;
  });
  return n;
};
const triangles = (o: any) => {
  let n = 0;
  o.traverse((x: any) => {
    if (x.isMesh) n += (x.geometry.index ? x.geometry.index.count : x.geometry.attributes.position.count) / 3;
  });
  return n;
};
const size = (o: any) => {
  const b = new T.Box3().setFromObject(o, true); // true: from the corners themselves, not from each part's box
  return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => Math.round(v * 1000) / 1000);
};
const tree = (x: number, z: number) => {
  const g = new T.Group();
  const trunk = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 0.6, 6), new T.MeshStandardMaterial({ color: 0x5a4030 }));
  trunk.position.y = 0.3;
  g.add(trunk);
  for (let i = 0; i < 3; i++) {
    // like mkTree: a new material for every crown, all the same to look at
    const crown = new T.Mesh(
      new T.IcosahedronGeometry(0.5 - i * 0.1, 0),
      new T.MeshStandardMaterial({ color: 0x2f6a3e, roughness: 0.9, flatShading: true }),
    );
    crown.position.y = 0.8 + i * 0.3;
    crown.castShadow = true;
    g.add(crown);
  }
  g.position.set(x, 0, z);
  g.rotation.y = x;
  g.scale.setScalar(0.8 + (z % 3) * 0.1);
  return g;
};

test('a ring of trees becomes two meshes, and looks the same size and has the same triangles', () => {
  const ring = new T.Group();
  for (let k = 0; k < 40; k++) ring.add(tree(Math.cos(k) * 20, Math.sin(k) * 20));
  ring.position.set(3, 0, -2);
  const before = { meshes: meshes(ring), tris: triangles(ring), size: size(ring) };
  assert.equal(before.meshes, 160);
  const r = bake(T, ring);
  assert.equal(r.before, 160);
  assert.equal(r.after, 2, 'one mesh of trunks, one of crowns');
  assert.equal(meshes(ring), 2);
  assert.equal(triangles(ring), before.tris);
  assert.deepEqual(size(ring), before.size);
  assert.equal(ring.children.length, 2, 'the empty tree groups are gone');
  // the crowns still cast shadows and the trunks still do not
  const crowns = ring.children.find((m: any) => m.material.color.getHex() === 0x2f6a3e) as any;
  assert.equal(crowns.castShadow, true);
});

test('what moves, glows, is see-through or is looked up later is left alone', () => {
  const root = new T.Group();
  for (let k = 0; k < 6; k++) root.add(tree(k * 2, 0));
  const wheel = tree(50, 0);
  wheel.userData.wheel = 1; // the city turns this one every frame
  const boat = tree(60, 0); // the caller moves this one and says so
  const facade = new T.Mesh(new T.BoxGeometry(), [new T.MeshStandardMaterial(), new T.MeshStandardMaterial()]);
  const water = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ transparent: true, opacity: 0.9 }));
  const lampMat = new T.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc76a });
  const lamps = [0, 1, 2].map((k) => new T.Mesh(new T.SphereGeometry(0.1), lampMat));
  lamps.forEach((l, k) => l.position.set(k, 2, 5));
  const otherLamp = new T.Mesh(
    new T.SphereGeometry(0.1),
    new T.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc76a }),
  );
  const hidden = tree(70, 0);
  hidden.visible = false;
  const sprite = new T.Sprite(new T.SpriteMaterial());
  root.add(wheel, boat, facade, water, ...lamps, otherLamp, hidden, sprite);
  bake(T, root, new Set([boat]));
  assert.equal(wheel.parent, root);
  assert.equal(meshes(wheel), 4, 'the flagged tree keeps its own meshes');
  assert.equal(boat.parent, root);
  assert.equal(meshes(boat), 4, 'the kept tree keeps its own meshes');
  assert.equal(facade.parent, root);
  assert.equal(water.parent, root);
  assert.equal(hidden.parent, root);
  assert.equal(sprite.parent, root);
  // the three lamps that share one glowing material are joined and still use that very material
  const joinedLamp = root.children.find((m: any) => m.isMesh && m.material === lampMat) as any;
  assert.ok(joinedLamp && !lamps.includes(joinedLamp));
  // a lamp with its own glowing material is not folded into theirs: the game may change one and not the other
  assert.equal(otherLamp.parent, root);
});

test('baking twice changes nothing more, and a mirrored part keeps facing outwards', () => {
  const root = new T.Group();
  for (let k = 0; k < 5; k++) root.add(tree(k, k));
  const mirrored = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0x123456 }));
  const twin = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: 0x123456 }));
  mirrored.scale.x = -1;
  mirrored.position.x = 10;
  twin.position.x = 12;
  root.add(mirrored, twin);
  bake(T, root);
  const n = meshes(root),
    t = triangles(root),
    s = size(root);
  const again = bake(T, root);
  assert.equal(meshes(root), n);
  assert.equal(triangles(root), t);
  assert.deepEqual(size(root), s);
  assert.equal(again.after, 0, 'each look is already one mesh');
  // every triangle of the two boxes faces away from its box's middle
  const boxes = root.children.find((m: any) => m.isMesh && m.material.color.getHex() === 0x123456) as any;
  const P = boxes.geometry.attributes.position,
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i);
    b.fromBufferAttribute(P, i + 1);
    c.fromBufferAttribute(P, i + 2);
    const mid = new T.Vector3().add(a).add(b).add(c).divideScalar(3);
    const centre = new T.Vector3(mid.x < 11 ? 10 : 12, 0, 0);
    const face = new T.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
    assert.ok(face.dot(mid.clone().sub(centre)) > 0, 'triangle ' + i / 3 + ' faces outwards');
  }
});
