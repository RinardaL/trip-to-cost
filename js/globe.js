// ===========================================================
// TripToCost — 3D destination globe (Three.js, core only)
// Progressive enhancement: if WebGL/module loading fails, the
// static destination chip list in the markup remains fully usable.
// ===========================================================

const DESTINATIONS = [
  { name: "Tokyo & Kyoto, Japan", lat: 35.68, lon: 139.65, href: "tokyo-kyoto" },
  { name: "Amalfi Coast, Italy", lat: 40.63, lon: 14.6, href: "amalfi-coast" },
  { name: "Utah, USA", lat: 38.57, lon: -109.55, href: "utah-national-parks" },
  { name: "Lisbon, Portugal", lat: 38.72, lon: -9.14, href: "lisbon" },
  { name: "Banff, Canada", lat: 51.18, lon: -115.57, href: "banff" },
  { name: "Bali, Indonesia", lat: -8.34, lon: 115.09, href: "bali" },
  { name: "Paris, France", lat: 48.86, lon: 2.35, href: "paris" },
  { name: "New York City, USA", lat: 40.71, lon: -74.01, href: "new-york-city" },
  { name: "Barcelona, Spain", lat: 41.39, lon: 2.17, href: "barcelona" },
  { name: "Athens, Greece", lat: 37.98, lon: 23.73, href: "athens" },
  { name: "Nice, France", lat: 43.70, lon: 7.27, href: "nice" },
  { name: "Milan, Italy", lat: 45.46, lon: 9.19, href: "milano" },
  { name: "Tuscany, Italy", lat: 43.32, lon: 11.33, href: "toscana" },
  { name: "Madeira, Portugal", lat: 32.65, lon: -16.91, href: "madeira" },
  { name: "Sofia, Bulgaria", lat: 42.70, lon: 23.32, href: "sofia" },
  { name: "Budapest, Hungary", lat: 47.50, lon: 19.04, href: "budapest" },
  { name: "Prague, Czech Republic", lat: 50.09, lon: 14.42, href: "prague" },
  { name: "Finnish Lapland", lat: 66.50, lon: 25.73, href: "lapland" },
  { name: "Zermatt, Switzerland", lat: 46.02, lon: 7.75, href: "zermatt" },
  { name: "Bangkok & Andaman Coast, Thailand", lat: 13.75, lon: 100.50, href: "thailand" },
  { name: "Shanghai, China", lat: 31.23, lon: 121.47, href: "shanghai" },
  { name: "Strasbourg, France", lat: 48.58, lon: 7.75, href: "strasbourg" },
  { name: "Kotor, Montenegro", lat: 42.42, lon: 18.77, href: "kotor" },
  { name: "Seville, Spain", lat: 37.39, lon: -5.99, href: "seville" },
  { name: "Zakopane, Poland", lat: 49.30, lon: 19.95, href: "zakopane" },
  { name: "Chamonix, France", lat: 45.92, lon: 6.87, href: "chamonix" },
  { name: "Valletta, Malta", lat: 35.90, lon: 14.51, href: "valletta" },
  { name: "Grindelwald, Switzerland", lat: 46.62, lon: 8.03, href: "grindelwald" },
  { name: "Canary Islands, Spain", lat: 28.29, lon: -16.63, href: "canary-islands" },
  { name: "Edinburgh, Scotland", lat: 55.95, lon: -3.19, href: "edinburgh" },
  { name: "Austrian Alps, Austria", lat: 47.26, lon: 11.39, href: "austrian-alps" },
  { name: "Bansko, Bulgaria", lat: 41.84, lon: 23.49, href: "bansko" },
  { name: "Bruges, Belgium", lat: 51.21, lon: 3.22, href: "bruges" },
  { name: "Copenhagen, Denmark", lat: 55.68, lon: 12.57, href: "copenhagen" },
  { name: "Lauterbrunnen, Switzerland", lat: 46.59, lon: 7.91, href: "lauterbrunnen" },
  { name: "Plitvice Lakes, Croatia", lat: 44.86, lon: 15.58, href: "plitvice-lakes" },
  { name: "Hakone, Japan", lat: 35.23, lon: 139.03, href: "hakone" },
  { name: "Hallstatt, Austria", lat: 47.56, lon: 13.65, href: "hallstatt" },
  { name: "Cortina d'Ampezzo, Italy", lat: 46.54, lon: 12.14, href: "cortina-dampezzo" },
  { name: "Bordeaux, France", lat: 44.84, lon: -0.58, href: "bordeaux" },
  { name: "St. Moritz, Switzerland", lat: 46.50, lon: 9.84, href: "st-moritz" },
  { name: "Val Gardena, Italy", lat: 46.57, lon: 11.68, href: "dolomites" },
  { name: "Marrakech, Morocco", lat: 31.63, lon: -7.99, href: "marrakech" },
  { name: "Tromsø, Norway", lat: 69.65, lon: 18.96, href: "tromso" },
  { name: "Stockholm, Sweden", lat: 59.33, lon: 18.07, href: "stockholm" },
  { name: "Bavaria, Germany", lat: 48.14, lon: 11.58, href: "bavaria" },
  { name: "Zhangye, China", lat: 38.93, lon: 100.45, href: "zhangye" },
  { name: "Lençóis Maranhenses, Brazil", lat: -2.75, lon: -42.83, href: "lencois-maranhenses" },
  { name: "Waitomo, New Zealand", lat: -38.26, lon: 175.10, href: "waitomo" },
  { name: "Cappadocia, Turkey", lat: 38.64, lon: 34.83, href: "cappadocia" },
  { name: "Milos, Greece", lat: 36.69, lon: 24.44, href: "milos" },
  { name: "Mykonos, Greece", lat: 37.45, lon: 25.33, href: "mykonos" },
  { name: "Crete, Greece", lat: 35.34, lon: 25.13, href: "crete" },
  { name: "Abisko, Sweden", lat: 68.35, lon: 18.83, href: "abisko" },
  { name: "Annecy, France", lat: 45.90, lon: 6.13, href: "annecy" },
  { name: "Bangkok & Phuket, Thailand", lat: 7.88, lon: 98.39, href: "bangkok-phuket" },
  { name: "Colmar, France", lat: 48.08, lon: 7.36, href: "colmar" },
  { name: "Dublin, Ireland", lat: 53.35, lon: -6.26, href: "dublin" },
  { name: "Iceland", lat: 64.13, lon: -21.90, href: "iceland" },
  { name: "Interlaken, Switzerland", lat: 46.69, lon: 7.87, href: "interlaken" },
  { name: "Krakow, Poland", lat: 50.06, lon: 19.94, href: "krakow" },
  { name: "Lofoten Islands, Norway", lat: 68.15, lon: 13.61, href: "lofoten" },
  { name: "London, England", lat: 51.51, lon: -0.13, href: "london" },
  { name: "Puglia, Italy", lat: 40.73, lon: 17.58, href: "puglia" },
  { name: "Salzburg, Austria", lat: 47.80, lon: 13.04, href: "salzburg" },
  { name: "Seoul, South Korea", lat: 37.57, lon: 126.98, href: "seoul" },
  { name: "Tenerife, Spain", lat: 28.09, lon: -16.74, href: "tenerife" },
  { name: "Fuji Five Lakes, Japan", lat: 35.50, lon: 138.76, href: "mount-fuji" },
  { name: "Valensole, France", lat: 43.84, lon: 5.99, href: "valensole" },
  { name: "Salar de Uyuni, Bolivia", lat: -20.46, lon: -66.83, href: "salar-de-uyuni" },
  { name: "Vatnajökull, Iceland", lat: 64.25, lon: -15.21, href: "vatnajokull" },
  { name: "Tallinn, Estonia", lat: 59.44, lon: 24.75, href: "tallinn" },
  { name: "Megève, France", lat: 45.86, lon: 6.62, href: "megeve" },
  { name: "Quebec City, Canada", lat: 46.81, lon: -71.21, href: "quebec-city" },
  { name: "Bergen, Norway", lat: 60.39, lon: 5.32, href: "bergen" },
  { name: "Ljubljana, Slovenia", lat: 46.06, lon: 14.51, href: "ljubljana" },
  { name: "Riga, Latvia", lat: 56.95, lon: 24.11, href: "riga" },
  { name: "Madagascar", lat: -18.88, lon: 47.51, href: "madagascar" },
  { name: "Marble Caves, Chile", lat: -46.60, lon: -72.68, href: "marble-caves" },
  { name: "Rio de Janeiro, Brazil", lat: -22.91, lon: -43.17, href: "rio-de-janeiro" },
  { name: "Cusco, Peru", lat: -13.53, lon: -71.97, href: "cusco" },
  { name: "Page, Arizona, USA", lat: 36.91, lon: -111.46, href: "antelope-canyon" },
  { name: "Yoshino, Japan", lat: 34.36, lon: 135.87, href: "yoshino" },
  { name: "Chiang Mai, Thailand", lat: 18.79, lon: 98.99, href: "chiang-mai" },
  { name: "Luang Prabang, Laos", lat: 19.89, lon: 102.13, href: "luang-prabang" },
  { name: "Socotra Island, Yemen", lat: 12.47, lon: 53.82, href: "socotra" },
  { name: "Sedona, USA", lat: 34.87, lon: -111.76, href: "sedona" },
  { name: "Algarve, Portugal", lat: 37.10, lon: -8.40, href: "algarve" },
  { name: "Mauritius", lat: -20.35, lon: 57.55, href: "mauritius" },
  { name: "Serengeti, Tanzania", lat: -2.33, lon: 34.83, href: "serengeti" },
  { name: "Cairo, Egypt", lat: 30.04, lon: 31.24, href: "egypt" },
  { name: "Iguazu Falls, Argentina", lat: -25.68, lon: -54.44, href: "iguazu-falls" },
  { name: "Zhangjiajie, China", lat: 29.12, lon: 110.48, href: "zhangjiajie" },
  { name: "Brussels, Belgium", lat: 50.85, lon: 4.35, href: "brussels" },
  { name: "Oslo, Norway", lat: 59.91, lon: 10.75, href: "oslo" },
  { name: "Mont Saint-Michel, France", lat: 48.64, lon: -1.51, href: "mont-saint-michel" },
  { name: "Singapore", lat: 1.35, lon: 103.82, href: "singapore" },
  { name: "Istanbul, Turkey", lat: 41.01, lon: 28.98, href: "istanbul" },
  { name: "Fes, Morocco", lat: 34.03, lon: -5.00, href: "morocco" },
  { name: "Machu Picchu, Peru", lat: -13.16, lon: -72.55, href: "machu-picchu" },
  { name: "Nepal", lat: 27.72, lon: 85.32, href: "nepal" },
  { name: "Krujë, Albania", lat: 41.33, lon: 19.82, href: "albania" },
  { name: "Berlin, Germany", lat: 52.52, lon: 13.4, href: "berlin" },
  { name: "Chongqing, China", lat: 29.56, lon: 106.55, href: "chongqing" },
  { name: "Vienna, Austria", lat: 48.21, lon: 16.37, href: "vienna" },
  { name: "Nuremberg, Germany", lat: 49.45, lon: 11.08, href: "nuremberg" },
  { name: "Dresden, Germany", lat: 51.05, lon: 13.74, href: "dresden" },
  { name: "Rome, Italy", lat: 41.9, lon: 12.5, href: "rome" },
  { name: "Mardin, Turkey", lat: 37.31, lon: 40.74, href: "mardin" },
  { name: "Borovets, Bulgaria", lat: 42.27, lon: 23.6, href: "borovets" },
  { name: "Beijing, China", lat: 39.9, lon: 116.4, href: "beijing" },
  { name: "Curaçao, Caribbean", lat: 12.17, lon: -68.99, href: "curacao" },
  { name: "Sharm el-Sheikh, Egypt", lat: 27.91, lon: 34.33, href: "sharm-el-sheikh" },
  { name: "San Juan, Puerto Rico", lat: 18.47, lon: -66.12, href: "san-juan" },
  { name: "Alicante, Spain", lat: 38.35, lon: -0.48, href: "alicante" },
  { name: "Sarandë, Albania", lat: 39.87, lon: 20, href: "saranda" },
  { name: "Gran Canaria, Spain", lat: 27.96, lon: -15.6, href: "gran-canaria" },
  { name: "Dubai, United Arab Emirates", lat: 25.2, lon: 55.27, href: "dubai" },
  { name: "Málaga, Spain", lat: 36.72, lon: -4.42, href: "malaga" },
  { name: "Budva, Montenegro", lat: 42.29, lon: 18.84, href: "budva" },
  { name: "Luxembourg City, Luxembourg", lat: 49.61, lon: 6.13, href: "luxembourg" },
  { name: "Dhërmi & Palasë, Albania", lat: 40.15, lon: 19.63, href: "dhermi" },
  { name: "Mostar, Bosnia and Herzegovina", lat: 43.34, lon: 17.81, href: "mostar" },
  { name: "Livigno, Italy", lat: 46.54, lon: 10.14, href: "livigno" },
  { name: "Schladming, Austria", lat: 47.39, lon: 13.69, href: "schladming" },
  { name: "Bardenas Reales, Spain", lat: 42.17, lon: -1.48, href: "bardenas-reales" },
  { name: "Formentera, Spain", lat: 38.7, lon: 1.45, href: "formentera" },
  { name: "Setenil de las Bodegas, Spain", lat: 36.86, lon: -5.18, href: "setenil" },
  { name: "Scottish Highlands, Scotland", lat: 57.2, lon: -4.8, href: "scottish-highlands" },
  { name: "Val Gardena, Italy", lat: 46.56, lon: 11.67, href: "val-gardena-ski" },
  { name: "Whistler, Canada", lat: 50.12, lon: -122.95, href: "whistler" },
  { name: "Kopaonik, Serbia", lat: 43.29, lon: 20.81, href: "kopaonik" },
  { name: "Sarajevo & Jahorina, Bosnia and Herzegovina", lat: 43.73, lon: 18.57, href: "jahorina" },
  { name: "Tbilisi & Gudauri, Georgia", lat: 42.48, lon: 44.48, href: "gudauri" },
  { name: "Niseko, Japan", lat: 42.86, lon: 140.7, href: "niseko" },
  { name: "Uludağ & Bursa, Turkey", lat: 40.07, lon: 29.13, href: "uludag" },
  { name: "Munich, Germany", lat: 48.14, lon: 11.58, href: "munich" },
  { name: "Wild Atlantic Way, Ireland", lat: 52.4, lon: -9.9, href: "wild-atlantic-way" },
  { name: "Pacific Coast Highway, California", lat: 36.2, lon: -121.8, href: "pacific-coast-highway" },
  { name: "North Coast 500, Scotland", lat: 58.1, lon: -4.9, href: "north-coast-500" },
  { name: "Route 66, USA", lat: 35.2, lon: -112, href: "route-66" },
  { name: "Iceland Ring Road, Iceland", lat: 64.9, lon: -18.2, href: "iceland-ring-road" },
  { name: "San Francisco, USA", lat: 37.77, lon: -122.42, href: "san-francisco" },
  { name: "Los Angeles, USA", lat: 34.05, lon: -118.24, href: "los-angeles" },
  { name: "Chicago, USA", lat: 41.88, lon: -87.63, href: "chicago" },
  { name: "Seattle, USA", lat: 47.61, lon: -122.33, href: "seattle" },
  { name: "Austin, USA", lat: 30.27, lon: -97.74, href: "austin" },
  { name: "Denver, USA", lat: 39.74, lon: -104.99, href: "denver" },
  { name: "Las Vegas, USA", lat: 36.17, lon: -115.14, href: "las-vegas" },
  { name: "Miami, USA", lat: 25.76, lon: -80.19, href: "miami" },
  { name: "San Diego, USA", lat: 32.72, lon: -117.16, href: "san-diego" },
  { name: "Washington, DC, USA", lat: 38.91, lon: -77.04, href: "washington-dc" },
  { name: "Tokyo, Japan", lat: 35.68, lon: 139.69, href: "tokyo" },
  { name: "Boston, USA", lat: 42.36, lon: -71.06, href: "boston" },
  { name: "Costa Rica", lat: 10.3, lon: -84.8, href: "costa-rica" },
  { name: "Mexico City, Mexico", lat: 19.43, lon: -99.13, href: "mexico-city" },
  { name: "Yellowstone National Park, USA", lat: 44.43, lon: -110.59, href: "yellowstone" },
  { name: "Vietnam", lat: 16.05, lon: 108.2, href: "vietnam" },
];

