const API = "http://127.0.0.1:8000";

// ─── Global State ─────────────────────────────────────────────────────────────
let allSymptoms = [];
let selectedSymptoms = [];
let chartInstances = {}; // Store Chart.js instances to destroy/update them

// ─── Three.js Background ──────────────────────────────────────────────────────
function initThreeJS() {
    const canvas = document.getElementById("bgCanvas");
    if(!canvas) return;
    
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 180;

    const particleCount = 180;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const velocities = [];

    for(let i=0; i<particleCount; i++) {
        positions[i*3] = (Math.random() - 0.5) * 450;
        positions[i*3+1] = (Math.random() - 0.5) * 450;
        positions[i*3+2] = (Math.random() - 0.5) * 450;
        velocities.push({
            x: (Math.random() - 0.5) * 0.15,
            y: (Math.random() - 0.5) * 0.15,
            z: (Math.random() - 0.5) * 0.15
        });
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const canvasPoint = document.createElement('canvas');
    canvasPoint.width = 16; canvasPoint.height = 16;
    const ctx = canvasPoint.getContext('2d');
    const gradient = ctx.createRadialGradient(8,8,0, 8,8,8);
    gradient.addColorStop(0, 'rgba(0, 200, 255, 1)');
    gradient.addColorStop(0.2, 'rgba(0, 200, 255, 0.8)');
    gradient.addColorStop(1, 'rgba(0, 200, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,16,16);
    const pointTexture = new THREE.CanvasTexture(canvasPoint);

    const material = new THREE.PointsMaterial({ 
        color: 0xffffff, 
        size: 3,
        map: pointTexture,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    const lineMaterial = new THREE.LineBasicMaterial({
        color: 0x00c8ff,
        transparent: true,
        opacity: 0.15,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const maxLines = 2000;
    const linePositions = new Float32Array(maxLines * 6);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    function animate() {
        requestAnimationFrame(animate);
        
        const posAttr = geometry.attributes.position;
        let lineIdx = 0;

        for(let i=0; i<particleCount; i++) {
            posAttr.array[i*3] += velocities[i].x;
            posAttr.array[i*3+1] += velocities[i].y;
            posAttr.array[i*3+2] += velocities[i].z;
            
            if(Math.abs(posAttr.array[i*3]) > 250) velocities[i].x *= -1;
            if(Math.abs(posAttr.array[i*3+1]) > 250) velocities[i].y *= -1;
            if(Math.abs(posAttr.array[i*3+2]) > 250) velocities[i].z *= -1;
        }

        for(let i=0; i<particleCount; i++) {
            for(let j=i+1; j<particleCount; j++) {
                if(lineIdx >= maxLines * 6) break;
                const dx = posAttr.array[i*3] - posAttr.array[j*3];
                const dy = posAttr.array[i*3+1] - posAttr.array[j*3+1];
                const dz = posAttr.array[i*3+2] - posAttr.array[j*3+2];
                const distSq = dx*dx + dy*dy + dz*dz;
                
                if(distSq < 2500) {
                    linePositions[lineIdx++] = posAttr.array[i*3];
                    linePositions[lineIdx++] = posAttr.array[i*3+1];
                    linePositions[lineIdx++] = posAttr.array[i*3+2];
                    linePositions[lineIdx++] = posAttr.array[j*3];
                    linePositions[lineIdx++] = posAttr.array[j*3+1];
                    linePositions[lineIdx++] = posAttr.array[j*3+2];
                }
            }
        }
        
        lineGeometry.setDrawRange(0, lineIdx/3);
        lineGeometry.attributes.position.needsUpdate = true;
        posAttr.needsUpdate = true;
        
        scene.rotation.y += 0.0008;
        scene.rotation.x += 0.0004;

        renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// ─── Utilities ───────────────────────────────────────────────────────────────
function animateCounter(el, targetStr, duration = 1500) {
    const target = parseFloat(targetStr);
    if(isNaN(target)) { el.textContent = targetStr; return; }
    
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 4);
        const current = (ease * target).toFixed(Number.isInteger(target) ? 0 : 1);
        el.textContent = current;
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            el.textContent = target; 
        }
    };
    window.requestAnimationFrame(step);
}

function typeText(el, text, speed = 30) {
    el.textContent = "";
    el.classList.add("typing-cursor");
    let i = 0;
    return new Promise(resolve => {
        function type() {
            if (i < text.length) {
                el.textContent += text.charAt(i);
                i++;
                setTimeout(type, speed);
            } else {
                el.classList.remove("typing-cursor");
                resolve();
            }
        }
        type();
    });
}

function setup3DCards() {
    const cards = document.querySelectorAll('.result-card, .top-concern, .panel-input, .feature-card');
    cards.forEach(card => {
        card.addEventListener('mousemove', e => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -8;
            const rotateY = ((x - centerX) / centerX) * 8;
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02) translateY(-5px)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.transform = ``; // Let CSS transition handle it returning to base state
        });
    });
}

function scrollToScanner() {
    const mainElement = document.querySelector('main');
    if (mainElement) {
        window.scrollTo({
            top: mainElement.offsetTop,
            behavior: 'smooth'
        });
    }
}

function updateHealthScore(probability) {
    const score = Math.max(0, 100 - probability);
    const circle = document.getElementById("healthScoreCircle");
    const valEl = document.getElementById("healthScoreValue");
    const subtitleEl = document.getElementById("healthScoreSubtitle");
    
    setTimeout(() => {
        circle.setAttribute("stroke-dasharray", `${score}, 100`);
        
        let gradientUrl = "url(#ringGradient)"; // Green
        let subtitleText = "Excellent";
        if(score < 50) { gradientUrl = "url(#ringGradientRed)"; subtitleText = "Critical"; }
        else if(score < 70) { gradientUrl = "url(#ringGradientOrange)"; subtitleText = "At Risk"; }
        else if(score < 85) { gradientUrl = "url(#ringGradientYellow)"; subtitleText = "Good"; }

        circle.setAttribute("stroke", gradientUrl);
        subtitleEl.textContent = subtitleText;
    }, 100);

    animateCounter(valEl, score);
}

// ─── API & Data Handling ──────────────────────────────────────────────────────
async function checkHealth() {
    const dot = document.getElementById("statusDot");
    const text = document.getElementById("statusText");
    try {
        const res = await fetch(`${API}/health`, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
            dot.classList.add("online");
            text.textContent = "BACKEND ONLINE";
            fetchSymptoms(); // Load autocomplete dictionary
        } else throw new Error();
    } catch {
        dot.classList.add("offline");
        text.textContent = "BACKEND OFFLINE";
    }
}

async function fetchSymptoms() {
    try {
        const res = await fetch(`${API}/symptoms`);
        if (res.ok) {
            const data = await res.json();
            allSymptoms = data.symptoms || [];
        }
    } catch (err) {
        console.error("Failed to load symptoms", err);
    }
}

// ─── Autocomplete Input Logic ───────────────────────────────────────────────
function setupAutocomplete() {
    const input = document.getElementById("symptomSearch");
    const list = document.getElementById("autocompleteList");
    const container = document.getElementById("selectedSymptoms");

    function renderTags() {
        container.innerHTML = selectedSymptoms.map(sym => `
            <div class="symptom-chip">
                ${sym.replace(/_/g, " ")}
                <span class="remove-chip" onclick="removeSymptom('${sym}')">✕</span>
            </div>
        `).join("");
    }

    window.removeSymptom = (sym) => {
        selectedSymptoms = selectedSymptoms.filter(s => s !== sym);
        renderTags();
    };

    function addSymptom(sym) {
        if (!selectedSymptoms.includes(sym)) {
            selectedSymptoms.push(sym);
            renderTags();
        }
        input.value = "";
        list.classList.add("hidden");
        input.focus();
    }

    input.addEventListener("input", () => {
        const val = input.value.toLowerCase().trim();
        if (!val) {
            list.classList.add("hidden");
            return;
        }

        const matches = allSymptoms.filter(s => 
            s.toLowerCase().replace(/_/g, " ").includes(val) &&
            !selectedSymptoms.includes(s)
        ).slice(0, 10); // show top 10 matches

        if (matches.length > 0) {
            list.innerHTML = matches.map(m => `
                <div class="autocomplete-item" onclick="selectSymptom('${m}')">
                    ${m.replace(/_/g, " ")}
                </div>
            `).join("");
            list.classList.remove("hidden");
        } else {
            list.classList.add("hidden");
        }
    });

    // Handle clicks outside list to close it
    document.addEventListener("click", (e) => {
        if (!input.contains(e.target) && !list.contains(e.target)) {
            list.classList.add("hidden");
        }
    });

    // Expose select func globally for the onclick handler in string template
    window.selectSymptom = addSymptom;
}

// ─── Interactive SVG Mapping ────────────────────────────────────────────────
const ORGAN_MAP = {
    "Heart Disease": "region-heart",
    "Diabetes": "region-pancreas",
    "Kidney Disease": "region-kidney",
    "Liver Disease": "region-liver",
    "Stroke": "region-brain",
    // Expand mappings as needed based on symptom engine outputs
    "Migraine": "region-brain",
    "Hypertension": "region-heart",
    "Peptic ulcer": "region-stomach",
    "Gastroenteritis": "region-stomach",
    "Bronchial Asthma": "region-lungs",
    "Pneumonia": "region-lungs",
    "Covid": "region-lungs"
};

function highlightBody(results) {
    // Reset all highlights
    document.querySelectorAll(".body-organ").forEach(el => {
        el.className.baseVal = "body-organ"; 
    });

    // Apply new highlights
    results.forEach(r => {
        // Look up mapping by checking if disease name contains mapping key
        let targetId = null;
        for (const [key, id] of Object.entries(ORGAN_MAP)) {
            if (r.disease.toLowerCase().includes(key.toLowerCase())) {
                targetId = id;
                break;
            }
        }

        if (targetId) {
            const el = document.getElementById(targetId);
            if (el) {
                const riskLvl = r.risk.level.toLowerCase();
                let highlightClass = "";
                if (riskLvl === "critical") highlightClass = "organ-highlight-red";
                else if (riskLvl === "high") highlightClass = "organ-highlight-orange";
                else if (riskLvl === "moderate") highlightClass = "organ-highlight-yellow";
                
                if(highlightClass) {
                    el.className.baseVal = `body-organ ${highlightClass}`;
                }
            }
        }
    });
}

// ─── Chart.js Drawer Handling ───────────────────────────────────────────────
Chart.defaults.color = "rgba(200, 221, 232, 0.7)";
Chart.defaults.font.family = "'DM Mono', monospace";
Chart.defaults.scale.grid.color = "rgba(0, 200, 255, 0.1)";

function toggleDrawer() {
    document.getElementById("analyticsDrawer").classList.toggle("open");
}

function shareReport() {
    window.print();
}

function renderCharts(results) {
    const radarCtx = document.getElementById('radarChart')?.getContext('2d');
    const barCtx = document.getElementById('barChart')?.getContext('2d');
    
    if(!radarCtx || !barCtx || results.length === 0) return;

    // Destroy existing charts if re-running scan
    if (chartInstances.radar) chartInstances.radar.destroy();
    if (chartInstances.bar) chartInstances.bar.destroy();

    const topResults = results.slice(0, 6); // Max 6 for radar readability
    
    const labels = topResults.map(r => r.disease);
    const dataPoints = topResults.map(r => r.probability);
    
    // Bar Colors based on risk
    const barColors = topResults.map(r => {
        const lvl = r.risk.level.toLowerCase();
        if(lvl === "critical") return "rgba(255, 59, 92, 0.8)";
        if(lvl === "high") return "rgba(255, 140, 66, 0.8)";
        if(lvl === "moderate") return "rgba(255, 209, 102, 0.8)";
        return "rgba(6, 214, 160, 0.8)";
    });

    // Radar Chart
    chartInstances.radar = new Chart(radarCtx, {
        type: 'radar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Risk Probability %',
                data: dataPoints,
                backgroundColor: 'rgba(0, 200, 255, 0.2)',
                borderColor: 'rgba(0, 200, 255, 1)',
                pointBackgroundColor: 'rgba(0, 200, 255, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(0, 200, 255, 1)'
            }]
        },
        options: {
            scales: {
                r: {
                    angleLines: { color: 'rgba(0, 200, 255, 0.2)' },
                    grid: { color: 'rgba(0, 200, 255, 0.1)' },
                    pointLabels: { color: '#e0f2fe', font: { size: 10 } },
                    ticks: { backdropColor: 'transparent', color: 'rgba(200,221,232,0.5)', stepSize: 20 }
                }
            },
            plugins: {
                legend: { display: false }
            },
            maintainAspectRatio: false
        }
    });

    // Bar Chart
    chartInstances.bar = new Chart(barCtx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Probability %',
                data: dataPoints,
                backgroundColor: barColors,
                borderRadius: 4
            }]
        },
        options: {
            indexAxis: 'y', // Horizontal
            scales: {
                x: {
                    max: 100,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' }
                },
                y: {
                    grid: { display: false }
                }
            },
            plugins: {
                legend: { display: false }
            },
            maintainAspectRatio: false
        }
    });

    // Show drawer slightly after results populate
    setTimeout(() => {
        document.getElementById("analyticsDrawer").classList.add("open");
    }, 1500);
}

