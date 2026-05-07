const SAVE_KEY = "GEOMEASURE_QUEST_SAVE";
window.__GMQ_APP_LOADED = true;
window.__GMQ_STAGE = "script-evaluated";
window.__GMQ_INIT_COMPLETE = false;

let initStage = "not-started";

const fallbackDataset = {
  benchmark: {
    id: "BM01",
    elevation: 100.0,
    backsight: 1.5
  },
  staPoints: [
    {
      id: "STA000",
      name: "STA 0+000",
      chainage: 0,
      designElevation: 100.0,
      existingElevation: 100.032,
      trueFS: 1.468,
      position: { x: -8, z: 0 }
    },
    {
      id: "STA025",
      name: "STA 0+025",
      chainage: 25,
      designElevation: 100.125,
      existingElevation: 100.078,
      trueFS: 1.422,
      position: { x: -4, z: 0 }
    },
    {
      id: "STA050",
      name: "STA 0+050",
      chainage: 50,
      designElevation: 100.25,
      existingElevation: 100.318,
      trueFS: 1.182,
      position: { x: 0, z: 0 }
    },
    {
      id: "STA075",
      name: "STA 0+075",
      chainage: 75,
      designElevation: 100.375,
      existingElevation: 100.292,
      trueFS: 1.208,
      position: { x: 4, z: 0 }
    },
    {
      id: "STA100",
      name: "STA 0+100",
      chainage: 100,
      designElevation: 100.5,
      existingElevation: 100.612,
      trueFS: 0.888,
      position: { x: 8, z: 0 }
    }
  ]
};

const totalStationDataset = {
  occupiedPoint: {
    id: "ST01",
    type: "Occupied Point",
    x: 500000.0,
    y: 9130000.0,
    z: 100.0
  },
  backsight: {
    id: "BS01",
    type: "Backsight",
    x: 500050.0,
    y: 9130025.0,
    z: 100.12
  },
  detailPoints: [
    {
      id: "P001",
      type: "Road Edge",
      x: 500030.0,
      y: 9130010.0,
      z: 99.85
    },
    {
      id: "P002",
      type: "Building Corner 1",
      x: 500040.0,
      y: 9130030.0,
      z: 100.3
    },
    {
      id: "P003",
      type: "Building Corner 2",
      x: 500055.0,
      y: 9130030.0,
      z: 100.3
    },
    {
      id: "P004",
      type: "Building Corner 3",
      x: 500055.0,
      y: 9130045.0,
      z: 100.3
    },
    {
      id: "P005",
      type: "Building Corner 4",
      x: 500040.0,
      y: 9130045.0,
      z: 100.3
    },
    {
      id: "P006",
      type: "Parcel Boundary",
      x: 500020.0,
      y: 9130040.0,
      z: 99.95
    }
  ]
};

const droneMissionDataset = {
  ideal: {
    altitude: 80,
    frontOverlap: 80,
    sideOverlap: 70,
    gcpCount: 5
  },
  mappingArea: {
    width: 10,
    height: 7,
    center: { x: 6, z: -6 }
  },
  gcps: [
    { id: "GCP01", x: 2, z: -9 },
    { id: "GCP02", x: 10, z: -9 },
    { id: "GCP03", x: 2, z: -3 },
    { id: "GCP04", x: 10, z: -3 },
    { id: "GCP05", x: 6, z: -6 }
  ]
};

const lidarMissionDataset = {
  area: {
    center: { x: -4, z: -6 },
    width: 9,
    height: 6
  },
  classes: ["ground", "building", "vegetation", "noise"],
  pointCount: {
    ground: 60,
    building: 35,
    vegetation: 35,
    noise: 20
  }
};

const gameState = {
  money: 0,
  reputation: 0,
  projectLevel: 1,
  completedRuns: 0,
  lastResults: null,
  logHistory: [],
  benchmark: null,
  staPoints: [],
  selectedSTAIndex: 0,
  contractActive: false,
  contractStatus: "Ready",
  measurements: {},
  currentAnalysis: null,
  latestCalculation: null,
  summaryOpen: false,
  contractFinalized: false,
  unlockedOutputs: [],
  completedOutputs: [],
  totalStationMissionActive: false,
  totalStationSelectedPointId: "BS01",
  totalStationPointResults: {},
  totalStationLastResults: null,
  droneMissionActive: false,
  droneLastResult: null,
  lidarMissionActive: false,
  lidarLastResult: null,
  lidarViewMode: "dsm"
};

const dom = {};

let scene;
let camera;
let renderer;
let player;
let waterpass;
let levellingRod;
let totalStationInstrument;
let benchmarkMarker;
let roadMesh;
let animationFrameId;
let sceneContainerRect;
let miniMapContext;
let lidarPointCloudCache = null;

const sceneObjects = {
  staMarkers: [],
  waterpassOutputGroup: null,
  totalStationSetupGroup: null,
  totalStationOutputGroup: null,
  totalStationMarkers: [],
  droneSetupGroup: null,
  droneOutputGroup: null,
  lidarSetupGroup: null,
  lidarOutputGroup: null
};

const inputState = {
  forward: false,
  backward: false,
  left: false,
  right: false
};

const cameraState = {
  yaw: Math.PI,
  pitch: 0.55,
  distance: 15,
  dragging: false,
  lastX: 0,
  lastY: 0
};

const movementConfig = {
  speed: 0.11
};

function requireElement(id) {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing DOM element: #${id}`);
  }
  return element;
}

function setInitStage(stage) {
  initStage = stage;
  window.__GMQ_STAGE = stage;
  console.log("[GeoMeasure Init]", stage);
  const debugBox = document.getElementById("init-debug-box");
  if (debugBox) {
    debugBox.textContent = `app.js loaded. Init stage: ${stage}`;
    debugBox.classList.remove("warning", "error");
  }
}

function showInitError(error) {
  console.error("[GeoMeasure Init Error]", error);
  const debugBox = document.getElementById("init-debug-box");
  if (debugBox) {
    debugBox.textContent = `Init failed at: ${initStage}. Error: ${error.message}`;
    debugBox.classList.remove("warning");
    debugBox.classList.add("error");
  }
}

function showLiveServerWarning() {
  if (window.location.protocol !== "file:") {
    return;
  }

  const debugBox = document.getElementById("init-debug-box");
  console.warn("Please run with Live Server for full dataset loading.");
  if (debugBox) {
    debugBox.textContent = "Please run with Live Server for full dataset loading.";
    debugBox.classList.add("warning");
  }
}

window.addEventListener("error", (event) => {
  const message = event?.error?.message || event?.message || "Unknown script error.";
  showInitError(new Error(message));
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event?.reason?.message || String(event?.reason || "Unknown promise rejection.");
  showInitError(new Error(reason));
});

function formatNumber(value, digits = 3) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "-";
  }
  return Number(value).toFixed(digits);
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function elevationToSceneY(elevation) {
  const benchmarkElevation = gameState.benchmark?.elevation ?? 100;
  return 0.24 + (elevation - benchmarkElevation) * 1.85;
}

function getTotalStationMissionPoints() {
  return [totalStationDataset.backsight, ...totalStationDataset.detailPoints];
}

function getTotalStationPointById(pointId) {
  if (totalStationDataset.occupiedPoint.id === pointId) {
    return totalStationDataset.occupiedPoint;
  }
  if (totalStationDataset.backsight.id === pointId) {
    return totalStationDataset.backsight;
  }
  return totalStationDataset.detailPoints.find((point) => point.id === pointId) || null;
}

function isTotalStationUnlocked() {
  return gameState.unlockedOutputs.includes("levelled_road");
}

function isDroneUnlocked() {
  return gameState.unlockedOutputs.includes("ts_building_model");
}

function isLidarUnlocked() {
  return gameState.completedOutputs.includes("drone_orthomosaic");
}

function mapSurveyCoordinateToScene(point) {
  const origin = { x: -12, z: -8 };
  const scale = 0.16;
  const occupied = totalStationDataset.occupiedPoint;
  return {
    x: origin.x + (point.x - occupied.x) * scale,
    y: 0.18 + (point.z - occupied.z) * 1.65,
    z: origin.z + (point.y - occupied.y) * scale
  };
}

async function initGame() {
  try {
    showLiveServerWarning();

    setInitStage("initGame-started");

    setInitStage("cacheDOM");
    cacheDOM();
    miniMapContext = dom.miniMap.getContext("2d");
    console.log("initGame started");
    console.log("Three loaded:", !!window.THREE);
    console.log("scene container:", dom.sceneContainer);

    setInitStage("bindUI");
    bindUI();

    setInitStage("loadGame");
    loadGame();

    setInitStage("loadDataset");
    await loadDataset();

    setInitStage("initThreeScene");
    initThreeScene();

    setInitStage("createProjectSite");
    createProjectSite();
    createDebugCube();

    setInitStage("createPlayer");
    createPlayer();
    updateCameraPosition();

    setInitStage("createWaterpass");
    createWaterpass();

    setInitStage("createLevellingRod");
    createLevellingRod();

    setInitStage("createSTAObjects");
    createSTAObjects();

    setInitStage("createTotalStationSetup");
    try {
      createTotalStationSetup();
    } catch (error) {
      console.error("Total Station setup failed during init:", error);
      addLog("Total Station preview failed to initialize. Waterpass scene stays active while setup falls back.");
    }

    setInitStage("selectSTA");
    selectSTA(gameState.selectedSTAIndex);

    setInitStage("updateUI");
    updateHUD();
    updateContractBoard();
    updateCurrentAnalysis();
    updateProgress();
    updateMiniMap();
    updateUnlockedOutputs();
    updateTotalStationToolStatus();
    updateTotalStationResultPanel();
    updateDroneToolStatus();
    updateLidarToolStatus();
    renderSurveyOutputPanel();
    restoreLogHistory();

    setInitStage("restoreOutputs");
    addLog("System online. Contract board synced with Nayan City synthetic route.");
    if (gameState.lastResults) {
      addLog("Previous mission summary found in local storage. Start a new contract when ready.");
    }
    if (gameState.lastResults && gameState.unlockedOutputs.includes("levelled_road")) {
      showWaterpassOutput(gameState.lastResults);
    }
    if (gameState.totalStationLastResults && gameState.unlockedOutputs.includes("ts_building_model")) {
      showTotalStationOutput(gameState.totalStationLastResults);
    }
    if (gameState.droneLastResult && gameState.unlockedOutputs.includes("drone_orthomosaic")) {
      showDroneOutput(gameState.droneLastResult.score, gameState.droneLastResult);
    } else if (isDroneUnlocked()) {
      clearDroneOutput();
      createDronePreview(droneMissionDataset.ideal.gcpCount, 85);
    }
    if (gameState.lidarLastResult && (gameState.unlockedOutputs.includes("lidar_dtm_dsm") || gameState.completedOutputs.includes("lidar_dtm_dsm"))) {
      showLidarOutput(gameState.lidarLastResult.score, gameState.lidarLastResult);
    } else if (isLidarUnlocked()) {
      clearLidarOutput();
      createLidarPreview();
    }

    setInitStage("handleResize");
    handleResize();

    setInitStage("animate");
    animate();

    setInitStage("complete");
    window.__GMQ_INIT_COMPLETE = true;
  } catch (error) {
    showInitError(error);
    renderInitFailure(error?.message || "Unknown startup error.");
    return;
  }
}

function cacheDOM() {
  dom.moneyValue = requireElement("money-value");
  dom.reputationValue = requireElement("reputation-value");
  dom.levelValue = requireElement("level-value");
  dom.contractStatusBadge = document.getElementById("contract-status-badge");
  dom.bmElevation = document.getElementById("bm-elevation");
  dom.currentStaName = document.getElementById("current-sta-name");
  dom.designElevation = document.getElementById("design-elevation");
  dom.progressFill = document.getElementById("progress-fill");
  dom.progressCounter = document.getElementById("progress-counter");
  dom.progressPercent = document.getElementById("progress-percent");
  dom.sceneStaChip = document.getElementById("scene-sta-chip");
  dom.logList = document.getElementById("log-list");
  dom.tsToolBadge = document.getElementById("ts-tool-badge");
  dom.tsToolStatusText = document.getElementById("ts-tool-status-text");
  dom.tsToolDescription = document.getElementById("ts-tool-description");
  dom.tsToolProgress = document.getElementById("ts-tool-progress");
  dom.tsToolTarget = document.getElementById("ts-tool-target");
  dom.startTSMissionBtn = document.getElementById("start-ts-mission-btn");
  dom.openTSPanelBtn = document.getElementById("open-ts-panel-btn");
  dom.droneToolBadge = document.getElementById("drone-tool-badge");
  dom.droneToolDescription = document.getElementById("drone-tool-description");
  dom.droneToolStatusText = document.getElementById("drone-tool-status-text");
  dom.droneToolProgress = document.getElementById("drone-tool-progress");
  dom.startDroneMissionBtn = document.getElementById("start-drone-mission-btn");
  dom.openDronePanelBtn = document.getElementById("open-drone-panel-btn");
  dom.lidarToolBadge = document.getElementById("lidar-tool-badge");
  dom.lidarToolDescription = document.getElementById("lidar-tool-description");
  dom.lidarToolStatusText = document.getElementById("lidar-tool-status-text");
  dom.lidarToolProgress = document.getElementById("lidar-tool-progress");
  dom.startLidarMissionBtn = document.getElementById("start-lidar-mission-btn");
  dom.openLidarPanelBtn = document.getElementById("open-lidar-panel-btn");
  dom.analysisBS = document.getElementById("analysis-bs");
  dom.analysisFS = document.getElementById("analysis-fs");
  dom.analysisElevation = document.getElementById("analysis-elevation");
  dom.analysisDecision = document.getElementById("analysis-decision");
  dom.outputStatusBadge = document.getElementById("output-status-badge");
  dom.surveyOutputPanel = document.getElementById("survey-output-panel");
  dom.tsResultTarget = document.getElementById("ts-result-target");
  dom.tsResultRating = document.getElementById("ts-result-rating");
  dom.tsResultError = document.getElementById("ts-result-error");
  dom.tsResultProgress = document.getElementById("ts-result-progress");
  dom.calculationModal = requireElement("calculation-modal");
  dom.tsModal = document.getElementById("ts-modal");
  dom.droneModal = document.getElementById("drone-modal");
  dom.lidarModal = document.getElementById("lidar-modal");
  dom.tsSummaryModal = document.getElementById("ts-summary-modal");
  dom.summaryModal = requireElement("summary-modal");
  dom.calcCurrentSTA = document.getElementById("calc-current-sta");
  dom.calcDesignElevation = document.getElementById("calc-design-elevation");
  dom.bsInput = document.getElementById("bs-input");
  dom.fsInput = document.getElementById("fs-input");
  dom.trueFSHint = document.getElementById("true-fs-hint");
  dom.calcWarning = document.getElementById("calc-warning");
  dom.resultHI = document.getElementById("result-hi");
  dom.resultElevation = document.getElementById("result-elevation");
  dom.resultError = document.getElementById("result-error");
  dom.resultDecision = document.getElementById("result-decision");
  dom.resultRating = document.getElementById("result-rating");
  dom.resultScore = document.getElementById("result-score");
  dom.sceneContainer = requireElement("scene-container");
  dom.miniMap = requireElement("mini-map");
  dom.tsCurrentTarget = document.getElementById("ts-current-target");
  dom.tsCurrentType = document.getElementById("ts-current-type");
  dom.tsModalProgress = document.getElementById("ts-modal-progress");
  dom.tsTargetList = document.getElementById("ts-target-list");
  dom.tsXInput = document.getElementById("ts-x-input");
  dom.tsYInput = document.getElementById("ts-y-input");
  dom.tsZInput = document.getElementById("ts-z-input");
  dom.tsAutoFillBtn = document.getElementById("ts-auto-fill-btn");
  dom.tsWarning = document.getElementById("ts-warning");
  dom.tsHorizontalError = document.getElementById("ts-horizontal-error");
  dom.tsVerticalError = document.getElementById("ts-vertical-error");
  dom.tsTotalError = document.getElementById("ts-total-error");
  dom.tsRating = document.getElementById("ts-rating");
  dom.tsScore = document.getElementById("ts-score");
  dom.summaryTitle = document.getElementById("summary-title");
  dom.summaryTotalSTA = document.getElementById("summary-total-sta");
  dom.summaryAverageError = document.getElementById("summary-average-error");
  dom.summaryAverageScore = document.getElementById("summary-average-score");
  dom.summaryMoneyEarned = document.getElementById("summary-money-earned");
  dom.summaryReputationGained = document.getElementById("summary-reputation-gained");
  dom.summaryTableBody = document.getElementById("summary-table-body");
  dom.tsSummaryTitle = document.getElementById("ts-summary-title");
  dom.tsSummaryTotal = document.getElementById("ts-summary-total");
  dom.tsSummaryAverageError = document.getElementById("ts-summary-average-error");
  dom.tsSummaryAverageScore = document.getElementById("ts-summary-average-score");
  dom.tsSummaryBuilding = document.getElementById("ts-summary-building");
  dom.tsSummaryTableBody = document.getElementById("ts-summary-table-body");
  dom.droneAltitudeInput = document.getElementById("drone-altitude-input");
  dom.droneFrontOverlapInput = document.getElementById("drone-front-overlap-input");
  dom.droneSideOverlapInput = document.getElementById("drone-side-overlap-input");
  dom.droneGCPInput = document.getElementById("drone-gcp-input");
  dom.droneAutofillBtn = document.getElementById("drone-autofill-btn");
  dom.droneCalculateBtn = document.getElementById("drone-calculate-btn");
  dom.droneWarning = document.getElementById("drone-warning");
  dom.droneScore = document.getElementById("drone-score");
  dom.droneRating = document.getElementById("drone-rating");
  dom.droneCoverageQuality = document.getElementById("drone-coverage-quality");
  dom.droneOutputDescription = document.getElementById("drone-output-description");
  dom.droneNotes = document.getElementById("drone-notes");
  dom.lidarGroundToggle = document.getElementById("lidar-ground-toggle");
  dom.lidarBuildingToggle = document.getElementById("lidar-building-toggle");
  dom.lidarVegetationToggle = document.getElementById("lidar-vegetation-toggle");
  dom.lidarRemoveNoiseToggle = document.getElementById("lidar-remove-noise-toggle");
  dom.lidarAutofillBtn = document.getElementById("lidar-autofill-btn");
  dom.lidarCalculateBtn = document.getElementById("lidar-calculate-btn");
  dom.lidarWarning = document.getElementById("lidar-warning");
  dom.lidarScore = document.getElementById("lidar-score");
  dom.lidarRating = document.getElementById("lidar-rating");
  dom.lidarNoiseStatus = document.getElementById("lidar-noise-status");
  dom.lidarDTMQuality = document.getElementById("lidar-dtm-quality");
  dom.lidarDSMQuality = document.getElementById("lidar-dsm-quality");
  dom.lidarOutputDescription = document.getElementById("lidar-output-description");
  dom.lidarShowDSMBtn = document.getElementById("lidar-show-dsm-btn");
  dom.lidarShowDTMBtn = document.getElementById("lidar-show-dtm-btn");
}

