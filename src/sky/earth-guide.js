import * as THREE from 'three';

export function createEarthGuideUniforms(latitudeDeg, longitudeDeg, elevationM) {
  const latitude = THREE.MathUtils.degToRad(latitudeDeg);
  const longitude = THREE.MathUtils.degToRad(longitudeDeg);
  const sinLat = Math.sin(latitude);
  const cosLat = Math.cos(latitude);
  const sinLon = Math.sin(longitude);
  const cosLon = Math.cos(longitude);

  // The scene uses +X east, +Y up and +Z south.
  return {
    uEarthGuideToEarthFixed: { value: new THREE.Matrix3().set(
      -sinLon, cosLat * cosLon, sinLat * cosLon,
      cosLon, cosLat * sinLon, sinLat * sinLon,
      0, sinLat, -cosLat,
    ) },
    uEarthGuideMap: { value: null },
    uEarthGuideObserverRadius: { value: 1 + elevationM / 6371008.8 },
    uEarthGuideLights: { value: null },
    uEarthGuideReady: { value: false },
    uEarthGuideLightsReady: { value: false },
    uEarthGuideSunReady: { value: false },
  };
}

export async function loadEarthGuideTextures(uniforms) {
  const loader = new THREE.TextureLoader();
  async function load(filename, sampler, ready) {
    try {
      const texture = await loader.loadAsync(`${import.meta.env.BASE_URL}data/${filename}`);
      texture.flipY = false;
      texture.wrapS = THREE.RepeatWrapping;
      texture.needsUpdate = true;
      uniforms[sampler].value = texture;
      uniforms[ready].value = true;
    } catch (error) {
      console.warn(`Earth guide texture unavailable: ${filename}`, error);
    }
  }

  await Promise.all([
    load('earth-guide-land.png', 'uEarthGuideMap', 'uEarthGuideReady'),
    load('earth-guide-night-lights-2025.png', 'uEarthGuideLights', 'uEarthGuideLightsReady'),
  ]);
}

export const earthGuideFragment = `
  uniform mat3 uEarthGuideToEarthFixed;
  uniform float uEarthGuideObserverRadius;
  uniform sampler2D uEarthGuideMap;
  uniform sampler2D uEarthGuideLights;
  uniform bool uEarthGuideReady;
  uniform bool uEarthGuideLightsReady;
  uniform bool uEarthGuideSunReady;

  // Coastlines are drawn separately as screen-space lines; see
  // createEarthGuideCoastlines().
  vec3 drawEarthGuide(vec3 dir, vec3 sunDir, float altitude) {
    // Composite in display RGB to match the desktop guide's alpha blending.
    vec3 color = vec3(3.0, 7.0, 17.0) / 255.0;
    const float horizonMarginDeg = 5.0;
    if (!uEarthGuideReady || altitude >= -horizonMarginDeg) {
      return sRGBTransferEOTF(vec4(color, 1.0)).rgb;
    }

    float radius = uEarthGuideObserverRadius;
    float b = radius * dir.y;
    float discriminant = b * b - (radius * radius - 1.0);
    if (discriminant < 0.0) {
      return sRGBTransferEOTF(vec4(color, 1.0)).rgb;
    }
    vec3 surface = normalize(vec3(0.0, radius, 0.0) + (-b + sqrt(discriminant)) * dir);
    float surfaceDistanceKm = acos(clamp(surface.y, -1.0, 1.0)) * 6371.0088;
    if (surfaceDistanceKm < 500.0) {
      return sRGBTransferEOTF(vec4(color, 1.0)).rgb;
    }
    vec3 earthFixed = uEarthGuideToEarthFixed * surface;
    float longitude = atan(earthFixed.y, earthFixed.x);
    float latitude = asin(clamp(earthFixed.z, -1.0, 1.0));
    vec2 uv = vec2(0.5 + longitude / 6.28318530718, 0.5 - latitude / 3.14159265359);
    float land = texture2D(uEarthGuideMap, uv).r;

    float sinSunAlt = clamp(dot(surface, sunDir), -1.0, 1.0);
    float sunAlt = degrees(asin(sinSunAlt));
    float daylight = sunAlt >= 0.0
      ? 0.8 + 0.2 * sinSunAlt
      : 0.8 * smoothstep(-18.0, 0.0, sunAlt);
    float night = uEarthGuideSunReady ? 1.0 - smoothstep(-14.0, -8.0, sunAlt) : 0.0;
    float alpha = 0.25 * smoothstep(0.0, 1.0, -altitude - horizonMarginDeg);
    vec3 oceanColor = vec3(116.0, 152.0, 160.0) / 255.0;
    vec3 landColor = vec3(146.0, 129.0, 116.0) / 255.0;
    color = mix(color, mix(oceanColor, landColor, land),
      alpha * (uEarthGuideSunReady ? daylight : 0.8));
    if (uEarthGuideLightsReady && night > 0.0) {
      float lights = texture2D(uEarthGuideLights, uv).r;
      color = mix(color, vec3(255.0, 249.0, 234.0) / 255.0,
        alpha * 1.75 * night * lights);
    }
    return sRGBTransferEOTF(vec4(color, 1.0)).rgb;
  }
`;

