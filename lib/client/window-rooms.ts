// Rooms behind the windows. A lit window used to be a flat yellow square. Now each one shows a small room: a back
// wall, side walls, a floor and a ceiling, drawn by following the line of sight through the glass to whichever of
// them it meets first. Nothing is modelled and no extra triangles are drawn; it is a few lines in the shader of the
// window material, so the room shifts as the camera moves, the way a real one does.
//
// It only changes the glow of a window (the emissive part), so by day, when windows do not glow, nothing changes,
// and the same windows are lit as before (the lit-windows texture still decides which). Far away, where a window is
// a pixel or two, it falls back to the old flat texture so the picture does not sparkle.
//
// Used by facade() in game-ui.ts: `material.userData.room` holds how many windows the wall has across and up.

const ROOMS = /* glsl */ `
#ifdef USE_EMISSIVEMAP
{
  vec2 roomCells = vEmissiveMapUv * uRoom;
  vec2 roomCell = floor( roomCells );
  /* where we are inside this window's opening (the texture draws the pane from 5/32 to 27/32 of its cell) */
  vec2 pane = ( fract( roomCells ) - 5.0 / 32.0 ) / ( 22.0 / 32.0 );
  float inPane = step( 0.0, pane.x ) * step( pane.x, 1.0 ) * step( 0.0, pane.y ) * step( pane.y, 1.0 );
  vec2 roomDx = dFdx( vEmissiveMapUv ), roomDy = dFdy( vEmissiveMapUv );
  /* is this window lit, and in what colour: the lit-windows texture, read at the middle of the cell */
  vec3 lamp = textureGrad( emissiveMap, ( roomCell + 0.5 ) / uRoom, roomDx, roomDy ).rgb;
  /* the wall's own directions on screen: across (T), up (B) and out (N) */
  vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition );
  vec3 N = normalize( normal );
  vec3 q1perp = cross( q1, N ), q0perp = cross( N, q0 );
  vec3 T = q1perp * roomDx.x + q0perp * roomDy.x;
  vec3 B = q1perp * roomDx.y + q0perp * roomDy.y;
  float frame = max( dot( T, T ), dot( B, B ) );
  frame = frame == 0.0 ? 0.0 : inversesqrt( frame );
  /* the line of sight, going in through the glass */
  vec3 sight = - normalize( vViewPosition );
  vec3 ray = vec3( dot( sight, T * frame ), dot( sight, B * frame ), min( - 0.05, dot( sight, N ) ) );
  /* the room is one pane wide, one pane tall and one pane deep: how far along the ray is each surface */
  float toBack = 1.0 / - ray.z;
  float toSide = ray.x > 0.0 ? ( 1.0 - pane.x ) / ray.x : pane.x / max( 1e-4, - ray.x );
  float toFloor = ray.y > 0.0 ? ( 1.0 - pane.y ) / ray.y : pane.y / max( 1e-4, - ray.y );
  float reach = min( toBack, min( toSide, toFloor ) );
  vec3 hit = vec3( pane, 0.0 ) + ray * reach;
  float deep = clamp( - hit.z, 0.0, 1.0 );
  /* one number per room, so no two rooms are quite alike */
  float pick = fract( sin( dot( roomCell, vec2( 12.9898, 78.233 ) ) + uRoom.x * 3.1 ) * 43758.5453 );
  float shade;
  if ( reach == toBack ) {
    /* back wall: a picture or a shelf high up, something standing on the floor */
    shade = 0.62;
    shade -= 0.22 * step( abs( hit.x - 0.3 - 0.4 * pick ), 0.16 ) * step( 0.55, hit.y ) * step( hit.y, 0.82 );
    shade -= 0.4 * step( abs( hit.x - 0.75 + 0.5 * pick ), 0.2 ) * step( hit.y, 0.42 );
  } else if ( reach == toSide ) {
    shade = 0.42 - 0.2 * deep;
  } else {
    /* the ceiling carries the light, the floor is the darkest thing in the room */
    shade = ray.y > 0.0 ? 1.1 - 0.45 * deep : 0.3 - 0.12 * deep;
  }
  /* most rooms are warm; about one in five has the cool light of a screen */
  vec3 tint = mix( vec3( 1.0 ), vec3( 0.62, 0.86, 1.35 ), step( 0.8, pick ) );
  /* far away a window is a pixel or two: use the old flat texture there */
  float small = max( length( dFdx( roomCells ) ), length( dFdy( roomCells ) ) );
  vec3 flatGlow = texture2D( emissiveMap, vEmissiveMapUv ).rgb;
  totalEmissiveRadiance *= mix( flatGlow, lamp * tint * shade * inPane, smoothstep( 0.45, 0.12, small ) );
}
#endif
`;

/** three.js calls this on the window material before it builds its shader (set as `material.onBeforeCompile`). */
export function roomWindows(this: any, shader: any) {
  shader.uniforms.uRoom = { value: this.userData.room };
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec2 uRoom;')
    .replace('#include <emissivemap_fragment>', ROOMS);
}
