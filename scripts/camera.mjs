// Camera from the vertical Codex creation diary. No framework or network required.
// Row = [seconds, focusX, focusY, horizontalSpan, yaw°, pitch°, roll°, edgeFalloff].
// Reference coordinates: 1920 × 1080 desktop. Interpolation is independent of WebGL.
export const diaryCues = [
 // Approach the shortcut, then pull back on double click.
 [-.18,1059,461,647,-9,2,-4,1.0],
 [.67,1158,463,225,11,-6,2.3,.79],
 [.94,1155,462,211,11,-6,2.3,.79],
 [1.34,966,522,1532,-1,1,-.6,0],
 [1.96,960,534,1460,0,0,0,0],
 [3.57,960,535,1394,0,0,0,0],
 // Locate the request and its file link.
 [4.46,1040,530,1040,4,-2,1,.22],
 [4.85,1054,520,994,4,-2,1,.22],
 [5.78,1235,431,421,-7,3,-1.65,.55],
 [6.49,1234,430,412,-7,3,-1.65,.55],
 [7.48,943,628,575,5,-5,1.3,.43],
 [7.81,926,637,530,6,-5,1.3,.43],
 // Read the line, alternate detail and split preview.
 [8.34,664,510,561,-12,4,-3,.85],
 [8.80,647,509,446,-9,3,-2,.65],
 [10.48,696,509,465,6,-3,1,.58],
 [10.98,1068,514,1360,3,-1,.75,.04],
 [11.51,697,510,373,-10,2,-2.6,.78],
 [11.84,685,510,355,-10,2,-2.6,.78],
 [12.20,1106,518,1110,3,1,.5,.05],
 [12.86,1126,518,1145,1,1,.3,.03],
 [13.32,682,511,299,12,-4,2,.87],
 [13.446,680,511,291,12,-4,2,.87],
 [13.98,1099,516,1338,0,0,0,0],
 [14.20,1099,516,1338,0,0,0,0],
 [14.86,666,510,501,-10,-2,-2.7,.76],
 [15.61,692,511,449,-7,2,-1.4,.65],
 // Carry the eye to the rendered preview, then return to the desktop.
 [16.16,1382,514,800,8,-5,1.8,.29],
 [17.28,1402,519,707,1,0,0,.10],
 [18.38,1402,521,813,-2,0,-.6,.13],
 [18.91,1121,536,824,4,-2,.8,.28],
 [19.35,1124,551,754,3,-1,.5,.18],
 [19.97,1186,444,477,-4,3,-1.1,.35],
 // Repeat the double click and leave the result unobstructed.
 [20.40,1157,465,232,-7,-4,-1.8,.68],
 [20.53,1156,465,228,-7,-4,-1.8,.68],
 [20.925,965,531,1528,0,0,0,0],
 [21.50,960,531,1434,0,0,0,0],
 [25.27,960,530,1389,0,0,0,0],
 [27.85,960,538,1453,0,0,0,0],
 [30.40,960,534,1397,0,0,0,0],
]

const mix = (a, b, u) => a + (b - a) * u

export function makeTrack(rows = diaryCues) {
  if (!Array.isArray(rows) || !rows.length) throw new TypeError('Expected camera rows')
  const keys = rows.map((row, i) => {
    if (!Array.isArray(row) || row.length !== 8 || !row.every(Number.isFinite)
        || row[3] <= 0 || row[7] < 0 || row[7] > 1 || (i && rows[i - 1][0] >= row[0])) {
      throw new RangeError('Check camera row ' + i + ' (time, span, falloff or columns)')
    }
    return row.slice()
  })
  // Returned pose = [x, y, span, yaw, pitch, roll, falloff]. Hold outside the track.
  return function poseAt(t) {
    if (!Number.isFinite(t)) throw new TypeError('Expected seconds')
    const i = keys.findIndex(row => row[0] >= t)
    if (i < 0) return keys[keys.length - 1].slice(1)
    if (keys[i][0] === t || i === 0) return keys[i].slice(1)
    const a = keys[i - 1], b = keys[i], dt = b[0] - a[0]
    const u = (t - a[0]) / dt
    const w = dt < .62 ? u + .14 * Math.sin(Math.PI * u) : u
    const f = .72 * w*w*(3 - 2*w) + .28 * w*w*w*(10 - 15*w + 6*w*w)
    const p = a.slice(1).map((v, j) => mix(v, b[j + 1], f))
    p[2] = Math.exp(mix(Math.log(a[3]), Math.log(b[3]), f))
    return p
  }
}

