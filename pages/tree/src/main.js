import * as THREE from "three";
import { createScene, groundRadius, groundDepth, nameTop } from "./scene.js";
import "./player.js";

const stage = document.querySelector("#scene");
const player = document.querySelector(".music-dock");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const introDuration = 2.85;
const orbitDistance = 12;
const defaultPitch = 0.20;

function start() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("role", "img");
  renderer.domElement.setAttribute(
    "aria-label",
    "Hannah in golden particles above a glowing Christmas tree with falling snow",
  );
  stage.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 44);
  const { group, snowfall, name, uniforms } = createScene();
  scene.add(group, snowfall, name);

  const frame = uniforms.uFrame.value;
  const cameraTarget = new THREE.Vector3();
  let intro = motion.matches ? introDuration : 0;
  let idleTime = 0;
  let previousTime;
  let yaw = 0;
  let pitch = defaultPitch;
  let targetYaw = yaw;
  let targetPitch = pitch;
  let drag = null;

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(2_400_000 / (width * height)));
    const dockTop = player.getBoundingClientRect().top;
    const availableHeight = Math.max(1, dockTop - 12);
    const pixelsPerUnit = Math.min(width * 0.90 / (2 * groundRadius), availableHeight * 0.90 / 7.35);

    frame.set(width / (2 * pixelsPerUnit), height / (2 * pixelsPerUnit));
    const offsetY = (height - availableHeight) / (2 * pixelsPerUnit);
    camera.left = -frame.x;
    camera.right = frame.x;
    camera.top = frame.y - offsetY;
    camera.bottom = -frame.y - offsetY;
    camera.updateProjectionMatrix();
    uniforms.uPixels.value = pixelsPerUnit * ratio;
    uniforms.uSnowPixels.value = Math.max(2.4, Math.min(7, Math.min(width, height) * 0.013)) * ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
  }

  function updateCamera() {
    const orbitYaw = yaw + Math.sin(idleTime * 0.39) * 0.19;
    const orbitPitch = pitch + Math.sin(idleTime * 0.31) * 0.028;
    const sinYaw = Math.sin(orbitYaw);
    const cosYaw = Math.cos(orbitYaw);
    const horizontalDistance = orbitDistance * Math.cos(orbitPitch);
    const visibleGroundDepth = Math.hypot(groundRadius * sinYaw, groundDepth * cosYaw);

    // Frame the name and the nearest edge of the snowy base as the camera tilts.
    cameraTarget.y = (nameTop - 0.11 - Math.abs(Math.tan(orbitPitch)) * visibleGroundDepth) / 2;
    camera.position.set(
      horizontalDistance * sinYaw,
      cameraTarget.y + orbitDistance * Math.sin(orbitPitch),
      horizontalDistance * cosYaw,
    );
    camera.lookAt(cameraTarget);
    name.rotation.y = orbitYaw;
  }

  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  observer.observe(player);
  resize();

  motion.addEventListener("change", () => {
    if (motion.matches) intro = introDuration;
  });

  stage.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
  });
  stage.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    targetYaw -= (event.clientX - drag.x) * 0.009;
    targetPitch = THREE.MathUtils.clamp(targetPitch + (event.clientY - drag.y) * 0.006, -0.22, 0.59);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    stage.classList.remove("is-dragging");
  }
  stage.addEventListener("lostpointercapture", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  renderer.setAnimationLoop((milliseconds) => {
    const delta = previousTime === undefined ? 0 : Math.min(0.05, (milliseconds - previousTime) / 1000);
    previousTime = milliseconds;
    intro = Math.min(introDuration, intro + delta);
    if (!motion.matches) idleTime += delta;

    const orbitEase = motion.matches ? 1 : 1 - Math.exp(-9 * delta);
    yaw = THREE.MathUtils.lerp(yaw, targetYaw, orbitEase);
    pitch = THREE.MathUtils.lerp(pitch, targetPitch, orbitEase);
    updateCamera();

    uniforms.uTime.value = idleTime;
    uniforms.uIntro.value = intro;
    renderer.render(scene, camera);
  });
}

try {
  start();
} catch (error) {
  console.error(error);
  stage.setAttribute("aria-label", "The winter scene requires WebGL");
}
