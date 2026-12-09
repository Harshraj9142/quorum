"use client";

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";

/*
  WebGL shader behind the landing hero (adapted from the pre-event landing template).

  - Dots reveal: while `dots` < 1 the picture is drawn as a halftone dot grid that grows from the centre.
  - mode 0: "walk through the door". Scroll progress zooms the sky, grass and the door at different
    speeds. The door/horizon coordinates below are tuned to /public/brand/hero.jpg. If you swap the
    photo, use mode 1 (or retune `c`, `hz` and `door` in the fragment shader). An optional `portal`
    image is shown through the door as you walk in.
  - mode 1: plain cover-fit picture; scroll progress drives the dots reveal instead.
  - patch: optional rect (uv x0,y0,x1,y1) replaced by the picture shifted by `patchOffset` on small screens.
  - If WebGL is unavailable, the canvas gets data-failed and CSS shows the plain picture.
*/

const VERT = `
attribute vec2 a;
varying vec2 vUv;
void main(){ vUv = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex, uTex2;
uniform vec2 uRes, uFocus;
uniform float uAsp, uAsp2, uP, uMode, uCell, uZoom, uDots, uHasPortal;
uniform vec4 uPatch;
uniform vec2 uPatchOff;
varying vec2 vUv;

vec2 coverA(vec2 uv, float ia, vec2 f){
  float ca = uRes.x/uRes.y;
  vec2 s = ca > ia ? vec2(1., ia/ca) : vec2(ca/ia, 1.);
  vec2 c = clamp(f, s*.5, 1.-s*.5);
  return (uv-.5)*s + c;
}
vec2 cover(vec2 uv){
  vec2 r = coverA(uv, uAsp, uFocus);
  return vec2(.5,1.) + (r-vec2(.5,1.))/uZoom;
}
vec3 tex(vec2 uv){
  vec3 o = texture2D(uTex, uv).rgb;
  if (uv.x>uPatch.x && uv.x<uPatch.z && uv.y>uPatch.y && uv.y<uPatch.w) {
    // feather the patch into the photo so its edges don't show
    float f = .022;
    float w = smoothstep(0., f, uv.y-uPatch.y) * smoothstep(0., f, uPatch.w-uv.y)
            * smoothstep(0., f*.6, uv.x-uPatch.x) * smoothstep(0., f*.6, uPatch.z-uv.x);
    return mix(o, texture2D(uTex, uv + uPatchOff).rgb, w);
  }
  return o;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }

vec3 scene(vec2 sv){
  if (uMode > .5) return tex(cover(sv));
  vec2 base = cover(sv);
  vec2 c = vec2(.5, .728);            // door centre in the photo
  float hz = .772;                     // horizon
  float e = uP*uP;
  float zs = 1. + uP*1.2;              // far: sky drifts
  float zg = 1. + uP*4.;               // close: grass rushes
  float zd = 1. + pow(uP, 2.2)*95.;    // mid: the door comes at you
  vec3 col;
  vec2 ug = c + (base-c)/zg;
  if (ug.y > hz) col = tex(ug);
  else { vec2 us = c + (base-c)/zs; us.y = min(us.y, hz-.006); col = tex(us); }
  // light falls off as you approach the opening
  col *= 1. - e*.45;
  vec2 ud = c + (base-c)/zd;
  vec4 door = vec4(.4845, .683, .5156, hz);
  // warm light leaking from the door's edges onto sky and grass: the one light source
  vec2 dq = max(max(door.xy - ud, ud - door.zw), 0.) * vec2(uAsp, 1.);
  float dd = length(dq);
  float inside = step(door.x, ud.x)*step(ud.x, door.z)*step(door.y, ud.y)*step(ud.y, door.w);
  col += vec3(1., .78, .5) * (exp(-dd*55.)*.55 + exp(-dd*12.)*.12) * (1.-inside) * (1.-smoothstep(.0, .6, uP));
  if (ud.x > door.x && ud.x < door.z && ud.y > door.y && ud.y < door.w) {
    if (uHasPortal > .5) {
      // the world behind the door, screen-locked, slowly settling to 1:1
      vec2 pv = .5 + (sv-.5)/(1.35 - .35*smoothstep(.2, 1., uP)); // zoomed in, settling to 1:1, never samples off the edge
      vec3 w = texture2D(uTex2, coverA(pv, uAsp2, vec2(.5))).rgb;
      // thin dark frame so it reads as an opening, fading as it fills the screen
      vec2 dl = min(ud - door.xy, door.zw - ud) / vec2(door.z-door.x, door.w-door.y);
      float frame = smoothstep(.0, .05, min(dl.x, dl.y));
      col = mix(vec3(.035), w, mix(frame, 1., smoothstep(.75, .95, uP)));
    } else col = vec3(.035);
  }
  return col;
}

void main(){
  vec3 full = scene(vUv);
  vec3 col = full;
  if (uDots < .999) {
    vec2 cell = floor(gl_FragCoord.xy / uCell);
    vec2 cc = (cell + .5) * uCell;
    vec2 cuv = vec2(cc.x/uRes.x, 1. - cc.y/uRes.y);
    vec3 sc = scene(cuv);
    // dots grow from the centre outward during the reveal
    float grow = clamp(uDots*1.6 - length(cuv-.5)*.9, 0., 1.);
    float r = uCell*.5*(.2 + .8*lum(sc))*(.35 + .65*grow);
    float m = 1. - smoothstep(r-1., r, length(gl_FragCoord.xy - cc));
    vec3 dots = mix(vec3(.043), sc, m);
    col = mix(dots, full, smoothstep(.6, 1., uDots));
  }
  col += (hash(gl_FragCoord.xy) - .5) * .06;  // film grain
  gl_FragColor = vec4(col, 1.);
}`;

