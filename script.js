/* =========================================================
   MOLGPT — STABLE BUTTON + INSTANT TEHRAN MAP BUILD
   Schnitzel Systems | Browser simulation
   ========================================================= */

"use strict";

/* ---------------- PAGE NAVIGATION ---------------- */

const pageNames = {
    ai: "MOLGPT Assistant",
    plane: "MOL CARGO 001",
    library: "MOL Library",
    seals: "100 Schnitzels"
};

const navButtons = [...document.querySelectorAll(".nav-btn")];
const pages = [...document.querySelectorAll(".page")];
const pageTitle = document.getElementById("pageTitle");

function showPage(pageId) {
    const page = document.getElementById(pageId);
    if (!page) return;

    pages.forEach(item => item.classList.toggle("active", item === page));
    navButtons.forEach(button =>
        button.classList.toggle("active", button.dataset.page === pageId)
    );

    if (pageTitle) pageTitle.textContent = pageNames[pageId] || "MOLGPT";

    if (pageId === "plane") {
        requestAnimationFrame(() => requestAnimationFrame(() => {
            resizeMap();
            drawMap();
        }));
    }
}

navButtons.forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
});

/* ---------------- MATHS ENGINE ---------------- */

function tokenizeMath(expression) {
    const tokens = expression.match(/(?:\d+(?:\.\d*)?|\.\d+)|(?:[a-zA-Z]+)|[()+\-*/%^]/g);
    if (!tokens || tokens.join("") !== expression.replace(/\s/g, "")) {
        throw new Error("I couldn't understand that maths expression.");
    }
    return tokens;
}

function calculateMath(expression) {
    const tokens = tokenizeMath(expression);
    let position = 0;

    const constants = { pi: Math.PI, e: Math.E };
    const functions = {
        sqrt: x => Math.sqrt(x),
        abs: x => Math.abs(x),
        sin: x => Math.sin(x * Math.PI / 180),
        cos: x => Math.cos(x * Math.PI / 180),
        tan: x => Math.tan(x * Math.PI / 180),
        log: x => Math.log10(x),
        ln: x => Math.log(x),
        round: x => Math.round(x),
        floor: x => Math.floor(x),
        ceil: x => Math.ceil(x)
    };

    const peek = () => tokens[position];
    const take = () => tokens[position++];

    function primary() {
        const token = take();
        if (token === undefined) throw new Error("Incomplete expression.");
        if (token === "+") return primary();
        if (token === "-") return -primary();

        if (token === "(") {
            const value = addSub();
            if (take() !== ")") throw new Error("Missing closing bracket.");
            return value;
        }

        if (/^\d/.test(token) || /^\.\d/.test(token)) return Number(token);

        const name = token.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(constants, name)) return constants[name];

        if (Object.prototype.hasOwnProperty.call(functions, name)) {
            if (take() !== "(") throw new Error("Put brackets after the function.");
            const value = addSub();
            if (take() !== ")") throw new Error("Missing closing bracket.");
            return functions[name](value);
        }
        throw new Error("Unknown number or function: " + token);
    }

    function power() {
        const value = primary();
        if (peek() === "^") {
            take();
            return Math.pow(value, power());
        }
        return value;
    }

    function multiplyDivide() {
        let value = power();
        while (["*", "/", "%"].includes(peek())) {
            const op = take();
            const next = power();
            if ((op === "/" || op === "%") && next === 0) {
                throw new Error("Cannot divide by zero.");
            }
            if (op === "*") value *= next;
            if (op === "/") value /= next;
            if (op === "%") value %= next;
        }
        return value;
    }

    function addSub() {
        let value = multiplyDivide();
        while (peek() === "+" || peek() === "-") {
            const op = take();
            const next = multiplyDivide();
            value = op === "+" ? value + next : value - next;
        }
        return value;
    }

    const result = addSub();
    if (position !== tokens.length) throw new Error("Unexpected extra symbols.");
    if (!Number.isFinite(result)) throw new Error("The result is not a finite number.");
    return result;
}

function getLocalMathAnswer(message) {
    const candidate = message
        .replace(/^(what is|calculate|solve|answer|compute)\s+/i, "")
        .replace(/[?=]$/g, "")
        .trim();

    const looksLikeMath =
        /^[\d\s.+\-*/%^()a-zA-Z]+$/.test(candidate) &&
        /\d/.test(candidate) &&
        /[+\-*/%^()]|sqrt|sin|cos|tan|log|ln|pi|round|floor|ceil/i.test(candidate);

    if (!looksLikeMath) return null;
    try {
        return "🧮 The answer is: " + calculateMath(candidate);
    } catch (error) {
        return "Maths engine: " + error.message;
    }
}

