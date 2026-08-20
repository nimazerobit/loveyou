import * as THREE from "https://unpkg.com/three@0.158.0/build/three.module.js";

/* Config */
const CONFIG = {
    backgroundColor: 0x080808,

    camera: {
        fov: 80,
        near: 0.1,
        far: 1000,
        lookDamping: 6,
        positionDamping: 5,
        dragResponse: 1.15,
        displayReference: 900,
        horizontalDragRadians: 1.6
    },

    texts: {
        count: 140,
        fontSize: 72,
        messages: ["دوستت دارم", "I LOVE YOU"],
        colors: {
            generic: "#ff3b5f",
            custom: "#00d2ff"
        }
    },

    world: {
        radius: 280,
        minScale: 12,
        maxScale: 28,
        speedYMin: 4.8,
        speedYMax: 21,
        speedXRange: 7,
        speedZRange: 7
    },

    culling: {
        hideDistance: 55,
        fadeRange: 25
    }
};


/* DOM Elements */
const intro = document.getElementById("intro");
const lovePage = document.getElementById("lovePage");
const loveNameInput = document.getElementById("loveName");
const loveButton = document.getElementById("loveButton");
const sharedStart = document.getElementById("sharedStart");
const sharedPlayButton = document.getElementById("sharedPlayButton");

/* Three.js State */
let scene;
let camera;
let renderer;
let music = null;
let sprites = [];

const clock = new THREE.Clock();
const frustum = new THREE.Frustum();
const viewProjectionMatrix = new THREE.Matrix4();

const cameraState = {
    yaw: 0,
    pitch: 0,

    targetYaw: 0,
    targetPitch: 0,

    targetX: 0,
    targetY: 0,

    dragging: false,
    pointerId: null,

    lastX: 0,
    lastY: 0,

    sensitivityX: 0,
    sensitivityY: 0
};


/* URL Utilities */
function encodeName(name) {
    const bytes = new TextEncoder().encode(name);
    let binary = "";

    bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
    });

    return btoa(binary);
}

function decodeName(value) {
    const binary = atob(value);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));

    return new TextDecoder().decode(bytes).trim();
}

function getNameFromUrl() {
    const encodedName = new URLSearchParams(window.location.search).get("name");

    if (!encodedName) return null;

    try {
        const name = decodeName(encodedName);

        return name.length > 0 && name.length <= 120
            ? name
            : null;
    } catch {
        return null;
    }
}

function setNameInUrl(name) {
    const url = new URL(window.location.href);

    url.searchParams.set("name", encodeName(name));

    window.history.replaceState(null, "", url);
}


/* Music Controls */
function startMusic() {
    if (!music) {
        music = new Audio("loveyou.mp3");
        music.loop = true;
        music.preload = "auto";
        music.volume = 0.28;
    }
    music.play().catch(() => {});
}

function updateMusicToggle(button) {
    const isMuted = !music || music.muted;

    button.innerHTML = isMuted
        ? `
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4Z"/>
                <path d="m16 9 5 5m0-5-5 5"/>
            </svg>
        `
        : `
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4Z"/>
                <path d="M16 9.5a4 4 0 0 1 0 5m2.5-7.5a7 7 0 0 1 0 10"/>
            </svg>
        `;
}

function createMusicToggle() {
    const button = document.createElement("button");

    button.id = "musicToggle";
    button.className = "music-toggle";
    button.type = "button";

    updateMusicToggle(button);

    button.addEventListener("click", () => {
        const wasPaused = !music || music.paused;

        startMusic();

        if (!music) return;

        if (wasPaused) {
            music.muted = false;
            music.play().catch(() => { });
        } else {
            music.muted = !music.muted;
        }

        updateMusicToggle(button);
    });

    lovePage.appendChild(button);
}