const fragment = `#version 300 es
precision highp float;
out vec4 frag;
uniform sampler2D screenTex,ambient;
uniform vec4 cam,oldCam,dir,oldDir;
uniform vec2 size, outputSize;
vec2 uvAt(vec2 pixel,vec4 a,vec4 d){
  vec2 q=mat2(d.x,-d.y,d.y,d.x)*pixel;
  float depth=max(.40,1.+dot(q,d.zw)/1850.);
  return a.xy+q*a.z*sqrt(1.+d.zw*d.zw)/depth;
}
vec3 sampleAt(vec2 p,vec2 d,float focus){
  vec2 uv=p/size;
  vec2 move=d/size;
  vec3 col;
  float speed=length(d)/cam.z;
  if(speed>3.1){
     col=texture(screenTex,uv).rgb;
     for(int i=1;i<=4;i++){
       vec2 o=move*(float(i)*.125);
       col+=texture(screenTex,uv+o).rgb+texture(screenTex,uv-o).rgb;
     }
     col*=.1111111;
  }else{
     vec2 view=vec2(.32+.7*focus)*cam.z/size;
     col=(texture(screenTex,uv+view*vec2(1.,.4)).rgb+texture(screenTex,uv-view*vec2(1.,.4)).rgb+
           texture(screenTex,uv+view*vec2(-.4,1.)).rgb+texture(screenTex,uv-view*vec2(-.4,1.)).rgb)*.25;
  }
  return col;
}
void main(){
 // Work in the original virtual output space, 1080 units across.
 vec2 viewSize=1080.*outputSize/outputSize.x;
 vec2 px=(gl_FragCoord.xy-outputSize*.5)*vec2(1.,-1.)*(1080./outputSize.x);
 vec2 p=uvAt(px,cam,dir);
 vec2 delta=uvAt(px,oldCam,oldDir)-p;
 float travel=length(delta);
 vec2 vel=delta*min(.55,62.*cam.z/max(.01,travel));
 vec2 uv=p/size;
 vec2 o=(abs(p-size*.5)-size*.5)/cam.z;
 float edge=max(o.x,o.y);
 vec3 v=vec3(0.);
 float focus=smoothstep(.15,1.07,length(px*vec2(.00068,.001145)))*cam.w;
 if(edge<1.2){
    v=sampleAt(p,vel,focus*2.6);
    v*=1.-focus*.295;
 }
 if(edge>-1.2){
    vec2 grad=px/viewSize+.5;
    vec3 tint=texture(ambient,clamp(grad,vec2(.12),vec2(.88))).rgb;
    float rim=exp(-max(edge,0.)*.0061);
    vec3 backing=mix(vec3(.067,.082,.104),vec3(.095,.115,.154),grad.y);
    backing+=tint*(.104+.19*rim);
    float left=exp(-3.*pow(length((grad-vec2(.105,.37))*vec2(1.9,3.05)),2.));
    float right=exp(-2.*pow(length((grad-vec2(.89,.52))*vec2(1.66,2.7)),2.));
    backing+=left*vec3(.012,.048,.121)+right*vec3(.065,.032,.059);
    float shade=exp(-abs(edge-6.)*.028);
    backing*=1.-.59*shade;
    // The dark matte outside the desktop catches its colour. No stretched edge pixels.
    backing+=vec3(.145,.168,.181)*exp(-abs(edge-3.)*1.25)*(.35+.45*grad.x);
    float softness=1.1+min(16.,travel*.14/cam.z);
    v=mix(v,backing,smoothstep(-1.,softness,edge));
 }
 v*=1.-.085*dot(px/vec2(757.,1150.),px/vec2(757.,1150.));
 frag=vec4(v,1.);
}`

// Use a dedicated canvas. Source is a fixed-size canvas redrawn by the caller.
// size specifies logical coordinates (even if the source was rendered at 2x).
export function createCamera(out, source, {
  cues = diaryCues, size = [1920, 1080], fps = 60, ambient = source
} = {}) {
  const pose = makeTrack(cues)
  if (![fps, size[0], size[1], out.width, out.height, source.width, source.height]
        .every(n => Number.isFinite(n) && n > 0)) throw new RangeError('Invalid dimensions or fps')
  if (out === source) throw new Error('Use separate source and output canvases')
  if (Math.abs(source.width / source.height / (size[0] / size[1]) - 1) > .002) {
    throw new Error('Match the logical desktop aspect ratio to the source canvas')
  }
  const gl = out.getContext('webgl2', {
    preserveDrawingBuffer: true, alpha: false, depth: false, antialias: false
  })
  if (!gl) throw new Error('WebGL 2 unavailable')
  const program = gl.createProgram()
  function attach(type, text) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER, `#version 300 es
  void main(){
    vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
    gl_Position=vec4(2.*p-1.,0.,1.);
  }`)
  attach(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc = name => gl.getUniformLocation(program, name)
  function input(unit, name, canvas) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE)
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR)
    gl.uniform1i(loc(name), unit)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
    return tex
  }
  const light = typeof document === 'undefined'
    ? new OffscreenCanvas(160, 90) : document.createElement('canvas')
  light.width = 160
  light.height = 90
  const ctx = light.getContext('2d')
  ctx.filter = 'blur(15px)'
  ctx.drawImage(ambient, -12, -7, 184, 104)
  const bg = input(1, 'ambient', light)
  const screen = input(0, 'screenTex', source)
  gl.uniform2f(loc('size'), size[0], size[1])
  gl.uniform2f(loc('outputSize'), out.width, out.height)
  const uniforms = ['cam', 'oldCam', 'dir', 'oldDir'].map(loc)
  const rad = Math.PI / 180
  function bind(i, [x,y,span,yaw,pitch,roll,falloff]) {
    gl.uniform4f(uniforms[i], x, y, span / 1080, falloff)
    gl.uniform4f(uniforms[i+2], Math.cos(roll*rad), Math.sin(roll*rad),
      Math.tan(yaw*rad), Math.tan(pitch*rad))
  }
  return {
    draw(t) {
      if (gl.isContextLost()) throw new Error('Lost camera context')
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source)
      bind(0, pose(t))
      bind(1, pose(t - 1/fps))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteTexture(screen)
      gl.deleteTexture(bg)
      gl.useProgram(null)
      gl.deleteProgram(program)
    }
  }
}
