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
    vec2 land = texture2D(uEarthGuideMap, uv).rg;

    float sinSunAlt = clamp(dot(surface, sunDir), -1.0, 1.0);
    float sunAlt = degrees(asin(sinSunAlt));
    float daylight = sunAlt >= 0.0
      ? 0.8 + 0.2 * sinSunAlt
      : 0.8 * smoothstep(-18.0, 0.0, sunAlt);
    float night = uEarthGuideSunReady ? 1.0 - smoothstep(-14.0, -8.0, sunAlt) : 0.0;
    float alpha = 0.25 * smoothstep(0.0, 1.0, -altitude - horizonMarginDeg);
    vec3 oceanColor = vec3(116.0, 152.0, 160.0) / 255.0;
    vec3 landColor = vec3(146.0, 129.0, 116.0) / 255.0;
    color = mix(color, mix(oceanColor, landColor, land.r),
      alpha * (uEarthGuideSunReady ? daylight : 0.8));
    if (uEarthGuideLightsReady && night > 0.0) {
      float lights = texture2D(uEarthGuideLights, uv).r;
      color = mix(color, vec3(255.0, 249.0, 234.0) / 255.0,
        alpha * 1.75 * night * lights);
    }
    float coastFade = smoothstep(500.0, 800.0, surfaceDistanceKm);
    color = mix(color, vec3(1.0), alpha * 0.8 * night * coastFade * land.g);
    return sRGBTransferEOTF(vec4(color, 1.0)).rgb;
  }
`;