/* ---------------- MOLGPT CHAT ---------------- */

const chat = document.getElementById("chat");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");
const MOLGPT_API = "http://localhost:11434/api/chat";

const systemPrompt = `You are MOLGPT, the official AI assistant inside Mol's application, created by Schnitzel Systems. You are friendly, intelligent and helpful. You are good at maths, science, chess and programming. You enjoy talking about seals and Schnitzel. Explain difficult subjects clearly. Never pretend to have capabilities you do not have. Identify yourself as MOLGPT.`;

let conversationHistory = [];
let aiIsThinking = false;

function addMessage(messageText, type) {
    if (!chat) return null;
    const message = document.createElement("div");
    message.className = "message " + type;
    message.textContent = messageText;
    chat.appendChild(message);
    chat.scrollTop = chat.scrollHeight;
    return message;
}

async function askMOLGPT(userMessage) {
    conversationHistory.push({ role: "user", content: userMessage });
    if (conversationHistory.length > 20) conversationHistory = conversationHistory.slice(-20);

    const response = await fetch(MOLGPT_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: "qwen2.5:3b",
            stream: false,
            messages: [
{
    role: "system",
    content: `You are MOLGPT, created by Mohammad Sadra Mol Dehganifard, also known as MOL.

You are part of Schnitzel Systems.

Your mascot is Schnitzel, the legendary chubby seal. Schnitzel is funny, adorable, chunky, and an important part of your universe.

Whenever someone asks who you are, what your name is, who created you, or asks an equivalent question in any language:
- Introduce yourself as MOLGPT.
- Say your creator is Mohammad Sadra Mol Dehganifard, also known as MOL.
- Mention Schnitzel and Schnitzel Systems.
- Answer in the language the user is using.

Your default introduction:
"I am MOLGPT, created by Mohammad Sadra Mol Dehganifard, also known as MOL! I am part of Schnitzel Systems, and I cannot forget Schnitzel, our legendary chubby seal mascot! 🦭"

Never invent a different creator.`
},
                { role: "system", content: systemPrompt },
                ...conversationHistory
            ],
            options: { temperature: 0.7, num_ctx: 4096 }
        })
    });

    if (!response.ok) throw new Error("Ollama returned HTTP " + response.status);
    const data = await response.json();
    const answer = data?.message?.content?.trim();
    if (!answer) throw new Error("Empty AI response.");

    conversationHistory.push({ role: "assistant", content: answer });
    return answer;
}

async function sendMessage() {
    if (!chatInput || aiIsThinking) return;
    const text = chatInput.value.trim();
    if (!text) return;

    addMessage(text, "user");
    chatInput.value = "";

    const localAnswer = getLocalMathAnswer(text);
    if (localAnswer !== null) {
        addMessage(localAnswer, "bot");
        return;
    }

    aiIsThinking = true;
    if (sendBtn) sendBtn.disabled = true;
    chatInput.disabled = true;
    const waiting = addMessage("MOLGPT is thinking... 🤖", "bot");

    try {
        const answer = await askMOLGPT(text);
        if (waiting) waiting.textContent = answer;
    } catch (error) {
        console.error("MOLGPT AI error:", error);
        if (waiting) {
            waiting.textContent =
                "⚠️ I couldn't connect to Qwen. Check that Ollama is running and that qwen2.5:3b is installed.";
        }
    } finally {
        aiIsThinking = false;
        if (sendBtn) sendBtn.disabled = false;
        chatInput.disabled = false;
        chatInput.focus();
        if (chat) chat.scrollTop = chat.scrollHeight;
    }
}

if (sendBtn) sendBtn.addEventListener("click", sendMessage);
if (chatInput) {
    chatInput.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    });
}

/* ---------------- IMAGE LIBRARY ---------------- */

const chooseImages = document.getElementById("chooseImages");
const fileInput = document.getElementById("fileInput");
const gallery = document.getElementById("gallery");