// A click/hover within this angular radius of a destination pin counts as
// "on that country/region", not just the tiny pin dot itself.
const HIT_RADIUS_RAD = (12 * Math.PI) / 180;

const EARTH_TEXTURE_URL = "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Earth%27s_City_Lights_by_DMSP%2C_1994-1995_%28large%29.jpg/1920px-Earth%27s_City_Lights_by_DMSP%2C_1994-1995_%28large%29.jpg";

// Soft radial-gradient sprite used for both the destination "stars" and the
// background starfield, generated once at runtime (no extra image request).
function createGlowTexture(THREE, inner, outer) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.35, outer);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// A fixed field of tiny background stars, independent of the globe's own
// rotation, for a realistic "in space" backdrop.
function createStarfield(THREE, scene, texture) {
  const count = 500;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 6 + Math.random() * 3;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    map: texture,
    size: 0.05,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  scene.add(new THREE.Points(geometry, material));
}

function latLonToVector3(lat, lon, radius, THREE) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

async function initGlobe() {
  const container = document.getElementById("globeCanvas");
  if (!container) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let THREE;
  try {
    THREE = await import("https://unpkg.com/three@0.160.0/build/three.module.js");
  } catch (e) {
    container.closest(".globe-visual").classList.add("globe-fallback");
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    container.closest(".globe-visual").classList.add("globe-fallback");
    return;
  }

  const emeraldDark = 0x064e3b;
  const mint = 0xc6a875;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.z = 3.1;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  function sizeToContainer() {
    const size = container.clientWidth;
    renderer.setSize(size, size);
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  }
  sizeToContainer();

  const group = new THREE.Group();
  scene.add(group);

  // Earth map sphere: real, correctly-projected equirectangular photography,
  // so every country/continent is where it actually is on the pin layout.
  const earthTexture = await new Promise((resolve) => {
    new THREE.TextureLoader().load(EARTH_TEXTURE_URL, resolve, undefined, () => resolve(null));
  });

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.98, 48, 32),
    earthTexture
      ? new THREE.MeshBasicMaterial({ map: earthTexture })
      : new THREE.MeshBasicMaterial({ color: emeraldDark, transparent: true, opacity: 0.25 })
  );
  group.add(core);

  // Outer atmosphere glow
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1.06, 24, 18),
    new THREE.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.1, side: THREE.BackSide })
  );
  group.add(glow);

  // Fixed background starfield (in the scene, not the rotating group), for a
  // realistic night-sky backdrop behind the globe.
  const starTexture = createGlowTexture(THREE, "rgba(255,255,255,1)", "rgba(255,255,255,0.6)");
  createStarfield(THREE, scene, starTexture);

  // Destination pins: soft glowing sprites that twinkle like stars, always
  // facing the camera regardless of globe rotation.
  const pinGlowTexture = createGlowTexture(THREE, "rgba(255,255,255,1)", "rgba(156,157,112,0.65)");
  const pinMeshes = [];
  DESTINATIONS.forEach((dest) => {
    const pos = latLonToVector3(dest.lat, dest.lon, 1.02, THREE);
    const pin = new THREE.Sprite(new THREE.SpriteMaterial({
      map: pinGlowTexture,
      color: 0xffffff,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    pin.position.copy(pos);
    pin.scale.setScalar(0.15);
    pin.userData.dest = dest;
    pin.userData.twinklePhase = Math.random() * Math.PI * 2;
    pin.userData.twinkleSpeed = 1 + Math.random() * 1.2;
    group.add(pin);
    pinMeshes.push(pin);
  });

  // Finds the destination nearest a given point in the group's local space
  // (works for both pin hits and general sphere-surface hits), so clicking
  // anywhere within a country's general area, not just the exact pin dot,
  // still navigates to that trip.
  function nearestDestination(localPoint) {
    let best = null;
    let bestAngle = Infinity;
    pinMeshes.forEach((pin) => {
      const angle = localPoint.angleTo(pin.position);
      if (angle < bestAngle) {
        bestAngle = angle;
        best = pin.userData.dest;
      }
    });
    return bestAngle <= HIT_RADIUS_RAD ? best : null;
  }

  // ---------- Tooltip (HTML overlay, projected from 3D) ----------
  const tooltip = document.createElement("div");
  tooltip.className = "globe-tooltip";
  container.appendChild(tooltip);
  let hoveredDest = null;

  function updateTooltipPosition(localPoint) {
    const vector = localPoint.clone().applyMatrix4(group.matrixWorld).project(camera);
    const x = (vector.x * 0.5 + 0.5) * container.clientWidth;
    const y = (-vector.y * 0.5 + 0.5) * container.clientHeight;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }

  // ---------- Pointer interaction: drag to rotate, click a pin or nearby country to navigate ----------
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const raycastTargets = [core, ...pinMeshes];
  let isDragging = false;
  let dragMoved = false;
  let lastX = 0, lastY = 0;
  let autoRotateResumeAt = 0;

  function setPointerFromEvent(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return { clientX, clientY };
  }

  function onPointerDown(e) {
    isDragging = true;
    dragMoved = false;
    const { clientX, clientY } = setPointerFromEvent(e);
    lastX = clientX;
    lastY = clientY;
  }

  function onPointerMove(e) {
    const { clientX, clientY } = setPointerFromEvent(e);

    if (isDragging) {
      const dx = clientX - lastX;
      const dy = clientY - lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
      group.rotation.y += dx * 0.006;
      group.rotation.x = Math.max(-0.6, Math.min(0.6, group.rotation.x + dy * 0.006));
      lastX = clientX;
      lastY = clientY;
      autoRotateResumeAt = performance.now() + 2200;
      renderer.domElement.style.cursor = "grabbing";
      return;
    }

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(raycastTargets);
    let dest = null;
    let localPoint = null;
    if (hits.length) {
      const hit = hits[0];
      if (hit.object.userData.dest) {
        dest = hit.object.userData.dest;
        localPoint = hit.object.position;
      } else {
        localPoint = group.worldToLocal(hit.point.clone());
        dest = nearestDestination(localPoint);
      }
    }

    if (dest) {
      renderer.domElement.style.cursor = "pointer";
      if (hoveredDest !== dest) {
        hoveredDest = dest;
        tooltip.textContent = dest.name;
        tooltip.classList.add("is-visible");
      }
      updateTooltipPosition(localPoint);
    } else if (hoveredDest) {
      hoveredDest = null;
      tooltip.classList.remove("is-visible");
      renderer.domElement.style.cursor = "grab";
    }
  }

  function onPointerUp() {
    if (isDragging && !dragMoved && hoveredDest) {
      window.location.href = hoveredDest.href;
    }
    isDragging = false;
    renderer.domElement.style.cursor = hoveredDest ? "pointer" : "grab";
  }

  renderer.domElement.style.cursor = "grab";
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);

  // ---------- Resize ----------
  if ("ResizeObserver" in window) {
    new ResizeObserver(sizeToContainer).observe(container);
  } else {
    window.addEventListener("resize", sizeToContainer);
  }

  // ---------- Visibility-gated render loop ----------
  let isVisible = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
    }, { threshold: 0.05 }).observe(container);
  }

  function animate(now) {
    requestAnimationFrame(animate);
    if (!isVisible) return;

    if (!prefersReducedMotion && !isDragging && now > autoRotateResumeAt) {
      group.rotation.y += 0.0016;
    }

    if (!prefersReducedMotion) {
      const t = now * 0.001;
      pinMeshes.forEach((pin) => {
        const twinkle = 0.5 + 0.5 * Math.sin(t * pin.userData.twinkleSpeed + pin.userData.twinklePhase);
        pin.scale.setScalar(0.15 * (0.8 + 0.35 * twinkle));
        pin.material.opacity = 0.65 + 0.35 * twinkle;
      });
    }

    renderer.render(scene, camera);
    if (hoveredDest) {
      const pin = pinMeshes.find((p) => p.userData.dest === hoveredDest);
      if (pin) updateTooltipPosition(pin.position);
    }
  }
  requestAnimationFrame(animate);

  container.closest(".globe-visual").classList.add("globe-ready");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGlobe);
} else {
  initGlobe();
}
