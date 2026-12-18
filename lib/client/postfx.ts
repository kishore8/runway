// The 3D city's finishing touches: soft contact shadows (GTAO) and a gentle glow (bloom). They are
// loaded after the city first appears, as their own file, so the game shows up sooner; the city
// renders plainly until they arrive (game-ui.ts, init3D).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

// three's add-on typings vary between versions, so the objects are handled loosely here
export function makeComposer(r: any, sc: any, cam: any, w: number, h: number, ao: boolean) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const cp: any = new EffectComposer(r, rt);
  cp.addPass(new RenderPass(sc, cam));
  let gtao: any = null;
  /* soft contact shadows where buildings meet the ground and each other */
  if (ao) {
    try {
      gtao = new GTAOPass(sc, cam, w || 800, h || 600);
      gtao.blendIntensity = 0.7;
      gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.2, thickness: 1.2, scale: 1, samples: 16 });
      /* stronger denoise: with too few samples the shading speckled ('grainy' on desktop) */
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 8, radiusExponent: 1, rings: 2, samples: 16 });
      cp.addPass(gtao);
    } catch (e) { console.warn('ao', e); gtao = null; }
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.25, 0.5, 0.9);
  cp.addPass(bloom);
  cp.addPass(new OutputPass());
  if (w && h) cp.setSize(w, h);
  return { cp, bloom, ao: gtao };
}
