import * as THREE from 'three';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import * as Astronomy from 'astronomy-engine';
import { FAMOUS_STARS, ASTERISM_STARS } from './generated/famous-stars-data.js';
import { ASTERISM_DEFS } from './asterisms/catalog.js';
import { buildAsterismsFromStars } from './asterisms/runtime.js';
import { createAsterismRenderer } from './asterisms/render.js';
import {
  createEarthGuideCoastlines,
  createEarthGuideUniforms,
  earthGuideFragment,
  loadEarthGuideCoastlines,
  loadEarthGuideTextures,
} from './sky/earth-guide.js';
import { createGaiaBackground, loadGaiaTexture } from './sky/gaia-background.js';
import {
  SIDEREAL_ANGULAR_SPEED_RAD_PER_S,
  TIMELAPSE_CONFIG,
  TimelapseSession,
} from './timelapse/session.js';
import {
  createBodyTrailsRenderer,
  createStarTrailsMesh,
  createVrTimelapseHud,
} from './timelapse/trails.js';
import packageJson from '../package.json';

import { defaultLocation, locationRoutes } from './locations.js';

const locationPath = window.location.pathname
  .slice(import.meta.env.BASE_URL.length).replace(/\/$/, '');
const activeLocation = Object.hasOwn(locationRoutes, locationPath)
  ? locationRoutes[locationPath]
  : defaultLocation;
const DEFAULT_MAX_MAG = 7.0;
document.getElementById('viewing-location').textContent =
  `Current sky over ${activeLocation.name} · Stars to magnitude ${DEFAULT_MAX_MAG}`;
document.getElementById('osm-credit').hidden = !activeLocation.water;
document.getElementById('plateau-credit').hidden = activeLocation.roofSource !== 'PLATEAU';
document.getElementById('overture-credit').hidden = activeLocation.roofSource !== 'Overture';

// Higher than the desktop 1.7 m so that nearby lines spread out above the horizon in VR.
const EYE_HEIGHT_M = 3;
// Observer height above the ground that the site's landscape assets were exported for.
const SITE_EYE_HEIGHT_M = activeLocation.eyeHeightM ?? EYE_HEIGHT_M;
const SKY_RADIUS = 450;
const SYMBOL_RADIUS = SKY_RADIUS - 8;
const LABEL_SCALE_X = 72.0;
const LABEL_SCALE_Y = 27.0;
const FAMOUS_LABEL_SCALE_X = LABEL_SCALE_X * 1.2;
const CARDINAL_LABEL_SCALE = 0.5;
const LABEL_ALT_OFFSET_DEG = 1.2;
const APP_VERSION = packageJson.version;
const FAMOUS_STAR_HIT_ANGLE_DEG = 1.6;
const FAMOUS_STAR_HIT_COS = Math.cos(THREE.MathUtils.degToRad(FAMOUS_STAR_HIT_ANGLE_DEG));
const BODY_POINTER_HIT_MIN_ANGLE_DEG = 0.8;
const PLANET_LABEL_COLOR = 'rgba(234,242,255,0.98)';
const DESKTOP_YAW_STEP_RAD = THREE.MathUtils.degToRad(3.0);
const DESKTOP_PITCH_STEP_RAD = THREE.MathUtils.degToRad(2.0);
const DESKTOP_PITCH_LIMIT_RAD = THREE.MathUtils.degToRad(85.0);
const AU_KM = 149597870.7;
const EARTH_OBLIQUITY_DEG = 23.439291;
const BASE_BIN_URL = `${import.meta.env.BASE_URL}data/stars-data-base.bin?v=${APP_VERSION}`;
const TERRAIN_RIDGE_URL = `${import.meta.env.BASE_URL}data/${activeLocation.terrain}?v=${APP_VERSION}`;
const TERRAIN_RIDGE_COLOR = 0xd8b88c;
// Water and roof layers are optional; a site without that data sets them to null.
const siteDataUrl = (file) => (file ? `${import.meta.env.BASE_URL}data/${file}?v=${APP_VERSION}` : null);
const WATER_LINES_URL = siteDataUrl(activeLocation.water);
const BUILDING_ROOFS_URL = siteDataUrl(activeLocation.roofs);
const DSO_CSV_URL = `${import.meta.env.BASE_URL}data/dso.csv`;
const GAIA_BACKGROUND_URL = `${import.meta.env.BASE_URL}data/gaia-dr4-colour-2048x1024.png`;
const DSO_SHAPE_MIN_MAJOR_ARCMIN = 15.0;
const DSO_HOVER_SIZE_GAIN = 3.0;
const DSO_HIT_MIN_ANGLE_DEG = 0.9;
const DSO_CATALOG_LIKE_NAME_RE = /^(M\d+|NGC\d+|IC\d+|MEL\d+|MWSC\d+)$/i;
const ASTERISM_ROTATE_SLOT_MS = 3000;
const ASTERISM_AMBIENT_LINE_OPACITY = 0.08;
const ASTERISM_AMBIENT_LINE_COLOR = 0x78b6da;
const ASTERISM_AMBIENT_LINE_WIDTH_PX = 3.0;
const ASTERISM_HIGHLIGHT_LINE_WIDTH_PX = 1.5;
const ASTERISM_LINE_OPACITY = 0.6;
const ASTERISM_LINE_COLOR = 0x6bc6ff;
const ASTERISM_LABEL_COLOR = 'rgba(117, 204, 255, 0.98)';
const ASTERISM_LABEL_OUTLINE = 'rgba(5, 18, 35, 0.90)';
const LABEL_LAYOUT_INTERVAL_MS = 100;
const SOLAR_UPDATE_INTERVAL_MS = 500;
const LABEL_LAYOUT_MAX_RADIUS_PX = 240;
const LABEL_LAYOUT_RING_STEP_PX = 18;
const LABEL_CANVAS_BASE_ASPECT = 512 / 192;
const VR_CENTER_LABEL_ENTER_ANGLE_DEG = 2.2;
const VR_CENTER_LABEL_EXIT_ANGLE_DEG = 2.5;
const VR_CENTER_PANEL_DISTANCE_M = 50.0;
const VR_CENTER_PANEL_REFERENCE_DISTANCE_M = 5.0;
const VR_CENTER_PANEL_INNER_RADIUS_M = 0.4;
const VR_CENTER_PANEL_OUTER_RADIUS_M = 1.5;
const VR_CENTER_PANEL_SEGMENTS = 96;
const VR_CENTER_TARGET_RING_SCALE = 8.8;
const VR_CENTER_PANEL_LABEL_SCALE_X = 0.9;
const VR_CENTER_PANEL_LABEL_SCALE_Y = 0.325;
const VR_CENTER_PANEL_LABEL_MIN_SEPARATION_RAD = 0.34;
const SHOW_LABEL_BOUNDS_DEBUG = false;
const SHOW_LABEL_BOUNDS_DEBUG_3D = false;
const SHOW_LABEL_BOUNDS_DEBUG_2D = false;
const COLORIZE_LABEL_SPRITES_DEBUG = false;
// Debug switch: disable all label rendering/layout to isolate freeze root-cause.
const ENABLE_LABEL_RENDER = true;

let pointerHoverCircles = [];
let vrCenterTargetRings = [];
let vrCenterPanelLabelSprites = [];
let hoveredAsterismStar = null;
let asterismObjects = [];
let asterismKeysBySourceId = new Map();
let lastLabelLayoutMs = 0;
let lastRuntimeWarning = '';
let labelBoundsGroup = null;
const labelBoundsPool = [];
let labelBoundsCanvas = null;
let labelBoundsCtx = null;
const canvas = document.getElementById('scene');
const statusEl = document.getElementById('status');
const enterVrButton = document.getElementById('enter-vr');
const timelapseHudEl = document.getElementById('timelapse-hud');

const STAR_SIZE_BASELINE = 1.42;
const STAR_SIZE_SCALE = 2.13;
const STAR_OPACITY_COMPENSATION = Math.min(1.0, STAR_SIZE_BASELINE / STAR_SIZE_SCALE);
const STAR_LAYER_OPACITY_MIN = 0.006;
const PLANET_MARKER_SCALE = 1.5;
let displayedStarCount = 0;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030711);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, EYE_HEIGHT_M, 0);
const vrCenterLabelPanel = new THREE.Group();
vrCenterLabelPanel.visible = false;

const hemiLight = new THREE.HemisphereLight(0x6f8ec9, 0x172133, 0.4);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xd8e6ff, 0.26);
dirLight.position.set(-2, 5, 2);
scene.add(dirLight);
scene.add(vrCenterLabelPanel);

const vrCenterLabelPanelRing = new THREE.Mesh(
  new THREE.RingGeometry(
    VR_CENTER_PANEL_INNER_RADIUS_M,
    VR_CENTER_PANEL_OUTER_RADIUS_M,
    VR_CENTER_PANEL_SEGMENTS,
  ),
  new THREE.MeshBasicMaterial({
    color: 0x7dc9ff,
    transparent: true,
    opacity: 0.012,
    side: THREE.DoubleSide,
    depthWrite: false,
    depthTest: false,
  })
);
vrCenterLabelPanelRing.renderOrder = 1000;
vrCenterLabelPanel.add(vrCenterLabelPanelRing);

const vrCenterLabelPanelInnerOutline = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: VR_CENTER_PANEL_SEGMENTS }, (_, i) => {
      const angle = (i / VR_CENTER_PANEL_SEGMENTS) * Math.PI * 2.0;
      return new THREE.Vector3(
        Math.cos(angle) * VR_CENTER_PANEL_INNER_RADIUS_M,
        Math.sin(angle) * VR_CENTER_PANEL_INNER_RADIUS_M,
        0,
      );
    }),
  ),
  new THREE.LineBasicMaterial({
    color: 0xa9dcff,
    transparent: true,
    opacity: 0.03,
    depthWrite: false,
    depthTest: false,
  })
);
vrCenterLabelPanelInnerOutline.renderOrder = 1001;
vrCenterLabelPanel.add(vrCenterLabelPanelInnerOutline);

const vrCenterLabelPanelOuterOutline = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: VR_CENTER_PANEL_SEGMENTS }, (_, i) => {
      const angle = (i / VR_CENTER_PANEL_SEGMENTS) * Math.PI * 2.0;
      return new THREE.Vector3(
        Math.cos(angle) * VR_CENTER_PANEL_OUTER_RADIUS_M,
        Math.sin(angle) * VR_CENTER_PANEL_OUTER_RADIUS_M,
        0,
      );
    }),
  ),
  new THREE.LineBasicMaterial({
    color: 0xc7ebff,
    transparent: true,
    opacity: 0.045,
    depthWrite: false,
    depthTest: false,
  })
);
vrCenterLabelPanelOuterOutline.renderOrder = 1001;
vrCenterLabelPanel.add(vrCenterLabelPanelOuterOutline);

function createControllerPointerLine() {
  const geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -1),
  ]);
  const material = new THREE.LineBasicMaterial({
    color: 0x9ad8ff,
    transparent: true,
    opacity: 0.95,
    depthTest: false,
  });
  const line = new THREE.Line(geometry, material);
  line.scale.z = 120;
  line.renderOrder = 50;
  line.visible = false;
  return line;
}

const vrControllers = [];
const activeSqueezeControllers = new Set();

for (let i = 0; i < 2; i += 1) {
  const controller = renderer.xr.getController(i);
  const pointerLine = createControllerPointerLine();
  controller.add(pointerLine);
  controller.addEventListener('connected', (event) => {
    pointerLine.visible = event.data?.targetRayMode === 'tracked-pointer';
  });
  controller.addEventListener('disconnected', () => {
    pointerLine.visible = false;
    controller.userData.isSelecting = false;
    if (activeSqueezeControllers.delete(controller) && activeSqueezeControllers.size === 0 && renderer.xr.isPresenting) {
      stopTimelapse();
    }
  });
  controller.addEventListener('selectstart', () => {
    controller.userData.isSelecting = true;
  });
  controller.addEventListener('selectend', () => {
    controller.userData.isSelecting = false;
  });
  controller.addEventListener('squeezestart', () => {
    if (!renderer.xr.isPresenting) return;
    activeSqueezeControllers.add(controller);
    if (!timelapseSession) {
      startTimelapse(performance.now());
    }
  });
  controller.addEventListener('squeezeend', () => {
    activeSqueezeControllers.delete(controller);
    if (activeSqueezeControllers.size === 0 && renderer.xr.isPresenting) {
      stopTimelapse();
    }
  });
  vrControllers.push(controller);
  scene.add(controller);
}

const vrTimelapseHud = createVrTimelapseHud();
scene.add(vrTimelapseHud.sprite);

function createStarfieldFromLayer(layer, radius) {
  const srcPos = layer.positions;
  const srcCol = layer.colors;
  const positions = new Float32Array(srcPos.length);
  const colors = new Float32Array(srcCol.length);

  for (let i = 0; i < srcPos.length; i += 3) {
    positions[i] = srcPos[i] * radius;
    positions[i + 1] = srcPos[i + 1] * radius;
    positions[i + 2] = srcPos[i + 2] * radius;
  }
  for (let i = 0; i < srcCol.length; i += 1) {
    colors[i] = srcCol[i];
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: layer.size * STAR_SIZE_SCALE,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: Math.max(STAR_LAYER_OPACITY_MIN, layer.opacity * STAR_OPACITY_COMPENSATION),
    depthWrite: false,
  });

  return new THREE.Points(geometry, material);
}

