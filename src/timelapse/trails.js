import * as THREE from 'three';

function parseCssColorToRgb01(colorStr) {
  const match = String(colorStr || '').match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (match) {
    return [
      Math.max(0, Math.min(1, Number(match[1]) / 255)),
      Math.max(0, Math.min(1, Number(match[2]) / 255)),
      Math.max(0, Math.min(1, Number(match[3]) / 255)),
    ];
  }
  const color = new THREE.Color(colorStr || '#ffffff');
  return [color.r, color.g, color.b];
}

// Single-draw-call equatorial star-arc trails driven by vertex shader rotation.
export function createStarTrailsMesh({
  layers,
  maxLayerIndex = 5,
  segmentsPerStar = 36,
  radius = 446.5,
  maxTrailAngleRad = Math.PI * 0.5,
  halfLifeAngleRad = Math.PI * 0.125,
  baseOpacity = 0.85,
}) {
  const segCount = Math.max(2, Math.floor(segmentsPerStar));
  const selectedLayers = layers.slice(0, Math.min(layers.length, maxLayerIndex + 1));

  let starCount = 0;
  for (const layer of selectedLayers) {
    starCount += Math.floor(layer.positions.length / 3);
  }

  const vertexCount = starCount * segCount * 2;
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const progress = new Float32Array(vertexCount);

  let vOut = 0;
  for (const layer of selectedLayers) {
    const pos = layer.positions;
    const col = layer.colors;
    const count = Math.floor(pos.length / 3);
    const layerGain = Math.pow(Math.max(0.05, Number(layer.opacity) || 1), 0.5);

    for (let i = 0; i < count; i += 1) {
      const pOff = i * 3;
      const sx = pos[pOff];
      const sy = pos[pOff + 1];
      const sz = pos[pOff + 2];
      const cr = Math.min(1, col[pOff] * layerGain);
      const cg = Math.min(1, col[pOff + 1] * layerGain);
      const cb = Math.min(1, col[pOff + 2] * layerGain);

      for (let s = 0; s < segCount; s += 1) {
        const u0 = s / segCount;
        const u1 = (s + 1) / segCount;

        const out0 = vOut * 3;
        positions[out0] = sx;
        positions[out0 + 1] = sy;
        positions[out0 + 2] = sz;
        colors[out0] = cr;
        colors[out0 + 1] = cg;
        colors[out0 + 2] = cb;
        progress[vOut] = u0;
        vOut += 1;

        const out1 = vOut * 3;
        positions[out1] = sx;
        positions[out1 + 1] = sy;
        positions[out1 + 2] = sz;
        colors[out1] = cr;
        colors[out1 + 1] = cg;
        colors[out1 + 2] = cb;
        progress[vOut] = u1;
        vOut += 1;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aProgress', new THREE.BufferAttribute(progress, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTrailAngleRad: { value: 0 },
      uMaxTrailAngleRad: { value: Math.max(1e-6, maxTrailAngleRad) },
      uHalfLifeAngleRad: { value: Math.max(1e-6, halfLifeAngleRad) },
      uRadius: { value: radius },
      uBaseOpacity: { value: baseOpacity },
    },
    vertexShader: `
      attribute vec3 color;
      attribute float aProgress;
      uniform float uTrailAngleRad;
      uniform float uRadius;
      varying vec3 vColor;
      varying float vAgeAngleRad;
      void main() {
        float theta = aProgress * uTrailAngleRad;
        float c = cos(theta);
        float s = sin(theta);
        // Advance RA by +theta in equatorial space to trace the star's past path.
        vec3 dir = vec3(
          position.x * c + position.z * s,
          position.y,
          position.z * c - position.x * s
        );
        vColor = color;
        vAgeAngleRad = theta;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(dir * uRadius, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uBaseOpacity;
      uniform float uMaxTrailAngleRad;
      uniform float uHalfLifeAngleRad;
      varying vec3 vColor;
      varying float vAgeAngleRad;
      void main() {
        // Exponential half-life decay based on true elapsed angle (matches afterimage physics),
        // plus a soft cutoff only near the full-window tail so short holds keep their starting point visible.
        float decay = exp2(-vAgeAngleRad / uHalfLifeAngleRad);
        float windowEdge = 1.0 - smoothstep(uMaxTrailAngleRad * 0.88, uMaxTrailAngleRad, vAgeAngleRad);
        float alpha = uBaseOpacity * decay * windowEdge;
        if (alpha <= 0.004) discard;
        gl_FragColor = vec4(vColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
  });

  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.renderOrder = -2;
  lines.visible = false;
  lines.userData.starCount = starCount;
  return lines;
}

// Preallocated spherical ribbon trails for Sun, Moon, and planets (zero per-frame allocations).
export function createBodyTrailsRenderer({
  bodyDefs,
  radius = 441.5,
  maxSamples = 240,
  windowVirtualSeconds = 6 * 3600,
  halfLifeVirtualSeconds = 90 * 60,
  baseOpacity = 0.92,
}) {
  const group = new THREE.Group();
  group.visible = false;

  const maxPoints = Math.max(4, maxSamples + 2);
  const maxSegments = maxPoints - 1;
  const maxVertices = maxPoints * 2;
  const maxIndices = maxSegments * 6;

  // Shared static triangle index buffer for a ribbon strip of up to maxPoints.
  const sharedIndices = new Uint16Array(maxIndices);
  for (let i = 0; i < maxSegments; i += 1) {
    const v = i * 2;
    const idx = i * 6;
    sharedIndices[idx] = v;
    sharedIndices[idx + 1] = v + 1;
    sharedIndices[idx + 2] = v + 2;
    sharedIndices[idx + 3] = v + 2;
    sharedIndices[idx + 4] = v + 1;
    sharedIndices[idx + 5] = v + 3;
  }

  const entries = bodyDefs.map((def) => {
    const positions = new Float32Array(maxVertices * 3);
    const progress = new Float32Array(maxVertices);
    const geometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const progAttr = new THREE.BufferAttribute(progress, 1);
    progAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', posAttr);
    geometry.setAttribute('aProgress', progAttr);
    geometry.setIndex(new THREE.BufferAttribute(sharedIndices, 1));
    geometry.setDrawRange(0, 0);

    const [r, g, b] = parseCssColorToRgb01(def.color);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(r, g, b) },
        uBaseOpacity: { value: baseOpacity },
        uWindowSeconds: { value: Math.max(1e-6, windowVirtualSeconds) },
        uHalfLifeSeconds: { value: Math.max(1e-6, halfLifeVirtualSeconds) },
      },
      vertexShader: `
        attribute float aProgress;
        varying float vProgress;
        void main() {
          vProgress = aProgress;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uBaseOpacity;
        uniform float uWindowSeconds;
        uniform float uHalfLifeSeconds;
        varying float vProgress;
        void main() {
          float ageSeconds = clamp(vProgress, 0.0, 1.0) * uWindowSeconds;
          float decay = exp2(-ageSeconds / uHalfLifeSeconds);
          float windowEdge = 1.0 - smoothstep(0.88, 1.0, vProgress);
          float alpha = uBaseOpacity * decay * windowEdge;
          if (alpha <= 0.004) discard;
          gl_FragColor = vec4(uColor, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    group.add(mesh);

    const halfWidthDeg = def.halfWidthDeg ?? 0.1;
    const halfWidthWorld = radius * Math.tan(THREE.MathUtils.degToRad(halfWidthDeg));
    return {
      key: def.key,
      positions,
      progress,
      posAttr,
      progAttr,
      geometry,
      halfWidthWorld,
    };
  });

  function updateFromSession(session) {
    for (const entry of entries) {
      const pts = session.getBodyTrailPoints(entry.key);
      const count = Math.min(maxPoints, pts.length);
      if (count < 2) {
        entry.geometry.setDrawRange(0, 0);
        continue;
      }

      const pos = entry.positions;
      const prog = entry.progress;
      const halfW = entry.halfWidthWorld;
      let lastNx = 0;
      let lastNy = 1;
      let lastNz = 0;

      for (let i = 0; i < count; i += 1) {
        const cur = pts[i].dir;
        const prev = pts[Math.max(0, i - 1)].dir;
        const next = pts[Math.min(count - 1, i + 1)].dir;

        const tx = next[0] - prev[0];
        const ty = next[1] - prev[1];
        const tz = next[2] - prev[2];

        // Cross product tangent x radial gives a screen-facing side vector on the sky sphere.
        let nx = ty * cur[2] - tz * cur[1];
        let ny = tz * cur[0] - tx * cur[2];
        let nz = tx * cur[1] - ty * cur[0];
        const nLen = Math.hypot(nx, ny, nz);
        if (nLen > 1e-8) {
          nx /= nLen;
          ny /= nLen;
          nz /= nLen;
          lastNx = nx;
          lastNy = ny;
          lastNz = nz;
        } else {
          nx = lastNx;
          ny = lastNy;
          nz = lastNz;
        }

        const cx = cur[0] * radius;
        const cy = cur[1] * radius;
        const cz = cur[2] * radius;
        const v0 = i * 2;
        const o0 = v0 * 3;
        pos[o0] = cx + nx * halfW;
        pos[o0 + 1] = cy + ny * halfW;
        pos[o0 + 2] = cz + nz * halfW;
        pos[o0 + 3] = cx - nx * halfW;
        pos[o0 + 4] = cy - ny * halfW;
        pos[o0 + 5] = cz - nz * halfW;

        const pVal = pts[i].progress;
        prog[v0] = pVal;
        prog[v0 + 1] = pVal;
      }

      entry.posAttr.needsUpdate = true;
      entry.progAttr.needsUpdate = true;
      entry.geometry.setDrawRange(0, (count - 1) * 6);
    }
  }

  function clear() {
    for (const entry of entries) {
      entry.geometry.setDrawRange(0, 0);
    }
  }

  return { group, updateFromSession, clear };
}

// Lightweight head-following peripheral HUD for VR time-lapse status.
export function createVrTimelapseHud({
  distanceM = 2.4,
  downwardAngleDeg = 20.0,
  widthM = 0.76,
  heightM = 0.1425,
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(widthM, heightM, 1.0);
  sprite.renderOrder = 1005;
  sprite.frustumCulled = false;
  sprite.visible = false;

  const downRad = THREE.MathUtils.degToRad(downwardAngleDeg);
  const localDir = new THREE.Vector3(0, -Math.sin(downRad), -Math.cos(downRad)).normalize();
  const worldHeadPos = new THREE.Vector3();
  const worldHeadQuat = new THREE.Quaternion();
  const worldOffsetDir = new THREE.Vector3();
  let lastText = '';

  function setText(text) {
    const nextText = String(text || '');
    if (nextText === lastText) return;
    lastText = nextText;
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const pad = 10;
    const r = 34;
    ctx.fillStyle = 'rgba(8, 16, 32, 0.74)';
    ctx.strokeStyle = 'rgba(156, 216, 255, 0.58)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(w - pad - r, pad);
    ctx.quadraticCurveTo(w - pad, pad, w - pad, pad + r);
    ctx.lineTo(w - pad, h - pad - r);
    ctx.quadraticCurveTo(w - pad, h - pad, w - pad - r, h - pad);
    ctx.lineTo(pad + r, h - pad);
    ctx.quadraticCurveTo(pad, h - pad, pad, h - pad - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 54px "Noto Sans", "Noto Sans JP", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(2, 10, 22, 0.9)';
    ctx.fillStyle = 'rgba(238, 246, 255, 0.98)';
    ctx.strokeText(nextText, w / 2, h / 2 + 2);
    ctx.fillText(nextText, w / 2, h / 2 + 2);

    texture.needsUpdate = true;
  }

  function updateTransform(xrCamera) {
    if (!sprite.visible || !xrCamera) return;
    worldHeadPos.setFromMatrixPosition(xrCamera.matrixWorld);
    worldHeadQuat.setFromRotationMatrix(xrCamera.matrixWorld);
    worldOffsetDir.copy(localDir).applyQuaternion(worldHeadQuat).normalize();
    sprite.position.copy(worldHeadPos).addScaledVector(worldOffsetDir, distanceM);
    sprite.quaternion.copy(worldHeadQuat);
  }

  function setVisible(nextVisible) {
    sprite.visible = Boolean(nextVisible);
  }

  return { sprite, setText, updateTransform, setVisible };
}