/* Text Texture & Sprite Setup */
function createTextTexture(text, color) {
    const textureScale = 4;
    const canvas = document.createElement("canvas");

    canvas.width = 512 * textureScale;
    canvas.height = 128 * textureScale;

    const context = canvas.getContext("2d");

    context.font = `900 ${CONFIG.texts.fontSize * textureScale}px Vazirmatn, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";

    context.fillStyle = color;
    context.shadowColor = color;
    context.shadowBlur = 30 * textureScale;

    context.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer?.capabilities.getMaxAnisotropy?.() ?? 1;

    return texture;
}

function createSpriteMaterials(name) {
    const genericMaterials = CONFIG.texts.messages.map((message) => {
        return new THREE.SpriteMaterial({
            map: createTextTexture(message, CONFIG.texts.colors.generic),
            transparent: true,
            depthWrite: false
        });
    });

    const nameMaterial = new THREE.SpriteMaterial({
        map: createTextTexture(name, CONFIG.texts.colors.custom),
        transparent: true,
        depthWrite: false
    });

    return [...genericMaterials, nameMaterial];
}

function getRandomPosition(minRadius = 0.35, maxRadius = 1) {
    const radius =
        CONFIG.world.radius *
        (minRadius + Math.random() * (maxRadius - minRadius));

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    return new THREE.Vector3(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi)
    );
}

function resetSprite(sprite) {
    sprite.position.copy(getRandomPosition(0.4, 0.95));

    sprite.userData.speedX = THREE.MathUtils.randFloatSpread(
        CONFIG.world.speedXRange
    );

    sprite.userData.speedY = THREE.MathUtils.randFloat(
        CONFIG.world.speedYMin,
        CONFIG.world.speedYMax
    );

    sprite.userData.speedZ = THREE.MathUtils.randFloatSpread(
        CONFIG.world.speedZRange
    );
}

function createSprites(name) {
    const materials = createSpriteMaterials(name);

    sprites = Array.from({ length: CONFIG.texts.count }, () => {
        const material =
            materials[Math.floor(Math.random() * materials.length)].clone();

        const sprite = new THREE.Sprite(material);

        const size = THREE.MathUtils.randFloat(
            CONFIG.world.minScale,
            CONFIG.world.maxScale
        );

        sprite.scale.set(size * 4, size, 1);

        resetSprite(sprite);
        scene.add(sprite);

        return sprite;
    });
}


/* Camera Interaction */
function updateDragSensitivity() {
    const width = Math.max(window.innerWidth, 1);
    const height = Math.max(window.innerHeight, 1);

    const pixelRatio = THREE.MathUtils.clamp(
        window.devicePixelRatio || 1,
        1,
        2
    );

    const displayScale = THREE.MathUtils.clamp(
        (CONFIG.camera.displayReference / Math.min(width, height)) *
        Math.sqrt(pixelRatio),
        0.65,
        1.8
    );

    cameraState.sensitivityX =
        (CONFIG.camera.horizontalDragRadians / width) *
        displayScale *
        CONFIG.camera.dragResponse;

    cameraState.sensitivityY =
        (Math.PI / height) *
        displayScale *
        CONFIG.camera.dragResponse;
}

function handlePointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const canvas = renderer.domElement;

    cameraState.dragging = true;
    cameraState.pointerId = event.pointerId;
    cameraState.lastX = event.clientX;
    cameraState.lastY = event.clientY;

    canvas.classList.add("is-dragging");
    canvas.setPointerCapture(event.pointerId);
}

function handlePointerMove(event) {
    if (
        !cameraState.dragging ||
        event.pointerId !== cameraState.pointerId
    ) {
        return;
    }

    const deltaX = event.clientX - cameraState.lastX;
    const deltaY = event.clientY - cameraState.lastY;

    cameraState.targetYaw -= deltaX * cameraState.sensitivityX;

    cameraState.targetPitch = THREE.MathUtils.clamp(
        cameraState.targetPitch - deltaY * cameraState.sensitivityY,
        -Math.PI / 2 + 0.03,
        Math.PI / 2 - 0.03
    );

    cameraState.targetX = THREE.MathUtils.clamp(
        cameraState.targetYaw * 3.5,
        -2.5,
        2.5
    );

    cameraState.targetY = THREE.MathUtils.clamp(
        -cameraState.targetPitch * 3.5,
        -1.8,
        1.8
    );

    cameraState.lastX = event.clientX;
    cameraState.lastY = event.clientY;
}

function handlePointerUp(event) {
    if (event.pointerId !== cameraState.pointerId) return;

    const canvas = renderer.domElement;

    cameraState.dragging = false;
    cameraState.pointerId = null;

    canvas.classList.remove("is-dragging");
    canvas.releasePointerCapture?.(event.pointerId);
}

function bindCameraControls() {
    const canvas = renderer.domElement;

    canvas.addEventListener("pointerdown", handlePointerDown, {
        passive: true
    });

    canvas.addEventListener("pointermove", handlePointerMove, {
        passive: true
    });

    canvas.addEventListener("pointerup", handlePointerUp, {
        passive: true
    });

    canvas.addEventListener("pointercancel", handlePointerUp, {
        passive: true
    });
}

function updateCamera(delta) {
    cameraState.yaw = THREE.MathUtils.damp(
        cameraState.yaw,
        cameraState.targetYaw,
        CONFIG.camera.lookDamping,
        delta
    );

    cameraState.pitch = THREE.MathUtils.damp(
        cameraState.pitch,
        cameraState.targetPitch,
        CONFIG.camera.lookDamping,
        delta
    );

    camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        cameraState.targetX,
        CONFIG.camera.positionDamping,
        delta
    );

    camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        cameraState.targetY,
        CONFIG.camera.positionDamping,
        delta
    );

    camera.rotation.set(
        cameraState.pitch,
        cameraState.yaw,
        0,
        "YXZ"
    );
}


/* Animation Loop */
function updateSprites(delta) {
    viewProjectionMatrix.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse
    );

    frustum.setFromProjectionMatrix(viewProjectionMatrix);

    sprites.forEach((sprite) => {
        sprite.position.x += sprite.userData.speedX * delta;
        sprite.position.y += sprite.userData.speedY * delta;
        sprite.position.z += sprite.userData.speedZ * delta;

        const distanceFromCenter = sprite.position.length();

        if (
            distanceFromCenter > CONFIG.world.radius * 1.15 ||
            distanceFromCenter < 30
        ) {
            resetSprite(sprite);
        }

        if (!frustum.intersectsObject(sprite)) {
            sprite.material.opacity = 0;
            return;
        }

        const distanceToCamera = camera.position.distanceTo(sprite.position);

        if (distanceToCamera < CONFIG.culling.hideDistance) {
            sprite.material.opacity = THREE.MathUtils.clamp(
                (distanceToCamera -
                    (CONFIG.culling.hideDistance - CONFIG.culling.fadeRange)) /
                CONFIG.culling.fadeRange,
                0,
                1
            );
        } else {
            sprite.material.opacity = 1;
        }
    });
}

function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    updateCamera(delta);

    camera.updateMatrixWorld();
    updateSprites(delta);

    renderer.render(scene, camera);
}


/* Three.js Setup */
function handleResize() {
    updateDragSensitivity();

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);
}

function initThree(name) {
    startMusic();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(CONFIG.backgroundColor);

    camera = new THREE.PerspectiveCamera(
        CONFIG.camera.fov,
        window.innerWidth / window.innerHeight,
        CONFIG.camera.near,
        CONFIG.camera.far
    );

    camera.position.set(0, 0, 0);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    lovePage.replaceChildren(renderer.domElement);

    updateDragSensitivity();
    createMusicToggle();
    createSprites(name);
    bindCameraControls();

    window.addEventListener("resize", handleResize, {
        passive: true
    });

    clock.start();
    animate();
}


/* App Entry Logic */
function startLove(name) {
    setNameInUrl(name);
    startMusic();

    intro.style.opacity = "0";
    intro.style.transition = "opacity 1s ease";

    window.setTimeout(() => {
        intro.style.display = "none";
        lovePage.style.display = "block";

        initThree(name);
    }, 1000);
}

function setupIntroEvents() {
    loveButton.addEventListener("click", () => {
        const name = loveNameInput.value.trim() || "عزیزم";

        startLove(name);
    });

    loveNameInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            loveButton.click();
        }
    });
}

function handleSharedLink() {
    const sharedName = getNameFromUrl();

    if (!sharedName) return;

    intro.style.display = "none";
    sharedStart.style.display = "flex";

    sharedPlayButton.addEventListener(
        "click",
        () => {
            sharedStart.style.display = "none";
            lovePage.style.display = "block";

            initThree(sharedName);
        },
        { once: true }
    );
}

/* Initialize */
setupIntroEvents();
handleSharedLink();