// ─── Scan Logic ───────────────────────────────────────────────────────────────
function collectVitals() {
    const vitals = {};
    const map = { age: "age", glucose: "glucose", bmi: "bmi", bp: "blood_pressure", cholesterol: "cholesterol", hemoglobin: "hemoglobin", creatinine: "creatinine", insulin: "insulin" };
    for (const [id, key] of Object.entries(map)) {
        const val = parseFloat(document.getElementById(id).value);
        if (!isNaN(val)) vitals[key] = val;
    }
    return vitals;
}

const SCAN_STEPS = [ "Parsing symptom & vitals data...", "Loading Core ML models...", "Running generalized models...", "Running specific risk models...", "Evaluating systemic anomalies...", "Running comprehensive symptom engine...", "Calculating localized risk scores...", "Generating visual report..." ];

function animateScanSteps() {
    const container = document.getElementById("scanSteps");
    container.innerHTML = "";
    SCAN_STEPS.forEach((msg, i) => {
        const el = document.createElement("div");
        el.className = "scan-step";
        el.textContent = `› ${msg}`;
        el.style.animationDelay = `${i * 0.2}s`;
        container.appendChild(el);
        setTimeout(() => el.classList.add("done"), (i + 1) * 200 + 400);
    });
}

function showPanel(id) {
    ["idleState", "scanningState", "resultsState"].forEach(p => {
        document.getElementById(p).classList.toggle("hidden", p !== id);
    });
}

