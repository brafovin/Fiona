/* ============================================================
   danceFun – App-Logik
   Reines Vanilla-JavaScript, keine Abhängigkeiten.
   ============================================================ */

(() => {
  "use strict";

  /* ---------- Kurzhelfer ---------- */
  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- App-Zustand ---------- */
  const state = {
    current: null,      // aktueller Tanz
    score: 0,           // Roh-Punkte
    maxScore: 1,        // theoretisch erreichbar
    combo: 0,
    bestCombo: 0,
    beatTimer: null,
    moveTimer: null,
    clock: null,
    audio: null,        // AudioContext
    running: false,
    expectTap: false,   // Tap-Fenster offen?
    elapsed: 0,
  };

  /* ---------- Screen-Wechsel ---------- */
  function show(id) {
    $$(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  }

  /* ============================================================
     HOME – Songliste rendern
     ============================================================ */
  function renderList(filter = "all") {
    const list = $("#song-list");
    list.innerHTML = "";
    DANCES
      .filter(d => filter === "all" || d.category === filter)
      .forEach(d => {
        const li = document.createElement("li");
        li.className = "song-card";
        li.innerHTML = `
          <div class="song-thumb" style="background:${d.color}22;border:1px solid ${d.color}55">
            ${d.emoji}
          </div>
          <div class="song-info">
            <h3>${d.title}</h3>
            <p>${d.artist}</p>
            <div class="song-meta">
              <span class="chip">${"★".repeat(d.difficulty)}${"☆".repeat(3 - d.difficulty)}</span>
              <span class="chip">${d.bpm} BPM</span>
              <span class="chip">${bestLabel(d.id)}</span>
            </div>
          </div>
          <div class="song-go">›</div>`;
        li.addEventListener("click", () => openDetail(d));
        list.appendChild(li);
      });
  }

  /* ============================================================
     DETAIL
     ============================================================ */
  function openDetail(d) {
    state.current = d;
    const c = $("#detail-content");
    c.innerHTML = `
      <div class="detail-hero" style="background:linear-gradient(160deg, ${d.color}66, ${d.color}11)">
        <div class="big-emoji">${d.emoji}</div>
        <h2>${d.title}</h2>
        <p class="artist">${d.artist}</p>
      </div>
      <div class="detail-stats">
        <div class="stat"><b>${"★".repeat(d.difficulty)}</b><small>Schwierigkeit</small></div>
        <div class="stat"><b>${d.bpm}</b><small>BPM</small></div>
        <div class="stat"><b>${d.duration}s</b><small>Dauer</small></div>
      </div>
      <p class="detail-desc">${d.desc}</p>
      <p class="moves-title">🪩 Die Schritte:</p>
      <ul class="moves-list">
        ${d.moves.map((m, i) => `
          <li><span class="num">${i + 1}</span> ${m}</li>`).join("")}
      </ul>
      <div class="start-row">
        <button id="btn-start" class="primary-btn">▶ Tanz starten</button>
      </div>`;
    $("#btn-start").addEventListener("click", startDance);
    show("screen-detail");
  }

  /* ============================================================
     AUDIO – Beat per Web-Audio-API (kein Sound-File nötig)
     ============================================================ */
  function ensureAudio() {
    if (!state.audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) state.audio = new AC();
    }
    if (state.audio && state.audio.state === "suspended") state.audio.resume();
    return state.audio;
  }

  function click(strong = false) {
    const ac = state.audio;
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.frequency.value = strong ? 880 : 440;
    gain.gain.setValueAtTime(strong ? 0.25 : 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.12);
  }

  /* ============================================================
     TANZEN
     ============================================================ */
  async function startDance() {
    const d = state.current;
    // Reset
    Object.assign(state, {
      score: 0, combo: 0, bestCombo: 0, elapsed: 0,
      running: false, expectTap: false,
    });
    $("#dance-song-title").textContent = `${d.emoji} ${d.title}`;
    $("#score-bar").style.width = "0%";
    $("#combo").classList.add("hidden");
    $("#move-prompt").textContent = "";

    show("screen-dance");
    await startCamera();
    ensureAudio();
    runCountdown(() => beginLoop(d));
  }

  async function startCamera() {
    const video = $("#cam");
    const fallback = $("#cam-fallback");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" }, audio: false,
      });
      video.srcObject = stream;
      video.classList.remove("hidden");
      fallback.classList.add("hidden");
      state.stream = stream;
    } catch (e) {
      // Keine Kamera / abgelehnt → trotzdem spielbar
      video.classList.add("hidden");
      fallback.classList.remove("hidden");
    }
  }

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach(t => t.stop());
      state.stream = null;
    }
  }

  function runCountdown(done) {
    const el = $("#countdown");
    el.classList.remove("hidden", "go");
    let n = 3;
    el.textContent = n;
    const iv = setInterval(() => {
      n--;
      if (n > 0) {
        el.textContent = n;
        click(false);
      } else if (n === 0) {
        el.textContent = "LOS!";
        el.classList.add("go");
        click(true);
      } else {
        clearInterval(iv);
        el.classList.add("hidden");
        done();
      }
    }, 800);
  }

  function beginLoop(d) {
    const beatMs = 60000 / d.bpm;
    state.running = true;
    state.maxScore = 0;

    // Beat: Ton + Tap-Fenster
    let beatCount = 0;
    state.beatTimer = setInterval(() => {
      if (!state.running) return;
      const strong = beatCount % 4 === 0;
      click(strong);
      pulseTap();
      // Tap-Fenster öffnen
      state.expectTap = true;
      state.maxScore += 1;
      clearTimeout(state._tapWindow);
      state._tapWindow = setTimeout(() => {
        if (state.expectTap) {
          // verpasst → Combo bricht
          state.expectTap = false;
          breakCombo();
        }
      }, beatMs * 0.6);
      beatCount++;
    }, beatMs);

    // Move-Prompts alle 4 Beats wechseln
    let moveIdx = 0;
    showMove(d.moves[0]);
    state.moveTimer = setInterval(() => {
      if (!state.running) return;
      moveIdx = (moveIdx + 1) % d.moves.length;
      showMove(d.moves[moveIdx]);
    }, beatMs * 4);

    // Uhr / Ende
    state.clock = setInterval(() => {
      if (!state.running) return;
      state.elapsed += 1;
      $("#dance-timer").textContent = fmtTime(state.elapsed);
      if (state.elapsed >= d.duration) finishDance();
    }, 1000);
  }

  function showMove(text) {
    const el = $("#move-prompt");
    el.textContent = text;
    el.classList.remove("flash");
    void el.offsetWidth; // reflow → Animation neu
    el.classList.add("flash");
  }

  function pulseTap() {
    const btn = $("#btn-tap");
    btn.classList.remove("beat");
    void btn.offsetWidth;
    btn.classList.add("beat");
  }

  function onTap() {
    if (!state.running) return;
    if (state.expectTap) {
      // Treffer!
      state.expectTap = false;
      state.score += 1;
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      updateCombo();
      updateScoreBar();
    } else {
      // Daneben getappt → kleiner Combo-Dämpfer
      breakCombo();
    }
  }

  function breakCombo() {
    state.combo = 0;
    updateCombo();
  }

  function updateCombo() {
    const wrap = $("#combo");
    if (state.combo >= 2) {
      wrap.classList.remove("hidden");
      $("#combo-count").textContent = state.combo;
      wrap.style.animation = "none";
      void wrap.offsetWidth;
      wrap.style.animation = "";
    } else {
      wrap.classList.add("hidden");
    }
  }

  function updateScoreBar() {
    const pct = state.maxScore ? Math.min(100, (state.score / state.maxScore) * 100) : 0;
    $("#score-bar").style.width = pct + "%";
  }

  function finishDance() {
    state.running = false;
    clearInterval(state.beatTimer);
    clearInterval(state.moveTimer);
    clearInterval(state.clock);
    clearTimeout(state._tapWindow);
    stopCamera();
    showResult();
  }

  /* ============================================================
     ERGEBNIS + JURY
     ============================================================ */
  function computeAccuracy() {
    if (!state.maxScore) return 0;
    return Math.max(0, Math.min(1, state.score / state.maxScore));
  }

  function showResult() {
    const acc = computeAccuracy();                  // 0..1
    const comboBonus = Math.min(0.15, state.bestCombo * 0.01);
    const base = Math.min(1, acc + comboBonus);

    // Drei Jury-Noten (1..10), leicht variiert je nach "Stil"
    const juryEl = $("#jury");
    juryEl.innerHTML = "";
    let total = 0;
    const notes = JURY.map((j, i) => {
      let n = Math.round(base * 10);
      if (j.style === "streng")    n = Math.max(1, n - 1);
      if (j.style === "herzlich")  n = Math.min(10, n + 1);
      if (j.style === "technisch") n = Math.max(1, Math.min(10, n + (state.bestCombo >= 5 ? 1 : 0)));
      n = Math.max(1, Math.min(10, n));
      total += n;
      return { j, n };
    });

    notes.forEach(({ j, n }) => {
      const card = document.createElement("div");
      card.className = "jury-card";
      card.innerHTML = `
        <div class="jury-emoji">${j.emoji}</div>
        <div class="jury-info">
          <h4>${j.name}</h4>
          <p>${juryComment(j, n)}</p>
        </div>
        <div class="jury-score">${n}</div>`;
      juryEl.appendChild(card);
    });

    $("#result-total").textContent = total;
    $("#result-verdict").textContent = verdict(total);
    saveBest(state.current.id, total);

    show("screen-result");
    animateTotal(total);
    if (total >= 24) confetti();
  }

  function juryComment(j, n) {
    const good = [
      "Perfekte Energie auf der Fläche!",
      "Das war ein Hingucker!",
      "Du hast den Takt gefühlt!",
      "Sauber im Rhythmus, weiter so!",
    ];
    const mid = [
      "Solide, aber da geht noch mehr.",
      "Die Basis stimmt – jetzt mehr Ausdruck!",
      "Ordentlich, ein bisschen mehr Mut.",
    ];
    const low = [
      "Mehr Training, dann klappt der Takt.",
      "Da war noch Luft nach oben.",
      "Bleib dran – Übung macht den Meister!",
    ];
    const pool = n >= 8 ? good : n >= 5 ? mid : low;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function verdict(total) {
    if (total >= 28) return "🏆 SENSATION! Du tanzt dich ins Finale!";
    if (total >= 24) return "🌟 Stark! Die Jury ist begeistert.";
    if (total >= 18) return "👏 Gut gemacht – das kann sich sehen lassen!";
    if (total >= 12) return "🙂 Solide Runde. Übe weiter!";
    return "💪 Aller Anfang ist schwer – nochmal!";
  }

  function animateTotal(target) {
    const el = $("#result-total");
    let n = 0;
    const iv = setInterval(() => {
      n++;
      el.textContent = n;
      if (n >= target) clearInterval(iv);
    }, 60);
  }

  /* ============================================================
     Bestleistungen (localStorage)
     ============================================================ */
  function saveBest(id, total) {
    const key = "danceFun.best";
    const data = JSON.parse(localStorage.getItem(key) || "{}");
    if (!data[id] || total > data[id]) {
      data[id] = total;
      localStorage.setItem(key, JSON.stringify(data));
    }
  }
  function getBest(id) {
    const data = JSON.parse(localStorage.getItem("danceFun.best") || "{}");
    return data[id] || 0;
  }
  function bestLabel(id) {
    const b = getBest(id);
    return b ? `🏆 ${b}/30` : "Neu";
  }

  function showScores() {
    const lines = DANCES.map(d => `${d.emoji} ${d.title}: ${getBest(d.id)}/30`).join("\n");
    alert("🏆 Deine Bestleistungen\n\n" + lines);
  }

  /* ============================================================
     Effekte / Helfer
     ============================================================ */
  function confetti() {
    const colors = ["#ff2e63", "#08d9d6", "#a16ae8", "#ffd460"];
    for (let i = 0; i < 80; i++) {
      const c = document.createElement("div");
      c.className = "confetti";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = 2 + Math.random() * 2 + "s";
      c.style.animationDelay = Math.random() * 0.6 + "s";
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4200);
    }
  }

  function fmtTime(s) {
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, "0")}`;
  }

  /* ============================================================
     Events / Init
     ============================================================ */
  function init() {
    renderList();

    // Tabs
    $$(".tab-btn").forEach(btn =>
      btn.addEventListener("click", () => {
        $$(".tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        renderList(btn.dataset.filter);
      })
    );

    // Zurück / Navigation
    $$("[data-target]").forEach(el =>
      el.addEventListener("click", () => {
        if (state.running) finishDance();
        show(el.dataset.target);
        if (el.dataset.target === "screen-home") renderList(
          $(".tab-btn.active")?.dataset.filter || "all"
        );
      })
    );

    $("#btn-scores").addEventListener("click", showScores);
    $("#btn-retry").addEventListener("click", startDance);

    // Tap-Eingabe: Klick + Leertaste
    $("#btn-tap").addEventListener("click", onTap);
    document.addEventListener("keydown", e => {
      if (e.code === "Space" && state.running) { e.preventDefault(); onTap(); }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