function bindUI() {
  requireElement("new-contract-btn").addEventListener("click", resetContract);
  document.getElementById("summary-new-contract-btn").addEventListener("click", resetContract);
  requireElement("use-waterpass-btn").addEventListener("click", openCalculationPanel);
  requireElement("open-calculation-btn").addEventListener("click", openCalculationPanel);
  document.getElementById("prev-sta-btn").addEventListener("click", prevSTA);
  document.getElementById("next-sta-btn").addEventListener("click", nextSTA);
  document.getElementById("close-calculation-btn").addEventListener("click", closeCalculationPanel);
  document.getElementById("calculate-btn").addEventListener("click", calculateMeasurement);
  document.getElementById("close-summary-btn").addEventListener("click", closeSummary);
  document.getElementById("summary-close-btn").addEventListener("click", closeSummary);
  document.getElementById("export-csv-btn").addEventListener("click", exportCSV);
  dom.startTSMissionBtn.addEventListener("click", startTotalStationMission);
  dom.openTSPanelBtn.addEventListener("click", openTotalStationPanel);
  document.getElementById("close-ts-btn").addEventListener("click", closeTotalStationPanel);
  dom.tsAutoFillBtn.addEventListener("click", autoFillTotalStationTargetCoordinates);
  document.getElementById("ts-calculate-btn").addEventListener("click", calculateTotalStationMeasurement);
  document.getElementById("close-ts-summary-btn").addEventListener("click", closeTotalStationSummary);
  document.getElementById("ts-summary-close-btn").addEventListener("click", closeTotalStationSummary);
  document.getElementById("ts-summary-restart-btn").addEventListener("click", startTotalStationMission);
  dom.startDroneMissionBtn.addEventListener("click", startDroneMission);
  dom.openDronePanelBtn.addEventListener("click", openDronePanel);
  document.getElementById("close-drone-btn").addEventListener("click", closeDronePanel);
  dom.droneAutofillBtn.addEventListener("click", autoFillDroneParams);
  dom.droneCalculateBtn.addEventListener("click", calculateDroneMission);
  dom.startLidarMissionBtn.addEventListener("click", startLidarMission);
  dom.openLidarPanelBtn.addEventListener("click", openLidarPanel);
  document.getElementById("close-lidar-btn").addEventListener("click", closeLidarPanel);
  dom.lidarAutofillBtn.addEventListener("click", autoFillLidarClassification);
  dom.lidarCalculateBtn.addEventListener("click", calculateLidarMission);
  dom.lidarShowDSMBtn.addEventListener("click", toggleDSMView);
  dom.lidarShowDTMBtn.addEventListener("click", toggleDTMView);
  window.addEventListener("resize", handleResize);
  handleKeyboard();
  handleMouseCamera();
}

async function loadDataset() {
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2500);
    const response = await fetch("./data/sta_data.json", { signal: controller.signal });
    window.clearTimeout(timeoutId);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    gameState.benchmark = data.benchmark;
    gameState.staPoints = data.staPoints;
  } catch (error) {
    gameState.benchmark = fallbackDataset.benchmark;
    gameState.staPoints = fallbackDataset.staPoints;
    addLog(`JSON dataset unavailable. Using built-in fallback dataset for stable demo mode. (${error.message})`);
  }
}

function initThreeScene() {
  if (!window.THREE) {
    throw new Error("Three.js is not loaded. Check CDN script order or internet connection.");
  }

  if (!dom.sceneContainer) {
    throw new Error("scene-container not found.");
  }

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06111e);
  scene.fog = new THREE.Fog(0x06111e, 18, 48);

  const width = dom.sceneContainer.clientWidth || 900;
  const height = dom.sceneContainer.clientHeight || 600;

  camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 200);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = false;
  dom.sceneContainer.appendChild(renderer.domElement);
  console.log("renderer canvas appended:", !!renderer.domElement);

  const ambientLight = new THREE.AmbientLight(0x76b9ff, 1.7);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0x9fe8ff, 1.8);
  sunLight.position.set(10, 18, 8);
  scene.add(sunLight);

  const sideLight = new THREE.PointLight(0x5affc0, 1.4, 18, 2);
  sideLight.position.set(-10, 8, 4);
  scene.add(sideLight);
}

function renderInitFailure(message) {
  if (dom.sceneContainer) {
    dom.sceneContainer.innerHTML = `
      <div style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;color:#e7f8ff;z-index:3;background:linear-gradient(180deg, rgba(8, 18, 31, 0.88), rgba(3, 10, 18, 0.92));text-align:center;">
        <div>
          <strong style="display:block;font-size:1.15rem;color:#ffb866;margin-bottom:10px;">Scene initialization failed</strong>
          <span style="display:block;max-width:520px;line-height:1.6;color:#dceef7;">${message}</span>
          <span style="display:block;margin-top:12px;color:#56e8ff;">Open browser console to inspect the exact runtime error.</span>
        </div>
      </div>
    `;
  }

  if (dom.miniMap) {
    const ctx = dom.miniMap.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, dom.miniMap.width, dom.miniMap.height);
      ctx.fillStyle = "#06111e";
      ctx.fillRect(0, 0, dom.miniMap.width, dom.miniMap.height);
      ctx.fillStyle = "#ffb866";
      ctx.font = "700 18px Rajdhani, sans-serif";
      ctx.fillText("Mini Map Error", 18, 32);
      ctx.fillStyle = "#d8edf8";
      ctx.font = "12px Space Grotesk, sans-serif";
      ctx.fillText("Check browser console for init error.", 18, 56);
    }
  }
}

function createDebugCube() {
  const cube = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({
      color: 0x56e8ff,
      emissive: 0x113344
    })
  );
  cube.position.set(0, 1, 0);
  cube.name = "debugSceneCube";
  scene.add(cube);
}

function createProjectSite() {
  const groundGeometry = new THREE.PlaneGeometry(42, 28, 1, 1);
  const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x123523,
    roughness: 0.95,
    metalness: 0.05
  });
  const ground = new THREE.Mesh(groundGeometry, groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const roadGeometry = new THREE.BoxGeometry(22, 0.16, 4.8);
  const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0x243443,
    roughness: 0.82,
    metalness: 0.12
  });
  roadMesh = new THREE.Mesh(roadGeometry, roadMaterial);
  roadMesh.position.y = 0.08;
  scene.add(roadMesh);

  for (let i = -5; i <= 5; i += 1) {
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.02, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xfff09a, emissive: 0x665f21 })
    );
    dash.position.set(i * 2, 0.17, 0);
    scene.add(dash);
  }

  const bmGroup = new THREE.Group();
  const bmBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 0.4, 18),
    new THREE.MeshStandardMaterial({ color: 0x28bb66, emissive: 0x0b4d24 })
  );
  const bmPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 1.5, 12),
    new THREE.MeshStandardMaterial({ color: 0xc5fadb, emissive: 0x1f5c32 })
  );
  bmPole.position.y = 0.95;
  bmGroup.add(bmBase, bmPole);
  bmGroup.position.set(-11.5, 0.2, 3.4);
  benchmarkMarker = bmGroup;
  scene.add(bmGroup);

  const boardGroup = new THREE.Group();
  const boardStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 2.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x61758b })
  );
  boardStand.position.y = 1.2;
  const boardFace = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.6, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x122b44, emissive: 0x081622 })
  );
  boardFace.position.set(0, 2.2, 0);
  boardGroup.add(boardStand, boardFace);
  boardGroup.position.set(10.5, 0, 5.6);
  scene.add(boardGroup);

  const debugSceneCube = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.8, 0.8),
    new THREE.MeshStandardMaterial({ color: 0xff5f94, emissive: 0x4a1830 })
  );
  debugSceneCube.position.set(0, 1, 0);
  debugSceneCube.name = "debugSceneCube";
  scene.add(debugSceneCube);

  createEnvironmentObjects();
}

function createEnvironmentObjects() {
  const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x1f6d3d, roughness: 0.9 });
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x68452b, roughness: 1 });
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x7e95aa, roughness: 0.65 });
  const coneMaterial = new THREE.MeshStandardMaterial({ color: 0xff9955, emissive: 0x552211 });

  const treePositions = [
    [-14, -6],
    [-7, 7],
    [6, -7],
    [13, 6],
    [0, 8]
  ];

  treePositions.forEach(([x, z]) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.4, 8), trunkMaterial);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.8, 10), treeMaterial);
    trunk.position.set(x, 0.7, z);
    crown.position.set(x, 2.1, z);
    scene.add(trunk, crown);
  });

  const polePositions = [
    [-10, -4],
    [-2, -4.4],
    [7, -4.1]
  ];

  polePositions.forEach(([x, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 10), poleMaterial);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xc6ffff, emissive: 0x58b2d2 })
    );
    pole.position.set(x, 1.4, z);
    lamp.position.set(x, 2.8, z);
    scene.add(pole, lamp);
  });

  for (let i = 0; i < 4; i += 1) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.6, 10), coneMaterial);
    cone.position.set(-5 + i * 3.4, 0.3, 2.9);
    scene.add(cone);
  }
}

function createPlayer() {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.8, 16),
    new THREE.MeshStandardMaterial({ color: 0x2fdfff, emissive: 0x0d4d6b })
  );
  base.position.y = 0.4;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xbef8ff, emissive: 0x2e8093 })
  );
  cap.position.y = 0.95;
  group.add(base, cap);
  group.position.set(-10, 0, 5.6);
  player = group;
  scene.add(group);
}

function createSTAObjects() {
  sceneObjects.staMarkers.forEach((marker) => scene.remove(marker));
  sceneObjects.staMarkers = [];

  gameState.staPoints.forEach((point, index) => {
    const group = new THREE.Group();
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18),
      new THREE.MeshStandardMaterial({ color: 0xc2a739, emissive: 0x4f3b12 })
    );
    pedestal.position.y = 0.13;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 1.65, 10),
      new THREE.MeshStandardMaterial({ color: 0xffee95, emissive: 0x6c631b })
    );
    pole.position.y = 0.95;
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xffee95, emissive: 0x62571c })
    );
    tip.position.y = 1.82;

    group.add(pedestal, pole, tip);
    group.position.set(point.position.x, 0, point.position.z);
    group.userData.index = index;
    scene.add(group);
    sceneObjects.staMarkers.push(group);
  });

  refreshSTAVisuals();
}

function createWaterpass() {
  const group = new THREE.Group();
  const legMaterial = new THREE.MeshStandardMaterial({ color: 0x927858, roughness: 0.88 });
  const scopeMaterial = new THREE.MeshStandardMaterial({ color: 0x73ff9e, emissive: 0x123d20 });

  const legs = [
    [-0.35, -0.35],
    [0.35, -0.35],
    [0, 0.35]
  ];

  legs.forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.1, 8), legMaterial);
    leg.position.set(x, 0.55, z);
    leg.rotation.z = x === 0 ? 0 : x > 0 ? -0.16 : 0.16;
    leg.rotation.x = z > 0 ? -0.14 : 0.14;
    group.add(leg);
  });

  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12),
    new THREE.MeshStandardMaterial({ color: 0x9ad5af })
  );
  top.position.y = 1.12;
  const scope = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.14, 0.18),
    scopeMaterial
  );
  scope.position.y = 1.25;
  group.add(top, scope);

  waterpass = group;
  scene.add(group);
  updateWaterpassPosition();
}

function createLevellingRod() {
  const group = new THREE.Group();
  const rod = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 2.3, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf3f4f6, emissive: 0x43484f })
  );
  rod.position.y = 1.15;
  group.add(rod);

  for (let i = 0; i < 6; i += 1) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.16, 0.2),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xff5f94 : 0x121826, emissive: 0x30131f })
    );
    band.position.y = 0.32 + i * 0.34;
    group.add(band);
  }

  levellingRod = group;
  scene.add(group);
  updateLevellingRodPosition();
}