async function runScan() {
    const btn = document.getElementById("scanBtn");
    const btnLabel = document.getElementById("btnLabelText");
    const btnCheck = document.getElementById("btnCheckIcon");
    const particles = document.getElementById("btnParticles");

    // Launch Particle burst
    createParticles(particles);
    btn.classList.add("burst");

    // Transition to Scanning state
    btn.disabled = true;
    setTimeout(() => {
        btn.classList.remove("burst");
        btn.classList.add("scanning");
    }, 400);

    // Reset drawer and Highlights
    document.getElementById("analyticsDrawer").classList.remove("open");
    document.querySelector(".panel-body").classList.add("body-scanning");
    highlightBody([]);

    showPanel("scanningState");
    animateScanSteps();

    // The backend /scan takes a ScanRequest model
    // Append the selected symptoms from the autocomplete chips
    const req = {
        symptoms: selectedSymptoms,
        ...collectVitals(),
    };

    // If there is additional symptom text, we can pass it to /chat for extraction
    // But since the current prompt focuses on /scan, we will rely on autocomplete symptoms primarily for deterministic testing
    const additionalText = document.getElementById("symptomText").value.trim();
    // (In a full prod environment we could call /chat first, extract NLP symptoms, merge with autocomplete symptoms, then /scan)

    try {
        await new Promise(r => setTimeout(r, SCAN_STEPS.length * 200 + 600));

        const res = await fetch(`${API}/scan`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(req),
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.detail || `HTTP ${res.status}`);
        }

        const data = await res.json();

        // Optional: Include additional symptoms parsed by backend if we implemented NLP text extraction
        const combinedSymptoms = [...new Set([...selectedSymptoms, ...(data.detected_symptoms || [])])];

        finishScanSuccessButton();
        
        renderResults({
            detected_symptoms: combinedSymptoms,
            report: data.data,
        });

    } catch (err) {
        showPanel("idleState");
        document.getElementById("idleState").innerHTML = `
      <div class="idle-icon" style="color:var(--red); animation:none; transform:scale(1)">✕</div>
      <p style="color:var(--red)">${err.message}</p>
      <p style="font-size:.65rem;margin-top:.5rem">Is the backend running on port 8000?</p>`;
        document.querySelector(".panel-body").classList.remove("body-scanning");
        console.error(err);
        
        // Reset button on error
        btn.disabled = false;
        btn.classList.remove("scanning", "complete");
    }
}