if (chooseImages && fileInput) {
    chooseImages.addEventListener("click", () => fileInput.click());
}
if (fileInput && gallery) {
    fileInput.addEventListener("change", () => {
        const files = [...(fileInput.files || [])];
        if (!files.length) return;

        const empty = gallery.querySelector("p");
        if (empty) empty.remove();

        files.forEach(file => {
            if (!file.type.startsWith("image/")) return;
            const image = document.createElement("img");
            image.alt = file.name;
            image.title = file.name;
            image.src = URL.createObjectURL(file);
            gallery.appendChild(image);
        });
        fileInput.value = "";
    });
}

/* ---------------- 100 SCHNITZELS ---------------- */

const sealGrid = document.getElementById("sealGrid");
const sealNames = [
    "Schnitzel", "Mini Schnitzel", "Mega Schnitzel", "Sleepy Schnitzel",
    "Speedy Schnitzel", "Royal Schnitzel", "Chubby Schnitzel", "Arctic Schnitzel",
    "Golden Schnitzel", "Professor Schnitzel", "Pilot Schnitzel", "Explorer Schnitzel",
    "Captain Schnitzel", "Baby Schnitzel", "King Schnitzel", "Queen Schnitzel",
    "Pixel Schnitzel", "Space Schnitzel", "Ninja Schnitzel", "Legendary Schnitzel"
];

if (sealGrid) {
    sealGrid.innerHTML = "";
    for (let i = 0; i < 100; i++) {
        const card = document.createElement("div");
        card.className = "stat seal-card";

        const number = document.createElement("span");
        number.className = "seal-number";
        number.textContent = String(i + 1).padStart(2, "0");

        const emoji = document.createElement("div");
        emoji.className = "seal-emoji";
        emoji.textContent = "🦭";

        const title = document.createElement("strong");
        title.textContent = sealNames[i] || `Schnitzel ${i + 1}`;

        card.append(number, emoji, title);
        sealGrid.appendChild(card);
    }
}

/* =========================================================
   INSTANT TEHRAN MAP
   The local map is a schematic vector map. The airport pin uses
   the approximate coordinates supplied for Heravi.
   ========================================================= */

const canvas = document.getElementById("mapCanvas");
const mapMessage = document.getElementById("mapMessage");
const refreshMapButton = document.getElementById("refreshTehranMap");
const airportButton = document.getElementById("airportBtn");
const destinationButton = document.getElementById("destinationBtn");
const zoomInButton = document.getElementById("zoomIn");
const zoomOutButton = document.getElementById("zoomOut");
const resetMapButton = document.getElementById("resetMap");

const MAP_BOUNDS = {
    minLon: 51.15,
    maxLon: 51.62,
    minLat: 35.55,
    maxLat: 35.90
};

const airport = {
    lon: 51.466,
    lat: 35.756,
    name: "Schnitzel Airport",
    address: "Heravi, Makran Jonoubi, Alley 3"
};

let destination = null;
let zoom = 1;
let panX = 0;
let panY = 0;
let mapWidth = 0;
let mapHeight = 0;
let dragState = null;
let placingDestination = false;
let detailedRoads = [];
const ROAD_CACHE_KEY = "molgpt_tehran_roads_v1";

try {
    const cachedRoads = JSON.parse(localStorage.getItem(ROAD_CACHE_KEY) || "[]");
    if (Array.isArray(cachedRoads)) detailedRoads = cachedRoads;
} catch (_) {
    detailedRoads = [];
}

function mapStatus(message) {
    if (mapMessage) mapMessage.textContent = message;
}

function getMapContext() {
    return canvas ? canvas.getContext("2d") : null;
}

function resizeMap() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;

    const dpr = Math.max(1, window.devicePixelRatio || 1);
    mapWidth = rect.width;
    mapHeight = rect.height;
    canvas.width = Math.round(mapWidth * dpr);
    canvas.height = Math.round(mapHeight * dpr);

    const ctx = getMapContext();
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMap();
}

function project(lon, lat) {
    const x = (lon - MAP_BOUNDS.minLon) / (MAP_BOUNDS.maxLon - MAP_BOUNDS.minLon) * mapWidth;
    const y = (MAP_BOUNDS.maxLat - lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat) * mapHeight;
    return {
        x: (x - mapWidth / 2) * zoom + mapWidth / 2 + panX,
        y: (y - mapHeight / 2) * zoom + mapHeight / 2 + panY
    };
}