function createTotalStationSetup() {
  if (sceneObjects.totalStationSetupGroup) {
    scene.remove(sceneObjects.totalStationSetupGroup);
  }

  const setupGroup = new THREE.Group();
  const occupiedScene = mapSurveyCoordinateToScene(totalStationDataset.occupiedPoint);

  const tripodMaterial = new THREE.MeshStandardMaterial({ color: 0x8b93a6, roughness: 0.72 });
  const headMaterial = new THREE.MeshStandardMaterial({ color: 0x56e8ff, emissive: 0x103443 });

  [
    [-0.28, -0.22],
    [0.28, -0.22],
    [0, 0.28]
  ].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.28, 8), tripodMaterial);
    leg.position.set(x, 0.64, z);
    leg.rotation.z = x === 0 ? 0 : x > 0 ? -0.18 : 0.18;
    leg.rotation.x = z > 0 ? -0.16 : 0.16;
    setupGroup.add(leg);
  });

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0xacc8d8 })
  );
  core.position.y = 1.18;
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.16, 0.22),
    headMaterial
  );
  head.position.y = 1.28;
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xc9f6ff, emissive: 0x337285 })
  );
  lens.position.set(0.4, 1.28, 0);
  setupGroup.add(core, head, lens);

  setupGroup.position.set(occupiedScene.x, 0, occupiedScene.z);
  totalStationInstrument = setupGroup;
  scene.add(setupGroup);
  sceneObjects.totalStationSetupGroup = setupGroup;

  createTotalStationPointMarkers();
}

function createTotalStationPointMarkers() {
  sceneObjects.totalStationMarkers.forEach((marker) => scene.remove(marker));
  sceneObjects.totalStationMarkers = [];

  const allPoints = [totalStationDataset.occupiedPoint, ...getTotalStationMissionPoints()];
  allPoints.forEach((point) => {
    const pointScene = mapSurveyCoordinateToScene(point);
    const group = new THREE.Group();

    const color =
      point.id === "ST01"
        ? 0x73ff9e
        : point.id === "BS01"
          ? 0x56e8ff
          : 0xffe669;

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(point.id === "ST01" ? 0.22 : 0.18, 12, 12),
      new THREE.MeshStandardMaterial({ color, emissive: point.id === "ST01" ? 0x133c22 : 0x3d3110 })
    );
    marker.position.y = pointScene.y + 0.18;
    group.add(marker);

    const label = createTextSprite(`${point.id}\n${point.type}`, {
      fillStyle: point.id === "BS01" ? "#56e8ff" : "#e7f8ff",
      accentStyle: point.id === "ST01" ? "#73ff9e" : "#ffe669",
      background: "rgba(4, 12, 20, 0.84)",
      border: "#56e8ff",
      fontSize: 20,
      scale: 1.4
    });
    label.position.set(0, point.id === "ST01" ? 1.45 : 1.2, 0);
    group.add(label);

    group.position.set(pointScene.x, 0, pointScene.z);
    group.userData.pointId = point.id;
    scene.add(group);
    sceneObjects.totalStationMarkers.push(group);
  });
}

function animate() {
  animationFrameId = requestAnimationFrame(animate);
  updatePlayerMovement();
  updateWaterpassPulse();
  updateCameraPosition();
  renderer.render(scene, camera);
}

function updatePlayerMovement() {
  if (!player || isAnyModalOpen()) {
    return;
  }

  let moveX = 0;
  let moveZ = 0;

  if (inputState.forward) {
    moveZ -= 1;
  }
  if (inputState.backward) {
    moveZ += 1;
  }
  if (inputState.left) {
    moveX -= 1;
  }
  if (inputState.right) {
    moveX += 1;
  }

  if (moveX !== 0 || moveZ !== 0) {
    const angle = cameraState.yaw;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const localX = moveX * movementConfig.speed;
    const localZ = moveZ * movementConfig.speed;
    player.position.x += localX * cos + localZ * sin;
    player.position.z += localZ * cos - localX * sin;
    player.position.x = clamp(player.position.x, -16, 16);
    player.position.z = clamp(player.position.z, -10, 10);
    updateMiniMap();
  }
}

function updateWaterpassPulse() {
  if (!waterpass) {
    return;
  }
  const time = performance.now() * 0.0012;
  const scale = 1 + Math.sin(time) * 0.02;
  waterpass.scale.setScalar(scale);
}

function updateCameraPosition() {
  if (!player) {
    return;
  }

  const radius = cameraState.distance * Math.cos(cameraState.pitch);
  const x = player.position.x + Math.sin(cameraState.yaw) * radius;
  const y = player.position.y + 4.6 + Math.sin(cameraState.pitch) * cameraState.distance;
  const z = player.position.z + Math.cos(cameraState.yaw) * radius;
  camera.position.set(x, y, z);
  camera.lookAt(player.position.x, player.position.y + 1.1, player.position.z);
}

function handleKeyboard() {
  document.addEventListener("keydown", (event) => {
    const targetTag = document.activeElement ? document.activeElement.tagName : "";
    const isInputFocused = targetTag === "INPUT";
    const modalOpen = isAnyModalOpen();

    if (modalOpen && event.key !== "Escape") {
      return;
    }

    if (!isInputFocused) {
      switch (event.key.toLowerCase()) {
        case "w":
          inputState.forward = true;
          break;
        case "s":
          inputState.backward = true;
          break;
        case "a":
          inputState.left = true;
          break;
        case "d":
          inputState.right = true;
          break;
        case "q":
          prevSTA();
          break;
        case "e":
          nextSTA();
          break;
        case "f":
        case "c":
          openCalculationPanel();
          break;
        default:
          break;
      }
    }

    if (event.key === "Escape") {
      closeCalculationPanel();
      closeSummary();
      closeTotalStationPanel();
      closeDronePanel();
      closeLidarPanel();
      closeTotalStationSummary();
    }
  });

  document.addEventListener("keyup", (event) => {
    switch (event.key.toLowerCase()) {
      case "w":
        inputState.forward = false;
        break;
      case "s":
        inputState.backward = false;
        break;
      case "a":
        inputState.left = false;
        break;
      case "d":
        inputState.right = false;
        break;
      default:
        break;
    }
  });
}

function handleMouseCamera() {
  dom.sceneContainer.addEventListener("mousedown", (event) => {
    if (isAnyModalOpen()) {
      return;
    }
    cameraState.dragging = true;
    cameraState.lastX = event.clientX;
    cameraState.lastY = event.clientY;
  });

  window.addEventListener("mouseup", () => {
    cameraState.dragging = false;
  });

  window.addEventListener("mousemove", (event) => {
    if (!cameraState.dragging) {
      return;
    }
    const deltaX = event.clientX - cameraState.lastX;
    const deltaY = event.clientY - cameraState.lastY;
    cameraState.lastX = event.clientX;
    cameraState.lastY = event.clientY;
    cameraState.yaw -= deltaX * 0.01;
    cameraState.pitch = clamp(cameraState.pitch - deltaY * 0.008, 0.15, 1.05);
  });
}

function selectSTA(index) {
  if (!gameState.staPoints.length) {
    return;
  }

  const normalizedIndex = (index + gameState.staPoints.length) % gameState.staPoints.length;
  gameState.selectedSTAIndex = normalizedIndex;
  updateWaterpassPosition();
  updateLevellingRodPosition();
  updateContractBoard();
  updateCurrentAnalysis();
  updateMiniMap();
  refreshSTAVisuals();

  const selectedPoint = gameState.staPoints[normalizedIndex];
  dom.sceneStaChip.textContent = `Active: ${selectedPoint.name}`;
}

function nextSTA() {
  selectSTA(gameState.selectedSTAIndex + 1);
}

function prevSTA() {
  selectSTA(gameState.selectedSTAIndex - 1);
}

function openCalculationPanel() {
  if (!gameState.contractActive && gameState.lastResults && !Object.keys(gameState.measurements).length) {
    renderSummary(gameState.lastResults);
    resetMovementInput();
    dom.summaryModal.classList.remove("hidden");
    dom.summaryModal.setAttribute("aria-hidden", "false");
    gameState.summaryOpen = true;
    addLog("Loaded last mission summary from local storage.");
    return;
  }

  if (!gameState.contractActive) {
    addLog("Contract is not active yet. Press New Contract to begin the road levelling mission.");
    return;
  }

  if (gameState.contractFinalized) {
    addLog("Mission already finalized. Review the summary or start a new contract.");
    showResultSummary();
    return;
  }

  const point = gameState.staPoints[gameState.selectedSTAIndex];
  const existingResult = gameState.measurements[point.id];
  dom.calcCurrentSTA.textContent = point.name;
  dom.calcDesignElevation.textContent = `${formatNumber(point.designElevation)} m`;
  dom.trueFSHint.textContent = `Simulated rod reading around: ${formatNumber(point.trueFS)} m`;
  dom.bsInput.value = existingResult ? formatNumber(existingResult.bs) : formatNumber(gameState.benchmark.backsight);
  dom.fsInput.value = existingResult ? formatNumber(existingResult.fs) : "";
  clearCalculationWarning();
  populateCalculationResult(existingResult || null);
  resetMovementInput();
  dom.calculationModal.classList.remove("hidden");
  dom.calculationModal.setAttribute("aria-hidden", "false");
  dom.fsInput.focus();
  addLog(`Waterpass activated for ${point.name}. Enter BS and FS to compute elevation.`);
}

function closeCalculationPanel() {
  resetMovementInput();
  dom.calculationModal.classList.add("hidden");
  dom.calculationModal.setAttribute("aria-hidden", "true");
}

function validateMeasurementInputs(bsValue, fsValue) {
  if (bsValue === "" || fsValue === "") {
    return "Backsight dan foresight wajib diisi.";
  }

  const bs = Number(bsValue);
  const fs = Number(fsValue);

  if (Number.isNaN(bs) || Number.isNaN(fs)) {
    return "Input harus berupa angka.";
  }

  if (bs < 0 || bs > 5 || fs < 0 || fs > 5) {
    return "Nilai BS dan FS harus berada di antara 0.000 sampai 5.000 meter.";
  }

  return null;
}

function calculateMeasurement() {
  if (!gameState.contractActive) {
    showCalculationWarning("Aktifkan kontrak lebih dulu dengan tombol New Contract.");
    return;
  }

  if (gameState.contractFinalized) {
    showCalculationWarning("Mission sudah difinalisasi. Mulai contract baru untuk melakukan pengukuran lagi.");
    return;
  }

  const validationError = validateMeasurementInputs(dom.bsInput.value, dom.fsInput.value);
  if (validationError) {
    showCalculationWarning(validationError);
    return;
  }

  clearCalculationWarning();

  const point = gameState.staPoints[gameState.selectedSTAIndex];
  const bs = Number(dom.bsInput.value);
  const fs = Number(dom.fsInput.value);
  const hi = calculateHI(gameState.benchmark.elevation, bs);
  const computedElevation = calculatePointElevation(hi, fs);
  const cutFill = calculateCutFill(point.existingElevation, point.designElevation);
  const error = calculateError(computedElevation, point.existingElevation);
  const rating = getRating(error);
  const score = getScore(error);

  let decision = "OK";
  if (cutFill > 0.02) {
    decision = "CUT";
  } else if (cutFill < -0.02) {
    decision = "FILL";
  }

  const result = {
    staId: point.id,
    staName: point.name,
    bs,
    fs,
    hi,
    designElevation: point.designElevation,
    existingElevation: point.existingElevation,
    computedElevation,
    cutFill,
    error,
    decision,
    rating,
    score
  };

  gameState.latestCalculation = result;
  gameState.currentAnalysis = result;
  populateCalculationResult(result);
  saveSTAResult(result);
  addLog(
    `${point.name} measured. HI ${formatNumber(hi)} m, elev ${formatNumber(computedElevation)} m, ${decision}, rating ${rating}.`
  );
  updateCurrentAnalysis();
  updateMiniMap();
  updateProgress();
  refreshSTAVisuals();
  saveGame();

  if (Object.keys(gameState.measurements).length === gameState.staPoints.length) {
    showResultSummary();
  }
}

function startTotalStationMission() {
  if (!isTotalStationUnlocked()) {
    addLog("Total Station Basic is still in preview. Complete the Waterpass mission to unlock it.");
    return;
  }

  closeTotalStationSummary();
  gameState.totalStationMissionActive = true;
  gameState.totalStationPointResults = {};
  gameState.totalStationSelectedPointId = "BS01";
  updateTotalStationToolStatus();
  updateTotalStationResultPanel();
  selectTotalStationTarget("BS01");
  clearTotalStationCalculationResult();
  addLog("Total Station mission started. Occupy ST01, orient to BS01, then capture detail points P001-P006.");
  openTotalStationPanel();
}

function openTotalStationPanel() {
  if (!isTotalStationUnlocked()) {
    addLog("Total Station Basic is locked. Finish Waterpass first.");
    return;
  }

  if (!gameState.totalStationMissionActive && gameState.totalStationLastResults) {
    renderTotalStationSummary(gameState.totalStationLastResults);
    resetMovementInput();
    dom.tsSummaryModal.classList.remove("hidden");
    dom.tsSummaryModal.setAttribute("aria-hidden", "false");
    return;
  }

  if (!gameState.totalStationMissionActive) {
    startTotalStationMission();
    return;
  }

  selectTotalStationTarget(gameState.totalStationSelectedPointId);
  resetMovementInput();
  dom.tsModal.classList.remove("hidden");
  dom.tsModal.setAttribute("aria-hidden", "false");
}

function closeTotalStationPanel() {
  resetMovementInput();
  dom.tsModal.classList.add("hidden");
  dom.tsModal.setAttribute("aria-hidden", "true");
}

function selectTotalStationTarget(pointId) {
  const point = getTotalStationPointById(pointId);
  if (!point || point.id === "ST01") {
    return;
  }

  gameState.totalStationSelectedPointId = point.id;
  dom.tsCurrentTarget.textContent = point.id;
  dom.tsCurrentType.textContent = point.type;
  dom.tsToolTarget.textContent = point.id;
  dom.tsModalProgress.textContent = `${Object.keys(gameState.totalStationPointResults).length}/${getTotalStationMissionPoints().length}`;

  dom.tsTargetList.innerHTML = getTotalStationMissionPoints().map((missionPoint) => {
    const measured = gameState.totalStationPointResults[missionPoint.id] ? "measured" : "";
    const active = missionPoint.id === point.id ? "active" : "";
    return `<button class="target-btn ${active} ${measured}" data-ts-target="${missionPoint.id}">${missionPoint.id}</button>`;
  }).join("");

  dom.tsTargetList.querySelectorAll("[data-ts-target]").forEach((button) => {
    button.addEventListener("click", () => {
      selectTotalStationTarget(button.getAttribute("data-ts-target"));
    });
  });

  const result = gameState.totalStationPointResults[point.id];
  dom.tsXInput.value = result ? formatNumber(result.measuredX) : "";
  dom.tsYInput.value = result ? formatNumber(result.measuredY) : "";
  dom.tsZInput.value = result ? formatNumber(result.measuredZ) : "";
  hideTotalStationWarning();
  populateTotalStationCalculationResult(result || null);
  updateTotalStationResultPanel();
  if (!result) {
    clearTotalStationCalculationResult();
  }
}

function autoFillTotalStationTargetCoordinates() {
  const point = getTotalStationPointById(gameState.totalStationSelectedPointId);
  if (!point || point.id === "ST01") {
    return;
  }

  dom.tsXInput.value = formatNumber(point.x);
  dom.tsYInput.value = formatNumber(point.y);
  dom.tsZInput.value = formatNumber(point.z);
  hideTotalStationWarning();
  addLog(`Auto Fill loaded dataset coordinates for ${point.id}.`);
}

function validateTotalStationInputs(xValue, yValue, zValue) {
  if (xValue === "" || yValue === "" || zValue === "") {
    return "Measured X, Y, dan Z wajib diisi.";
  }

  const x = Number(xValue);
  const y = Number(yValue);
  const z = Number(zValue);
  if (Number.isNaN(x) || Number.isNaN(y) || Number.isNaN(z)) {
    return "Koordinat harus berupa angka.";
  }

  return null;
}