function createTextSprite(label, fillStyle = 'rgba(255,255,255,0.96)', strokeStyle = 'rgba(0,0,0,0.86)') {
  const fontSpec = 'bold 98px "Noto Sans", "Noto Sans JP", "Segoe UI", sans-serif';
  const lineWidth = 12;
  const paddingX = 24;
  const paddingY = 18;

  const probe = document.createElement('canvas');
  const probeCtx = probe.getContext('2d');
  probeCtx.font = fontSpec;
  const metrics = probeCtx.measureText(label);
  const measuredWidth = Math.max(1, metrics.width + lineWidth * 2 + 8);
  const measuredHeight = Math.max(
    1,
    ((metrics.actualBoundingBoxAscent || 70) + (metrics.actualBoundingBoxDescent || 28)) + lineWidth * 2 + 8,
  );

  const cnv = document.createElement('canvas');
  cnv.width = Math.max(256, Math.ceil(measuredWidth + paddingX * 2));
  cnv.height = Math.max(128, Math.ceil(measuredHeight + paddingY * 2));
  const ctx = cnv.getContext('2d');
  ctx.clearRect(0, 0, cnv.width, cnv.height);
  if (COLORIZE_LABEL_SPRITES_DEBUG) {
    ctx.fillStyle = 'rgba(255, 64, 160, 0.22)';
    ctx.strokeStyle = 'rgba(255, 120, 200, 0.55)';
    ctx.lineWidth = 2;
    ctx.fillRect(4, 4, cnv.width - 8, cnv.height - 8);
    ctx.strokeRect(4, 4, cnv.width - 8, cnv.height - 8);
  }
  ctx.font = fontSpec;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.fillStyle = fillStyle;
  ctx.strokeText(label, cnv.width / 2, cnv.height / 2 + 1);
  ctx.fillText(label, cnv.width / 2, cnv.height / 2 + 1);

  const texture = new THREE.CanvasTexture(cnv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.userData.labelCanvasWidth = cnv.width;
  sprite.userData.labelCanvasHeight = cnv.height;
  sprite.userData.labelMeasuredWidth = measuredWidth;
  sprite.userData.labelMeasuredHeight = measuredHeight;
  return sprite;
}

function setLabelSpriteScale(sprite, baseScaleX, baseScaleY) {
  const w = Math.max(1, Number(sprite?.userData?.labelCanvasWidth) || 512);
  const h = Math.max(1, Number(sprite?.userData?.labelCanvasHeight) || 192);
  const aspect = w / h;
  const correctedX = baseScaleX * (aspect / LABEL_CANVAS_BASE_ASPECT);
  sprite.scale.set(correctedX, baseScaleY, 1.0);
}

function setVrCenterPanelLabelScale(sprite) {
  setLabelSpriteScale(sprite, VR_CENTER_PANEL_LABEL_SCALE_X, VR_CENTER_PANEL_LABEL_SCALE_Y);
}

function ensureLabelBoundsLine(index) {
  if (labelBoundsPool[index]) return labelBoundsPool[index];
  const points = [
    new THREE.Vector3(-0.5, -0.5, 0),
    new THREE.Vector3(0.5, -0.5, 0),
    new THREE.Vector3(0.5, 0.5, 0),
    new THREE.Vector3(-0.5, 0.5, 0),
    new THREE.Vector3(-0.5, -0.5, 0),
  ];
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0xff66cc,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    depthWrite: false,
  });
  const line = new THREE.Line(geometry, material);
  line.renderOrder = 45;
  labelBoundsGroup.add(line);
  labelBoundsPool[index] = line;
  return line;
}

function hideUnusedLabelBounds(fromIndex = 0) {
  for (let i = fromIndex; i < labelBoundsPool.length; i += 1) {
    if (labelBoundsPool[i]) labelBoundsPool[i].visible = false;
  }
}

function ensureLabelBoundsCanvas() {
  if (labelBoundsCanvas && labelBoundsCtx) return;
  const cnv = document.createElement('canvas');
  cnv.style.position = 'fixed';
  cnv.style.left = '0';
  cnv.style.top = '0';
  cnv.style.width = '100vw';
  cnv.style.height = '100vh';
  cnv.style.pointerEvents = 'none';
  cnv.style.zIndex = '20';
  document.body.appendChild(cnv);
  labelBoundsCanvas = cnv;
  labelBoundsCtx = cnv.getContext('2d');
}

function resizeLabelBoundsCanvas() {
  if (!labelBoundsCanvas) return;
  const w = Math.max(1, renderer.domElement?.width || Math.floor(window.innerWidth * window.devicePixelRatio));
  const h = Math.max(1, renderer.domElement?.height || Math.floor(window.innerHeight * window.devicePixelRatio));
  labelBoundsCanvas.width = w;
  labelBoundsCanvas.height = h;
}

function drawLabelBoundsOverlay(rects) {
  if (!SHOW_LABEL_BOUNDS_DEBUG_2D) return;
  ensureLabelBoundsCanvas();
  resizeLabelBoundsCanvas();
  if (!labelBoundsCtx) return;
  const ctx = labelBoundsCtx;
  ctx.clearRect(0, 0, labelBoundsCanvas.width, labelBoundsCanvas.height);
  if (!SHOW_LABEL_BOUNDS_DEBUG || !Array.isArray(rects)) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 102, 204, 0.95)';
  ctx.lineWidth = 2;
  for (const r of rects) {
    const w = r.right - r.left;
    const h = r.bottom - r.top;
    if (w <= 0 || h <= 0) continue;
    ctx.strokeRect(r.left, r.top, w, h);
  }
  ctx.restore();
}