function finishScanSuccessButton() {
    const btn = document.getElementById("scanBtn");
    
    // Transition to complete
    btn.classList.remove("scanning");
    btn.classList.add("complete");

    // After 2 seconds, reset back to normal
    setTimeout(() => {
        btn.classList.remove("complete");
        btn.disabled = false;
    }, 2000);
}

function createParticles(container) {
    container.innerHTML = "";
    for (let i = 0; i < 12; i++) {
        const p = document.createElement("i");
        const angle = (Math.PI * 2 * i) / 12;
        const radius = 60 + Math.random() * 20;
        p.style.setProperty('--dx', `${Math.cos(angle) * radius}px`);
        p.style.setProperty('--dy', `${Math.sin(angle) * radius}px`);
        container.appendChild(p);
    }
}

async function renderResults(data) {
    showPanel("resultsState");
    document.querySelector(".panel-body").classList.remove("body-scanning");

    const results = data.report?.results ?? [];

    // Trigger SVG Highlight mapped to results
    highlightBody(results);

    // Render Chart.js Drawer
    renderCharts(results);

    // Top concern
    const tc = data.report?.top_concern;
    const tcEl = document.getElementById("topConcern");
    if (tc) {
        tcEl.classList.remove("hidden");
        tcEl.innerHTML = `
      <div class="tc-emoji">${tc.risk.emoji}</div>
      <div class="tc-body">
        <div class="tc-title">TOP CONCERN</div>
        <div class="tc-disease" id="tcDiseaseName"></div>
        <div class="tc-meta"><span class="counter" id="tcProb">0</span>% probability · ${tc.risk.level} Risk</div>
      </div>`;
      
        updateHealthScore(tc.probability);
        
        setTimeout(() => animateCounter(document.getElementById("tcProb"), tc.probability), 300);
        await typeText(document.getElementById("tcDiseaseName"), tc.disease, 40);
    } else {
        tcEl.classList.add("hidden");
        updateHealthScore(100); 
    }

    // Detected symptoms display
    const symptoms = data.detected_symptoms ?? [];
    const symEl = document.getElementById("symptomsDetected");
    if (symptoms.length) {
        symEl.classList.remove("hidden");
        symEl.innerHTML = `
      <div class="symptoms-label">SYMPTOMS RECORDED</div>
      <div class="symptom-tags">
        ${symptoms.map(s => `<span class="symptom-tag-detected">${s.replace(/_/g, " ")}</span>`).join("")}
      </div>`;
    } else {
        symEl.classList.add("hidden");
    }

    // Result List
    const listEl = document.getElementById("resultList");

    if (!results.length) {
        listEl.innerHTML = `<div style="color:var(--muted);font-size:.75rem;padding:1rem 0">No conditions flagged. Your vitals and symptoms indicate healthy levels.</div>`;
        return;
    }

    listEl.innerHTML = results.map((r, i) => `
    <div class="result-card risk-${r.risk.level.toLowerCase()} animate-in" style="animation-delay:${i * 0.08}s">
      <span class="card-emoji">${r.risk.emoji}</span>
      <span class="card-name" id="cardName-${i}"></span>
      <span class="card-prob"><span id="cardProb-${i}" class="counter">0</span>%</span>
      <span class="card-badge">${r.risk.level.toUpperCase()}</span>
    </div>
  `).join("");

    setup3DCards();

    results.forEach((r, i) => {
        setTimeout(() => {
            typeText(document.getElementById(`cardName-${i}`), r.disease, 30);
            animateCounter(document.getElementById(`cardProb-${i}`), r.probability);
        }, i * 100 + 100);
    });
}