function calculateTotalStationMeasurement() {
  if (!gameState.totalStationMissionActive) {
    showTotalStationWarning("Mulai Total Station mission terlebih dulu.");
    return;
  }

  const validationError = validateTotalStationInputs(dom.tsXInput.value, dom.tsYInput.value, dom.tsZInput.value);
  if (validationError) {
    showTotalStationWarning(validationError);
    return;
  }

  hideTotalStationWarning();
  const point = getTotalStationPointById(gameState.totalStationSelectedPointId);
  const input = {
    x: Number(dom.tsXInput.value),
    y: Number(dom.tsYInput.value),
    z: Number(dom.tsZInput.value)
  };

  const errorResult = calculateCoordinateError(input, point);
  const result = {
    pointId: point.id,
    type: point.type,
    measuredX: input.x,
    measuredY: input.y,
    measuredZ: input.z,
    horizontalError: errorResult.horizontalError,
    verticalError: errorResult.verticalError,
    totalError: errorResult.totalError,
    rating: errorResult.rating,
    score: errorResult.score
  };

  saveTotalStationPointResult(result);
  populateTotalStationCalculationResult(result);
  addLog(`${point.id} captured by Total Station. Total error ${formatNumber(result.totalError)} m, rating ${result.rating}.`);

  if (Object.keys(gameState.totalStationPointResults).length === getTotalStationMissionPoints().length) {
    showTotalStationResult();
    return;
  }

  const nextPoint = getTotalStationMissionPoints().find((missionPoint) => !gameState.totalStationPointResults[missionPoint.id]);
  if (nextPoint) {
    selectTotalStationTarget(nextPoint.id);
  }
}

function calculateCoordinateError(input, truth) {
  const horizontalError = Math.sqrt(((input.x - truth.x) ** 2) + ((input.y - truth.y) ** 2));
  const verticalError = Math.abs(input.z - truth.z);
  const totalError = Math.sqrt((horizontalError ** 2) + (verticalError ** 2));

  return {
    horizontalError,
    verticalError,
    totalError,
    rating: getRating(totalError),
    score: getScore(totalError)
  };
}

function saveTotalStationPointResult(result) {
  gameState.totalStationPointResults[result.pointId] = result;
  updateTotalStationToolStatus();
  updateTotalStationResultPanel();
  selectTotalStationTarget(result.pointId);
  saveGame();
}

function populateTotalStationCalculationResult(result) {
  if (!result) {
    clearTotalStationCalculationResult();
    return;
  }

  dom.tsHorizontalError.textContent = `${formatNumber(result.horizontalError)} m`;
  dom.tsVerticalError.textContent = `${formatNumber(result.verticalError)} m`;
  dom.tsTotalError.textContent = `${formatNumber(result.totalError)} m`;
  dom.tsRating.textContent = result.rating;
  dom.tsScore.textContent = String(result.score);
}

function clearTotalStationCalculationResult() {
  dom.tsHorizontalError.textContent = "-";
  dom.tsVerticalError.textContent = "-";
  dom.tsTotalError.textContent = "-";
  dom.tsRating.textContent = "-";
  dom.tsScore.textContent = "-";
}

function showTotalStationWarning(message) {
  dom.tsWarning.textContent = message;
  dom.tsWarning.classList.remove("hidden");
}

function hideTotalStationWarning() {
  dom.tsWarning.textContent = "";
  dom.tsWarning.classList.add("hidden");
}

function showTotalStationResult() {
  const results = getTotalStationMissionPoints()
    .map((point) => gameState.totalStationPointResults[point.id])
    .filter(Boolean);

  if (!results.length) {
    return;
  }

  const averageError = results.reduce((sum, item) => sum + item.totalError, 0) / results.length;
  const averageScore = results.reduce((sum, item) => sum + item.score, 0) / results.length;
  const buildingCorners = results.filter((item) => ["P002", "P003", "P004", "P005"].includes(item.pointId));
  const buildingUnlocked = buildingCorners.length === 4 && buildingCorners.every((item) => item.score >= 80);

  gameState.totalStationMissionActive = false;
  gameState.totalStationLastResults = {
    missionStatus: "Total Station Detail Survey Completed",
    totalPoints: results.length,
    averageError,
    averageScore,
    buildingUnlocked,
    results,
    completedAt: new Date().toISOString()
  };

  renderTotalStationSummary(gameState.totalStationLastResults);
  showTotalStationOutput(gameState.totalStationLastResults);
  updateTotalStationToolStatus();
  updateTotalStationResultPanel();
  closeTotalStationPanel();
  resetMovementInput();
  dom.tsSummaryModal.classList.remove("hidden");
  dom.tsSummaryModal.setAttribute("aria-hidden", "false");
  addLog("Total Station Detail Survey completed. 3D building output synchronized with scene.");
}

function renderTotalStationSummary(summary) {
  dom.tsSummaryTitle.textContent = summary.missionStatus;
  dom.tsSummaryTotal.textContent = String(summary.totalPoints);
  dom.tsSummaryAverageError.textContent = `${formatNumber(summary.averageError)} m`;
  dom.tsSummaryAverageScore.textContent = formatNumber(summary.averageScore, 0);
  dom.tsSummaryBuilding.textContent = summary.buildingUnlocked ? "Unlocked" : "Needs Better Corner Accuracy";
  dom.tsSummaryTableBody.innerHTML = summary.results.map((result) => {
    const ratingClass = result.rating.toLowerCase();
    return `
      <tr>
        <td>${result.pointId}</td>
        <td>${result.type}</td>
        <td>${formatNumber(result.measuredX)}</td>
        <td>${formatNumber(result.measuredY)}</td>
        <td>${formatNumber(result.measuredZ)}</td>
        <td>${formatNumber(result.horizontalError)}</td>
        <td>${formatNumber(result.verticalError)}</td>
        <td>${formatNumber(result.totalError)}</td>
        <td><span class="rating-pill ${ratingClass}">${result.rating}</span></td>
        <td>${result.score}</td>
      </tr>
    `;
  }).join("");
}

function closeTotalStationSummary() {
  resetMovementInput();
  dom.tsSummaryModal.classList.add("hidden");
  dom.tsSummaryModal.setAttribute("aria-hidden", "true");
}

function startDroneMission() {
  if (!isDroneUnlocked()) {
    addLog("Drone Mapping Kit is still in preview. Complete Total Station first to unlock it.");
    return;
  }

  gameState.droneMissionActive = true;
  autoFillDroneParams();
  clearDroneResultDisplay();
  clearDroneOutput();
  createDronePreview(droneMissionDataset.ideal.gcpCount, 85);
  updateDroneToolStatus();
  openDronePanel();
  addLog("Drone Mapping mission started. Configure flight altitude, overlap, sidelap, and GCP count.");
}

function openDronePanel() {
  if (!isDroneUnlocked()) {
    addLog("Drone Mapping Kit is locked. Finish Total Station first.");
    return;
  }

  if (!gameState.droneMissionActive && !gameState.droneLastResult) {
    startDroneMission();
    return;
  }

  if (gameState.droneMissionActive) {
    clearDroneResultDisplay();
  } else if (gameState.droneLastResult) {
    renderDroneSummary(gameState.droneLastResult);
  } else {
    autoFillDroneParams();
    clearDroneResultDisplay();
  }
  resetMovementInput();
  dom.droneModal.classList.remove("hidden");
  dom.droneModal.setAttribute("aria-hidden", "false");
}

function closeDronePanel() {
  if (!dom.droneModal) {
    return;
  }
  resetMovementInput();
  dom.droneModal.classList.add("hidden");
  dom.droneModal.setAttribute("aria-hidden", "true");
}

function autoFillDroneParams() {
  dom.droneAltitudeInput.value = String(droneMissionDataset.ideal.altitude);
  dom.droneFrontOverlapInput.value = String(droneMissionDataset.ideal.frontOverlap);
  dom.droneSideOverlapInput.value = String(droneMissionDataset.ideal.sideOverlap);
  dom.droneGCPInput.value = String(droneMissionDataset.ideal.gcpCount);
  hideDroneWarning();
}

function clearDroneResultDisplay() {
  dom.droneScore.textContent = "-";
  dom.droneRating.textContent = "-";
  dom.droneCoverageQuality.textContent = "-";
  dom.droneOutputDescription.textContent = "-";
  dom.droneNotes.textContent = "-";
}

function showDroneWarning(message) {
  dom.droneWarning.textContent = message;
  dom.droneWarning.classList.remove("hidden");
}

function hideDroneWarning() {
  dom.droneWarning.textContent = "";
  dom.droneWarning.classList.add("hidden");
}

function calculateDroneMission() {
  if (!isDroneUnlocked()) {
    showDroneWarning("Drone Mapping Kit is still locked. Complete the Total Station mission first.");
    return;
  }

  const altitude = Number(dom.droneAltitudeInput.value);
  const frontOverlap = Number(dom.droneFrontOverlapInput.value);
  const sideOverlap = Number(dom.droneSideOverlapInput.value);
  const gcpCount = Number(dom.droneGCPInput.value);

  if ([altitude, frontOverlap, sideOverlap, gcpCount].some((value) => Number.isNaN(value))) {
    showDroneWarning("All Drone Mapping parameters must be numeric.");
    return;
  }

  if (altitude <= 0 || frontOverlap < 0 || frontOverlap > 100 || sideOverlap < 0 || sideOverlap > 100 || gcpCount < 0) {
    showDroneWarning("Altitude must be positive, overlap must stay between 0-100%, and GCP count cannot be negative.");
    return;
  }

  hideDroneWarning();
  const params = { altitude, frontOverlap, sideOverlap, gcpCount };
  const score = calculateDroneScore(params);
  const rating = getDroneRating(score);
  const coverageQuality = score >= 90 ? "Full Coverage" : score >= 70 ? "Strong Coverage" : score >= 50 ? "Partial Coverage" : "Weak Coverage";
  const estimatedOutput = score >= 90
    ? "Orthomosaic penuh, DSM rapi, GCP tersebar baik."
    : score >= 70
      ? "Orthomosaic cukup baik, sedikit potensi gap."
      : score >= 50
        ? "Coverage kurang, overlap/GCP belum ideal."
        : "Hasil mapping tidak layak.";
  const notes = [
    altitude < 60 || altitude > 100 ? "Altitude keluar dari rentang ideal 60-100 m." : "Altitude berada di rentang ideal.",
    frontOverlap < 80 ? "Front overlap di bawah 80%." : "Front overlap memenuhi target.",
    sideOverlap < 70 ? "Side overlap di bawah 70%." : "Side overlap memenuhi target.",
    gcpCount < 5 ? "Jumlah GCP kurang dari 5." : "GCP memenuhi minimum kontrol."
  ].join(" ");

  const result = {
    params,
    score,
    rating,
    coverageQuality,
    estimatedOutput,
    notes,
    completedAt: new Date().toISOString()
  };

  gameState.droneMissionActive = false;
  gameState.droneLastResult = result;
  saveUnlockedOutput("drone_orthomosaic");
  renderDroneSummary(result);
  showDroneResult(result);
  saveGame();
  updateUnlockedOutputs();
  updateDroneToolStatus();
  renderSurveyOutputPanel();
  addLog("Drone Mapping completed. Orthomosaic and DSM preview generated.");
}

function calculateDroneScore(params) {
  let score = 100;
  if (params.altitude < 60 || params.altitude > 100) {
    score -= 20;
  }
  if (params.frontOverlap < 80) {
    score -= 20;
  }
  if (params.sideOverlap < 70) {
    score -= 20;
  }
  if (params.gcpCount < 5) {
    score -= 20;
  }
  return clamp(score, 0, 100);
}

function getDroneRating(score) {
  if (score >= 90) {
    return "Excellent";
  }
  if (score >= 70) {
    return "Good";
  }
  if (score >= 50) {
    return "Warning";
  }
  return "Poor";
}

function renderDroneSummary(result) {
  dom.droneScore.textContent = formatNumber(result.score, 0);
  dom.droneRating.textContent = result.rating;
  dom.droneCoverageQuality.textContent = result.coverageQuality;
  dom.droneOutputDescription.textContent = result.estimatedOutput;
  dom.droneNotes.textContent = result.notes;
}

function showDroneResult(result) {
  renderDroneSummary(result);
  showDroneOutput(result.score, result);
}

function clearDroneOutput() {
  if (sceneObjects.droneSetupGroup) {
    scene.remove(sceneObjects.droneSetupGroup);
  }
  if (sceneObjects.droneOutputGroup) {
    scene.remove(sceneObjects.droneOutputGroup);
  }
  sceneObjects.droneSetupGroup = new THREE.Group();
  sceneObjects.droneOutputGroup = new THREE.Group();
  sceneObjects.droneSetupGroup.name = "drone-setup-group";
  sceneObjects.droneOutputGroup.name = "drone-output-group";
  scene.add(sceneObjects.droneSetupGroup);
  scene.add(sceneObjects.droneOutputGroup);
}

function createDronePreview(gcpCount = droneMissionDataset.ideal.gcpCount, score = 85) {
  createMappingArea();
  createDroneObject();
  createGCPMarkers(gcpCount);
  createFlightPath(score);
}

function showDroneOutput(score, result = gameState.droneLastResult) {
  clearDroneOutput();
  createDronePreview(result?.params?.gcpCount ?? droneMissionDataset.ideal.gcpCount, score);
  createOrthomosaicTile(score);
  createDSMBlocks(score);
  createCompletionBoard(
    "Drone Mapping Completed",
    "Output: Orthomosaic Tile + DSM Preview",
    sceneObjects.droneOutputGroup,
    new THREE.Vector3(11.2, 0, -9.4),
    score >= 90 ? "Flight Quality Excellent" : "Flight Output Generated"
  );
  const activePath = sceneObjects.droneSetupGroup.getObjectByName("drone-flight-path");
  if (activePath && activePath.material) {
    activePath.material.color.set(0x9af6ff);
  }
}

function createDroneObject() {
  const drone = new THREE.Group();
  const { center } = droneMissionDataset.mappingArea;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.2, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x7ea3bb, emissive: 0x173447 })
  );
  const armX = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x56e8ff, emissive: 0x123749 })
  );
  const armZ = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.08, 1.7),
    new THREE.MeshStandardMaterial({ color: 0x56e8ff, emissive: 0x123749 })
  );
  drone.add(body, armX, armZ);

  [
    [-0.72, -0.72],
    [0.72, -0.72],
    [-0.72, 0.72],
    [0.72, 0.72]
  ].forEach(([x, z]) => {
    const prop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.04, 18),
      new THREE.MeshStandardMaterial({ color: 0xd8fbff, emissive: 0x295167 })
    );
    prop.rotation.x = Math.PI / 2;
    prop.position.set(x, 0.02, z);
    drone.add(prop);
  });

  drone.position.set(center.x, 4.8, center.z);
  sceneObjects.droneSetupGroup.add(drone);
}

function createMappingArea() {
  const { width, height, center } = droneMissionDataset.mappingArea;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      color: 0x56e8ff,
      emissive: 0x0b3144,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide
    })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(center.x, 0.04, center.z);
  sceneObjects.droneSetupGroup.add(plane);

  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, height)),
    new THREE.LineBasicMaterial({ color: 0x56e8ff, transparent: true, opacity: 0.92 })
  );
  outline.rotation.x = -Math.PI / 2;
  outline.position.set(center.x, 0.06, center.z);
  sceneObjects.droneSetupGroup.add(outline);
}

