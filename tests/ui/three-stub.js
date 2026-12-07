// A stand-in for three.js in the UI harness: WebGL is not needed to test layout and taps.
const P = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : P), apply: () => P, construct: () => P });
export default P;
export const WebGLRenderer = function () { throw new Error('no webgl in harness'); };
export const Color = P, Vector3 = P, Scene = P, Group = P, Mesh = P;
export const RoundedBoxGeometry = P, RoomEnvironment = P, EffectComposer = P, RenderPass = P, UnrealBloomPass = P, OutputPass = P, GTAOPass = P;
export const SRGBColorSpace = 0, ACESFilmicToneMapping = 0, PCFSoftShadowMap = 0, RepeatWrapping = 0;