export type ShaderHandle = {
  /** scroll progress 0..1 */
  setProgress(p: number): void;
  /** dots reveal 0..1 (1 = full photo) */
  setDots(d: number): void;
};

type Props = {
  ref?: Ref<ShaderHandle>;
  src: string;
  /** optional second image shown "through the door" in mode 0 */
  portal?: string;
  mode: 0 | 1;
  focus?: [number, number];
  initial?: number;
  initialDots?: number;
  className?: string;
  patch?: [number, number, number, number];
  patchOffset?: [number, number];
  patchMaxWidth?: number;
  zoom?: number;
  minTop?: number;
};

function loadTexture(
  gl: WebGLRenderingContext,
  unit: number,
  src: string,
  alive: () => boolean,
  onLoad: (aspect: number) => void,
) {
  const texture = gl.createTexture();
  const img = new Image();
  img.onload = () => {
    if (!alive()) return;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    onLoad(img.width / img.height);
  };
  img.src = src;
  return texture;
}

export default function ShaderCanvas({
  ref,
  src,
  portal,
  mode,
  focus = [0.5, 0.5],
  initial = 0,
  initialDots,
  className,
  patch = [0, 0, 0, 0],
  patchOffset = [0, 0],
  patchMaxWidth,
  zoom = 1,
  minTop,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progress = useRef(initial);
  const dots = useRef(initialDots ?? (mode === 1 ? initial : 1));
  const draw = useRef<() => void>(() => {});

  useImperativeHandle(ref, () => ({
    setProgress(p) {
      if (Math.abs(p - progress.current) < 5e-4) return;
      progress.current = p;
      if (mode === 1) dots.current = p;
      draw.current();
    },
    setDots(d) {
      dots.current = d;
      draw.current();
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!gl) {
      canvas.dataset.failed = "true";
      return;
    }
    let disposed = false;
    const alive = () => !disposed;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram()!;
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const attr = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);

    const loc = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform1f(loc("uMode"), mode);
    gl.uniform2f(loc("uFocus"), focus[0], focus[1]);
    gl.uniform4f(loc("uPatch"), patch[0], patch[1], patch[2], patch[3]);
    gl.uniform2f(loc("uPatchOff"), patchOffset[0], patchOffset[1]);
    gl.uniform1f(loc("uZoom"), zoom);
    gl.uniform1i(loc("uTex"), 0);
    gl.uniform1i(loc("uTex2"), 1);
    gl.uniform1f(loc("uHasPortal"), portal ? 1 : 0);
    gl.uniform1f(loc("uAsp2"), 1);
    const uRes = loc("uRes");
    const uP = loc("uP");
    const uCell = loc("uCell");
    const uDots = loc("uDots");

    let pending = portal ? 2 : 1;
    const onTextureReady = () => {
      if (--pending === 0) {
        canvas.dataset.ready = "true";
        draw.current();
      }
    };

    let imageAspect = 1;
    const applyMinTop = () => {
      if (minTop === undefined) return;
      const canvasAspect = canvas.width / Math.max(1, canvas.height);
      const s = canvasAspect > imageAspect ? imageAspect / canvasAspect : 1;
      const top = Math.min(Math.max(focus[1], s / 2), 1 - s / 2) - s / 2;
      gl.uniform1f(loc("uZoom"), Math.max(zoom, (1 - top) / (1 - minTop)));
    };

    const tex = loadTexture(gl, 0, src, alive, (aspect) => {
      imageAspect = aspect;
      gl.uniform1f(loc("uAsp"), aspect);
      applyMinTop();
      onTextureReady();
    });
    const tex2 = portal
      ? loadTexture(gl, 1, portal, alive, (aspect) => {
          gl.uniform1f(loc("uAsp2"), aspect);
          onTextureReady();
        })
      : null;

    draw.current = () => {
      if (pending > 0) return;
      gl.uniform1f(uP, progress.current);
      gl.uniform1f(uDots, dots.current);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uCell, Math.round((canvas.clientWidth < 700 ? 7 : 10) * dpr));
      if (patchMaxWidth !== undefined) {
        const on = canvas.clientWidth <= patchMaxWidth;
        gl.uniform4f(loc("uPatch"), on ? patch[0] : 0, on ? patch[1] : 0, on ? patch[2] : 0, on ? patch[3] : 0);
      }
      applyMinTop();
      draw.current();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    return () => {
      disposed = true;
      observer.disconnect();
      gl.deleteTexture(tex);
      if (tex2) gl.deleteTexture(tex2);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      draw.current = () => {};
    };
    // The other props are read once on mount, same as the original.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, portal, mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`shader ${className ?? ""}`}
      style={{ "--fallback": `url(${src})` } as CSSProperties}
    />
  );
}