function createGCPMarkers(gcpCount) {
  droneMissionDataset.gcps.forEach((gcp, index) => {
    const active = index < gcpCount;
    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.28, 12),
      new THREE.MeshStandardMaterial({
        color: active ? 0x73ff9e : 0xffb866,
        emissive: active ? 0x173d26 : 0x5a3114
      })
    );
    marker.position.set(gcp.x, 0.18, gcp.z);
    sceneObjects.droneSetupGroup.add(marker);

    const label = createTextSprite(gcp.id, {
      fillStyle: active ? "#73ff9e" : "#ffb866",
      background: "rgba(4, 12, 20, 0.82)",
      border: "#56e8ff",
      fontSize: 20,
      scale: 1.08
    });
    label.position.set(gcp.x, 0.95, gcp.z);
    sceneObjects.droneSetupGroup.add(label);
  });
}

function createFlightPath(score) {
  const pathGroup = new THREE.Group();
  pathGroup.name = "drone-flight-path";
  const { width, height, center } = droneMissionDataset.mappingArea;
  const lineMaterial = new THREE.LineBasicMaterial({
    color: score >= 90 ? 0x9af6ff : 0x56e8ff,
    transparent: true,
    opacity: 0.92
  });
  const altitudeY = 3.15;
  const lineCount = 5;

  for (let i = 0; i < lineCount; i += 1) {
    const z = center.z - height / 2 + (i * (height / (lineCount - 1)));
    const points = [
      new THREE.Vector3(center.x - width / 2, altitudeY, z),
      new THREE.Vector3(center.x + width / 2, altitudeY, z)
    ];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), lineMaterial.clone());
    pathGroup.add(line);
  }

  sceneObjects.droneSetupGroup.add(pathGroup);
}

function createOrthomosaicTile(score) {
  const { width, height, center } = droneMissionDataset.mappingArea;
  const cols = 5;
  const rows = 4;
  const tileW = width / cols;
  const tileH = height / rows;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const tileIndex = row * cols + col;
      if ((score < 50 && tileIndex % 2 === 1) || (score < 70 && score >= 50 && tileIndex % 4 === 0)) {
        continue;
      }

      const opacity = score >= 90 ? 0.72 : score >= 70 ? 0.45 : 0.28;
      const tile = new THREE.Mesh(
        new THREE.PlaneGeometry(tileW * 0.94, tileH * 0.94),
        new THREE.MeshStandardMaterial({
          color: 0x59bde2,
          emissive: 0x113144,
          transparent: true,
          opacity,
          side: THREE.DoubleSide
        })
      );
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(
        center.x - width / 2 + tileW * 0.5 + col * tileW,
        0.08,
        center.z - height / 2 + tileH * 0.5 + row * tileH
      );
      sceneObjects.droneOutputGroup.add(tile);
    }
  }
}

function createDSMBlocks(score) {
  const { center } = droneMissionDataset.mappingArea;
  const blockData = [
    { x: -2.6, z: -1.2, h: 1.0 },
    { x: -0.6, z: 1.0, h: 1.5 },
    { x: 1.1, z: -0.8, h: 1.2 },
    { x: 2.7, z: 1.3, h: 1.8 },
    { x: 0.8, z: 2.2, h: 0.9 }
  ];

  const multiplier = score >= 90 ? 1.05 : score >= 70 ? 0.9 : score >= 50 ? 0.75 : 0.6;
  blockData.forEach((block, index) => {
    if (score < 50 && index > 2) {
      return;
    }
    const height = block.h * multiplier;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, height, 1.1),
      new THREE.MeshStandardMaterial({
        color: 0x4f9fd8,
        emissive: 0x12314a,
        transparent: true,
        opacity: score >= 70 ? 0.92 : 0.72
      })
    );
    mesh.position.set(center.x + block.x, 0.12 + height / 2, center.z + block.z);
    sceneObjects.droneOutputGroup.add(mesh);
  });
}

function updateDroneToolStatus() {
  if (!dom.droneToolBadge) {
    return;
  }

  const unlocked = isDroneUnlocked();
  dom.startDroneMissionBtn.disabled = !unlocked;
  dom.openDronePanelBtn.disabled = !unlocked;

  if (unlocked) {
    dom.droneToolBadge.textContent = "Unlocked";
    dom.droneToolStatusText.textContent = gameState.droneMissionActive
      ? "Active"
      : gameState.droneLastResult
        ? "Completed"
        : "Unlocked";
    dom.droneToolDescription.textContent = "Drone Mapping Kit unlocked. Measure flight quality to generate orthomosaic and DSM output.";
    dom.droneToolProgress.textContent = gameState.droneMissionActive
      ? "In progress"
      : gameState.droneLastResult
        ? "Completed"
        : "Not started";
    return;
  }

  dom.droneToolBadge.textContent = "Preview";
  dom.droneToolStatusText.textContent = "Preview";
  dom.droneToolDescription.textContent =
    "Preview locked. Complete the Total Station mission first to unlock Drone Mapping Kit.";
  dom.droneToolProgress.textContent = "Not started";
}

function startLidarMission() {
  if (!isLidarUnlocked()) {
    addLog("LiDAR Scanner is still in preview. Complete Drone Mapping first to unlock it.");
    return;
  }

  gameState.lidarMissionActive = true;
  gameState.lidarViewMode = "dsm";
  autoFillLidarClassification();
  clearLidarResultDisplay();
  clearLidarOutput();
  createLidarPreview();
  updateLidarToolStatus();
  openLidarPanel();
  addLog("LiDAR mission started. Classify the synthetic point cloud and prepare DTM/DSM preview.");
}

function openLidarPanel() {
  if (!isLidarUnlocked()) {
    addLog("LiDAR Scanner is locked. Finish Drone Mapping first.");
    return;
  }

  if (!gameState.lidarMissionActive && !gameState.lidarLastResult) {
    startLidarMission();
    return;
  }

  if (gameState.lidarMissionActive) {
    clearLidarResultDisplay();
  } else if (gameState.lidarLastResult) {
    renderLidarSummary(gameState.lidarLastResult);
  } else {
    autoFillLidarClassification();
    clearLidarResultDisplay();
  }

  syncLidarViewButtons();
  resetMovementInput();
  dom.lidarModal.classList.remove("hidden");
  dom.lidarModal.setAttribute("aria-hidden", "false");
}

function closeLidarPanel() {
  if (!dom.lidarModal) {
    return;
  }
  resetMovementInput();
  dom.lidarModal.classList.add("hidden");
  dom.lidarModal.setAttribute("aria-hidden", "true");
}

function autoFillLidarClassification() {
  dom.lidarGroundToggle.checked = true;
  dom.lidarBuildingToggle.checked = true;
  dom.lidarVegetationToggle.checked = true;
  dom.lidarRemoveNoiseToggle.checked = true;
  hideLidarWarning();
}

function clearLidarResultDisplay() {
  dom.lidarScore.textContent = "-";
  dom.lidarRating.textContent = "-";
  dom.lidarNoiseStatus.textContent = "-";
  dom.lidarDTMQuality.textContent = "-";
  dom.lidarDSMQuality.textContent = "-";
  dom.lidarOutputDescription.textContent = "-";
}

function showLidarWarning(message) {
  dom.lidarWarning.textContent = message;
  dom.lidarWarning.classList.remove("hidden");
}

function hideLidarWarning() {
  dom.lidarWarning.textContent = "";
  dom.lidarWarning.classList.add("hidden");
}

function calculateLidarMission() {
  if (!isLidarUnlocked()) {
    showLidarWarning("LiDAR Scanner is still locked. Complete the Drone Mapping mission first.");
    return;
  }

  const settings = {
    includeGround: dom.lidarGroundToggle.checked,
    includeBuilding: dom.lidarBuildingToggle.checked,
    includeVegetation: dom.lidarVegetationToggle.checked,
    removeNoise: dom.lidarRemoveNoiseToggle.checked
  };

  if (!settings.includeGround && !settings.includeBuilding && !settings.includeVegetation) {
    showLidarWarning("Activate at least one class before generating LiDAR output.");
    return;
  }

  hideLidarWarning();
  const score = calculateLidarScore(settings);
  const rating = getLidarRating(score);
  const noiseStatus = settings.removeNoise ? "Filtered" : "Visible";
  const dtmQuality = settings.includeGround
    ? score >= 90 ? "Clean Terrain" : score >= 70 ? "Usable Terrain" : "Rough Terrain"
    : "Ground Missing";
  const dsmQuality = score >= 90 ? "Detailed DSM" : score >= 70 ? "Good DSM" : score >= 50 ? "Partial DSM" : "Poor DSM";
  const outputDescription = score >= 90
    ? "Noise terfilter, DTM/DSM bersih, bangunan dan vegetasi terbaca."
    : score >= 70
      ? "Klasifikasi cukup baik, sedikit kehilangan detail."
      : score >= 50
        ? "Ada class penting yang kurang atau noise belum bersih."
        : "Hasil LiDAR tidak layak untuk DTM/DSM.";

  const result = {
    settings,
    score,
    rating,
    noiseStatus,
    dtmQuality,
    dsmQuality,
    outputDescription,
    completedAt: new Date().toISOString()
  };

  gameState.lidarMissionActive = false;
  gameState.lidarLastResult = result;
  gameState.lidarViewMode = "dsm";
  saveUnlockedOutput("lidar_dtm_dsm");
  renderLidarSummary(result);
  showLidarResult(result);
  saveGame();
  updateUnlockedOutputs();
  updateLidarToolStatus();
  renderSurveyOutputPanel();
  addLog("LiDAR Classification completed. DTM/DSM preview generated.");
}

function calculateLidarScore(settings) {
  let score = 100;
  if (!settings.includeGround) {
    score -= 30;
  }
  if (!settings.includeBuilding) {
    score -= 15;
  }
  if (!settings.includeVegetation) {
    score -= 10;
  }
  if (!settings.removeNoise) {
    score -= 25;
  }
  return clamp(score, 0, 100);
}

function getLidarRating(score) {
  if (score >= 90) {
    return "Excellent";
  }
  if (score >= 70) {
    return "Good";
  }
  if (score >= 50) {
    return "Warning";
  }
  return "Poor";
}

function renderLidarSummary(result) {
  dom.lidarScore.textContent = formatNumber(result.score, 0);
  dom.lidarRating.textContent = result.rating;
  dom.lidarNoiseStatus.textContent = result.noiseStatus;
  dom.lidarDTMQuality.textContent = result.dtmQuality;
  dom.lidarDSMQuality.textContent = result.dsmQuality;
  dom.lidarOutputDescription.textContent = result.outputDescription;
  syncLidarViewButtons();
}

function showLidarResult(result) {
  renderLidarSummary(result);
  showLidarOutput(result.score, result);
}

function clearLidarOutput() {
  if (sceneObjects.lidarSetupGroup) {
    scene.remove(sceneObjects.lidarSetupGroup);
  }
  if (sceneObjects.lidarOutputGroup) {
    scene.remove(sceneObjects.lidarOutputGroup);
  }
  sceneObjects.lidarSetupGroup = new THREE.Group();
  sceneObjects.lidarOutputGroup = new THREE.Group();
  sceneObjects.lidarSetupGroup.name = "lidar-setup-group";
  sceneObjects.lidarOutputGroup.name = "lidar-output-group";
  scene.add(sceneObjects.lidarSetupGroup);
  scene.add(sceneObjects.lidarOutputGroup);
}

function createLidarPreview() {
  createPointCloudArea();
  createLidarScannerObject();
  createPointCloud();
}

function getLidarPointCloudData() {
  if (lidarPointCloudCache) {
    return lidarPointCloudCache;
  }

  const data = [];
  const { center, width, height } = lidarMissionDataset.area;
  const seedValue = (index, shift = 0) => {
    const raw = Math.sin((index + 1) * 12.9898 + shift * 78.233) * 43758.5453;
    return raw - Math.floor(raw);
  };

  const addPoint = (className, count, builder) => {
    for (let i = 0; i < count; i += 1) {
      data.push({
        className,
        ...builder(i)
      });
    }
  };

  addPoint("ground", lidarMissionDataset.pointCount.ground, (i) => {
    const gx = center.x - width / 2 + seedValue(i, 1) * width;
    const gz = center.z - height / 2 + seedValue(i, 2) * height;
    return {
      x: gx,
      y: 0.12 + seedValue(i, 3) * 0.12,
      z: gz
    };
  });

  addPoint("building", lidarMissionDataset.pointCount.building, (i) => {
    const row = i % 7;
    const col = Math.floor(i / 7);
    return {
      x: center.x + 0.6 + row * 0.22 + seedValue(i, 4) * 0.08,
      y: 0.9 + col * 0.22 + seedValue(i, 5) * 0.18,
      z: center.z - 0.9 + col * 0.34 + seedValue(i, 6) * 0.08
    };
  });

  addPoint("vegetation", lidarMissionDataset.pointCount.vegetation, (i) => {
    const cluster = i % 3;
    const baseX = center.x - 2.2 + cluster * 1.8;
    const baseZ = center.z + 1.1 - cluster * 0.65;
    return {
      x: baseX + seedValue(i, 7) * 0.8,
      y: 0.55 + seedValue(i, 8) * 1.9,
      z: baseZ + seedValue(i, 9) * 0.8
    };
  });

  addPoint("noise", lidarMissionDataset.pointCount.noise, (i) => ({
    x: center.x - width / 2 + seedValue(i, 10) * width,
    y: 1.2 + seedValue(i, 11) * 2.4,
    z: center.z - height / 2 + seedValue(i, 12) * height
  }));

  lidarPointCloudCache = data;
  return data;
}

function showLidarOutput(score, result = gameState.lidarLastResult) {
  clearLidarOutput();
  createPointCloudArea();
  createLidarScannerObject();
  createClassifiedPointCloud(score, result);
  createDTMPreview(score, result);
  createDSMPreview(score, result);
  createCompletionBoard(
    "LiDAR Classification Completed",
    "Output: Classified Point Cloud + DTM/DSM Preview",
    sceneObjects.lidarOutputGroup,
    new THREE.Vector3(-8.6, 0, -9.6),
    score >= 90 ? "Classification Excellent" : "Classification Output Ready"
  );
  if (gameState.lidarViewMode === "dtm") {
    toggleDTMView();
  } else {
    toggleDSMView();
  }
}

function createLidarScannerObject() {
  const scanner = new THREE.Group();
  const baseX = lidarMissionDataset.area.center.x - 5.2;
  const baseZ = lidarMissionDataset.area.center.z + 1.2;
  const tripodMaterial = new THREE.MeshStandardMaterial({ color: 0x8699ad, roughness: 0.72 });
  const headMaterial = new THREE.MeshStandardMaterial({ color: 0x56e8ff, emissive: 0x173849 });

  [
    [-0.25, -0.2],
    [0.25, -0.2],
    [0, 0.25]
  ].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.18, 8), tripodMaterial);
    leg.position.set(x, 0.59, z);
    leg.rotation.z = x === 0 ? 0 : x > 0 ? -0.18 : 0.18;
    leg.rotation.x = z > 0 ? -0.14 : 0.14;
    scanner.add(leg);
  });

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8),
    new THREE.MeshStandardMaterial({ color: 0xc5d7e6 })
  );
  mast.position.y = 0.55;
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.24, 0.32),
    headMaterial
  );
  head.position.y = 1.28;
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xd4fbff, emissive: 0x2f6075 })
  );
  lens.position.set(0.22, 1.28, 0);
  scanner.add(mast, head, lens);
  scanner.position.set(baseX, 0, baseZ);
  sceneObjects.lidarSetupGroup.add(scanner);
}

function createPointCloudArea() {
  const { center, width, height } = lidarMissionDataset.area;
  const patch = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({
      color: 0x1f6f52,
      emissive: 0x0c2a1f,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide
    })
  );
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(center.x, 0.03, center.z);
  sceneObjects.lidarSetupGroup.add(patch);

  const boundary = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, height)),
    new THREE.LineBasicMaterial({ color: 0x56e8ff, transparent: true, opacity: 0.92 })
  );
  boundary.rotation.x = -Math.PI / 2;
  boundary.position.set(center.x, 0.05, center.z);
  sceneObjects.lidarSetupGroup.add(boundary);
}