// ─── Visual Enhancements ───────────────────────────────────────────────────────

function initCustomCursor() {
    const cursor = document.getElementById('customCursor');
    if(!cursor) return;
    
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let cursorX = mouseX;
    let cursorY = mouseY;
    let speed = 0.15; // Represents the lag factor

    window.addEventListener('mousemove', e => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    });

    function renderCursor() {
        cursorX += (mouseX - cursorX) * speed;
        cursorY += (mouseY - cursorY) * speed;
        cursor.style.transform = `translate(calc(${cursorX}px - 50%), calc(${cursorY}px - 50%))`;
        requestAnimationFrame(renderCursor);
    }
    requestAnimationFrame(renderCursor);

    // Expand cursor on clickable elements
    const clickables = document.querySelectorAll('a, button, .scroll-arrow, .scroll-mouse, .result-card, .feature-card, input, textarea');
    clickables.forEach(el => {
        el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
        el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
    });
}

function initHeroAnimations() {
    // 1. Letter-by-letter headline split
    const headline = document.getElementById('heroHeadline');
    if(headline) {
        const text1 = "Your Health.";
        let htmlSnippet = `<div class="line1">`;
        text1.split('').forEach((char, i) => {
            htmlSnippet += `<span class="char" style="animation-delay: ${0.1 + i * 0.04}s">${char === ' ' ? '&nbsp;' : char}</span>`;
        });
        htmlSnippet += `</div>`;
        headline.innerHTML = htmlSnippet;
        
        // Trigger animation
        setTimeout(() => headline.classList.add('animate-letters'), 100);
    }

    // 2. Stats Counters
    const stats = document.querySelectorAll('.stat-num');
    stats.forEach(stat => {
        const target = parseInt(stat.getAttribute('data-val'));
        animateCounter(stat, target, 2000);
    });
}