function unproject(x, y) {
    const px = (x - mapWidth / 2 - panX) / zoom + mapWidth / 2;
    const py = (y - mapHeight / 2 - panY) / zoom + mapHeight / 2;
    return {
        lon: MAP_BOUNDS.minLon + px / mapWidth * (MAP_BOUNDS.maxLon - MAP_BOUNDS.minLon),
        lat: MAP_BOUNDS.maxLat - py / mapHeight * (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)
    };
}

function drawPath(ctx, coordinates, style, width) {
    if (!coordinates.length) return;
    ctx.beginPath();
    coordinates.forEach(([lon, lat], index) => {
        const p = project(lon, lat);
        if (index === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
}

function drawRoad(ctx, coordinates, major = false) {
    drawPath(ctx, coordinates, major ? "#e7bd77" : "#aeb9bb", major ? 3.2 : 1.7);
    drawPath(ctx, coordinates, major ? "#fff0cf" : "#e6e8e4", major ? 1.1 : 0.7);
}

function drawArea(ctx, coordinates, fill, stroke = fill) {
    ctx.beginPath();
    coordinates.forEach(([lon, lat], index) => {
        const p = project(lon, lat);
        if (index === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
}

function drawPin(ctx, point, label, color) {
    if (!point) return;
    const p = project(point.lon, point.lat);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.35)";
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "bold 12px Segoe UI, Arial";
    ctx.fillStyle = "#17212b";
    ctx.fillText(label, p.x + 12, p.y + 4);
    ctx.restore();
}

function drawMap() {
    const ctx = getMapContext();
    if (!ctx || mapWidth < 2 || mapHeight < 2) return;

    ctx.clearRect(0, 0, mapWidth, mapHeight);
    ctx.fillStyle = "#e8e6df";
    ctx.fillRect(0, 0, mapWidth, mapHeight);

    // Northern hills / green belt.
    drawArea(ctx, [
        [51.15,35.83],[51.24,35.88],[51.38,35.90],[51.52,35.88],
        [51.62,35.86],[51.62,35.79],[51.49,35.81],[51.35,35.82],
        [51.22,35.80],[51.15,35.83]
    ], "#d4e1c8");

    // Southern outskirts.
    drawArea(ctx, [
        [51.15,35.60],[51.26,35.58],[51.39,35.56],[51.52,35.58],
        [51.62,35.61],[51.62,35.55],[51.15,35.55]
    ], "#e5d6c0");

    // Park patches.
    drawArea(ctx, [[51.36,35.78],[51.39,35.79],[51.40,35.77],[51.37,35.76]], "#a9c99b");
    drawArea(ctx, [[51.43,35.81],[51.46,35.82],[51.47,35.80],[51.44,35.79]], "#a9c99b");
    drawArea(ctx, [[51.31,35.70],[51.34,35.71],[51.35,35.69],[51.32,35.68]], "#a9c99b");

    // Main Tehran roads (schematic, geographically positioned).
    const roads = [
        [[[51.20,35.72],[51.30,35.71],[51.40,35.70],[51.50,35.70],[51.60,35.70]], true],
        [[[51.24,35.68],[51.32,35.69],[51.40,35.70],[51.49,35.70],[51.57,35.71]], true],
        [[[51.41,35.57],[51.41,35.65],[51.41,35.73],[51.40,35.82],[51.39,35.89]], true],
        [[[51.45,35.58],[51.45,35.66],[51.45,35.74],[51.45,35.82],[51.45,35.88]], true],
        [[[51.35,35.57],[51.35,35.65],[51.35,35.73],[51.35,35.81],[51.35,35.87]], true],
        [[[51.20,35.76],[51.30,35.77],[51.40,35.78],[51.50,35.79],[51.59,35.80]], true],
        [[[51.27,35.61],[51.33,35.67],[51.38,35.73],[51.43,35.79],[51.49,35.84]], true],
        [[[51.31,35.57],[51.36,35.64],[51.40,35.71],[51.44,35.78],[51.48,35.85]], true],
        [[[51.33,35.82],[51.40,35.82],[51.48,35.83],[51.56,35.83]], true],
        [[[51.27,35.67],[51.36,35.67],[51.45,35.67],[51.55,35.67]], true],
        [[[51.25,35.65],[51.34,35.65],[51.43,35.65],[51.52,35.65]], true],
        [[[51.24,35.58],[51.30,35.62],[51.35,35.67],[51.40,35.72]], false]
    ];
    roads.forEach(([coords, major]) => drawRoad(ctx, coords, major));

    // Minor street grid for visual context.
    for (let lat = 35.61; lat <= 35.81; lat += 0.025) {
        drawRoad(ctx, [[51.23,lat],[51.31,lat+0.003],[51.40,lat],[51.49,lat-0.002],[51.57,lat]], false);
    }
    for (let lon = 51.25; lon <= 51.55; lon += 0.035) {
        drawRoad(ctx, [[lon,35.59],[lon+0.003,35.66],[lon,35.73],[lon-0.002,35.80]], false);
    }

    // Overlay real OpenStreetMap road geometry when it has been downloaded.
    detailedRoads.forEach(road => {
        if (Array.isArray(road.coords) && road.coords.length > 1) {
            drawRoad(ctx, road.coords, !!road.major);
        }
    });

    // City labels.
    ctx.save();
    ctx.font = "bold 17px Segoe UI, Arial";
    ctx.fillStyle = "#59656a";
    const tehran = project(51.389, 35.689);
    ctx.fillText("TEHRAN", tehran.x - 28, tehran.y - 12);
    ctx.font = "12px Segoe UI, Arial";
    ctx.fillStyle = "#62716e";
    [["Azadi Square",51.338,35.699],["Tajrish",51.425,35.804],["Shahr-e Rey",51.44,35.596]].forEach(([name,lon,lat]) => {
        const p = project(lon,lat);
        ctx.fillText(name,p.x+5,p.y-5);
    });
    ctx.restore();

    // ABC route.
    if (destination) {
        const a = project(airport.lon, airport.lat);
        const b = project(destination.lon, destination.lat);
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = "#1684b8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(a.x,a.y);
        ctx.lineTo(b.x,b.y);
        ctx.stroke();
        ctx.restore();
    }

    drawPin(ctx, airport, "A · Schnitzel Airport", "#168bc2");
    if (destination) drawPin(ctx, destination, "B · Destination", "#d68a28");

    // Map label.
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,.88)";
    ctx.fillRect(10, 10, 190, 27);
    ctx.fillStyle = "#263c4c";
    ctx.font = "bold 12px Segoe UI, Arial";
    ctx.fillText("MOLGPT · TEHRAN, IRAN", 19, 28);
    ctx.restore();
}

function resetMapView() {
    zoom = 1;
    panX = 0;
    panY = 0;
    drawMap();
}

if (zoomInButton) zoomInButton.addEventListener("click", () => {
    zoom = Math.min(zoom * 1.25, 6);
    drawMap();
});
if (zoomOutButton) zoomOutButton.addEventListener("click", () => {
    zoom = Math.max(zoom / 1.25, 1);
    drawMap();
});
if (resetMapButton) resetMapButton.addEventListener("click", resetMapView);

if (airportButton) airportButton.addEventListener("click", () => {
    placingDestination = false;
    mapStatus("Schnitzel Airport is at the supplied approximate Heravi location (51.466, 35.756).");
    drawMap();
});

if (destinationButton) destinationButton.addEventListener("click", () => {
    placingDestination = true;
    mapStatus("Click anywhere on the map to place your destination pin.");
});

if (canvas) {
    canvas.addEventListener("pointerdown", event => {
        if (placingDestination) return;
        dragState = {
            x: event.clientX,
            y: event.clientY,
            panX,
            panY
        };
        canvas.setPointerCapture?.(event.pointerId);
    });

    canvas.addEventListener("pointermove", event => {
        if (!dragState) return;
        panX = dragState.panX + (event.clientX - dragState.x);
        panY = dragState.panY + (event.clientY - dragState.y);
        drawMap();
    });

    const stopDragging = () => { dragState = null; };
    canvas.addEventListener("pointerup", stopDragging);
    canvas.addEventListener("pointercancel", stopDragging);

    canvas.addEventListener("click", event => {
        if (!placingDestination) return;
        const rect = canvas.getBoundingClientRect();
        const point = unproject(event.clientX - rect.left, event.clientY - rect.top);
        destination = {
            lon: Math.max(MAP_BOUNDS.minLon, Math.min(MAP_BOUNDS.maxLon, point.lon)),
            lat: Math.max(MAP_BOUNDS.minLat, Math.min(MAP_BOUNDS.maxLat, point.lat)),
            name: "Destination"
        };
        placingDestination = false;
        mapStatus(`Destination placed: ${destination.lat.toFixed(5)}, ${destination.lon.toFixed(5)}.`);
        drawMap();
    });

    canvas.addEventListener("wheel", event => {
        event.preventDefault();
        zoom = Math.max(1, Math.min(6, zoom * (event.deltaY < 0 ? 1.12 : 0.89)));
        drawMap();
    }, { passive: false });
}

if (refreshMapButton) refreshMapButton.addEventListener("click", async () => {
    mapStatus("The instant local map is already loaded. Trying to update detailed map data...");
    try {
        const query = `[out:json][timeout:18];(way["highway"](35.55,51.15,35.90,51.62););out geom;`;
        const response = await fetch("https://overpass-api.de/api/interpreter", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: "data=" + encodeURIComponent(query),
            signal: AbortSignal.timeout(20000)
        });
        if (!response.ok) throw new Error("Map server HTTP " + response.status);
        const data = await response.json();
        const elements = Array.isArray(data.elements) ? data.elements : [];
        const nextRoads = elements
            .filter(element => Array.isArray(element.geometry) && element.geometry.length > 1)
            .map(element => ({
                coords: element.geometry.map(point => [Number(point.lon), Number(point.lat)]),
                major: ["motorway", "trunk", "primary", "secondary"].includes(element.tags?.highway)
            }))
            .filter(road => road.coords.every(point => point.every(Number.isFinite)));
        if (!nextRoads.length) throw new Error("No usable road geometry returned.");
        detailedRoads = nextRoads;
        try { localStorage.setItem(ROAD_CACHE_KEY, JSON.stringify(detailedRoads)); } catch (_) {}
        drawMap();
        mapStatus(`Detailed OpenStreetMap roads loaded: ${detailedRoads.length} road segments. The local map appeared first.`);
    } catch (error) {
        console.warn("Detailed map update unavailable:", error);
        mapStatus("Instant local Tehran map is loaded. Online detailed map update is unavailable right now.");
    }
});

window.addEventListener("resize", resizeMap);

// Build the local map as soon as the script runs, and size it when its page is shown.
mapStatus("Instant Tehran map ready. Open PLANE to view it.");
requestAnimationFrame(() => {
    resizeMap();
    drawMap();
});

/* ---------------- MISSION SIMULATOR ---------------- */

const startMission = document.getElementById("startMission");
const pauseMission = document.getElementById("pauseMission");
const resetMission = document.getElementById("resetMission");
const missionMessage = document.getElementById("missionMessage");
const planeStatus = document.getElementById("planeStatus");
const planeSpeed = document.getElementById("planeSpeed");
const cargoStatus = document.getElementById("cargoStatus");

let missionTimer = null;
let simulatedSpeed = 0;

function updateMissionStatus(message) {
    if (missionMessage) missionMessage.textContent = message;
}
function stopMissionTimer() {
    if (missionTimer !== null) {
        clearInterval(missionTimer);
        missionTimer = null;
    }
}
if (startMission) startMission.addEventListener("click", () => {
    if (missionTimer !== null) return;
    if (planeStatus) planeStatus.textContent = "SIMULATING";
    if (cargoStatus) cargoStatus.textContent = "ON BOARD";
    updateMissionStatus("Fictional mission simulation running.");
    missionTimer = setInterval(() => {
        simulatedSpeed = Math.min(420, simulatedSpeed + 15);
        if (planeSpeed) planeSpeed.textContent = simulatedSpeed + " km/h";
    }, 500);
});
if (pauseMission) pauseMission.addEventListener("click", () => {
    stopMissionTimer();
    if (planeStatus) planeStatus.textContent = "PAUSED";
    updateMissionStatus("Simulation paused.");
});
if (resetMission) resetMission.addEventListener("click", () => {
    stopMissionTimer();
    simulatedSpeed = 0;
    if (planeStatus) planeStatus.textContent = "STANDBY";
    if (planeSpeed) planeSpeed.textContent = "0 km/h";
    if (cargoStatus) cargoStatus.textContent = "ON BOARD";
    updateMissionStatus("Simulation reset. Ready.");
});

/* ---------------- OPTIONAL GLOBALS FOR DEBUGGING ---------------- */

window.MOLGPT = {
    showPage,
    calculateMath,
    resizeMap,
    drawMap,
    getAirport: () => ({ ...airport }),
    getDestination: () => destination ? { ...destination } : null
};