function createPointCloud() {
  const cloudGroup = new THREE.Group();
  cloudGroup.name = "lidar-point-cloud-preview";
  const geometry = new THREE.SphereGeometry(0.09, 8, 8);
  const colorMap = {
    ground: 0x73ff9e,
    building: 0x56e8ff,
    vegetation: 0x8cffb8,
    noise: 0xff5f94
  };

  getLidarPointCloudData().forEach((point) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: colorMap[point.className],
        emissive: point.className === "noise" ? 0x4b1729 : 0x14333d,
        transparent: true,
        opacity: point.className === "noise" ? 0.72 : 0.86
      })
    );
    mesh.position.set(point.x, point.y, point.z);
    cloudGroup.add(mesh);
  });

  sceneObjects.lidarSetupGroup.add(cloudGroup);
}

function createClassifiedPointCloud(score, result = gameState.lidarLastResult) {
  const settings = result?.settings ?? {
    includeGround: true,
    includeBuilding: true,
    includeVegetation: true,
    removeNoise: true
  };
  const pointGroup = new THREE.Group();
  pointGroup.name = "lidar-classified-point-cloud";
  const geometry = new THREE.SphereGeometry(0.09, 8, 8);
  const styleMap = {
    ground: { color: 0x73ff9e, emissive: 0x173722 },
    building: { color: 0x56e8ff, emissive: 0x173849 },
    vegetation: { color: 0x8cffb8, emissive: 0x1d442a },
    noise: { color: 0xff5f94, emissive: 0x4b1729 }
  };

  getLidarPointCloudData().forEach((point) => {
    const hiddenByClass =
      (point.className === "ground" && !settings.includeGround)
      || (point.className === "building" && !settings.includeBuilding)
      || (point.className === "vegetation" && !settings.includeVegetation);

    if (hiddenByClass) {
      return;
    }

    const style = styleMap[point.className];
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: style.color,
        emissive: style.emissive,
        transparent: true,
        opacity: point.className === "noise"
          ? settings.removeNoise
            ? score >= 90 ? 0.06 : 0.14
            : 0.78
          : 0.92
      })
    );
    mesh.position.set(point.x, point.y, point.z);
    if (point.className === "noise" && settings.removeNoise && score >= 90) {
      mesh.visible = false;
    }
    pointGroup.add(mesh);
  });

  sceneObjects.lidarOutputGroup.add(pointGroup);
}

function createDTMPreview(score, result = gameState.lidarLastResult) {
  const dtmGroup = new THREE.Group();
  dtmGroup.name = "lidar-dtm-group";
  const { center, width, height } = lidarMissionDataset.area;
  const rows = 4;
  const cols = 6;
  const tileW = width / cols;
  const tileH = height / rows;
  const includeGround = result?.settings?.includeGround ?? true;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const tile = new THREE.Mesh(
        new THREE.BoxGeometry(tileW * 0.94, 0.08 + ((row + col) % 3) * 0.02, tileH * 0.94),
        new THREE.MeshStandardMaterial({
          color: includeGround ? 0x2b7d52 : 0x77505d,
          emissive: includeGround ? 0x102e1f : 0x341520,
          transparent: true,
          opacity: score >= 90 ? 0.9 : score >= 70 ? 0.78 : 0.62
        })
      );
      tile.position.set(
        center.x - width / 2 + tileW * 0.5 + col * tileW,
        0.08,
        center.z - height / 2 + tileH * 0.5 + row * tileH
      );
      dtmGroup.add(tile);
    }
  }

  if (!includeGround || score < 70) {
    const warningLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(center.x - width / 2, 0.18, center.z - height / 2),
        new THREE.Vector3(center.x + width / 2, 0.18, center.z + height / 2)
      ]),
      new THREE.LineBasicMaterial({ color: 0xff5f94, transparent: true, opacity: 0.8 })
    );
    dtmGroup.add(warningLine);
  }

  sceneObjects.lidarOutputGroup.add(dtmGroup);
}

function createDSMPreview(score, result = gameState.lidarLastResult) {
  const dsmGroup = new THREE.Group();
  dsmGroup.name = "lidar-dsm-group";
  const settings = result?.settings ?? {
    includeGround: true,
    includeBuilding: true,
    includeVegetation: true,
    removeNoise: true
  };
  const { center } = lidarMissionDataset.area;

  if (settings.includeBuilding) {
    [
      { x: 0.8, z: -0.7, h: 2.8 },
      { x: 2.0, z: -0.7, h: 2.2 },
      { x: 1.4, z: 0.6, h: 3.1 }
    ].forEach((block) => {
      const height = block.h * (score >= 70 ? 1 : 0.82);
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, height, 0.95),
        new THREE.MeshStandardMaterial({
          color: 0x4b8fca,
          emissive: 0x12314a,
          transparent: true,
          opacity: 0.9
        })
      );
      mesh.position.set(center.x + block.x, 0.2 + height / 2, center.z + block.z);
      dsmGroup.add(mesh);
    });
  }

  if (settings.includeVegetation) {
    [
      { x: -2.0, z: 0.9, h: 1.6 },
      { x: -0.8, z: 1.5, h: 1.8 },
      { x: -2.5, z: -0.4, h: 1.4 }
    ].forEach((tree) => {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.1, 0.8, 8),
        new THREE.MeshStandardMaterial({ color: 0x6a4b2f, roughness: 0.92 })
      );
      trunk.position.set(center.x + tree.x, 0.45, center.z + tree.z);
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.5, tree.h * (score >= 70 ? 1 : 0.82), 10),
        new THREE.MeshStandardMaterial({ color: 0x73ff9e, emissive: 0x173722 })
      );
      crown.position.set(center.x + tree.x, 1.2 + tree.h * 0.3, center.z + tree.z);
      dsmGroup.add(trunk, crown);
    });
  }

  sceneObjects.lidarOutputGroup.add(dsmGroup);
}

function toggleDSMView() {
  gameState.lidarViewMode = "dsm";
  const dtmGroup = sceneObjects.lidarOutputGroup?.getObjectByName("lidar-dtm-group");
  const dsmGroup = sceneObjects.lidarOutputGroup?.getObjectByName("lidar-dsm-group");
  if (dtmGroup) {
    dtmGroup.visible = true;
  }
  if (dsmGroup) {
    dsmGroup.visible = true;
  }
  syncLidarViewButtons();
}

function toggleDTMView() {
  gameState.lidarViewMode = "dtm";
  const dtmGroup = sceneObjects.lidarOutputGroup?.getObjectByName("lidar-dtm-group");
  const dsmGroup = sceneObjects.lidarOutputGroup?.getObjectByName("lidar-dsm-group");
  if (dtmGroup) {
    dtmGroup.visible = true;
  }
  if (dsmGroup) {
    dsmGroup.visible = false;
  }
  syncLidarViewButtons();
}

function syncLidarViewButtons() {
  if (!dom.lidarShowDSMBtn || !dom.lidarShowDTMBtn) {
    return;
  }
  dom.lidarShowDSMBtn.classList.toggle("toggle-active", gameState.lidarViewMode === "dsm");
  dom.lidarShowDTMBtn.classList.toggle("toggle-active", gameState.lidarViewMode === "dtm");
}

function updateLidarToolStatus() {
  if (!dom.lidarToolBadge) {
    return;
  }

  const unlocked = isLidarUnlocked();
  dom.startLidarMissionBtn.disabled = !unlocked;
  dom.openLidarPanelBtn.disabled = !unlocked;

  if (unlocked) {
    dom.lidarToolBadge.textContent = "Unlocked";
    dom.lidarToolStatusText.textContent = gameState.lidarMissionActive
      ? "Active"
      : gameState.lidarLastResult
        ? "Completed"
        : "Unlocked";
    dom.lidarToolDescription.textContent =
      "LiDAR Scanner unlocked. Classify the point cloud to generate DTM and DSM preview.";
    dom.lidarToolProgress.textContent = gameState.lidarMissionActive
      ? "In progress"
      : gameState.lidarLastResult
        ? "Completed"
        : "Not started";
    return;
  }

  dom.lidarToolBadge.textContent = "Preview";
  dom.lidarToolStatusText.textContent = "Preview";
  dom.lidarToolDescription.textContent =
    "Preview locked. Complete the Drone Mapping mission first to unlock LiDAR Scanner.";
  dom.lidarToolProgress.textContent = "Not started";
}

function calculateHI(bmElevation, backsight) {
  return bmElevation + backsight;
}

function calculatePointElevation(hi, foresight) {
  return hi - foresight;
}

function calculateCutFill(existingElevation, designElevation) {
  return existingElevation - designElevation;
}

function calculateError(computedElevation, existingElevation) {
  return Math.abs(computedElevation - existingElevation);
}

function getRating(error) {
  if (error <= 0.02) {
    return "Perfect";
  }
  if (error <= 0.05) {
    return "Good";
  }
  if (error <= 0.1) {
    return "Warning";
  }
  return "Failed";
}

function getScore(error) {
  if (error <= 0.02) {
    return 100;
  }
  if (error <= 0.05) {
    return 80;
  }
  if (error <= 0.1) {
    return 50;
  }
  return 0;
}

function saveSTAResult(result) {
  gameState.measurements[result.staId] = result;
}

function updateHUD() {
  dom.moneyValue.textContent = formatMoney(gameState.money);
  dom.reputationValue.textContent = formatNumber(gameState.reputation, 0);
  dom.levelValue.textContent = formatNumber(gameState.projectLevel, 0);
}

function updateContractBoard() {
  const point = gameState.staPoints[gameState.selectedSTAIndex];
  if (!point || !gameState.benchmark) {
    return;
  }
  dom.contractStatusBadge.textContent = gameState.contractStatus;
  dom.bmElevation.textContent = `${formatNumber(gameState.benchmark.elevation)} m`;
  dom.currentStaName.textContent = point.name;
  dom.designElevation.textContent = `${formatNumber(point.designElevation)} m`;
}

function updateCurrentAnalysis() {
  const point = gameState.staPoints[gameState.selectedSTAIndex];
  const result = gameState.measurements[point.id] || gameState.currentAnalysis;
  if (!result || result.staId !== point.id) {
    dom.analysisBS.textContent = "-";
    dom.analysisFS.textContent = "-";
    dom.analysisElevation.textContent = "-";
    dom.analysisDecision.textContent = "-";
    return;
  }

  dom.analysisBS.textContent = `${formatNumber(result.bs)} m`;
  dom.analysisFS.textContent = `${formatNumber(result.fs)} m`;
  dom.analysisElevation.textContent = `${formatNumber(result.computedElevation)} m`;
  dom.analysisDecision.textContent = result.decision;
}