function initTypingSimulation() {
    const inputs = document.querySelectorAll('input[type="text"], input[type="number"], textarea');
    inputs.forEach(input => {
        input.addEventListener('input', () => {
            // Flash a subtle shadow to simulate keystroke
            input.style.boxShadow = '0 0 15px rgba(0, 113, 227, 0.4)';
            setTimeout(() => {
                input.style.boxShadow = 'none';
            }, 100);
        });
    });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
function setupScrollEffects() {
    const header = document.querySelector("header");
    
    // Header Blur on Scroll
    window.addEventListener("scroll", () => {
        if (window.scrollY > 50) {
            header.classList.add("scrolled");
        } else {
            header.classList.remove("scrolled");
        }
    });

    // Intersection Observer for Reveal Animations
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.15
    };

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                obs.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.scroll-reveal').forEach(el => {
        observer.observe(el);
    });
}

document.addEventListener("DOMContentLoaded", () => {
    checkHealth();
    setupAutocomplete();
    setupScrollEffects();
    initCustomCursor();
    initHeroAnimations();
    initTypingSimulation();
    
    // Page load fade-in sequence
    document.body.style.opacity = '0';
    document.body.style.transform = 'scale(0.98)';
    document.body.style.transition = 'opacity 0.8s ease, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1)';
    setTimeout(() => {
        document.body.style.opacity = '1';
        document.body.style.transform = 'scale(1)';
    }, 50);

    if(typeof THREE !== 'undefined') {
        initThreeJS();
    } else {
        console.warn("Three.js not loaded. 3D background disabled.");
    }
});