import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { BokehShader } from 'three/examples/jsm/shaders/BokehShader.js';

// Depth of field with a depth pre-pass that respects how things really write depth.
// three's BokehPass renders the whole scene with one override depth material, which ignores
// alpha cut-outs and depthWrite=false: petals became solid quads and the glass vase an opaque
// block, leaving sharp "holes" in the blur around the flowers. Here each material gets a matching
// depth material (same map / alphaTest / side), and see-through things that don't write depth
// (glass, glows, sprites) are skipped, just like in the real render.
export class DofPass extends Pass {
  constructor(scene, camera, { focus = 1, aperture = 0.025, maxblur = 0.01 } = {}) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.depthTarget = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.baseDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, blending: THREE.NoBlending });
    this.depthMats = new Map();
    this.swapped = [];
    this.uniforms = THREE.UniformsUtils.clone(BokehShader.uniforms);
    this.uniforms.focus.value = focus;
    this.uniforms.aperture.value = aperture;
    this.uniforms.maxblur.value = maxblur;
    this.uniforms.tDepth.value = this.depthTarget.texture;
    this.fsQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      defines: { ...BokehShader.defines },
      uniforms: this.uniforms,
      vertexShader: BokehShader.vertexShader,
      fragmentShader: BokehShader.fragmentShader,
    }));
  }

  depthMaterialFor(mat) {
    if (!mat.alphaTest && mat.side === THREE.FrontSide) return this.baseDepth;
    let d = this.depthMats.get(mat);
    if (!d) {
      d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, blending: THREE.NoBlending, side: mat.side, alphaTest: mat.alphaTest, map: mat.alphaTest ? mat.map : null });
      this.depthMats.set(mat, d);
    }
    return d;
  }

  setSize(w, h) {
    this.depthTarget.setSize(w, h);
  }

  render(renderer, writeBuffer, readBuffer) {
    // swap every visible mesh to its depth material (or hide it), render, then restore
    const sw = this.swapped;
    this.scene.traverseVisible((o) => {
      if (o.isSprite || o.isPoints || o.isLine) { sw.push(o, null); o.visible = false; return; }
      if (!o.isMesh || Array.isArray(o.material)) return;
      const m = o.material;
      if (m.transparent && !m.depthWrite) { sw.push(o, null); o.visible = false; return; }
      sw.push(o, m);
      o.material = this.depthMaterialFor(m);
    });
    const oldBg = this.scene.background, oldFog = this.scene.fog;
    this.scene.background = null; this.scene.fog = null;
    const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    renderer.setClearColor(0xffffff, 1);
    renderer.setRenderTarget(this.depthTarget);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    renderer.setClearColor(clear, alpha);
    this.scene.background = oldBg; this.scene.fog = oldFog;
    for (let i = 0; i < sw.length; i += 2) {
      if (sw[i + 1]) sw[i].material = sw[i + 1];
      else sw[i].visible = true;
    }
    sw.length = 0;

    const u = this.uniforms;
    u.tColor.value = readBuffer.texture;
    u.nearClip.value = this.camera.near;
    u.farClip.value = this.camera.far;
    u.aspect.value = this.camera.aspect;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.fsQuad.render(renderer);
  }

  dispose() {
    this.depthTarget.dispose();
    this.baseDepth.dispose();
    this.depthMats.forEach((m) => m.dispose());
    this.fsQuad.material.dispose();
    this.fsQuad.dispose();
  }
}