const COASTLINE_STEP_RAD = THREE.MathUtils.degToRad(0.5);

// Night-side coastlines are drawn as 1 px lines, as in the desktop guide, so
// their width does not stretch with the far-surface projection near the horizon.
export function createEarthGuideCoastlines(skyUniforms, radius) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uSunDir: skyUniforms.uSunDir,
      uEarthGuideObserverRadius: skyUniforms.uEarthGuideObserverRadius,
      uEarthGuideSunReady: skyUniforms.uEarthGuideSunReady,
    },
    vertexShader: `
      attribute vec3 aSurface;
      varying vec3 vSurface;
      void main() {
        vSurface = aSurface;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uEarthGuideObserverRadius;
      uniform bool uEarthGuideSunReady;
      varying vec3 vSurface;
      void main() {
        if (!uEarthGuideSunReady) discard;
        vec3 surface = normalize(vSurface);
        vec3 dir = normalize(surface - vec3(0.0, uEarthGuideObserverRadius, 0.0));
        float altitude = degrees(asin(clamp(dir.y, -1.0, 1.0)));
        float surfaceDistanceKm = acos(clamp(surface.y, -1.0, 1.0)) * 6371.0088;
        float sunAlt = degrees(asin(clamp(dot(surface, normalize(uSunDir)), -1.0, 1.0)));
        float night = 1.0 - smoothstep(-14.0, -8.0, sunAlt);
        // Same horizon margin and near-observer fade as drawEarthGuide. A 1 px
        // line needs more opacity than the old texture band to stay visible,
        // so the peak matches the other thin guide lines (water: 0.32-0.6).
        float alpha = 0.6 * smoothstep(0.0, 1.0, -altitude - 5.0)
          * night * smoothstep(500.0, 800.0, surfaceDistanceKm);
        if (alpha <= 0.0) discard;
        // The sky guide composites in display RGB over a near-black background;
        // convert the coverage so linear blending gives the same brightness.
        gl_FragColor = vec4(vec3(1.0), sRGBTransferEOTF(vec4(vec3(alpha), 1.0)).r);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), material);
  lines.userData.radius = radius;
  lines.userData.toLocal = skyUniforms.uEarthGuideToEarthFixed.value.clone().transpose();
  lines.frustumCulled = false;
  lines.visible = false;
  return lines;
}

function lonLatToEarthFixed(lonDeg, latDeg) {
  const lon = THREE.MathUtils.degToRad(lonDeg);
  const lat = THREE.MathUtils.degToRad(latDeg);
  return new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat));
}

export async function loadEarthGuideCoastlines(lines, url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { polylines } = await response.json();
    const observerRadius = lines.material.uniforms.uEarthGuideObserverRadius.value;
    const observer = new THREE.Vector3(0, observerRadius, 0);
    const { radius, toLocal } = lines.userData;
    const positions = [];
    const surfaces = [];
    const point = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const push = (surface) => {
      surfaces.push(surface.x, surface.y, surface.z);
      dir.subVectors(surface, observer).normalize().multiplyScalar(radius);
      positions.push(dir.x, dir.y, dir.z);
    };
    for (const flat of polylines) {
      let prev = null;
      for (let i = 0; i + 1 < flat.length; i += 2) {
        const current = lonLatToEarthFixed(flat[i], flat[i + 1]).applyMatrix3(toLocal);
        if (prev) {
          // Split long edges along the great circle before projecting them.
          const pieces = Math.max(1, Math.ceil(prev.angleTo(current) / COASTLINE_STEP_RAD));
          let start = prev;
          for (let k = 1; k <= pieces; k += 1) {
            const end = point.lerpVectors(prev, current, k / pieces).normalize().clone();
            push(start);
            push(end);
            start = end;
          }
        }
        prev = current;
      }
    }
    lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    lines.geometry.setAttribute('aSurface', new THREE.Float32BufferAttribute(surfaces, 3));
    lines.visible = true;
  } catch (error) {
    console.warn('Earth guide coastlines unavailable:', error);
  }
}