function updateMiniMap() {
  if (!dom.miniMap) {
    return;
  }

  if (!miniMapContext) {
    miniMapContext = dom.miniMap.getContext("2d");
  }
  if (!miniMapContext || !benchmarkMarker) {
    console.warn("Mini map context or benchmark marker not ready yet.");
    return;
  }

  const ctx = miniMapContext;
  const width = dom.miniMap.width;
  const height = dom.miniMap.height;
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = "#04111c";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(86,232,255,0.12)";
  ctx.lineWidth = 1;
  for (let x = 20; x < width; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 16; y < height; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const toMap = (x, z) => ({
    x: width / 2 + x * 10.5,
    y: height / 2 + z * 10.5
  });

  const roadStart = toMap(-11, 0);
  const roadEnd = toMap(11, 0);
  ctx.strokeStyle = "rgba(180,202,220,0.55)";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(roadStart.x, roadStart.y);
  ctx.lineTo(roadEnd.x, roadEnd.y);
  ctx.stroke();

  const bmPos = toMap(benchmarkMarker.position.x, benchmarkMarker.position.z);
  ctx.fillStyle = "#73ff9e";
  ctx.beginPath();
  ctx.arc(bmPos.x, bmPos.y, 6, 0, Math.PI * 2);
  ctx.fill();

  gameState.staPoints.forEach((point, index) => {
    const markerPos = toMap(point.position.x, point.position.z);
    const result = gameState.measurements[point.id];
    const isActive = index === gameState.selectedSTAIndex;

    ctx.fillStyle = "#ffe669";
    if (result && result.decision !== "OK") {
      ctx.fillStyle = "#ff5f94";
    } else if (result && result.decision === "OK") {
      ctx.fillStyle = "#73ff9e";
    }

    ctx.beginPath();
    ctx.arc(markerPos.x, markerPos.y, isActive ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();

    if (isActive) {
      ctx.strokeStyle = "#56e8ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(markerPos.x, markerPos.y, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  if (player) {
    const playerPos = toMap(player.position.x, player.position.z);
    ctx.fillStyle = "#56e8ff";
    ctx.beginPath();
    ctx.arc(playerPos.x, playerPos.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  if (waterpass) {
    const wpPos = toMap(waterpass.position.x, waterpass.position.z);
    ctx.strokeStyle = "#56e8ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(wpPos.x - 5, wpPos.y - 5, 10, 10);
  }
}

function addLog(message) {
  const timestamp = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });

  const entry = { timestamp, message };
  gameState.logHistory.unshift(entry);
  gameState.logHistory = gameState.logHistory.slice(0, 30);

  if (!dom.logList) {
    return;
  }

  renderLogs();
  saveGame();
}

function renderLogs() {
  dom.logList.innerHTML = "";
  gameState.logHistory.forEach((entry) => {
    const item = document.createElement("article");
    item.className = "log-item";
    item.innerHTML = `<time>${entry.timestamp}</time><p>${entry.message}</p>`;
    dom.logList.appendChild(item);
  });
}

function restoreLogHistory() {
  renderLogs();
}

function updateProgress() {
  const measuredCount = Object.keys(gameState.measurements).length;
  const totalCount = gameState.staPoints.length || 1;
  const percent = (measuredCount / totalCount) * 100;
  dom.progressFill.style.width = `${percent}%`;
  dom.progressCounter.textContent = `${measuredCount}/${gameState.staPoints.length} STA`;
  dom.progressPercent.textContent = `${Math.round(percent)}%`;

  if (measuredCount === 0) {
    gameState.contractStatus = gameState.contractActive ? "Active" : "Ready";
  } else if (measuredCount < gameState.staPoints.length) {
    gameState.contractStatus = "Active";
  } else {
    gameState.contractStatus = "Completed";
  }

  updateContractBoard();
}

function saveUnlockedOutput(outputKey) {
  if (!gameState.unlockedOutputs.includes(outputKey)) {
    gameState.unlockedOutputs.push(outputKey);
  }
  if (!gameState.completedOutputs.includes(outputKey)) {
    gameState.completedOutputs.push(outputKey);
  }
}

function updateUnlockedOutputs() {
  if (!dom.outputStatusBadge) {
    return;
  }

  if (!gameState.unlockedOutputs.length) {
    dom.outputStatusBadge.textContent = "Locked";
    updateTotalStationToolStatus();
    updateDroneToolStatus();
    updateLidarToolStatus();
    return;
  }

  dom.outputStatusBadge.textContent = `${gameState.unlockedOutputs.length} Unlocked`;
  updateTotalStationToolStatus();
  updateDroneToolStatus();
  updateLidarToolStatus();
}

function updateTotalStationToolStatus() {
  if (!dom.tsToolBadge) {
    return;
  }

  const unlocked = isTotalStationUnlocked();
  const measured = Object.keys(gameState.totalStationPointResults).length;
  const total = getTotalStationMissionPoints().length;
  dom.tsToolProgress.textContent = `${measured}/${total}`;
  dom.tsToolTarget.textContent = gameState.totalStationSelectedPointId;
  dom.startTSMissionBtn.disabled = !unlocked;
  dom.openTSPanelBtn.disabled = !unlocked;

  if (unlocked) {
    dom.tsToolBadge.textContent = "Unlocked";
    dom.tsToolStatusText.textContent = gameState.totalStationMissionActive
      ? "Active"
      : gameState.totalStationLastResults
        ? "Completed"
        : "Unlocked";
    dom.tsToolDescription.textContent =
      "Total Station Basic unlocked. Measure detail points to generate 3D building output.";
    return;
  }

  dom.tsToolBadge.textContent = "Preview";
  dom.tsToolStatusText.textContent = "Preview";
  dom.tsToolDescription.textContent =
    "Preview locked. Complete the Waterpass mission first to unlock Total Station Basic.";
}

function updateTotalStationResultPanel() {
  if (!dom.tsResultTarget) {
    return;
  }

  const measured = Object.keys(gameState.totalStationPointResults).length;
  const total = getTotalStationMissionPoints().length;
  const selectedPoint = getTotalStationPointById(gameState.totalStationSelectedPointId);
  const latestResult = selectedPoint ? gameState.totalStationPointResults[selectedPoint.id] : null;

  dom.tsResultTarget.textContent = selectedPoint ? selectedPoint.id : "-";
  dom.tsResultRating.textContent = latestResult ? latestResult.rating : "-";
  dom.tsResultError.textContent = latestResult ? `${formatNumber(latestResult.totalError)} m` : "-";
  dom.tsResultProgress.textContent = `${measured}/${total}`;
}

function renderSurveyOutputPanel() {
  if (!dom.surveyOutputPanel) {
    return;
  }

  const cards = [];

  if (gameState.unlockedOutputs.includes("levelled_road") && gameState.lastResults) {
    cards.push(`
      <article class="output-card">
        <h3>Waterpass Output: Levelled Road</h3>
        <p>
          The completed levelling pass is now visualized in 3D with a refined road surface, cut/fill markers,
          elevation profile, and STA decision labels.
        </p>
        <div class="output-meta">
          <span class="output-chip">Levelled Road</span>
          <span class="output-chip">Avg Score ${formatNumber(gameState.lastResults.averageScore, 0)}</span>
          <span class="output-chip">Avg Error ${formatNumber(gameState.lastResults.averageError)} m</span>
        </div>
      </article>
    `);
  }

  if (gameState.unlockedOutputs.includes("ts_building_model") && gameState.totalStationLastResults) {
    cards.push(`
      <article class="output-card">
        <h3>Total Station Output: 3D Building</h3>
        <p>
          Detail survey coordinates have been reconstructed into a 3D building, parcel boundary, road edge,
          and point network based on the Total Station mission.
        </p>
        <div class="output-meta">
          <span class="output-chip">3D Building</span>
          <span class="output-chip">Avg Score ${formatNumber(gameState.totalStationLastResults.averageScore, 0)}</span>
          <span class="output-chip">${gameState.totalStationLastResults.buildingUnlocked ? "Building Ready" : "Needs Better Corners"}</span>
        </div>
      </article>
    `);
  }

  if (gameState.unlockedOutputs.includes("drone_orthomosaic") && gameState.droneLastResult) {
    cards.push(`
      <article class="output-card">
        <h3>Drone Output: Orthomosaic + DSM</h3>
        <p>
          Flight planning parameters have generated a drone preview with orthomosaic tiles, DSM blocks,
          active GCP markers, and a preserved flight path over the synthetic mapping area.
        </p>
        <div class="output-meta">
          <span class="output-chip">Drone Mapping</span>
          <span class="output-chip">Score ${formatNumber(gameState.droneLastResult.score, 0)}</span>
          <span class="output-chip">${gameState.droneLastResult.rating}</span>
        </div>
      </article>
    `);
  }

  if (gameState.unlockedOutputs.includes("lidar_dtm_dsm") && gameState.lidarLastResult) {
    cards.push(`
      <article class="output-card">
        <h3>LiDAR Output: Classified Cloud + DTM/DSM</h3>
        <p>
          Synthetic LiDAR classification now displays a filtered point cloud, DTM terrain preview,
          DSM structures, and vegetation reconstruction over the LiDAR patch.
        </p>
        <div class="output-meta">
          <span class="output-chip">LiDAR Mapping</span>
          <span class="output-chip">Score ${formatNumber(gameState.lidarLastResult.score, 0)}</span>
          <span class="output-chip">${gameState.lidarLastResult.rating}</span>
        </div>
      </article>
    `);
  }

  if (!cards.length) {
    dom.surveyOutputPanel.innerHTML = `
      <p class="output-empty">
        No unlocked output yet. Finish the Waterpass mission to reveal the levelled road visualization.
      </p>
    `;
    return;
  }

  dom.surveyOutputPanel.innerHTML = cards.join("");
}

function clearWaterpassOutput() {
  if (sceneObjects.waterpassOutputGroup) {
    scene.remove(sceneObjects.waterpassOutputGroup);
  }
  sceneObjects.waterpassOutputGroup = new THREE.Group();
  sceneObjects.waterpassOutputGroup.name = "waterpass-output-group";
  scene.add(sceneObjects.waterpassOutputGroup);
}

function clearTotalStationOutput() {
  if (sceneObjects.totalStationOutputGroup) {
    scene.remove(sceneObjects.totalStationOutputGroup);
  }
  sceneObjects.totalStationOutputGroup = new THREE.Group();
  sceneObjects.totalStationOutputGroup.name = "total-station-output-group";
  scene.add(sceneObjects.totalStationOutputGroup);
}

function showWaterpassOutput(results) {
  const summary = Array.isArray(results) ? { results } : results;
  if (!summary || !Array.isArray(summary.results) || summary.results.length !== gameState.staPoints.length) {
    return;
  }

  clearWaterpassOutput();
  createLevelledRoad(summary.results);
  createCutFillMarkers(summary.results);
  createElevationProfile(summary.results);
  createSTALabels(summary.results);
  createCompletionBoard("Road Levelling Completed", "Output: Levelled road + cut/fill markers");
  saveUnlockedOutput("levelled_road");
  updateUnlockedOutputs();
  renderSurveyOutputPanel();
  saveGame();
}

function showTotalStationOutput(results) {
  const summary = Array.isArray(results) ? { results } : results;
  if (!summary || !Array.isArray(summary.results) || !summary.results.length) {
    return;
  }

  clearTotalStationOutput();
  createDetailPointMarkers(summary.results);
  createRoadEdge(summary.results);
  createParcelBoundary(summary.results);
  if (summary.buildingUnlocked) {
    createBuildingFromSurveyPoints(summary.results.filter((result) => ["P002", "P003", "P004", "P005"].includes(result.pointId)));
  }
  createCompletionBoard(
    "Total Station Detail Survey Completed",
    "Output: 3D Building + Parcel Boundary + Road Edge",
    sceneObjects.totalStationOutputGroup,
    new THREE.Vector3(-3.8, 0, 7.3),
    summary.buildingUnlocked ? "3D Building Unlocked" : "Building Accuracy Incomplete"
  );
  saveUnlockedOutput("ts_building_model");
  updateUnlockedOutputs();
  renderSurveyOutputPanel();
  saveGame();
}

function createLevelledRoad(results) {
  const width = 1.85;
  const vertices = [];
  const indices = [];

  results.forEach((result) => {
    const point = gameState.staPoints.find((item) => item.id === result.staId);
    if (!point) {
      return;
    }
    const y = elevationToSceneY(result.designElevation);
    vertices.push(point.position.x, y, -width);
    vertices.push(point.position.x, y, width);
  });

  for (let i = 0; i < results.length - 1; i += 1) {
    const leftA = i * 2;
    const rightA = i * 2 + 1;
    const leftB = i * 2 + 2;
    const rightB = i * 2 + 3;
    indices.push(leftA, rightA, leftB, rightA, rightB, leftB);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const roadSurface = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: 0x5eaed4,
      emissive: 0x11324d,
      roughness: 0.35,
      metalness: 0.18,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide
    })
  );

  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: 0x56e8ff, transparent: true, opacity: 0.95 })
  );

  sceneObjects.waterpassOutputGroup.add(roadSurface, outline);
}

function createBuildingFromSurveyPoints(points) {
  if (!points.length) {
    return;
  }

  const scenePoints = points.map((point) => mapSurveyCoordinateToScene({
    x: point.measuredX,
    y: point.measuredY,
    z: point.measuredZ
  }));

  const minX = Math.min(...scenePoints.map((point) => point.x));
  const maxX = Math.max(...scenePoints.map((point) => point.x));
  const minZ = Math.min(...scenePoints.map((point) => point.z));
  const maxZ = Math.max(...scenePoints.map((point) => point.z));
  const baseY = Math.min(...scenePoints.map((point) => point.y));
  const width = Math.max(1.2, maxX - minX);
  const depth = Math.max(1.2, maxZ - minZ);
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  const buildingHeight = 3.8;

  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, buildingHeight, depth),
    new THREE.MeshStandardMaterial({ color: 0x536780, emissive: 0x132130, roughness: 0.5 })
  );
  building.position.set(centerX, baseY + buildingHeight / 2, centerZ);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(width, depth) * 0.62, 1.35, 4),
    new THREE.MeshStandardMaterial({ color: 0x31475a, emissive: 0x0e1a23, roughness: 0.55 })
  );
  roof.position.set(centerX, baseY + buildingHeight + 0.62, centerZ);
  roof.rotation.y = Math.PI / 4;

  sceneObjects.totalStationOutputGroup.add(building, roof);
}

function createParcelBoundary(points) {
  const parcelPoint = points.find((point) => point.pointId === "P006");
  if (!parcelPoint) {
    return;
  }

  const p006 = mapSurveyCoordinateToScene({
    x: parcelPoint.measuredX,
    y: parcelPoint.measuredY,
    z: parcelPoint.measuredZ
  });
  const p005Truth = mapSurveyCoordinateToScene(getTotalStationPointById("P005"));
  const vertices = [
    new THREE.Vector3(p006.x, p006.y + 0.18, p006.z),
    new THREE.Vector3(p005Truth.x - 1.2, p005Truth.y + 0.18, p005Truth.z + 0.2),
    new THREE.Vector3(p005Truth.x + 1.2, p005Truth.y + 0.18, p005Truth.z + 1.45),
    new THREE.Vector3(p006.x + 0.6, p006.y + 0.18, p006.z + 2.15),
    new THREE.Vector3(p006.x, p006.y + 0.18, p006.z)
  ];

  const boundary = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(vertices),
    new THREE.LineBasicMaterial({ color: 0xffe669 })
  );
  sceneObjects.totalStationOutputGroup.add(boundary);
}

function createRoadEdge(points) {
  const roadPoint = points.find((point) => point.pointId === "P001");
  if (!roadPoint) {
    return;
  }

  const p001 = mapSurveyCoordinateToScene({
    x: roadPoint.measuredX,
    y: roadPoint.measuredY,
    z: roadPoint.measuredZ
  });
  const roadEdge = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(p001.x - 3.6, p001.y + 0.1, p001.z - 0.4),
      new THREE.Vector3(p001.x + 4.6, p001.y + 0.1, p001.z + 0.25)
    ]),
    new THREE.LineBasicMaterial({ color: 0xe4faff })
  );
  sceneObjects.totalStationOutputGroup.add(roadEdge);
}

function createDetailPointMarkers(results) {
  const networkPoints = [];

  results.forEach((result) => {
    const scenePoint = mapSurveyCoordinateToScene({
      x: result.measuredX,
      y: result.measuredY,
      z: result.measuredZ
    });

    const color =
      result.score >= 100
        ? 0x56e8ff
        : result.score >= 80
          ? 0x73ff9e
          : result.score >= 50
            ? 0xffe669
            : 0xff5f94;

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 12),
      new THREE.MeshStandardMaterial({ color, emissive: color === 0xff5f94 ? 0x421423 : 0x163643 })
    );
    marker.position.set(scenePoint.x, scenePoint.y + 0.24, scenePoint.z);
    sceneObjects.totalStationOutputGroup.add(marker);
    networkPoints.push(new THREE.Vector3(scenePoint.x, scenePoint.y + 0.18, scenePoint.z));

    const label = createTextSprite(`${result.pointId}\n${result.rating}`, {
      fillStyle: "#e7f8ff",
      accentStyle: result.score >= 80 ? "#73ff9e" : result.score >= 50 ? "#ffe669" : "#ff5f94",
      background: "rgba(3, 12, 20, 0.88)",
      border: "#56e8ff",
      fontSize: 20,
      scale: 1.32
    });
    label.position.set(scenePoint.x, scenePoint.y + 1.18, scenePoint.z);
    sceneObjects.totalStationOutputGroup.add(label);
  });

  if (networkPoints.length > 1) {
    const network = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(networkPoints),
      new THREE.LineBasicMaterial({ color: 0x56e8ff, transparent: true, opacity: 0.72 })
    );
    sceneObjects.totalStationOutputGroup.add(network);
  }
}

function createCutFillMarkers(results) {
  results.forEach((result) => {
    const point = gameState.staPoints.find((item) => item.id === result.staId);
    if (!point) {
      return;
    }

    const decisionMap = {
      CUT: { color: 0xff5f94, emissive: 0x4c1830, label: "CUT" },
      FILL: { color: 0xffb866, emissive: 0x5a3014, label: "FILL" },
      OK: { color: 0x73ff9e, emissive: 0x153f24, label: "OK" }
    };
    const style = decisionMap[result.decision] || decisionMap.OK;
    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.9, 12),
      new THREE.MeshStandardMaterial({ color: style.color, emissive: style.emissive })
    );
    marker.position.set(point.position.x, elevationToSceneY(result.computedElevation) + 0.6, 2.55);
    sceneObjects.waterpassOutputGroup.add(marker);

    const label = createTextSprite(style.label, {
      fillStyle: style.color,
      background: "rgba(4, 12, 20, 0.86)",
      border: "#dff7ff",
      fontSize: 30,
      scale: 1.45
    });
    label.position.set(point.position.x, elevationToSceneY(result.computedElevation) + 1.28, 2.55);
    sceneObjects.waterpassOutputGroup.add(label);
  });
}

function createElevationProfile(results) {
  const baseZ = -5.8;
  const profileGroup = new THREE.Group();

  const axis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-9.5, 0.32, baseZ),
      new THREE.Vector3(9.5, 0.32, baseZ)
    ]),
    new THREE.LineBasicMaterial({ color: 0x4c677a })
  );
  profileGroup.add(axis);

  const designPoints = [];
  const measuredPoints = [];

  results.forEach((result) => {
    const point = gameState.staPoints.find((item) => item.id === result.staId);
    if (!point) {
      return;
    }
    designPoints.push(new THREE.Vector3(point.position.x, 0.38 + (result.designElevation - gameState.benchmark.elevation) * 1.65, baseZ));
    measuredPoints.push(new THREE.Vector3(point.position.x, 0.38 + (result.computedElevation - gameState.benchmark.elevation) * 1.65, baseZ));
  });

  const designLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(designPoints),
    new THREE.LineBasicMaterial({ color: 0x56e8ff })
  );
  const measuredLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(measuredPoints),
    new THREE.LineBasicMaterial({ color: 0x73ff9e })
  );

  profileGroup.add(designLine, measuredLine);

  const profileLabel = createTextSprite("Elevation Profile", {
    fillStyle: "#56e8ff",
    background: "rgba(4, 12, 20, 0.82)",
    border: "#56e8ff",
    fontSize: 28,
    scale: 1.7
  });
  profileLabel.position.set(0, 1.95, baseZ);
  profileGroup.add(profileLabel);

  sceneObjects.waterpassOutputGroup.add(profileGroup);
}