function createCrossMarkerSprite(strokeStyle = 'rgba(235, 240, 255, 0.98)') {
  const cnv = document.createElement('canvas');
  cnv.width = 192;
  cnv.height = 192;
  const ctx = cnv.getContext('2d');
  ctx.clearRect(0, 0, cnv.width, cnv.height);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(48, 48);
  ctx.lineTo(144, 144);
  ctx.moveTo(144, 48);
  ctx.lineTo(48, 144);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(cnv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
}

function createGaugeCrossSprite(strokeStyle = 'rgba(235, 240, 255, 0.98)') {
  const cnv = document.createElement('canvas');
  cnv.width = 512;
  cnv.height = 512;
  const ctx = cnv.getContext('2d');
  const cx = cnv.width / 2;
  const cy = cnv.height / 2;
  const outer = 400;
  const inner = 80;
  ctx.clearRect(0, 0, cnv.width, cnv.height);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(cx - outer, cy);
  ctx.lineTo(cx - inner, cy);
  ctx.moveTo(cx + inner, cy);
  ctx.lineTo(cx + outer, cy);
  ctx.moveTo(cx, cy - outer);
  ctx.lineTo(cx, cy - inner);
  ctx.moveTo(cx, cy + inner);
  ctx.lineTo(cx, cy + outer);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(cnv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
}

function createCircleOutlineSprite(strokeStyle) {
  const cnv = document.createElement('canvas');
  cnv.width = 256;
  cnv.height = 256;
  const ctx = cnv.getContext('2d');
  ctx.clearRect(0, 0, cnv.width, cnv.height);
  ctx.beginPath();
  ctx.arc(cnv.width / 2, cnv.height / 2, 90, 0, Math.PI * 2);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 10;
  ctx.stroke();
  const texture = new THREE.CanvasTexture(cnv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
}

function createDiskSprite(fillStyle = 'rgba(235, 240, 255, 0.98)') {
  const cnv = document.createElement('canvas');
  cnv.width = 128;
  cnv.height = 128;
  const ctx = cnv.getContext('2d');
  ctx.clearRect(0, 0, cnv.width, cnv.height);

  const cx = cnv.width / 2;
  const cy = cnv.height / 2;

  // 外側の光彩（ブルーム）用の色（透明度を0にしたものを作成）
  const transparentColor = fillStyle.replace(/[\d.]+\)$/g, '0)');

  // 放射状グラデーションを作成
  const gradient = ctx.createRadialGradient(cx, cy, 10, cx, cy, 60);
  gradient.addColorStop(0.0, fillStyle);
  gradient.addColorStop(0.4, fillStyle);
  gradient.addColorStop(1.0, transparentColor);

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(cx, cy, 60, 0, Math.PI * 2);
  ctx.fill();

  // 中心コア部分
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.arc(cx, cy, 25, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(cnv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  // AdditiveBlendingで光っている感じを強調
  return new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
}

function getPrimaryRenderCamera() {
  if (!renderer.xr.isPresenting) return camera;
  const xrCam = renderer.xr.getCamera();
  if (!xrCam) return camera;
  if (Array.isArray(xrCam.cameras) && xrCam.cameras.length > 0) {
    return xrCam.cameras[0];
  }
  return xrCam;
}

function rectsOverlap(a, b) {
  return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
}

function projectToScreen(pointWorld, cam, width, height) {
  const ndc = pointWorld.clone().project(cam);
  if (!Number.isFinite(ndc.x) || !Number.isFinite(ndc.y) || !Number.isFinite(ndc.z)) return null;
  if (ndc.z < -1.0 || ndc.z > 1.0) return null;
  return {
    x: (ndc.x * 0.5 + 0.5) * width,
    y: (-ndc.y * 0.5 + 0.5) * height,
    ndcZ: ndc.z,
  };
}

function worldUnitsPerPixelAt(pointWorld, cam, viewportHeightPx) {
  const camPos = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
  const distance = Math.max(0.1, camPos.distanceTo(pointWorld));
  const fovDeg = Number.isFinite(cam.fov) ? cam.fov : 70;
  const visibleHeight = 2.0 * distance * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
  return visibleHeight / Math.max(1, viewportHeightPx);
}

function getLabelAnchorWorld(sprite) {
  const anchorWorld = sprite?.userData?.anchorWorld;
  if (anchorWorld instanceof THREE.Vector3) return anchorWorld.clone();
  if (sprite?.position instanceof THREE.Vector3) return sprite.position.clone();
  return null;
}

function getLabelTargetDirection(sprite) {
  const anchorWorld = getLabelAnchorWorld(sprite);
  if (!(anchorWorld instanceof THREE.Vector3)) return null;
  if (anchorWorld.lengthSq() <= 0.0) return null;
  return anchorWorld.normalize();
}

function getCurrentForwardDirection() {
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  if (!cam) return new THREE.Vector3(0, 0, -1);
  const worldQuat = new THREE.Quaternion().setFromRotationMatrix(cam.matrixWorld);
  return new THREE.Vector3(0, 0, -1).applyQuaternion(worldQuat).normalize();
}

function getControllerWorldRayDirection(controller) {
  if (!controller) return null;
  const worldQuat = new THREE.Quaternion().setFromRotationMatrix(controller.matrixWorld);
  return new THREE.Vector3(0, 0, -1).applyQuaternion(worldQuat).normalize();
}

function getVrCenterReferenceDirection() {
  if (!renderer.xr.isPresenting) return getCurrentForwardDirection();
  for (const controller of vrControllers) {
    if (controller?.userData?.isSelecting) {
      const rayDir = getControllerWorldRayDirection(controller);
      if (rayDir instanceof THREE.Vector3) return rayDir;
    }
  }
  return getCurrentForwardDirection();
}

function classifyVrCenterLabelCandidate(candidate, forwardDirection) {
  if (!renderer.xr.isPresenting || !(forwardDirection instanceof THREE.Vector3)) {
    return { isCenterCandidate: false, angleDeg: null };
  }

  const targetDirection = candidate.targetWorldDirection;
  if (!(targetDirection instanceof THREE.Vector3)) {
    return { isCenterCandidate: false, angleDeg: null };
  }

  const dot = THREE.MathUtils.clamp(forwardDirection.dot(targetDirection), -1.0, 1.0);
  const angleDeg = THREE.MathUtils.radToDeg(Math.acos(dot));
  const wasCenterCandidate = candidate.sprite?.userData?.isVrCenterCandidate === true;
  const thresholdDeg = wasCenterCandidate ? VR_CENTER_LABEL_EXIT_ANGLE_DEG : VR_CENTER_LABEL_ENTER_ANGLE_DEG;
  return {
    isCenterCandidate: angleDeg <= thresholdDeg,
    angleDeg,
  };
}

function isVrCenterPanelEligibleCandidate(candidate) {
  if (!candidate?.isCenterCandidate) return false;
  switch (candidate.kind) {
    case 'sun':
    case 'moon':
    case 'planet':
    case 'named-star':
      return true;
    default:
      return false;
  }
}

function shouldUseVrCenterPanelLabel(candidate) {
  return renderer.xr.isPresenting && isVrCenterPanelEligibleCandidate(candidate);
}

function updateVrCenterLabelPanelState(candidates) {
  if (!renderer.xr.isPresenting || !Array.isArray(candidates)) {
    vrCenterLabelPanel.visible = false;
    updateVrCenterTargetRings(null);
    return;
  }
  vrCenterLabelPanel.visible = candidates.some((candidate) => isVrCenterPanelEligibleCandidate(candidate));
}

function updateVrCenterTargetRings(candidates) {
  for (const ring of vrCenterTargetRings) {
    ring.visible = false;
  }
  if (!renderer.xr.isPresenting || !Array.isArray(candidates)) return;

  const targets = candidates.filter((candidate) => (
    isVrCenterPanelEligibleCandidate(candidate)
    && candidate.targetWorldPosition instanceof THREE.Vector3
  ));

  for (let i = 0; i < Math.min(vrCenterTargetRings.length, targets.length); i += 1) {
    const ring = vrCenterTargetRings[i];
    const target = targets[i];
    ring.position.copy(target.targetWorldPosition);
    ring.visible = true;
  }
}

function updateVrCenterPanelLabels(candidates) {
  for (const sprite of vrCenterPanelLabelSprites) {
    sprite.visible = false;
  }
  if (!renderer.xr.isPresenting || !Array.isArray(candidates) || !vrCenterLabelPanel.visible) return;

  const xrCam = renderer.xr.getCamera();
  if (!xrCam) return;
  const headQuat = new THREE.Quaternion().setFromRotationMatrix(xrCam.matrixWorld);
  const invHeadQuat = headQuat.clone().invert();
  const ringRadius = (VR_CENTER_PANEL_INNER_RADIUS_M + VR_CENTER_PANEL_OUTER_RADIUS_M) * 0.5;
  const topAngle = Math.PI * 0.5;

  const panelCandidates = candidates
    .filter((candidate) => shouldUseVrCenterPanelLabel(candidate) && candidate.hudSprite)
    .map((candidate) => {
      const localDir = candidate.targetWorldDirection.clone().applyQuaternion(invHeadQuat).normalize();
      return { ...candidate, localDir, preferredAngle: topAngle, finalAngle: topAngle };
    });

  if (panelCandidates.length === 1) {
    panelCandidates[0].preferredAngle = topAngle;
    panelCandidates[0].finalAngle = topAngle;
  } else if (panelCandidates.length > 1) {
    let centroidX = 0.0;
    let centroidY = 0.0;
    for (const candidate of panelCandidates) {
      centroidX += candidate.localDir.x;
      centroidY += candidate.localDir.y;
    }
    centroidX /= panelCandidates.length;
    centroidY /= panelCandidates.length;

    for (let i = 0; i < panelCandidates.length; i += 1) {
      const candidate = panelCandidates[i];
      const relX = candidate.localDir.x - centroidX;
      const relY = candidate.localDir.y - centroidY;
      const relLenSq = relX * relX + relY * relY;
      const preferredAngle = relLenSq > 1.0e-8
        ? Math.atan2(relY, relX)
        : (topAngle + (i - ((panelCandidates.length - 1) * 0.5)) * VR_CENTER_PANEL_LABEL_MIN_SEPARATION_RAD);
      candidate.preferredAngle = preferredAngle;
      candidate.finalAngle = preferredAngle;
    }
    panelCandidates.sort((a, b) => a.preferredAngle - b.preferredAngle);
  }

  for (let i = 1; i < panelCandidates.length; i += 1) {
    const prev = panelCandidates[i - 1];
    const current = panelCandidates[i];
    if ((current.finalAngle - prev.finalAngle) < VR_CENTER_PANEL_LABEL_MIN_SEPARATION_RAD) {
      current.finalAngle = prev.finalAngle + VR_CENTER_PANEL_LABEL_MIN_SEPARATION_RAD;
    }
  }
  panelCandidates.sort((a, b) => a.priority - b.priority || a.order - b.order);

  for (let i = 0; i < Math.min(vrCenterPanelLabelSprites.length, panelCandidates.length); i += 1) {
    const candidate = panelCandidates[i];
    const sprite = candidate.hudSprite;
    if (!sprite) continue;
    sprite.position.set(
      Math.cos(candidate.finalAngle) * ringRadius,
      Math.sin(candidate.finalAngle) * ringRadius,
      0.002,
    );
    sprite.visible = true;
  }
}

function updateVrCenterLabelPanelTransform() {
  if (!renderer.xr.isPresenting || !vrCenterLabelPanel.visible) {
    vrCenterLabelPanel.visible = false;
    return;
  }

  const xrCam = renderer.xr.getCamera();
  if (!xrCam) {
    vrCenterLabelPanel.visible = false;
    return;
  }

  const headPos = new THREE.Vector3().setFromMatrixPosition(xrCam.matrixWorld);
  const headQuat = new THREE.Quaternion().setFromRotationMatrix(xrCam.matrixWorld);
  const referenceDir = getVrCenterReferenceDirection();
  vrCenterLabelPanel.position.copy(headPos).add(referenceDir.multiplyScalar(VR_CENTER_PANEL_DISTANCE_M));
  vrCenterLabelPanel.quaternion.copy(headQuat);
  const panelScale = VR_CENTER_PANEL_DISTANCE_M / VR_CENTER_PANEL_REFERENCE_DISTANCE_M;
  vrCenterLabelPanel.scale.setScalar(panelScale);
}

function setLabelAnchor(sprite, position) {
  if (!ENABLE_LABEL_RENDER) {
    sprite.visible = false;
    return;
  }
  sprite.userData.anchorWorld = position.clone();
  sprite.position.copy(position);
}

function createVrSplashSprite(text, subtitle = '') {
  const isWarning = String(text || '').includes('Runtime warning');
  const hasSubtitle = !isWarning && Boolean(subtitle);
  const cnv = document.createElement('canvas');
  cnv.width = isWarning ? 1700 : 1280;
  cnv.height = isWarning ? 860 : (hasSubtitle ? 380 : 320);
  const ctx = cnv.getContext('2d');
  ctx.clearRect(0, 0, cnv.width, cnv.height);

  ctx.fillStyle = 'rgba(8, 15, 30, 0.88)';
  ctx.strokeStyle = 'rgba(150, 189, 240, 0.55)';
  ctx.lineWidth = 3;
  const r = 26;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(cnv.width - r, 0);
  ctx.quadraticCurveTo(cnv.width, 0, cnv.width, r);
  ctx.lineTo(cnv.width, cnv.height - r);
  ctx.quadraticCurveTo(cnv.width, cnv.height, cnv.width - r, cnv.height);
  ctx.lineTo(r, cnv.height);
  ctx.quadraticCurveTo(0, cnv.height, 0, cnv.height - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  let fontSize = isWarning ? 64 : 86;
  const maxWidth = cnv.width * 0.9;
  while (fontSize > (isWarning ? 34 : 44)) {
    ctx.font = `bold ${fontSize}px "Noto Sans", "Noto Sans JP", sans-serif`;
    const longestLine = String(text || '').split('\n').reduce((m, line) => Math.max(m, ctx.measureText(line).width), 0);
    if (longestLine <= maxWidth) break;
    fontSize -= 4;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = isWarning ? 'top' : 'middle';
  ctx.fillStyle = 'rgba(234, 242, 255, 0.98)';
  ctx.strokeStyle = 'rgba(2, 10, 22, 0.9)';
  ctx.lineWidth = 11;
  if (!isWarning) {
    const titleY = hasSubtitle ? cnv.height * 0.36 : cnv.height * 0.48;
    ctx.strokeText(text, cnv.width / 2, titleY);
    ctx.fillText(text, cnv.width / 2, titleY);
    if (hasSubtitle) {
      let subFontSize = 42;
      const subMaxWidth = cnv.width * 0.88;
      while (subFontSize > 26) {
        ctx.font = `600 ${subFontSize}px "Noto Sans", "Noto Sans JP", sans-serif`;
        if (ctx.measureText(subtitle).width <= subMaxWidth) break;
        subFontSize -= 2;
      }
      ctx.fillStyle = 'rgba(182, 222, 255, 0.96)';
      ctx.strokeStyle = 'rgba(2, 10, 22, 0.88)';
      ctx.lineWidth = 7;
      ctx.strokeText(subtitle, cnv.width / 2, cnv.height * 0.67);
      ctx.fillText(subtitle, cnv.width / 2, cnv.height * 0.67);
    }
  } else {
    const lines = String(text || '').split('\n');
    const lineHeight = Math.floor(fontSize * 1.22);
    let y = 90;
    for (const line of lines) {
      ctx.strokeText(line, cnv.width / 2, y);
      ctx.fillText(line, cnv.width / 2, y);
      y += lineHeight;
    }
  }

  const versionText = `v${APP_VERSION}`;
  ctx.font = 'bold 34px "Noto Sans", "Noto Sans JP", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(197, 219, 255, 0.9)';
  ctx.strokeStyle = 'rgba(2, 10, 22, 0.82)';
  ctx.lineWidth = 6;
  ctx.strokeText(versionText, cnv.width - 28, cnv.height - 26);
  ctx.fillText(versionText, cnv.width - 28, cnv.height - 26);

  const texture = new THREE.CanvasTexture(cnv);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.scale.set(isWarning ? 2.7 : 2.15, isWarning ? 1.25 : (hasSubtitle ? 0.66 : 0.58), 1.0);
  return sprite;
}
function altAzToVector(altDeg, azDeg, radius) {
  const alt = THREE.MathUtils.degToRad(altDeg);
  const az = THREE.MathUtils.degToRad(azDeg);
  const cosAlt = Math.cos(alt);
  return new THREE.Vector3(
    radius * cosAlt * Math.sin(az),
    radius * Math.sin(alt),
    -radius * cosAlt * Math.cos(az)
  );
}

function angularDiameterDeg(diameterKm, distAu) {
  const distKm = distAu * AU_KM;
  const rad = 2.0 * Math.atan((diameterKm * 0.5) / Math.max(1e-9, distKm));
  return THREE.MathUtils.radToDeg(rad);
}

function spriteScaleFromAngularDiameter(angularDeg, radius) {
  const theta = THREE.MathUtils.degToRad(angularDeg);
  const diameter = 2.0 * radius * Math.tan(theta * 0.5);
  return Math.max(2.4, diameter * 1.8);
}

function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunAltDeg: { value: -90.0 },
      uTurbidity: { value: 4.0 },
      uAtmosphereTex: { value: null },
      uAtmosphereReady: { value: 0.0 },
      ...createEarthGuideUniforms(activeLocation.lat, activeLocation.lon, activeLocation.elevationM),
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uSunDir;
      uniform float uSunAltDeg;
      uniform float uTurbidity;
      uniform sampler2D uAtmosphereTex;
      uniform float uAtmosphereReady;

      ${earthGuideFragment}

      float luma(vec3 c) {
        return dot(c, vec3(0.299, 0.587, 0.114));
      }

      vec3 softClipLuma(vec3 color, float maxLuma) {
        float y = luma(color);
        if (y <= 1e-6 || y <= maxLuma) return color;
        return color * (maxLuma / y);
      }

      vec3 proceduralSky(vec3 dir, vec3 sunDir, float viewAltDeg) {
        float tau = clamp((uTurbidity - 2.0) / 8.0, 0.0, 1.0);
        float tAlt = clamp(viewAltDeg / 90.0, 0.0, 1.0);
        float sunUp = smoothstep(-8.0, 6.0, uSunAltDeg);
        float twilight = smoothstep(-10.0, 0.0, uSunAltDeg);

        vec3 horizonDay = vec3(0.98, 0.70, 0.45);
        vec3 zenithDay = vec3(0.18, 0.42, 0.93);
        vec3 base = mix(horizonDay, zenithDay, tAlt);

        float haze = (0.22 + 0.48 * (1.0 - tAlt)) * (0.65 + 0.55 * tau);
        base = mix(base, vec3(1.0), haze);

        float sunFacing = max(0.0, dot(dir, sunDir));
        float glow = pow(sunFacing, 1.9 - 0.55 * tau);
        vec3 sunTint = mix(vec3(1.0, 0.82, 0.58), vec3(1.0, 0.92, 0.78), tau);
        vec3 color = base + sunTint * (0.52 * glow * sunUp);

        float anti = max(0.0, dot(dir, -sunDir));
        float antiBoost = pow(anti, 2.2);
        color += vec3(0.06, 0.10, 0.20) * (0.24 * antiBoost * sunUp);

        vec3 night = vec3(0.01, 0.02, 0.05);
        color = mix(night, color, twilight);
        color = mix(vec3(0.0), color, 0.1);

        float maxLuma = 0.28 + 0.20 * sunUp;
        return clamp(softClipLuma(color, maxLuma), 0.0, 1.0);
      }

      void main() {
        vec3 dir = normalize(vDir);
        vec3 sunDir = normalize(uSunDir);
        float viewAltDeg = degrees(asin(clamp(dir.y, -1.0, 1.0)));
        vec3 color;
        if (dir.y < 0.0) {
          color = drawEarthGuide(dir, sunDir, viewAltDeg);
        } else if (uAtmosphereReady > 0.5) {
          float azimuth = atan(dir.x, -dir.z) / 6.28318530718;
          vec2 skyUv = vec2(fract(azimuth), clamp(dir.y, 0.0, 1.0));
          color = texture2D(uAtmosphereTex, skyUv).rgb;
        } else {
          color = proceduralSky(dir, sunDir, viewAltDeg);
        }

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function raDecToAltAz(raHours, decDeg, when, observerRef) {
  const hor = Astronomy.Horizon(when, observerRef, raHours, decDeg, 'normal');
  return { alt: hor.altitude, az: hor.azimuth };
}

function eclipticLonToRaDec(lonDeg) {
  const lon = THREE.MathUtils.degToRad(lonDeg);
  const eps = THREE.MathUtils.degToRad(EARTH_OBLIQUITY_DEG);
  const x = Math.cos(lon);
  const y = Math.sin(lon) * Math.cos(eps);
  const z = Math.sin(lon) * Math.sin(eps);
  const raRad = Math.atan2(y, x);
  const raHours = (((THREE.MathUtils.radToDeg(raRad) / 15.0) % 24) + 24) % 24;
  const decDeg = THREE.MathUtils.radToDeg(Math.asin(z));
  return { raHours, decDeg };
}

function buildLineOnSky(pointCount, pointBuilder, radius, material, closeLoop = true) {
  const points = [];
  for (let i = 0; i < pointCount; i += 1) {
    const t = i / pointCount;
    const { alt, az } = pointBuilder(t);
    points.push(altAzToVector(alt, az, radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = closeLoop
    ? new THREE.LineLoop(geometry, material)
    : new THREE.Line(geometry, material);
  line.computeLineDistances();
  return line;
}

const skyMaterial = createSkyMaterial();
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(SKY_RADIUS, 96, 64),
  skyMaterial
);
sky.renderOrder = -20;
sky.position.set(0, EYE_HEIGHT_M, 0);
scene.add(sky);
const earthGuideCoastlines = createEarthGuideCoastlines(skyMaterial.uniforms, SKY_RADIUS - 2);
earthGuideCoastlines.renderOrder = -19;
sky.add(earthGuideCoastlines);
let atmosphereWorker = null;
try {
  atmosphereWorker = new Worker(new URL('./sky/atmosphere-worker.js', import.meta.url), { type: 'module' });
} catch (error) {
  console.warn('Atmosphere worker could not be started:', error);
}
let atmosphereRequestId = 0;
let atmosphereRequestKind = 'normal';
let atmospherePending = false;
let atmosphereLastRequestMs = -Infinity;
let atmosphereTexture = null;
let timelapseAtmosphereTexture = null;
let timelapseAtmospherePending = false;
let timelapseAtmosphereLastSunAlt = null;
let timelapseAtmosphereLastSunAz = null;
let timelapseAtmosphereRequestStartedMs = 0;
let atmosphereFailureReported = false;
let atmosphereFailureLogged = false;

function angularDiffDeg(a, b) {
  const diff = Math.abs((((a - b) % 360) + 540) % 360 - 180);
  return diff;
}

function createAtmosphereDataTexture(dataBuffer, width, height) {
  const texture = new THREE.DataTexture(
    new Uint8Array(dataBuffer),
    width,
    height,
    THREE.RGBAFormat,
    THREE.UnsignedByteType,
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}

function handleAtmosphereWorkerFailure(message) {
  atmospherePending = false;
  timelapseAtmospherePending = false;
  if (timelapseSession) {
    timelapseSession.atmosphereGuard.forceFallback();
    skyMaterial.uniforms.uAtmosphereReady.value = 0.0;
  }
  if (!atmosphereFailureLogged) {
    atmosphereFailureLogged = true;
    console.warn('Atmosphere model could not be generated:', message);
  }
  if (!atmosphereTexture && !atmosphereFailureReported) {
    atmosphereFailureReported = true;
    setStatus('Atmosphere model unavailable; using procedural sky');
  }
}

atmosphereWorker?.addEventListener('message', (event) => {
  const result = event.data;
  if (result.requestId !== atmosphereRequestId) return;
  if (atmosphereRequestKind === 'timelapse') {
    timelapseAtmospherePending = false;
    if (!timelapseSession) return;
    if (result.error) {
      timelapseSession.atmosphereGuard.forceFallback();
      skyMaterial.uniforms.uAtmosphereReady.value = 0.0;
      return;
    }
    const rttMs = Math.max(
      Number(result.elapsedMs) || 0,
      performance.now() - timelapseAtmosphereRequestStartedMs,
    );
    if (timelapseSession.atmosphereGuard.recordElapsedMs(rttMs)) {
      skyMaterial.uniforms.uAtmosphereReady.value = 0.0;
      return;
    }
    const texture = createAtmosphereDataTexture(result.data, result.width, result.height);
    const previousTimelapseTexture = timelapseAtmosphereTexture;
    timelapseAtmosphereTexture = texture;
    skyMaterial.uniforms.uAtmosphereTex.value = texture;
    skyMaterial.uniforms.uAtmosphereReady.value = 1.0;
    if (previousTimelapseTexture) previousTimelapseTexture.dispose();
    return;
  }

  atmospherePending = false;
  if (result.error) {
    handleAtmosphereWorkerFailure(result.error);
    return;
  }
  const texture = createAtmosphereDataTexture(result.data, result.width, result.height);
  const previousTexture = atmosphereTexture;
  atmosphereTexture = texture;
  if (!timelapseSession) {
    skyMaterial.uniforms.uAtmosphereTex.value = texture;
    skyMaterial.uniforms.uAtmosphereReady.value = 1.0;
  }
  if (previousTexture) previousTexture.dispose();
  atmosphereFailureReported = false;
  atmosphereFailureLogged = false;
  console.info(`Atmosphere texture updated in ${result.elapsedMs.toFixed(0)} ms (${result.width}x${result.height})`);
});
atmosphereWorker?.addEventListener('error', (event) => handleAtmosphereWorkerFailure(event.message || 'worker error'));

function requestAtmosphereTexture(sunAltDeg, sunAzDeg) {
  if (!atmosphereWorker) {
    handleAtmosphereWorkerFailure('Worker unavailable');
    return;
  }
  const nowMs = performance.now();
  const twilight = sunAltDeg >= -15.0 && sunAltDeg <= 15.0;
  const intervalMs = twilight ? 15000 : 60000;
  if (atmospherePending || nowMs - atmosphereLastRequestMs < intervalMs) return;
  atmosphereLastRequestMs = nowMs;
  atmospherePending = true;
  atmosphereRequestId += 1;
  atmosphereRequestKind = 'normal';
  atmosphereWorker.postMessage({
    requestId: atmosphereRequestId,
    sunAltDeg,
    sunAzDeg,
    width: 128,
    height: 64,
    quality: { viewSteps: 32, sunSteps: 12, aod550: 0.15, elevationM: activeLocation.elevationM },
  });
}

function beginTimelapseAtmosphere() {
  // Invalidate any in-flight normal request so it does not overwrite time-lapse frames.
  atmosphereRequestId += 1;
  atmosphereRequestKind = 'timelapse';
  atmospherePending = false;
  timelapseAtmospherePending = false;
  timelapseAtmosphereLastSunAlt = null;
  timelapseAtmosphereLastSunAz = null;
  if (!atmosphereWorker && timelapseSession) {
    timelapseSession.atmosphereGuard.forceFallback();
    skyMaterial.uniforms.uAtmosphereReady.value = 0.0;
  }
}

function requestTimelapseAtmosphereTexture(sunAltDeg, sunAzDeg) {
  if (!timelapseSession) return;
  if (timelapseSession.atmosphereGuard.fallenBack) {
    skyMaterial.uniforms.uAtmosphereReady.value = 0.0;
    return;
  }
  if (!atmosphereWorker) {
    timelapseSession.atmosphereGuard.forceFallback();
    skyMaterial.uniforms.uAtmosphereReady.value = 0.0;
    return;
  }
  if (timelapseAtmospherePending) return;

  const cfg = timelapseSession.config;
  if (timelapseAtmosphereLastSunAlt !== null) {
    const deepNightNow = sunAltDeg < cfg.atmosphereDeepNightSunAltDeg;
    const deepNightPrev = timelapseAtmosphereLastSunAlt < cfg.atmosphereDeepNightSunAltDeg;
    if (deepNightNow && deepNightPrev) return;

    const altDiff = Math.abs(sunAltDeg - timelapseAtmosphereLastSunAlt);
    const azDiff = angularDiffDeg(sunAzDeg, timelapseAtmosphereLastSunAz ?? sunAzDeg);
    if (altDiff < cfg.atmosphereSunAltStepDeg && azDiff < cfg.atmosphereSunAzStepDeg) {
      return;
    }
  }

  atmosphereRequestId += 1;
  atmosphereRequestKind = 'timelapse';
  timelapseAtmospherePending = true;
  timelapseAtmosphereRequestStartedMs = performance.now();
  timelapseAtmosphereLastSunAlt = sunAltDeg;
  timelapseAtmosphereLastSunAz = sunAzDeg;

  const width = cfg.atmosphereCoarseWidth;
  const height = cfg.atmosphereCoarseHeight;
  atmosphereWorker.postMessage({
    requestId: atmosphereRequestId,
    sunAltDeg,
    sunAzDeg,
    width,
    height,
    chunkSize: width * height,
    quality: {
      viewSteps: cfg.atmosphereCoarseViewSteps,
      sunSteps: cfg.atmosphereCoarseSunSteps,
      aod550: 0.15,
      elevationM: activeLocation.elevationM,
    },
  });
}

function endTimelapseAtmosphere() {
  // Invalidate any in-flight time-lapse worker response and restore the stashed normal texture.
  atmosphereRequestId += 1;
  atmosphereRequestKind = 'normal';
  atmospherePending = false;
  timelapseAtmospherePending = false;
  timelapseAtmosphereLastSunAlt = null;
  timelapseAtmosphereLastSunAz = null;
  if (atmosphereTexture) {
    skyMaterial.uniforms.uAtmosphereTex.value = atmosphereTexture;
    skyMaterial.uniforms.uAtmosphereReady.value = 1.0;
  } else {
    skyMaterial.uniforms.uAtmosphereReady.value = 0.0;
  }
  if (timelapseAtmosphereTexture) {
    timelapseAtmosphereTexture.dispose();
    timelapseAtmosphereTexture = null;
  }
}

let gaiaBackground = null;
let gaiaBackgroundFailed = false;

async function loadGaiaBackground() {
  try {
    const texture = await loadGaiaTexture(GAIA_BACKGROUND_URL);
    gaiaBackground = createGaiaBackground(texture);
    scene.add(gaiaBackground);
  } catch (error) {
    console.warn('Diffuse sky background unavailable:', error);
    gaiaBackgroundFailed = true;
    setStatus('Diffuse sky unavailable; continuing with star field');
  }
}

const dsoGroup = new THREE.Group();
dsoGroup.renderOrder = -10;
scene.add(dsoGroup);
const dsoObjects = [];
let dsoLoadPromise = null;

const starMeshes = [];
let starTrailsMesh = null;

function addStarLayers(layers) {
  for (const layer of layers) {
    const radius = SKY_RADIUS - 4 - starMeshes.length;
    const mesh = createStarfieldFromLayer(layer, radius);
    scene.add(mesh);
    starMeshes.push(mesh);
  }
  if (starTrailsMesh) {
    scene.remove(starTrailsMesh);
    starTrailsMesh.geometry.dispose();
    starTrailsMesh.material.dispose();
  }
  starTrailsMesh = createStarTrailsMesh({
    layers,
    maxLayerIndex: TIMELAPSE_CONFIG.starTrailMaxLayerIndex,
    segmentsPerStar: TIMELAPSE_CONFIG.starTrailSegmentsPerStar,
    radius: SKY_RADIUS - 3.5,
    maxTrailAngleRad: TIMELAPSE_CONFIG.trailWindowVirtualSeconds * SIDEREAL_ANGULAR_SPEED_RAD_PER_S,
    halfLifeAngleRad: TIMELAPSE_CONFIG.trailHalfLifeVirtualSeconds * SIDEREAL_ANGULAR_SPEED_RAD_PER_S,
    baseOpacity: TIMELAPSE_CONFIG.starTrailBaseOpacity,
  });
  scene.add(starTrailsMesh);
}

async function loadBaseStars() {
  const response = await fetch(BASE_BIN_URL);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${BASE_BIN_URL}`);
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength < 8) throw new Error('Truncated star binary header');

  const view = new DataView(buffer);
  let off = 0;

  const magic = view.getUint32(off, true);
  off += 4;
  if (magic !== 0x3156535a) {
    throw new Error(`Invalid star binary magic`);
  }
  const layerCount = view.getUint32(off, true);
  off += 4;

  const headerBytes = 8 + layerCount * 12;
  if (buffer.byteLength < headerBytes) {
    throw new Error(`Truncated star binary header`);
  }

  const layerMeta = [];
  let usedRows = 0;
  for (let i = 0; i < layerCount; i += 1) {
    const size = view.getFloat32(off, true);
    off += 4;
    const opacity = view.getFloat32(off, true);
    off += 4;
    const starCount = view.getUint32(off, true);
    off += 4;
    layerMeta.push({ size, opacity, starCount });
    usedRows += starCount;
  }

  let byteOff = headerBytes;
  const layers = [];
  for (let i = 0; i < layerCount; i += 1) {
    const m = layerMeta[i];
    const vecLen = m.starCount * 3;
    const posBytes = vecLen * 4;
    const colBytes = vecLen * 4;
    if (byteOff + posBytes + colBytes > buffer.byteLength) {
      throw new Error(`Truncated star binary payload`);
    }
    const positions = new Float32Array(buffer, byteOff, vecLen);
    byteOff += posBytes;
    const colors = new Float32Array(buffer, byteOff, vecLen);
    byteOff += colBytes;
    layers.push({
      name: `l${String(i).padStart(2, '0')}`,
      size: m.size,
      opacity: m.opacity,
      positions,
      colors,
    });
  }

  addStarLayers(layers);
  displayedStarCount = usedRows;
}

const equatorialRotation = new THREE.Quaternion();
const equatorialBasisMatrix = new THREE.Matrix4();
const worldToEquatorialMatrix3 = new THREE.Matrix3();
const horizonGroup = new THREE.Group();
const skyGuideGroup = new THREE.Group();
scene.add(skyGuideGroup);
skyGuideGroup.add(horizonGroup);
const terrainGroup = new THREE.Group();
terrainGroup.position.copy(camera.position);
scene.add(terrainGroup);
let terrainAnchoredInXr = false;

const horizonRadius = SYMBOL_RADIUS - 2;
const horizonPoints = [];
for (let i = 0; i < 256; i += 1) {
  const az = (i / 256) * 360.0;
  horizonPoints.push(altAzToVector(0.0, az, horizonRadius));
}
const horizonGeometry = new THREE.BufferGeometry().setFromPoints(horizonPoints);
const horizonRing = new THREE.LineLoop(
  horizonGeometry,
  new THREE.LineBasicMaterial({
    color: 0x257435,
    transparent: true,
    opacity: 0.92,
    depthTest: false,
  })
);
horizonGroup.add(horizonRing);

const horizonTickGeometry = new THREE.BufferGeometry();
const horizonTicks = new THREE.LineSegments(
  horizonTickGeometry,
  new THREE.LineBasicMaterial({
    color: 0x40a25a,
    transparent: true,
    opacity: 0.98,
    depthTest: false,
  })
);
horizonGroup.add(horizonTicks);

function terrainRadius(distanceM) {
  if (!Number.isFinite(distanceM) || distanceM <= 0) return horizonRadius;
  // Compress kilometer-scale distances while preserving their relative order.
  return 12 * Math.sqrt(distanceM / 1000);
}

// Desktop zstarview distance band edges; each ridge layer holds one band.
const TERRAIN_DISTANCE_BAND_EDGES_M = [0, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000];

// Returns the midpoint of the band holding a layer's peak distances.
function terrainBandDistance(distances) {
  const sample = distances?.find((distance) => Number.isFinite(distance) && distance > 0);
  if (sample === undefined) return NaN;
  const edges = TERRAIN_DISTANCE_BAND_EDGES_M;
  for (let i = 1; i < edges.length; i += 1) {
    if (sample < edges[i] || i === edges.length - 1) return (edges[i - 1] + edges[i]) / 2;
  }
  return NaN;
}

// Places every vertex at the band distance, so a layer forms a constant-depth arc.
function terrainRidgePoints(profile, distances, azimuthStepDeg) {
  const radius = terrainRadius(terrainBandDistance(distances));
  const points = [];
  for (let i = 0; i < profile.length; i += 1) {
    const next = (i + 1) % profile.length;
    if (!Number.isFinite(profile[i]) || !Number.isFinite(profile[next])) continue;
    points.push(
      altAzToVector(profile[i], i * azimuthStepDeg, radius),
      altAzToVector(profile[next], next * azimuthStepDeg, radius),
    );
  }
  return points;
}

function addLandscapeLines(points, color, opacity, widthPx) {
  if (points.length === 0) return;
  const positions = new Float32Array(points.length * 3);
  points.forEach((point, index) => point.toArray(positions, index * 3));
  terrainGroup.add(new LineSegments2(
    new LineSegmentsGeometry().setPositions(positions),
    new LineMaterial({
      color,
      transparent: true,
      opacity,
      linewidth: widthPx,
      depthTest: false,
      depthWrite: false,
    }),
  ));
}

async function loadTerrainRidge() {
  try {
    const response = await fetch(TERRAIN_RIDGE_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    // The global main ridge stays in the data for validation but is not drawn.
    const {
      observer: site, azimuthStepDeg, altitudesDeg,
      secondaryAltitudesDeg = [], secondaryDistancesM,
    } = await response.json();
    if (site?.lat !== activeLocation.lat || site?.lon !== activeLocation.lon
      || site?.eyeHeightM !== SITE_EYE_HEIGHT_M || !Array.isArray(altitudesDeg)
      || altitudesDeg.length < 3 || Math.abs(altitudesDeg.length * azimuthStepDeg - 360) > 1e-6
      || !Number.isFinite(azimuthStepDeg)) {
      throw new Error('Terrain profile does not match the observer or sampling grid');
    }
    const bandPoints = Array.isArray(secondaryAltitudesDeg)
      ? secondaryAltitudesDeg.flatMap((profile, index) => (
        Array.isArray(profile) && profile.length === altitudesDeg.length
          ? terrainRidgePoints(profile, secondaryDistancesM?.[index], azimuthStepDeg)
          : []
      ))
      : [];
    if (bandPoints.length === 0) throw new Error('Terrain profile is empty');
    addLandscapeLines(bandPoints, TERRAIN_RIDGE_COLOR, 0.55, 1.6);
  } catch (error) {
    console.warn('Terrain ridge unavailable:', error);
  }
}

function waterLinePoints(lines) {
  const points = [];
  for (const line of lines) {
    const vertices = line.map(([alt, az, distanceM]) => (
      altAzToVector(alt, az, terrainRadius(distanceM))
    ));
    for (let i = 1; i < vertices.length; i += 1) {
      points.push(vertices[i - 1], vertices[i]);
    }
  }
  return points;
}

async function loadWaterLines() {
  if (!WATER_LINES_URL) return;
  try {
    const response = await fetch(WATER_LINES_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { observer: site, coastlines, inland, seaRings, inlandRings = [] } = await response.json();
    if (site?.lat !== activeLocation.lat || site?.lon !== activeLocation.lon
      || site?.eyeHeightM !== SITE_EYE_HEIGHT_M) {
      throw new Error('Water lines do not match the observer');
    }
    const shores = waterLinePoints([...coastlines, ...inland]);
    const rings = waterLinePoints([...seaRings, ...inlandRings]);
    addLandscapeLines(rings, 0x7adaf0, 0.32, 1.0);
    addLandscapeLines(shores, 0x7adaf0, 0.6, 1.4);
  } catch (error) {
    console.warn('Water lines unavailable:', error);
  }
}

async function loadBuildingRoofs() {
  if (!BUILDING_ROOFS_URL) return;
  try {
    const response = await fetch(BUILDING_ROOFS_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { observer: site, roofs } = await response.json();
    if (site?.lat !== activeLocation.lat || site?.lon !== activeLocation.lon
      || site?.eyeHeightM !== SITE_EYE_HEIGHT_M) {
      throw new Error('Roof polygons do not match the observer');
    }

    const positions = [];
    const edges = [];
    for (const rings of roofs) {
      const flatRings = rings.map((ring) => ring.map(([east, north]) => new THREE.Vector2(east, north)));
      const [outer, ...holes] = flatRings;
      const triangles = THREE.ShapeUtils.triangulateShape(outer, holes);
      if (triangles.length === 0) continue;

      const vertices = [];
      for (let ringIndex = 0; ringIndex < rings.length; ringIndex += 1) {
        const ring = rings[ringIndex].slice(0, flatRings[ringIndex].length);
        const roofVertices = ring.map(([east, north, height]) => {
          const radius = terrainRadius(Math.hypot(east, north));
          return new THREE.Vector3(east, height, -north).setLength(radius);
        });
        vertices.push(...roofVertices);
        for (let i = 0; i < roofVertices.length; i += 1) {
          edges.push(roofVertices[i], roofVertices[(i + 1) % roofVertices.length]);
        }
      }
      for (const triangle of triangles) {
        for (const index of triangle) {
          const { x, y, z } = vertices[index];
          positions.push(x, y, z);
        }
      }
    }
    if (positions.length === 0) throw new Error('Roof mesh is empty');
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const roofsMesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color: 0xe6edf4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }));
    terrainGroup.add(roofsMesh);
    addLandscapeLines(edges, 0xe6edf4, 0.68, 1.1);
  } catch (error) {
    console.warn('Building roofs unavailable:', error);
  }
}

function updateHorizonTicksByAngularSize(targetAngularDeg) {
  const halfAltDeg = Math.max(0.025, targetAngularDeg * 0.5);
  const points = [];
  for (let i = 0; i < 8; i += 1) {
    const az = (i / 8) * 360.0;
    points.push(
      altAzToVector(-halfAltDeg, az, horizonRadius),
      altAzToVector(+halfAltDeg, az, horizonRadius)
    );
  }
  horizonTickGeometry.setFromPoints(points);
}

const observer = new Astronomy.Observer(activeLocation.lat, activeLocation.lon, activeLocation.elevationM);
const solarSystemGroup = new THREE.Group();
scene.add(solarSystemGroup);
labelBoundsGroup = new THREE.Group();
labelBoundsGroup.visible = SHOW_LABEL_BOUNDS_DEBUG && SHOW_LABEL_BOUNDS_DEBUG_3D;
solarSystemGroup.add(labelBoundsGroup);

const sunSprite = createGaugeCrossSprite('rgba(255, 214, 120, 0.98)');
sunSprite.scale.set(17.6, 17.6, 1.0);
const moonSprite = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.ShaderMaterial({
    uniforms: { uSunDirection: { value: new THREE.Vector3(1, 0, 0) } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uSunDirection;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        vec3 normal = vec3(p, sqrt(max(0.0, 1.0 - r2)));
        float lit = step(0.0, dot(normal, normalize(uSunDirection)));
        gl_FragColor = vec4(vec3(lit), 1.0);
      }
    `,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  }),
);
moonSprite.renderOrder = 4;
const sunLabel = createTextSprite('Sun', 'rgba(255,228,166,0.98)');
setLabelSpriteScale(sunLabel, LABEL_SCALE_X, LABEL_SCALE_Y);
const moonLabel = createTextSprite('Moon', 'rgba(206,220,255,0.98)');
setLabelSpriteScale(moonLabel, LABEL_SCALE_X, LABEL_SCALE_Y);
const sunHudLabel = createTextSprite('Sun', 'rgba(255,228,166,0.98)');
setVrCenterPanelLabelScale(sunHudLabel);
sunHudLabel.visible = false;
const moonHudLabel = createTextSprite('Moon', 'rgba(206,220,255,0.98)');
setVrCenterPanelLabelScale(moonHudLabel);
moonHudLabel.visible = false;
solarSystemGroup.add(sunSprite);
solarSystemGroup.add(moonSprite);
solarSystemGroup.add(sunLabel);
solarSystemGroup.add(moonLabel);
vrCenterLabelPanel.add(sunHudLabel);
vrCenterLabelPanel.add(moonHudLabel);
vrCenterPanelLabelSprites.push(sunHudLabel, moonHudLabel);

const cardinalDefs = [
  { label: 'N', az: 0.0 },
  { label: 'NE', az: 45.0 },
  { label: 'E', az: 90.0 },
  { label: 'SE', az: 135.0 },
  { label: 'S', az: 180.0 },
  { label: 'SW', az: 225.0 },
  { label: 'W', az: 270.0 },
  { label: 'NW', az: 315.0 },
];
for (const d of cardinalDefs) {
  const label = createTextSprite(d.label, 'rgba(156, 230, 182, 0.98)');
  setLabelSpriteScale(
    label,
    LABEL_SCALE_X * CARDINAL_LABEL_SCALE,
    LABEL_SCALE_Y * CARDINAL_LABEL_SCALE,
  );
  setLabelAnchor(label, altAzToVector(0.0, d.az, SYMBOL_RADIUS));
  skyGuideGroup.add(label);
}

const planetDefs = [
  { body: 'Mercury', label: 'Mercury', color: 'rgba(232,232,232,0.98)' },
  { body: 'Venus', label: 'Venus', color: 'rgba(255,228,166,0.98)' },
  { body: 'Mars', label: 'Mars', color: 'rgba(255,159,131,0.98)' },
  { body: 'Jupiter', label: 'Jupiter', color: 'rgba(255,233,189,0.98)' },
  { body: 'Saturn', label: 'Saturn', color: 'rgba(255,233,161,0.98)' },
  { body: 'Uranus', label: 'Uranus', color: 'rgba(179, 236, 255, 0.98)' },
  { body: 'Neptune', label: 'Neptune', color: 'rgba(145, 176, 255, 0.98)' },
  { body: 'Pluto', label: 'Pluto', color: 'rgba(214, 203, 186, 0.98)' },
];
const planetObjects = planetDefs.map((def) => {
  const marker = createDiskSprite(def.color);
  marker.scale.set(1.0, 1.0, 1.0);
  const crosshair = createGaugeCrossSprite('rgba(232, 240, 255, 0.98)');
  crosshair.scale.set(10.8, 10.8, 1.0);
  const label = createTextSprite(def.label, PLANET_LABEL_COLOR);
  setLabelSpriteScale(label, LABEL_SCALE_X, LABEL_SCALE_Y);
  const hudLabel = createTextSprite(def.label, PLANET_LABEL_COLOR);
  setVrCenterPanelLabelScale(hudLabel);
  hudLabel.visible = false;
  solarSystemGroup.add(marker);
  solarSystemGroup.add(crosshair);
  solarSystemGroup.add(label);
  vrCenterLabelPanel.add(hudLabel);
  vrCenterPanelLabelSprites.push(hudLabel);
  return { ...def, marker, crosshair, label, hudLabel };
});

const bodyTrailsRenderer = createBodyTrailsRenderer({
  bodyDefs: [
    { key: 'Sun', color: 'rgba(255, 214, 120, 0.98)', halfWidthDeg: 0.14 },
    { key: 'Moon', color: 'rgba(225, 232, 245, 0.98)', halfWidthDeg: 0.14 },
    ...planetDefs.map((def) => ({
      key: def.body,
      color: def.color,
      halfWidthDeg: 0.1,
    })),
  ],
  radius: SYMBOL_RADIUS - 0.4,
  maxSamples: TIMELAPSE_CONFIG.planetTrailMaxSamples,
  windowVirtualSeconds: TIMELAPSE_CONFIG.planetTrailWindowVirtualSeconds,
  halfLifeVirtualSeconds: TIMELAPSE_CONFIG.trailHalfLifeVirtualSeconds,
  baseOpacity: TIMELAPSE_CONFIG.planetTrailBaseOpacity,
});
scene.add(bodyTrailsRenderer.group);

function raDecToUnitVector(raHours, decDeg) {
  const ra = (raHours * Math.PI) / 12.0;
  const dec = THREE.MathUtils.degToRad(decDeg);
  const c = Math.cos(dec);
  return new THREE.Vector3(
    c * Math.cos(ra),
    Math.sin(dec),
    -c * Math.sin(ra),
  );
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

function isNamedDso(name, id) {
  const n = String(name || '').trim();
  if (!n) return false;
  if (DSO_CATALOG_LIKE_NAME_RE.test(n)) return false;
  const i = String(id || '').trim();
  return n.toLowerCase() !== i.toLowerCase();
}

function dsoWorldDiameterFromArcmin(arcmin, gain = 1.0) {
  const deg = (arcmin / 60.0) * gain;
  const theta = THREE.MathUtils.degToRad(deg);
  return 2.0 * SYMBOL_RADIUS * Math.tan(theta * 0.5);
}

function createUnitEllipseMesh(fillColor, fillOpacity) {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, 1, 1, 0, Math.PI * 2, false, 0);
  const geometry = new THREE.ShapeGeometry(shape, 60);
  const material = new THREE.MeshBasicMaterial({
    color: fillColor,
    transparent: true,
    opacity: fillOpacity,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = -6;
  return mesh;
}

function createUnitEllipseOutline(color, opacity, lineWidth = 2.6) {
  const points = [];
  const samples = 84;
  for (let i = 0; i <= samples; i += 1) {
    const t = (i / samples) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(t), Math.sin(t), 0));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    linewidth: lineWidth,
    depthWrite: false,
    depthTest: false,
  });
  const line = new THREE.LineLoop(geometry, material);
  line.renderOrder = -5;
  line.visible = false;
  return line;
}

async function ensureDsoLoaded() {
  if (dsoLoadPromise) return dsoLoadPromise;
  dsoLoadPromise = (async () => {
    const res = await fetch(DSO_CSV_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to load DSO catalog: HTTP ${res.status}`);
    const text = await res.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length <= 1) return true;
    const header = parseCsvLine(lines[0]);
    const idx = Object.fromEntries(header.map((h, i) => [h, i]));

    for (let i = 1; i < lines.length; i += 1) {
      const row = parseCsvLine(lines[i]);
      const id = row[idx.Id] || '';
      const name = row[idx.Name] || '';
      if (!isNamedDso(name, id)) continue;

      const majorArcmin = Number.parseFloat(row[idx.MajorArcmin] || 'NaN');
      const minorArcmin = Number.parseFloat(row[idx.MinorArcmin] || 'NaN');
      if (!Number.isFinite(majorArcmin) || !Number.isFinite(minorArcmin)) continue;
      if (majorArcmin < DSO_SHAPE_MIN_MAJOR_ARCMIN || minorArcmin <= 0) continue;

      const raHours = Number.parseFloat(row[idx.RAh] || 'NaN');
      const decDeg = Number.parseFloat(row[idx.Dec] || 'NaN');
      if (!Number.isFinite(raHours) || !Number.isFinite(decDeg)) continue;

      const paDeg = Number.parseFloat(row[idx.PAdeg] || '0');
      const eqCenter = raDecToUnitVector(raHours, decDeg).normalize();
      const decOffset = Math.max(-89.9, Math.min(89.9, decDeg + 0.08));
      const northProbeEq = raDecToUnitVector(raHours, decOffset).normalize();
      const cosDec = Math.max(0.15, Math.cos(THREE.MathUtils.degToRad(decDeg)));
      const eastProbeEq = raDecToUnitVector((raHours + (0.08 / 15.0) / cosDec + 24.0) % 24.0, decDeg).normalize();

      const majorDiameter = dsoWorldDiameterFromArcmin(majorArcmin, 1.0);
      const minorDiameter = dsoWorldDiameterFromArcmin(minorArcmin, 1.0);
      const fillOpacity = Math.min(0.24, Math.max(0.1, 0.22 - 0.04 * Math.sqrt(Math.max(0, majorArcmin / 60.0))));
      const fillMesh = createUnitEllipseMesh(0x6cb9ff, fillOpacity);
      fillMesh.scale.set(Math.max(0.45, majorDiameter * 0.5), Math.max(0.4, minorDiameter * 0.5), 1.0);

      const hoverOutline = createUnitEllipseOutline(0x72c6ff, 0.95, 2.8);
      hoverOutline.scale.set(
        Math.max(0.45, majorDiameter * 0.5 * DSO_HOVER_SIZE_GAIN),
        Math.max(0.4, minorDiameter * 0.5 * DSO_HOVER_SIZE_GAIN),
        1.0,
      );

      const label = createTextSprite(String(name), 'rgba(117, 204, 255, 0.98)', 'rgba(5, 18, 35, 0.90)');
      setLabelSpriteScale(label, FAMOUS_LABEL_SCALE_X, LABEL_SCALE_Y);
      label.visible = false;

      dsoGroup.add(fillMesh);
      dsoGroup.add(hoverOutline);
      solarSystemGroup.add(label);

      dsoObjects.push({
        id: String(id),
        name: String(name),
        paDeg: Number.isFinite(paDeg) ? paDeg : 0.0,
        majorArcmin,
        minorArcmin,
        majorDiameter,
        minorDiameter,
        eqCenter,
        northProbeEq,
        eastProbeEq,
        worldDirection: eqCenter.clone(),
        fillMesh,
        hoverOutline,
        label,
      });
    }
    return true;
  })().catch((e) => {
    console.warn('Failed to load DSO catalog:', e);
    return true;
  });

  return dsoLoadPromise;
}

const famousStarObjects = FAMOUS_STARS.filter((star) => star.vmag <= DEFAULT_MAX_MAG).map((def) => {
  const equatorialDirection = raDecToUnitVector(def.raHours, def.decDeg).normalize();
  const worldDirection = equatorialDirection.clone();
  const label = createTextSprite(def.name, 'rgba(234,242,255,0.98)');
  setLabelSpriteScale(label, FAMOUS_LABEL_SCALE_X, LABEL_SCALE_Y);
  setLabelAnchor(label, worldDirection.clone().multiplyScalar(SYMBOL_RADIUS));
  label.visible = false;
  const hudLabel = createTextSprite(def.name, 'rgba(234,242,255,0.98)');
  setVrCenterPanelLabelScale(hudLabel);
  hudLabel.visible = false;
  solarSystemGroup.add(label);
  vrCenterLabelPanel.add(hudLabel);
  vrCenterPanelLabelSprites.push(hudLabel);

  return { ...def, equatorialDirection, worldDirection, label, hudLabel, highlightUntilMs: 0 };
});
const famousSourceIds = new Set(
  famousStarObjects
    .map((s) => String(s.sourceId || '').trim().toUpperCase())
    .filter(Boolean),
);
const asterismOnlyStarObjects = ASTERISM_STARS
  .filter((star) => star.vmag <= DEFAULT_MAX_MAG)
  .filter((def) => {
    const sid = String(def.sourceId || '').trim().toUpperCase();
    return sid && !famousSourceIds.has(sid);
  })
  .map((def) => {
    const equatorialDirection = raDecToUnitVector(def.raHours, def.decDeg).normalize();
    return { ...def, equatorialDirection, worldDirection: equatorialDirection.clone() };
  });
const asterismStarObjects = [...famousStarObjects, ...asterismOnlyStarObjects];
const hoverSelectableStarObjects = asterismStarObjects;
({ asterismObjects, asterismKeysBySourceId } = buildAsterismsFromStars({
  definitions: ASTERISM_DEFS,
  stars: asterismStarObjects,
  createLabel: (def) => {
    const label = createTextSprite(def.name, ASTERISM_LABEL_COLOR, ASTERISM_LABEL_OUTLINE);
    setLabelSpriteScale(label, FAMOUS_LABEL_SCALE_X, LABEL_SCALE_Y);
    label.visible = false;
    solarSystemGroup.add(label);
    return label;
  },
}));
const asterismRenderer = createAsterismRenderer({
  solarSystemGroup,
  symbolRadius: SYMBOL_RADIUS,
  setLabelAnchor,
  config: {
    rotateSlotMs: ASTERISM_ROTATE_SLOT_MS,
    ambientLineOpacity: ASTERISM_AMBIENT_LINE_OPACITY,
    ambientLineColor: ASTERISM_AMBIENT_LINE_COLOR,
    ambientLineWidthPx: ASTERISM_AMBIENT_LINE_WIDTH_PX,
    highlightLineOpacity: ASTERISM_LINE_OPACITY,
    highlightLineColor: ASTERISM_LINE_COLOR,
    highlightLineWidthPx: ASTERISM_HIGHLIGHT_LINE_WIDTH_PX,
  },
});
asterismRenderer.attach({ objects: asterismObjects, keysBySourceId: asterismKeysBySourceId });

const zenithMarker = createCrossMarkerSprite('rgba(210, 244, 255, 0.96)');
zenithMarker.scale.set(4.2, 4.2, 1.0);
zenithMarker.position.set(0, SYMBOL_RADIUS, 0);
skyGuideGroup.add(zenithMarker);

const nadirMarker = createCrossMarkerSprite('rgba(210, 244, 255, 0.96)');
nadirMarker.scale.set(4.2, 4.2, 1.0);
nadirMarker.position.set(0, -SYMBOL_RADIUS, 0);
skyGuideGroup.add(nadirMarker);

const celestialPoleMarkers = [90, -90].map((decDeg) => {
  const marker = createCrossMarkerSprite('rgba(190, 222, 255, 0.95)');
  marker.scale.set(5.4, 5.4, 1.0);
  skyGuideGroup.add(marker);
  return { decDeg, marker };
});
const neverRisesGeometry = new THREE.BufferGeometry();
const neverRisesBoundary = new THREE.LineLoop(
  neverRisesGeometry,
  new THREE.LineBasicMaterial({
    color: 0xc27d83,
    transparent: true,
    opacity: 0.72,
    depthTest: false,
    depthWrite: false,
  }),
);
skyGuideGroup.add(neverRisesBoundary);

const initialReferenceLineTime = new Date();
if (Math.abs(activeLocation.lat) < 1e-5) {
  neverRisesBoundary.visible = false;
} else {
  const boundaryDec = activeLocation.lat >= 0 ? activeLocation.lat - 90 : activeLocation.lat + 90;
  const boundaryPoints = [];
  for (let ra = 0; ra < 360; ra += 1) {
    const { alt, az } = raDecToAltAz(ra / 15, boundaryDec, initialReferenceLineTime, observer);
    boundaryPoints.push(altAzToVector(alt, az, SYMBOL_RADIUS - 0.8));
  }
  neverRisesGeometry.setFromPoints(boundaryPoints);
  neverRisesBoundary.visible = true;
}

for (let i = 0; i < 2; i += 1) {
  const ring = createCircleOutlineSprite('rgba(255, 255, 255, 0.98)');
  ring.scale.set(8.4, 8.4, 1.0);
  ring.visible = false;
  ring.renderOrder = 36;
  solarSystemGroup.add(ring);
  pointerHoverCircles.push(ring);
}

for (let i = 0; i < 10; i += 1) {
  const ring = createCircleOutlineSprite('rgba(196, 232, 255, 0.96)');
  ring.scale.set(VR_CENTER_TARGET_RING_SCALE, VR_CENTER_TARGET_RING_SCALE, 1.0);
  ring.visible = false;
  ring.renderOrder = 37;
  solarSystemGroup.add(ring);
  vrCenterTargetRings.push(ring);
}

// Ecliptic is fixed in equatorial coordinates and rotated with equatorialRotation.
const eclipticLine = (() => {
  const points = [];
  for (let i = 0; i < 360; i += 1) {
    const lon = (i / 360) * 360.0;
    const { raHours, decDeg } = eclipticLonToRaDec(lon);
    points.push(raDecToUnitVector(raHours, decDeg).multiplyScalar(SYMBOL_RADIUS - 1));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.LineLoop(
    geometry,
    new THREE.LineDashedMaterial({
      color: 0x806925,
      dashSize: 3.8,
      gapSize: 2.6,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    }),
  );
  line.computeLineDistances();
  return line;
})();
skyGuideGroup.add(eclipticLine);

// Celestial equator is time-invariant in local horizontal coordinates for a fixed observer.
const celestialEquatorLine = buildLineOnSky(
  240,
  (t) => {
    const ra = t * 24.0;
    return raDecToAltAz(ra, 0.0, initialReferenceLineTime, observer);
  },
  SYMBOL_RADIUS - 1,
  new THREE.LineDashedMaterial({
    color: 0x4b5056,
    dashSize: 6.6,
    gapSize: 6.8,
    transparent: true,
    opacity: 0.78,
    depthTest: false,
  })
);
skyGuideGroup.add(celestialEquatorLine);

function computeEquatorialRotation(when) {
  const basisXAltAz = raDecToAltAz(0.0, 0.0, when, observer);
  const basisYAltAz = raDecToAltAz(0.0, 90.0, when, observer);
  const basisZAltAz = raDecToAltAz(6.0, 0.0, when, observer);

  const basisX = altAzToVector(basisXAltAz.alt, basisXAltAz.az, 1.0).normalize();
  const basisY = altAzToVector(basisYAltAz.alt, basisYAltAz.az, 1.0).normalize();
  const basisZ = altAzToVector(basisZAltAz.alt, basisZAltAz.az, 1.0).normalize();

  // Re-orthonormalize to keep rotation stable.
  basisY.addScaledVector(basisX, -basisX.dot(basisY)).normalize();
  basisZ.copy(new THREE.Vector3().crossVectors(basisX, basisY)).normalize();

  equatorialBasisMatrix.makeBasis(basisX, basisY, basisZ);
  equatorialRotation.setFromRotationMatrix(equatorialBasisMatrix);
}

function updateStarfieldOrientation(when, { timelapse = false } = {}) {
  computeEquatorialRotation(when);

  for (const mesh of starMeshes) {
    mesh.quaternion.copy(equatorialRotation);
  }
  if (starTrailsMesh) {
    starTrailsMesh.quaternion.copy(equatorialRotation);
  }
  eclipticLine.quaternion.copy(equatorialRotation);

  worldToEquatorialMatrix3.setFromMatrix4(equatorialBasisMatrix).invert();
  if (gaiaBackground) {
    gaiaBackground.material.uniforms.uWorldToEquatorial.value.copy(worldToEquatorialMatrix3);
  }

  for (const pole of celestialPoleMarkers) {
    const poleEq = raDecToUnitVector(0, pole.decDeg);
    const poleWorld = poleEq.applyQuaternion(equatorialRotation).normalize();
    pole.marker.position.copy(poleWorld.multiplyScalar(SYMBOL_RADIUS));
  }

  if (timelapse) return;

  for (const star of famousStarObjects) {
    star.worldDirection.copy(star.equatorialDirection).applyQuaternion(equatorialRotation).normalize();
    setLabelAnchor(star.label, star.worldDirection.clone().multiplyScalar(SYMBOL_RADIUS));
  }
  for (const star of asterismOnlyStarObjects) {
    star.worldDirection.copy(star.equatorialDirection).applyQuaternion(equatorialRotation).normalize();
  }
  asterismRenderer.refreshAmbientOverlays();

  for (const dso of dsoObjects) {
    dso.worldDirection.copy(dso.eqCenter).applyQuaternion(equatorialRotation).normalize();

    const northProbe = dso.northProbeEq.clone().applyQuaternion(equatorialRotation).normalize();
    const eastProbe = dso.eastProbeEq.clone().applyQuaternion(equatorialRotation).normalize();

    const north = northProbe.clone().addScaledVector(dso.worldDirection, -northProbe.dot(dso.worldDirection));
    if (north.lengthSq() < 1e-7) {
      north.set(0, 1, 0).addScaledVector(dso.worldDirection, -dso.worldDirection.y);
    }
    north.normalize();

    const east = eastProbe.clone().addScaledVector(dso.worldDirection, -eastProbe.dot(dso.worldDirection));
    if (east.lengthSq() < 1e-7) {
      east.crossVectors(north, dso.worldDirection);
    }
    east.normalize();

    const paRad = THREE.MathUtils.degToRad(dso.paDeg);
    const majorAxis = north.clone().multiplyScalar(Math.cos(paRad)).add(east.clone().multiplyScalar(Math.sin(paRad))).normalize();
    const minorAxis = north.clone().multiplyScalar(-Math.sin(paRad)).add(east.clone().multiplyScalar(Math.cos(paRad))).normalize();

    const basis = new THREE.Matrix4().makeBasis(majorAxis, minorAxis, dso.worldDirection);
    const p = dso.worldDirection.clone().multiplyScalar(SYMBOL_RADIUS - 0.8);

    dso.fillMesh.position.copy(p);
    dso.fillMesh.setRotationFromMatrix(basis);

    dso.hoverOutline.position.copy(p);
    dso.hoverOutline.setRotationFromMatrix(basis);

    const labelPos = dso.worldDirection.clone().multiplyScalar(SYMBOL_RADIUS + 0.6);
    setLabelAnchor(dso.label, labelPos);
  }
}

function placeBodySprite({ body, sprite, when, minAlt = -0.8, alwaysVisible = false }) {
  const now = when;
  const equ = Astronomy.Equator(body, now, observer, true, true);
  const hor = Astronomy.Horizon(now, observer, equ.ra, equ.dec, 'normal');

  let mag = null;
  try {
    const ill = Astronomy.Illumination(body, now);
    mag = ill.mag;
  } catch (e) {
    // Some bodies might not have illumination/magnitude data
  }

  if (!alwaysVisible && hor.altitude <= minAlt) {
    sprite.visible = false;
    return;
  }
  sprite.visible = true;
  const pos = altAzToVector(hor.altitude, hor.azimuth, SYMBOL_RADIUS);
  sprite.position.copy(pos);
  return { dist: equ.dist, altitude: hor.altitude, azimuth: hor.azimuth, mag };
}

function updateSolarSystemMarkers(when = new Date(), { timelapse = false, timelapseState = null } = {}) {
  const now = when;
  updateStarfieldOrientation(now, { timelapse });

  const sunPos = placeBodySprite({ body: 'Sun', sprite: sunSprite, when: now, alwaysVisible: true });
  const moonPos = placeBodySprite({ body: 'Moon', sprite: moonSprite, when: now, alwaysVisible: true });

  const sunPositionAvailable = Boolean(sunSprite.visible && sunPos && Number.isFinite(sunPos.dist));
  skyMaterial.uniforms.uEarthGuideSunReady.value = sunPositionAvailable;
  if (sunPositionAvailable) {
    sunLabel.visible = false;
    setLabelAnchor(sunLabel, altAzToVector(sunPos.altitude + LABEL_ALT_OFFSET_DEG, sunPos.azimuth, SYMBOL_RADIUS));
    const sunDir = altAzToVector(sunPos.altitude, sunPos.azimuth, 1.0).normalize();
    if (timelapse && timelapseState) {
      timelapseState.recordBodySample('Sun', [sunDir.x, sunDir.y, sunDir.z]);
    }
    skyMaterial.uniforms.uSunDir.value.copy(sunDir);
    skyMaterial.uniforms.uSunAltDeg.value = sunPos.altitude;
    if (gaiaBackground) gaiaBackground.material.uniforms.uSunAltitude.value = sunPos.altitude;
    if (timelapse) {
      requestTimelapseAtmosphereTexture(sunPos.altitude, sunPos.azimuth);
    } else {
      requestAtmosphereTexture(sunPos.altitude, sunPos.azimuth);
    }
  } else {
    sunLabel.visible = false;
    skyMaterial.uniforms.uSunAltDeg.value = -90.0;
    if (timelapse) {
      requestTimelapseAtmosphereTexture(-90.0, 0.0);
    } else {
      requestAtmosphereTexture(-90.0, 0.0);
    }
  }

  if (moonSprite.visible && moonPos && Number.isFinite(moonPos.dist)) {
    const deg = angularDiameterDeg(3474.8, moonPos.dist);
    const scale = spriteScaleFromAngularDiameter(deg, SYMBOL_RADIUS);
    moonSprite.scale.set(scale, scale, 1.0);
    const moonDirection = altAzToVector(moonPos.altitude, moonPos.azimuth, 1.0).normalize();
    if (timelapse && timelapseState) {
      timelapseState.recordBodySample('Moon', [moonDirection.x, moonDirection.y, moonDirection.z]);
    }
    const sunDirection = altAzToVector(sunPos.altitude, sunPos.azimuth, 1.0).normalize();
    const north = raDecToUnitVector(0, 90).applyQuaternion(equatorialRotation);
    north.addScaledVector(moonDirection, -north.dot(moonDirection)).normalize();
    const east = new THREE.Vector3().crossVectors(north, moonDirection).normalize();
    const discBasis = new THREE.Matrix4().makeBasis(east, north, moonDirection);
    moonSprite.setRotationFromMatrix(discBasis);
    moonSprite.material.uniforms.uSunDirection.value.set(
      sunDirection.dot(east),
      sunDirection.dot(north),
      -sunDirection.dot(moonDirection),
    ).normalize();
    moonLabel.visible = false;
    setLabelAnchor(moonLabel, altAzToVector(moonPos.altitude + LABEL_ALT_OFFSET_DEG, moonPos.azimuth, SYMBOL_RADIUS));
    if (!timelapse) {
      zenithMarker.scale.set(scale, scale, 1.0);
      nadirMarker.scale.set(scale, scale, 1.0);
      updateHorizonTicksByAngularSize(deg * 2.0);
    }
  } else {
    moonLabel.visible = false;
    if (!timelapse) {
      const fallbackScale = spriteScaleFromAngularDiameter(0.52, SYMBOL_RADIUS);
      zenithMarker.scale.set(fallbackScale, fallbackScale, 1.0);
      nadirMarker.scale.set(fallbackScale, fallbackScale, 1.0);
      updateHorizonTicksByAngularSize(1.04);
    }
  }

  for (const planet of planetObjects) {
    const pos = placeBodySprite({ body: planet.body, sprite: planet.marker, when: now, alwaysVisible: true });
    if (!planet.marker.visible || !pos) {
      planet.crosshair.visible = false;
      planet.label.visible = false;
      continue;
    }

    if (timelapse && timelapseState) {
      const planetDir = altAzToVector(pos.altitude, pos.azimuth, 1.0).normalize();
      timelapseState.recordBodySample(planet.body, [planetDir.x, planetDir.y, planetDir.z]);
    }

        if (pos.mag != null) {
      // Planet scale based on magnitude.
      // Clip at -1.5 magnitude so bright planets (like Venus) don't get too large.
      // They will instead look brighter via bloom effect.
      const effectiveMag = Math.max(-1.5, pos.mag);
      const pScale = Math.max(0.6, 3.2 - 0.4 * effectiveMag) * (SYMBOL_RADIUS / 450) * PLANET_MARKER_SCALE;
      planet.marker.scale.set(pScale, pScale, 1.0);
    } else {
      planet.marker.scale.set(1.5 * PLANET_MARKER_SCALE, 1.5 * PLANET_MARKER_SCALE, 1.0);
    }

    planet.crosshair.visible = true;
    planet.crosshair.position.copy(planet.marker.position);
    planet.label.visible = false;
    const labelPos = altAzToVector(pos.altitude + LABEL_ALT_OFFSET_DEG, pos.azimuth, SYMBOL_RADIUS);
    setLabelAnchor(planet.label, labelPos);
  }

}

function getControllerRayDirections(xrFrame) {
  if (!xrFrame || !renderer.xr.isPresenting) return null;
  const session = renderer.xr.getSession();
  const refSpace = renderer.xr.getReferenceSpace();
  if (!session || !refSpace) return null;

  const rays = [];
  for (const src of session.inputSources) {
    if (src.targetRayMode !== 'tracked-pointer') continue;
    const pose = xrFrame.getPose(src.targetRaySpace, refSpace);
    if (!pose) continue;
    const o = pose.transform.orientation;
    const q = new THREE.Quaternion(o.x, o.y, o.z, o.w);
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(q).normalize();
    rays.push(dir);
  }
  return rays;
}

function spriteHitCos(sprite, minHitAngleDeg = BODY_POINTER_HIT_MIN_ANGLE_DEG) {
  if (!sprite) return 1.0;
  const diameter = Math.max(0.2, Number(sprite.scale?.x) || 0.2);
  const angularDeg = THREE.MathUtils.radToDeg(2.0 * Math.atan((diameter * 0.5) / SYMBOL_RADIUS));
  const hitAngleDeg = Math.max(minHitAngleDeg, angularDeg * 1.2);
  return Math.cos(THREE.MathUtils.degToRad(hitAngleDeg));
}

function updatePointerHoverCircles(xrFrame) {
  for (const ring of pointerHoverCircles) {
    ring.visible = false;
  }

  if (!renderer.xr.isPresenting) return;
  const rayDirs = getControllerRayDirections(xrFrame);
  if (!rayDirs || rayDirs.length === 0) return;

  const candidates = [];
  for (const star of hoverSelectableStarObjects) {
    candidates.push({
      direction: star.worldDirection,
      hitCos: FAMOUS_STAR_HIT_COS,
      ringScale: 8.4,
    });
  }
  if (sunSprite.visible) {
    candidates.push({
      direction: sunSprite.position.clone().normalize(),
      hitCos: spriteHitCos(sunSprite, 1.0),
      ringScale: Math.max(8.4, Number(sunSprite.scale?.x) * 2.6),
    });
  }
  if (moonSprite.visible) {
    candidates.push({
      direction: moonSprite.position.clone().normalize(),
      hitCos: spriteHitCos(moonSprite, 1.0),
      ringScale: Math.max(8.4, Number(moonSprite.scale?.x) * 2.6),
    });
  }
  for (const planet of planetObjects) {
    if (!planet.marker.visible) continue;
    candidates.push({
      direction: planet.marker.position.clone().normalize(),
      hitCos: spriteHitCos(planet.marker, BODY_POINTER_HIT_MIN_ANGLE_DEG),
      ringScale: Math.max(8.0, Number(planet.marker.scale?.x) * 2.5),
    });
  }

  for (let rayIndex = 0; rayIndex < Math.min(pointerHoverCircles.length, rayDirs.length); rayIndex += 1) {
    const rayDir = rayDirs[rayIndex];
    let best = null;
    let bestDot = -1;
    for (const c of candidates) {
      const dot = rayDir.dot(c.direction);
      if (dot > c.hitCos && dot > bestDot) {
        bestDot = dot;
        best = c;
      }
    }
    if (!best) continue;
    const ring = pointerHoverCircles[rayIndex];
    if (!ring) continue;
    if (!Number.isFinite(best.ringScale) || best.ringScale <= 0) continue;
    ring.visible = true;
    ring.scale.set(best.ringScale, best.ringScale, 1.0);
    ring.position.copy(best.direction).multiplyScalar(SYMBOL_RADIUS - 0.18);
  }
}

function updateDsoHoverLabels(xrFrame) {
  for (const dso of dsoObjects) {
    dso.hoverOutline.visible = false;
    dso.label.visible = false;
  }
  if (!ENABLE_LABEL_RENDER) return;

  if (!renderer.xr.isPresenting) return;

  const rayDirs = getControllerRayDirections(xrFrame);
  if (!rayDirs || rayDirs.length === 0) return;

  let best = null;
  let bestDot = -1;

  for (const dso of dsoObjects) {
    const majorDeg = dso.majorArcmin / 60.0;
    const hitAngleDeg = Math.max(DSO_HIT_MIN_ANGLE_DEG, majorDeg * 0.6);
    const hitCos = Math.cos(THREE.MathUtils.degToRad(hitAngleDeg));
    for (const rayDir of rayDirs) {
      const dot = rayDir.dot(dso.worldDirection);
      if (dot > hitCos && dot > bestDot) {
        bestDot = dot;
        best = dso;
      }
    }
  }

  if (best) {
    best.hoverOutline.visible = true;
    best.label.visible = true;
  }
}

function updateFamousStarHoverLabels(xrFrame) {
  hoveredAsterismStar = null;
  if (!ENABLE_LABEL_RENDER) {
    for (const star of famousStarObjects) {
      star.label.visible = false;
    }
    return;
  }
  const nowMs = performance.now();
  const shouldKeepVisible = (star) => star.highlightUntilMs > nowMs;
  if (!renderer.xr.isPresenting) {
    for (const star of famousStarObjects) {
      star.label.visible = shouldKeepVisible(star);
    }
    return;
  }

  for (const star of famousStarObjects) {
    star.label.visible = shouldKeepVisible(star);
  }

  const rayDirs = getControllerRayDirections(xrFrame);
  if (!rayDirs || rayDirs.length === 0) return;

  let bestStar = null;
  let bestDot = FAMOUS_STAR_HIT_COS;

  for (const star of hoverSelectableStarObjects) {
    for (const rayDir of rayDirs) {
      const dot = rayDir.dot(star.worldDirection);
      if (dot > bestDot) {
        bestDot = dot;
        bestStar = star;
      }
    }
  }

  if (bestStar) {
    hoveredAsterismStar = bestStar;
  }
}

function updateAsterismHoverOverlay() {
  asterismRenderer.updateHover(hoveredAsterismStar, ENABLE_LABEL_RENDER);
}

function collectLabelLayoutCandidates() {
  const candidates = [];
  let displayOrder = 0;
  const nowMs = performance.now();
  const pushCandidate = (candidate) => {
    candidates.push({ ...candidate, order: displayOrder });
    displayOrder += 1;
  };

  if (sunSprite.visible) {
    pushCandidate({
      kind: 'sun',
      sprite: sunLabel,
      hudSprite: sunHudLabel,
      baseVisible: false,
      priority: 0,
      hideOnOverlap: false,
      targetWorldPosition: sunSprite.position.clone(),
      targetWorldDirection: getLabelTargetDirection(sunLabel),
    });
  }
  if (moonSprite.visible) {
    pushCandidate({
      kind: 'moon',
      sprite: moonLabel,
      hudSprite: moonHudLabel,
      baseVisible: false,
      priority: 0,
      hideOnOverlap: false,
      targetWorldPosition: moonSprite.position.clone(),
      targetWorldDirection: getLabelTargetDirection(moonLabel),
    });
  }
  for (let i = 0; i < planetObjects.length; i += 1) {
    const p = planetObjects[i];
    // Keep planet labels visible in close conjunctions by allowing fallback placement.
    if (p.marker.visible) {
      pushCandidate({
        kind: 'planet',
        sprite: p.label,
        hudSprite: p.hudLabel,
        baseVisible: false,
        priority: 1,
        hideOnOverlap: false,
        targetWorldPosition: p.marker.position.clone(),
        targetWorldDirection: getLabelTargetDirection(p.label),
      });
    }
  }
  const activeAsterismLabel = asterismRenderer.getActiveAsterism()?.label;
  if (activeAsterismLabel?.visible) {
    pushCandidate({
      kind: 'asterism',
      sprite: activeAsterismLabel,
      baseVisible: true,
      priority: 2,
      hideOnOverlap: false,
      targetWorldDirection: getLabelTargetDirection(activeAsterismLabel),
    });
  }
  for (const dso of dsoObjects) {
    if (dso.label.visible) {
      pushCandidate({
        kind: 'dso',
        sprite: dso.label,
        baseVisible: true,
        priority: 3,
        hideOnOverlap: false,
        targetWorldDirection: getLabelTargetDirection(dso.label),
      });
    }
  }
  for (const star of famousStarObjects) {
    const baseVisible = star.label.visible;
    if (baseVisible || renderer.xr.isPresenting) {
      pushCandidate({
        kind: 'named-star',
        sprite: star.label,
        hudSprite: star.hudLabel,
        baseVisible,
        priority: 4,
        hideOnOverlap: false,
        isHighlighted: hoveredAsterismStar === star || star.highlightUntilMs > nowMs,
        targetWorldPosition: star.worldDirection.clone().multiplyScalar(SYMBOL_RADIUS),
        targetWorldDirection: getLabelTargetDirection(star.label),
      });
    }
  }

  candidates.sort((a, b) => {
    const pa = Number.isFinite(a.priority) ? a.priority : 999;
    const pb = Number.isFinite(b.priority) ? b.priority : 999;
    if (pa !== pb) return pa - pb;
    const oa = Number.isFinite(a.order) ? a.order : 0;
    const ob = Number.isFinite(b.order) ? b.order : 0;
    return oa - ob;
  });
  return candidates;
}

function applyLabelLayout() {
  if (!ENABLE_LABEL_RENDER) {
    hideUnusedLabelBounds(0);
    drawLabelBoundsOverlay([]);
    return;
  }
  const cam = getPrimaryRenderCamera();
  if (!cam) return;

  const viewportWidth = renderer.domElement?.width || window.innerWidth;
  const viewportHeight = renderer.domElement?.height || window.innerHeight;
  const candidates = collectLabelLayoutCandidates();
  const forwardDirection = renderer.xr.isPresenting ? getVrCenterReferenceDirection() : null;
  const debugRectIndex = 0;
  const debugRects2d = [];

  for (const cand of candidates) {
    const sprite = cand.sprite;
    const centerState = classifyVrCenterLabelCandidate(cand, forwardDirection);
    cand.isCenterCandidate = centerState.isCenterCandidate;
    cand.centerAngleDeg = centerState.angleDeg;
    sprite.userData.isVrCenterCandidate = centerState.isCenterCandidate;
    sprite.userData.vrCenterAngleDeg = centerState.angleDeg;

    const basePos = getLabelAnchorWorld(sprite);
    if (!(basePos instanceof THREE.Vector3)) {
      sprite.visible = false;
      sprite.userData.layoutOffsetPx = null;
      continue;
    }
    const baseProjection = projectToScreen(basePos, cam, viewportWidth, viewportHeight);
    if (!baseProjection) {
      sprite.visible = false;
      sprite.userData.layoutOffsetPx = null;
      continue;
    }
    sprite.position.copy(basePos);
    sprite.userData.layoutOffsetPx = [0, 0];
    sprite.visible = Boolean(cand.baseVisible) && !shouldUseVrCenterPanelLabel(cand);
  }

  updateVrCenterLabelPanelState(candidates);
  updateVrCenterTargetRings(candidates);
  updateVrCenterPanelLabels(candidates);

  hideUnusedLabelBounds(debugRectIndex);
  drawLabelBoundsOverlay(debugRects2d);
}

let lastSolarUpdateMs = 0;
let vrSplashSprite = null;
let vrSplashUntilMs = 0;
let vrSplashWarningActive = false;

let session = null;
let appReady = false;
let timelapseSession = null;
let lastTimelapseHudUpdateMs = 0;
let lastTimelapseHudText = '';

function setStatus(text) {
  statusEl.textContent = `Status: v${APP_VERSION} | ${text}`;
}

function clearVrSplash() {
  if (!vrSplashSprite) return;
  scene.remove(vrSplashSprite);
  vrSplashSprite = null;
  vrSplashUntilMs = 0;
  vrSplashWarningActive = false;
}

function showVrSplash(text, durationMs, subtitle = '') {
  clearVrSplash();
  vrSplashWarningActive = String(text || '').includes('Runtime warning');
  vrSplashSprite = createVrSplashSprite(text, subtitle);
  scene.add(vrSplashSprite);
  vrSplashUntilMs = Number.isFinite(durationMs) ? performance.now() + durationMs : Number.POSITIVE_INFINITY;
}

function reportRuntimeWarning(context, error) {
  const detail = error instanceof Error ? (error.message || error.name) : String(error);
  const text = `${context}: ${detail}`.slice(0, 320);
  if (text === lastRuntimeWarning) return;
  lastRuntimeWarning = text;
  setStatus(`Runtime warning (${text})`);
  if (renderer.xr.isPresenting) {
    stopTimelapse();
    showVrSplash(`Runtime warning\n${text}\n(capture this screen)`, Number.POSITIVE_INFINITY);
  }
}

function safeCall(context, fn) {
  try {
    fn();
    return true;
  } catch (error) {
    reportRuntimeWarning(context, error);
    return false;
  }
}

function setViewingStatus(mode) {
  setStatus(`${mode} / ${activeLocation.name} / ${displayedStarCount} stars / Vmag ≤ ${DEFAULT_MAX_MAG.toFixed(1)}`);
}

async function prepareVrButton() {
  if (!navigator.xr) {
    enterVrButton.disabled = true;
    setViewingStatus('WebXR unavailable in this browser');
    return;
  }

  const isSupported = await navigator.xr.isSessionSupported('immersive-vr');
  if (!isSupported) {
    enterVrButton.disabled = true;
    setViewingStatus('Immersive VR unsupported on this device');
    return;
  }

  enterVrButton.addEventListener('click', async () => {
    if (session) {
      await session.end();
      return;
    }
    try {
      const nextSession = await navigator.xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor'],
      });
      renderer.xr.setFramebufferScaleFactor(1.25);
      renderer.xr.setFoveation(0);
      renderer.xr.setSession(nextSession);
      session = nextSession;
      enterVrButton.textContent = 'Exit VR';
      setStatus('Immersive VR session started');
      showVrSplash(activeLocation.name, 4000, 'Hold grip (middle finger) for time-lapse');

      nextSession.addEventListener('end', () => {
        session = null;
        enterVrButton.textContent = 'Enter VR';
        setViewingStatus('Desktop mode');
        clearVrSplash();
      });
    } catch (error) {
      setStatus(`Failed to start VR (${error.message})`);
    }
  });

  setViewingStatus('Desktop mode (VR ready)');
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  asterismRenderer.updateLineMaterialResolutions();
  resizeLabelBoundsCanvas();
}

window.addEventListener('resize', onResize);

const desktopLook = {
  yaw: -THREE.MathUtils.degToRad(activeLocation.azimuthDeg),
  pitch: THREE.MathUtils.degToRad(activeLocation.altitudeDeg),
};

function applyDesktopLook() {
  camera.rotation.order = 'YXZ';
  camera.rotation.y = desktopLook.yaw;
  camera.rotation.x = desktopLook.pitch;
  camera.rotation.z = 0.0;
}

applyDesktopLook();

// WebXR maps the headset's initial forward direction to -Z (north). Rotate the
// reference space so that direction takes the desktop heading instead.
let xrBaseReferenceSpace = null;
let xrHeadingAligned = false;

function requestXrHeadingAlignment() {
  xrHeadingAligned = false;
}

function updateTimelapseHud(nowMs, force = false) {
  if (!timelapseSession) {
    if (timelapseHudEl) timelapseHudEl.hidden = true;
    vrTimelapseHud.setVisible(false);
    lastTimelapseHudText = '';
    return;
  }
  const inXr = renderer.xr.isPresenting;
  vrTimelapseHud.setVisible(inXr);
  if (!force && (nowMs - lastTimelapseHudUpdateMs) < TIMELAPSE_CONFIG.hudMinUpdateIntervalMs) {
    return;
  }
  const text = timelapseSession.formatHudText();
  if (force || text !== lastTimelapseHudText) {
    lastTimelapseHudText = text;
    if (timelapseHudEl) {
      timelapseHudEl.textContent = text;
      timelapseHudEl.hidden = false;
    }
    vrTimelapseHud.setText(text);
  }
  lastTimelapseHudUpdateMs = nowMs;
}

function startTimelapse(nowMs = performance.now()) {
  if (timelapseSession || !appReady || vrSplashWarningActive) return;
  if (vrSplashSprite) clearVrSplash();
  timelapseSession = new TimelapseSession({
    startDate: new Date(),
    startPerfMs: nowMs,
  });
  beginTimelapseAtmosphere();

  dsoGroup.visible = false;
  for (const dso of dsoObjects) {
    dso.hoverOutline.visible = false;
    dso.label.visible = false;
  }
  for (const star of famousStarObjects) {
    star.label.visible = false;
  }
  hoveredAsterismStar = null;
  asterismRenderer.setVisible(false);
  for (const ring of pointerHoverCircles) {
    ring.visible = false;
  }
  vrCenterLabelPanel.visible = false;
  updateVrCenterTargetRings(null);

  bodyTrailsRenderer.clear();
  bodyTrailsRenderer.group.visible = true;
  if (starTrailsMesh) {
    starTrailsMesh.material.uniforms.uTrailAngleRad.value = 0;
    starTrailsMesh.visible = true;
  }

  updateSolarSystemMarkers(timelapseSession.currentDate, {
    timelapse: true,
    timelapseState: timelapseSession,
  });
  bodyTrailsRenderer.updateFromSession(timelapseSession);
  updateTimelapseHud(nowMs, true);
}

function stopTimelapse() {
  activeSqueezeControllers.clear();
  if (!timelapseSession) {
    vrTimelapseHud.setVisible(false);
    return;
  }
  timelapseSession = null;

  if (starTrailsMesh) {
    starTrailsMesh.visible = false;
    starTrailsMesh.material.uniforms.uTrailAngleRad.value = 0;
  }
  bodyTrailsRenderer.group.visible = false;
  bodyTrailsRenderer.clear();
  if (timelapseHudEl) timelapseHudEl.hidden = true;
  vrTimelapseHud.setVisible(false);
  lastTimelapseHudText = '';
  endTimelapseAtmosphere();

  dsoGroup.visible = true;
  asterismRenderer.setVisible(true);

  updateSolarSystemMarkers(new Date());
  lastSolarUpdateMs = performance.now();
  lastLabelLayoutMs = 0;
}

renderer.xr.addEventListener('sessionstart', () => {
  stopTimelapse();
  xrBaseReferenceSpace = renderer.xr.getReferenceSpace();
  xrBaseReferenceSpace?.addEventListener('reset', requestXrHeadingAlignment);
  xrHeadingAligned = false;
});

renderer.xr.addEventListener('sessionend', () => {
  stopTimelapse();
  xrBaseReferenceSpace?.removeEventListener('reset', requestXrHeadingAlignment);
  xrBaseReferenceSpace = null;
  xrHeadingAligned = false;
});

// Returns true when the reference space changed in this frame.
function alignXrHeading(xrFrame) {
  if (xrHeadingAligned || !xrBaseReferenceSpace || !xrFrame) return false;
  const pose = xrFrame.getViewerPose(xrBaseReferenceSpace);
  if (!pose) return false;
  // Mark first so a failure below is not retried every frame.
  xrHeadingAligned = true;
  const { x, y, z, w } = pose.transform.orientation;
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(x, y, z, w));
  // A yaw of θ about +Y faces (-sin θ, -cos θ) in the XZ plane.
  const viewerYaw = Math.atan2(-forward.x, -forward.z);
  const offsetYaw = viewerYaw - desktopLook.yaw;
  renderer.xr.setReferenceSpace(xrBaseReferenceSpace.getOffsetReferenceSpace(
    new XRRigidTransform(
      { x: 0, y: 0, z: 0 },
      { x: 0, y: Math.sin(offsetYaw / 2), z: 0, w: Math.cos(offsetYaw / 2) },
    ),
  ));
  return true;
}

window.addEventListener('keydown', (event) => {
  if (renderer.xr.isPresenting) return;

  if ((event.key === 'f' || event.key === 'F')
    && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
    event.preventDefault();
    if (!event.repeat) {
      startTimelapse(performance.now());
    }
    return;
  }

  let handled = true;
  switch (event.key) {
    case 'ArrowLeft':
      desktopLook.yaw += DESKTOP_YAW_STEP_RAD;
      break;
    case 'ArrowRight':
      desktopLook.yaw -= DESKTOP_YAW_STEP_RAD;
      break;
    case 'ArrowUp':
      desktopLook.pitch = Math.min(DESKTOP_PITCH_LIMIT_RAD, desktopLook.pitch + DESKTOP_PITCH_STEP_RAD);
      break;
    case 'ArrowDown':
      desktopLook.pitch = Math.max(-DESKTOP_PITCH_LIMIT_RAD, desktopLook.pitch - DESKTOP_PITCH_STEP_RAD);
      break;
    default:
      handled = false;
      break;
  }

  if (!handled) return;
  event.preventDefault();
  applyDesktopLook();
});

window.addEventListener('keyup', (event) => {
  if (event.key === 'f' || event.key === 'F') {
    stopTimelapse();
  }
});

window.addEventListener('blur', () => {
  stopTimelapse();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopTimelapse();
  }
});

renderer.setAnimationLoop((_time, xrFrame) => {
  try {
    const nowMs = performance.now();
    let forceLabelRelayout = false;
    if (timelapseSession) {
      safeCall('updateTimelapse', () => {
        const virtualDate = timelapseSession.advanceToPerfMs(nowMs);
        updateSolarSystemMarkers(virtualDate, {
          timelapse: true,
          timelapseState: timelapseSession,
        });
        if (starTrailsMesh) {
          starTrailsMesh.material.uniforms.uTrailAngleRad.value = timelapseSession.starTrailAngleRad;
        }
        bodyTrailsRenderer.updateFromSession(timelapseSession);
        updateTimelapseHud(nowMs);
      });
    } else if (nowMs - lastSolarUpdateMs > SOLAR_UPDATE_INTERVAL_MS) {
      safeCall('updateSolarSystemMarkers', () => updateSolarSystemMarkers());
      lastSolarUpdateMs = nowMs;
      // Prevent one-frame snap to anchor when body anchors refresh.
      forceLabelRelayout = true;
    }

    // Keep sky and stars centered around the observer.
    if (!renderer.xr.isPresenting) {
      if (terrainAnchoredInXr) {
        terrainGroup.position.copy(camera.position);
        terrainAnchoredInXr = false;
      }
      sky.position.copy(camera.position);
      for (const mesh of starMeshes) {
        mesh.position.copy(camera.position);
      }
      if (starTrailsMesh) starTrailsMesh.position.copy(camera.position);
      bodyTrailsRenderer.group.position.copy(camera.position);
      dsoGroup.position.copy(camera.position);
      solarSystemGroup.position.copy(camera.position);
      skyGuideGroup.position.copy(camera.position);
      if (gaiaBackground) gaiaBackground.position.copy(camera.position);
    }

    if (renderer.xr.isPresenting) {
      if (alignXrHeading(xrFrame)) terrainAnchoredInXr = false;
      if (!terrainAnchoredInXr) {
        const referenceSpace = renderer.xr.getReferenceSpace();
        const pose = referenceSpace && xrFrame?.getViewerPose(referenceSpace);
        if (pose) {
          const { x, y, z } = pose.transform.position;
          terrainGroup.position.set(x, y, z);
          terrainAnchoredInXr = true;
        }
      }
      const xrCam = renderer.xr.getCamera();
      sky.position.setFromMatrixPosition(xrCam.matrixWorld);
      for (const mesh of starMeshes) {
        mesh.position.copy(sky.position);
      }
      if (starTrailsMesh) starTrailsMesh.position.copy(sky.position);
      bodyTrailsRenderer.group.position.copy(sky.position);
      dsoGroup.position.copy(sky.position);
      solarSystemGroup.position.copy(sky.position);
      skyGuideGroup.position.copy(sky.position);
      if (gaiaBackground) gaiaBackground.position.copy(sky.position);

      if (!timelapseSession) {
        safeCall('updateVrCenterLabelPanelTransform', () => updateVrCenterLabelPanelTransform());
        vrTimelapseHud.setVisible(false);
      } else {
        vrTimelapseHud.setVisible(true);
        safeCall('updateVrTimelapseHudTransform', () => vrTimelapseHud.updateTransform(xrCam));
      }

      if (vrSplashSprite) {
        if (nowMs > vrSplashUntilMs) {
          clearVrSplash();
        } else {
          const headPos = new THREE.Vector3().setFromMatrixPosition(xrCam.matrixWorld);
          const headQuat = new THREE.Quaternion().setFromRotationMatrix(xrCam.matrixWorld);
          const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(headQuat).normalize();
          vrSplashSprite.position.copy(headPos).add(forward.multiplyScalar(1.8));
          vrSplashSprite.quaternion.copy(headQuat);
        }
      }
    } else {
      vrCenterLabelPanel.visible = false;
      vrTimelapseHud.setVisible(false);
      updateVrCenterTargetRings(null);
    }

    if (!timelapseSession) {
      if (forceLabelRelayout || (nowMs - lastLabelLayoutMs) >= LABEL_LAYOUT_INTERVAL_MS) {
        safeCall('updateDsoHoverLabels', () => updateDsoHoverLabels(xrFrame));
        safeCall('updateFamousStarHoverLabels', () => updateFamousStarHoverLabels(xrFrame));
        safeCall('updateAsterismHoverOverlay', () => updateAsterismHoverOverlay());
        safeCall('applyLabelLayout', () => applyLabelLayout());
        lastLabelLayoutMs = nowMs;
      }
      safeCall('updatePointerHoverCircles', () => updatePointerHoverCircles(xrFrame));
    }
  } catch (error) {
    reportRuntimeWarning('animationLoop', error);
  }

  renderer.render(scene, camera);
});

async function bootstrap() {
  setStatus('Loading base star data...');
  void loadGaiaBackground();
  void loadEarthGuideTextures(skyMaterial.uniforms);
  void loadEarthGuideCoastlines(
    earthGuideCoastlines,
    `${import.meta.env.BASE_URL}data/earth-guide-coastlines.json?v=${APP_VERSION}`,
  );
  void loadTerrainRidge();
  void loadWaterLines();
  void loadBuildingRoofs();
  try {
    await loadBaseStars();
    await ensureDsoLoaded();
  } catch (error) {
    setStatus(`Failed to load base star data (${error.message})`);
    return;
  }
  updateSolarSystemMarkers();
  appReady = true;
  await prepareVrButton();
  if (gaiaBackgroundFailed) {
    setStatus('Diffuse sky unavailable; continuing with star field');
  }
}

void bootstrap();