function createSTALabels(results) {
  results.forEach((result) => {
    const point = gameState.staPoints.find((item) => item.id === result.staId);
    if (!point) {
      return;
    }

    const label = createTextSprite(
      `${result.staName}\nEL ${formatNumber(result.computedElevation)} m\n${result.decision}`,
      {
        fillStyle: "#e7f8ff",
        accentStyle: result.decision === "CUT" ? "#ff5f94" : result.decision === "FILL" ? "#ffb866" : "#73ff9e",
        background: "rgba(3, 12, 20, 0.88)",
        border: "#56e8ff",
        fontSize: 24,
        scale: 1.95
      }
    );
    label.position.set(point.position.x, elevationToSceneY(result.computedElevation) + 1.72, -2.65);
    sceneObjects.waterpassOutputGroup.add(label);
  });
}

function createCompletionBoard(
  title,
  subtitle,
  targetGroup = sceneObjects.waterpassOutputGroup,
  position = new THREE.Vector3(10.8, 0, -5.15),
  unlockText = "Mission Output Unlocked"
) {
  const boardGroup = new THREE.Group();
  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 2.3, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x667b90, roughness: 0.7 })
  );
  stand.position.y = 1.15;

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.05),
    new THREE.MeshStandardMaterial({
      map: createBoardTexture(title, subtitle, unlockText),
      transparent: true,
      side: THREE.DoubleSide
    })
  );
  face.position.set(0, 2.45, 0);

  boardGroup.add(stand, face);
  boardGroup.position.copy(position);
  targetGroup.add(boardGroup);
}

function createBoardTexture(title, subtitle, unlockText = "Mission Output Unlocked") {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    console.warn("Failed to acquire 2D context for board texture. Using blank fallback texture.");
    return new THREE.CanvasTexture(canvas);
  }

  ctx.fillStyle = "#071521";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#56e8ff";
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = "#56e8ff";
  ctx.font = "700 66px Rajdhani, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, canvas.width / 2, 190);

  ctx.fillStyle = "#d7eef8";
  ctx.font = "500 36px Space Grotesk, sans-serif";
  ctx.fillText(subtitle, canvas.width / 2, 280);

  ctx.fillStyle = "#73ff9e";
  ctx.font = "600 30px Rajdhani, sans-serif";
  ctx.fillText(unlockText, canvas.width / 2, 372);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createTextSprite(text, options = {}) {
  const {
    fillStyle = "#e7f8ff",
    accentStyle = fillStyle,
    background = "rgba(4, 12, 20, 0.84)",
    border = "#56e8ff",
    fontSize = 28,
    scale = 1.5
  } = options;

  const lines = text.split("\n");
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    console.warn(`Failed to acquire 2D context for sprite label: ${text}`);
    return new THREE.Group();
  }

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${fontSize}px Rajdhani, sans-serif`;
  lines.forEach((line, index) => {
    ctx.fillStyle = index === lines.length - 1 && lines.length > 1 ? accentStyle : fillStyle;
    ctx.fillText(line, canvas.width / 2, 72 + index * 58);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sprite.scale.set(scale * 1.8, scale * 0.9, 1);
  return sprite;
}

function showResultSummary() {
  if (gameState.contractFinalized && gameState.lastResults) {
    renderSummary(gameState.lastResults);
    showWaterpassOutput(gameState.lastResults);
    resetMovementInput();
    dom.summaryModal.classList.remove("hidden");
    dom.summaryModal.setAttribute("aria-hidden", "false");
    gameState.summaryOpen = true;
    return;
  }

  const results = gameState.staPoints
    .map((point) => gameState.measurements[point.id])
    .filter(Boolean);

  const averageError = results.reduce((sum, item) => sum + item.error, 0) / results.length;
  const averageScore = results.reduce((sum, item) => sum + item.score, 0) / results.length;
  const reward = calculateReward(averageError, averageScore);
  const missionStatus = averageScore >= 50 ? "Mission Completed" : "Mission Failed";

  gameState.money += reward.moneyEarned;
  gameState.reputation += reward.reputationGained;
  gameState.completedRuns += 1;
  gameState.projectLevel = 1 + Math.floor(gameState.completedRuns / 2);
  gameState.lastResults = {
    missionStatus,
    totalSTA: results.length,
    averageError,
    averageScore,
    reward,
    results,
    completedAt: new Date().toISOString()
  };
  gameState.summaryOpen = true;
  gameState.contractFinalized = true;

  renderSummary(gameState.lastResults);
  showWaterpassOutput(gameState.lastResults);
  resetMovementInput();
  dom.summaryModal.classList.remove("hidden");
  dom.summaryModal.setAttribute("aria-hidden", "false");
  addLog(`${missionStatus}. Reward ${formatMoney(reward.moneyEarned)} and reputation +${reward.reputationGained}.`);
  updateHUD();
}

function calculateReward(averageError, averageScore) {
  let moneyEarned = 1000;
  if (averageError <= 0.02) {
    moneyEarned += 500;
  }

  let reputationGained = 0;
  if (averageScore >= 90) {
    reputationGained = 15;
  } else if (averageScore >= 75) {
    reputationGained = 10;
  } else if (averageScore >= 50) {
    reputationGained = 5;
  }

  return {
    moneyEarned,
    reputationGained
  };
}

function exportCSV() {
  const summary = gameState.lastResults;
  if (!summary || !summary.results.length) {
    addLog("No mission summary available yet for CSV export.");
    return;
  }

  const lines = [
    [
      "STA",
      "Design Elevation",
      "Existing Elevation",
      "Computed Elevation",
      "Error",
      "Decision",
      "Rating",
      "Score"
    ].join(",")
  ];

  summary.results.forEach((result) => {
    lines.push([
      result.staName,
      formatNumber(result.designElevation),
      formatNumber(result.existingElevation),
      formatNumber(result.computedElevation),
      formatNumber(result.error),
      result.decision,
      result.rating,
      result.score
    ].join(","));
  });

  lines.push("");
  lines.push(`Average Error,${formatNumber(summary.averageError)}`);
  lines.push(`Average Score,${formatNumber(summary.averageScore, 0)}`);
  lines.push(`Money Earned,${summary.reward.moneyEarned}`);
  lines.push(`Reputation Gained,${summary.reward.reputationGained}`);

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "geomeasure-quest-results.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  addLog("CSV exported for mission report handoff.");
}

function saveGame() {
  const saveData = {
    money: gameState.money,
    reputation: gameState.reputation,
    projectLevel: gameState.projectLevel,
    completedRuns: gameState.completedRuns,
    lastResults: gameState.lastResults,
    logHistory: gameState.logHistory,
    unlockedOutputs: gameState.unlockedOutputs,
    completedOutputs: gameState.completedOutputs,
    totalStationLastResults: gameState.totalStationLastResults,
    droneLastResult: gameState.droneLastResult,
    lidarLastResult: gameState.lidarLastResult,
    lidarViewMode: gameState.lidarViewMode
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      gameState.money = 2500;
      gameState.reputation = 0;
      gameState.projectLevel = 1;
      gameState.completedRuns = 0;
      gameState.lastResults = null;
      gameState.logHistory = [];
      gameState.unlockedOutputs = [];
      gameState.completedOutputs = [];
      gameState.totalStationMissionActive = false;
      gameState.totalStationSelectedPointId = "BS01";
      gameState.totalStationPointResults = {};
      gameState.totalStationLastResults = null;
      gameState.droneMissionActive = false;
      gameState.droneLastResult = null;
      gameState.lidarMissionActive = false;
      gameState.lidarLastResult = null;
      gameState.lidarViewMode = "dsm";
      return;
    }

    const parsed = JSON.parse(raw);
    gameState.money = parsed.money ?? 2500;
    gameState.reputation = parsed.reputation ?? 0;
    gameState.projectLevel = parsed.projectLevel ?? 1;
    gameState.completedRuns = parsed.completedRuns ?? 0;
    gameState.lastResults = parsed.lastResults ?? null;
    gameState.logHistory = Array.isArray(parsed.logHistory) ? parsed.logHistory : [];
    gameState.unlockedOutputs = Array.isArray(parsed.unlockedOutputs)
      ? parsed.unlockedOutputs
      : parsed.lastResults
        ? ["levelled_road"]
        : [];
    gameState.completedOutputs = Array.isArray(parsed.completedOutputs)
      ? parsed.completedOutputs
      : [...gameState.unlockedOutputs];
    gameState.totalStationMissionActive = false;
    gameState.totalStationSelectedPointId = "BS01";
    gameState.totalStationLastResults = parsed.totalStationLastResults ?? null;
    gameState.totalStationPointResults = gameState.totalStationLastResults
      ? Object.fromEntries(gameState.totalStationLastResults.results.map((result) => [result.pointId, result]))
      : {};
    gameState.droneMissionActive = false;
    gameState.droneLastResult = parsed.droneLastResult ?? null;
    gameState.lidarMissionActive = false;
    gameState.lidarLastResult = parsed.lidarLastResult ?? null;
    gameState.lidarViewMode = parsed.lidarViewMode === "dtm" ? "dtm" : "dsm";
  } catch (error) {
    gameState.money = 2500;
    gameState.reputation = 0;
    gameState.projectLevel = 1;
    gameState.completedRuns = 0;
    gameState.lastResults = null;
    gameState.logHistory = [];
    gameState.unlockedOutputs = [];
    gameState.completedOutputs = [];
    gameState.totalStationMissionActive = false;
    gameState.totalStationSelectedPointId = "BS01";
    gameState.totalStationPointResults = {};
    gameState.totalStationLastResults = null;
    gameState.droneMissionActive = false;
    gameState.droneLastResult = null;
    gameState.lidarMissionActive = false;
    gameState.lidarLastResult = null;
    gameState.lidarViewMode = "dsm";
  }
}

function resetContract() {
  gameState.measurements = {};
  gameState.currentAnalysis = null;
  gameState.latestCalculation = null;
  gameState.contractActive = true;
  gameState.contractStatus = "Active";
  gameState.summaryOpen = false;
  gameState.contractFinalized = false;
  gameState.droneMissionActive = false;
  gameState.lidarMissionActive = false;
  resetMovementInput();
  selectSTA(0);
  populateCalculationResult(null);
  closeCalculationPanel();
  closeSummary();
  closeDronePanel();
  closeLidarPanel();
  updateProgress();
  updateCurrentAnalysis();
  refreshSTAVisuals();
  updateMiniMap();
  updateUnlockedOutputs();
  updateTotalStationToolStatus();
  updateTotalStationResultPanel();
  updateDroneToolStatus();
  updateLidarToolStatus();
  renderSurveyOutputPanel();
  addLog("Contract accepted. BM measured, route reset, and survey team ready at STA 0+000.");
}

function closeSummary() {
  resetMovementInput();
  dom.summaryModal.classList.add("hidden");
  dom.summaryModal.setAttribute("aria-hidden", "true");
  gameState.summaryOpen = false;
}

function renderSummary(summary) {
  dom.summaryTitle.textContent = summary.missionStatus;
  dom.summaryTotalSTA.textContent = String(summary.totalSTA);
  dom.summaryAverageError.textContent = `${formatNumber(summary.averageError)} m`;
  dom.summaryAverageScore.textContent = formatNumber(summary.averageScore, 0);
  dom.summaryMoneyEarned.textContent = formatMoney(summary.reward.moneyEarned);
  dom.summaryReputationGained.textContent = `+${summary.reward.reputationGained}`;
  dom.summaryTableBody.innerHTML = summary.results.map((result) => {
    const decisionClass = result.decision.toLowerCase();
    const ratingClass = result.rating.toLowerCase();
    return `
      <tr>
        <td>${result.staName}</td>
        <td>${formatNumber(result.designElevation)}</td>
        <td>${formatNumber(result.existingElevation)}</td>
        <td>${formatNumber(result.computedElevation)}</td>
        <td>${formatNumber(result.error)}</td>
        <td><span class="decision-pill ${decisionClass}">${result.decision}</span></td>
        <td><span class="rating-pill ${ratingClass}">${result.rating}</span></td>
        <td>${result.score}</td>
      </tr>
    `;
  }).join("");
}

function populateCalculationResult(result) {
  if (!result) {
    dom.resultHI.textContent = "-";
    dom.resultElevation.textContent = "-";
    dom.resultError.textContent = "-";
    dom.resultDecision.textContent = "-";
    dom.resultRating.textContent = "-";
    dom.resultScore.textContent = "-";
    return;
  }

  dom.resultHI.textContent = `${formatNumber(result.hi)} m`;
  dom.resultElevation.textContent = `${formatNumber(result.computedElevation)} m`;
  dom.resultError.textContent = `${formatNumber(result.error)} m`;
  dom.resultDecision.textContent = result.decision;
  dom.resultRating.textContent = result.rating;
  dom.resultScore.textContent = String(result.score);
}

function showCalculationWarning(message) {
  dom.calcWarning.textContent = message;
  dom.calcWarning.classList.remove("hidden");
}

function clearCalculationWarning() {
  dom.calcWarning.textContent = "";
  dom.calcWarning.classList.add("hidden");
}

function refreshSTAVisuals() {
  sceneObjects.staMarkers.forEach((marker) => {
    const point = gameState.staPoints[marker.userData.index];
    const result = gameState.measurements[point.id];
    const isActive = marker.userData.index === gameState.selectedSTAIndex;

    marker.children.forEach((child, childIndex) => {
      if (!child.material || !child.material.color) {
        return;
      }

      if (result) {
        if (result.decision === "OK") {
          child.material.color.set(childIndex === 0 ? 0x2bdb75 : 0x9affb8);
          child.material.emissive.set(childIndex === 0 ? 0x114f28 : 0x24552f);
        } else {
          child.material.color.set(childIndex === 0 ? 0xdc4174 : 0xff92b3);
          child.material.emissive.set(childIndex === 0 ? 0x591830 : 0x4f1a2f);
        }
      } else {
        child.material.color.set(childIndex === 0 ? 0xc2a739 : 0xffee95);
        child.material.emissive.set(childIndex === 0 ? 0x4f3b12 : 0x6c631b);
      }
    });

    marker.scale.setScalar(isActive ? 1.12 : 1);
    marker.position.y = isActive ? 0.06 : 0;
  });
}

function updateWaterpassPosition() {
  if (!waterpass || !gameState.staPoints.length) {
    return;
  }
  const point = gameState.staPoints[gameState.selectedSTAIndex];
  waterpass.position.set(point.position.x, 0, point.position.z + 1.6);
}

function updateLevellingRodPosition() {
  if (!levellingRod || !gameState.staPoints.length) {
    return;
  }
  const point = gameState.staPoints[gameState.selectedSTAIndex];
  levellingRod.position.set(point.position.x, 0, point.position.z - 1.4);
}

function resetMovementInput() {
  inputState.forward = false;
  inputState.backward = false;
  inputState.left = false;
  inputState.right = false;
}

function isAnyModalOpen() {
  return !dom.calculationModal.classList.contains("hidden")
    || !dom.summaryModal.classList.contains("hidden")
    || !dom.tsModal.classList.contains("hidden")
    || !dom.droneModal.classList.contains("hidden")
    || !dom.lidarModal.classList.contains("hidden")
    || !dom.tsSummaryModal.classList.contains("hidden");
}

function handleResize() {
  if (!renderer || !camera) {
    return;
  }

  const width = dom.sceneContainer.clientWidth || 800;
  const height = dom.sceneContainer.clientHeight || 600;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  sceneContainerRect = dom.sceneContainer.getBoundingClientRect();
  updateMiniMap();
}

function bootstrapGame() {
  if (window.__geoMeasureQuestBooted) {
    return;
  }
  window.__geoMeasureQuestBooted = true;
  initGame();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrapGame);
} else {
  bootstrapGame();
}
