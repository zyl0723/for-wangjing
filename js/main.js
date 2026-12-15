/* ==========================================================================
   王婧的圣诞夜 · 2026
   Everything here is hand-written and dependency-free.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (selector, scope) {
    return (scope || document).querySelector(selector);
  };
  var $$ = function (selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  };
  var TAU = Math.PI * 2;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var isReduced = function () {
    return reduceMotion.matches;
  };

  /* Seeded random: keeps decorative stars/snow the same every visit. */
  function makeRandom(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function debounce(fn, wait) {
    var timer;
    return function () {
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(null, args);
      }, wait);
    };
  }

  /* ========================================================================
     Sparkles — a transparent overlay canvas for tiny bursts of magic.
     ======================================================================== */
  function Sparkles(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.particles = [];
    this.last = performance.now();
    this.wasActive = false;
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    this.resize();
    window.addEventListener("resize", debounce(this.resize, 160));
    requestAnimationFrame(this.tick);
  }
  Sparkles.prototype.resize = function () {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.particles.length = 0;
  };
  Sparkles.prototype.burst = function (x, y, options) {
    if (isReduced()) return;
    var opts = options || {};
    var colors = opts.colors || ["#ffe6b1", "#f7c873", "#fff8e8"];
    var count = opts.count == null ? 20 : opts.count;
    var speedMax = opts.speed == null ? 180 : opts.speed;
    var speedMin = opts.speedMin == null ? 35 : opts.speedMin;
    var angleMin = opts.angleMin == null ? 0 : opts.angleMin;
    var angleMax = opts.angleMax == null ? TAU : opts.angleMax;
    var gravity = opts.gravity == null ? 150 : opts.gravity;
    var life = opts.life == null ? 1.05 : opts.life;
    var size = opts.size == null ? 3 : opts.size;
    var shape = opts.shape || "star";
    for (var i = 0; i < count; i++) {
      var angle = angleMin + Math.random() * (angleMax - angleMin);
      var speed = speedMin + Math.random() * (speedMax - speedMin);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: gravity,
        drag: opts.drag == null ? 0.988 : opts.drag,
        age: 0,
        life: life * (0.68 + Math.random() * 0.55),
        size: size * (0.55 + Math.random() * 0.85),
        color: colors[i % colors.length],
        shape: Math.random() < 0.28 ? "dot" : shape,
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 5.5
      });
    }
  };
  Sparkles.prototype.tick = function (now) {
    var dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    var particles = this.particles;
    if (!particles.length) {
      if (this.wasActive) {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.wasActive = false;
      }
      requestAnimationFrame(this.tick);
      return;
    }
    this.wasActive = true;
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    var drag = Math.pow(0.988, dt * 60);
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.drag = p.drag || drag;
      var localDrag = Math.pow(p.drag, dt * 60);
      p.vx *= localDrag;
      p.vy *= localDrag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      var k = p.age / p.life;
      var alpha = Math.sin(Math.min(1, k) * Math.PI);
      alpha = alpha * alpha * (3 - 2 * alpha);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = p.color;
      if (p.shape === "dot") {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.52, 0, TAU);
        ctx.fill();
      } else {
        var s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(s * 0.16, -s * 0.16, s, 0);
        ctx.quadraticCurveTo(s * 0.16, s * 0.16, 0, s);
        ctx.quadraticCurveTo(-s * 0.16, s * 0.16, -s, 0);
        ctx.quadraticCurveTo(-s * 0.16, -s * 0.16, 0, -s);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(this.tick);
  };

  /* ========================================================================
     Snowfall — quiet background snow behind every scene.
     ======================================================================== */
  function Snowfall(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.flakes = [];
    this.elapsed = 0;
    this.last = performance.now();
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    this.resize();
    window.addEventListener("resize", debounce(this.resize, 160));
    if (!isReduced()) requestAnimationFrame(this.tick);
  }
  Snowfall.prototype.resize = function () {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.makeFlakes();
    if (isReduced()) this.drawStill();
  };
  Snowfall.prototype.makeFlakes = function () {
    var count = isReduced() ? 34 : this.width < 600 ? 58 : 96;
    var flakes = [];
    for (var i = 0; i < count; i++) {
      flakes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 0.7 + Math.random() * 2.1,
        speed: 15 + Math.random() * 36,
        sway: 7 + Math.random() * 24,
        freq: 0.25 + Math.random() * 0.85,
        phase: Math.random() * TAU,
        alpha: 0.22 + Math.random() * 0.62,
        warm: Math.random() < 0.28
      });
    }
    this.flakes = flakes;
  };
  Snowfall.prototype.tick = function (now) {
    var dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.elapsed += dt;
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    for (var i = 0; i < this.flakes.length; i++) {
      var p = this.flakes[i];
      p.y += p.speed * dt;
      if (p.y > this.height + 10) {
        p.y = -10;
        p.x = Math.random() * this.width;
      }
      var x = p.x + Math.sin(this.elapsed * p.freq + p.phase) * p.sway;
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.warm ? "#fff0d3" : "#ffffff";
      ctx.beginPath();
      ctx.arc(x, p.y, p.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(this.tick);
  };
  Snowfall.prototype.drawStill = function () {
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    for (var i = 0; i < this.flakes.length; i++) {
      var p = this.flakes[i];
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.warm ? "#fff0d3" : "#ffffff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  /* ========================================================================
     Music box — a tiny, original Web Audio arrangement of Jingle Bells.
     Sound is strictly opt-in and starts only from a tap.
     ======================================================================== */
  var NOTE = {
    C3: 130.81, F3: 174.61, G3: 196.0,
    A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
    C6: 1046.5, E6: 1318.51, G6: 1567.98
  };

  function MusicBox(button) {
    this.button = button;
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.session = 0;
    this.timer = null;
    this.nextLoopAt = 0;
    this.active = new Set();
    this.inviteTimer = null;
    this.beat = 60 / 108;
    this.loopDuration = 32 * this.beat;
    this.volume = 0.5;
    this.available = true;
    var self = this;
    this.button.addEventListener("click", function () {
      self.toggle();
    });
  }
  MusicBox.prototype.build = function () {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      this.available = false;
      this.button.hidden = true;
      return false;
    }
    try {
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;
      var compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 18;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.006;
      compressor.release.value = 0.25;
      this.master.connect(compressor);
      compressor.connect(this.ctx.destination);
      return true;
    } catch (err) {
      this.available = false;
      this.button.hidden = true;
      return false;
    }
  };
  MusicBox.prototype.updateUI = function () {
    this.button.classList.toggle("is-playing", this.enabled);
    this.button.setAttribute("aria-pressed", this.enabled ? "true" : "false");
    this.button.setAttribute("aria-label", this.enabled ? "关闭背景音乐" : "开启背景音乐");
  };
  MusicBox.prototype.toggle = function () {
    if (this.enabled) this.stop();
    else this.start();
  };
  MusicBox.prototype.start = function () {
    if (!this.available) return;
    if (!this.ctx && !this.build()) return;
    var ctx = this.ctx;
    var session = ++this.session;
    this.enabled = true;
    this.stopInvite();
    this.updateUI();
    var resume = Promise.resolve();
    if (ctx.state === "suspended" || ctx.state === "interrupted") {
      try {
        resume = ctx.resume() || Promise.resolve();
      } catch (err) {
        resume = Promise.resolve();
      }
    }
    var self = this;
    resume
      .then(function () {
        if (!self.enabled || self.session !== session) return;
        try {
          var now = ctx.currentTime;
          self.master.gain.cancelScheduledValues(now);
          self.master.gain.setValueAtTime(Math.max(0.0001, self.master.gain.value), now);
          self.master.gain.setTargetAtTime(self.volume, now, 0.08);
          self.nextLoopAt = now + 0.14;
          self.scheduleLoop(self.nextLoopAt);
        } catch (err) {
          self.stop();
        }
      })
      .catch(function () {
        if (self.session === session) self.stop();
      });
  };
  MusicBox.prototype.stop = function () {
    ++this.session;
    this.enabled = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      var now = this.ctx.currentTime;
      try {
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
        this.master.gain.setTargetAtTime(0.0001, now, 0.06);
      } catch (err) {}
      this.active.forEach(function (osc) {
        try {
          osc.stop(now + 0.12);
        } catch (err) {}
      });
      this.active.clear();
    }
    this.updateUI();
  };
  MusicBox.prototype.scheduleLoop = function (startTime) {
    var self = this;
    if (!this.enabled || !this.ctx) return;
    var t = startTime;
    var beat = this.beat;
    for (var i = 0; i < this.melody.length; i++) {
      var item = this.melody[i];
      var ring = Math.max(0.82, item[1] * beat * 1.15);
      this.bell(item[0], t, ring, 1);
      t += item[1] * beat;
    }
    for (var j = 0; j < this.pads.length; j++) {
      var pad = this.pads[j];
      this.pad(pad.notes, startTime + pad.beat * beat, pad.beats * beat);
    }
    this.nextLoopAt = startTime + this.loopDuration;
    var wait = Math.max(0, (this.nextLoopAt - this.ctx.currentTime - 0.28) * 1000);
    this.timer = setTimeout(function () {
      if (!self.enabled || !self.ctx) return;
      var next = Math.max(self.nextLoopAt, self.ctx.currentTime + 0.06);
      self.scheduleLoop(next);
    }, wait);
  };
  MusicBox.prototype.track = function (osc) {
    var self = this;
    this.active.add(osc);
    osc.addEventListener("ended", function () {
      self.active.delete(osc);
    });
  };
  MusicBox.prototype.bell = function (note, when, ring, gainScale) {
    if (!this.enabled || !this.ctx) return;
    var freq = NOTE[note];
    if (!freq) return;
    var ctx = this.ctx;
    var scale = gainScale == null ? 1 : gainScale;
    var partials = [
      { ratio: 1, gain: 0.24, decay: ring },
      { ratio: 2.005, gain: 0.056, decay: ring * 0.58 },
      { ratio: 3.01, gain: 0.019, decay: ring * 0.36 }
    ];
    for (var i = 0; i < partials.length; i++) {
      var part = partials[i];
      if (when + part.decay <= ctx.currentTime) continue;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * part.ratio;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, part.gain * scale), when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + part.decay);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(when);
      osc.stop(when + part.decay + 0.08);
      this.track(osc);
    }
  };
  MusicBox.prototype.pad = function (notes, when, duration) {
    if (!this.enabled || !this.ctx) return;
    var ctx = this.ctx;
    var self = this;
    for (var i = 0; i < notes.length; i++) {
      var freq = NOTE[notes[i]];
      if (!freq) continue;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      var level = 0.017;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.linearRampToValueAtTime(level, when + 0.7);
      gain.gain.setValueAtTime(level, when + Math.max(0.8, duration - 0.9));
      gain.gain.exponentialRampToValueAtTime(0.0001, when + duration + 1.0);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(when);
      osc.stop(when + duration + 1.08);
      this.track(osc);
    }
  };
  /* Short bell phrases for interactions. */
  MusicBox.prototype.chime = function (notes, spacing, gainScale) {
    if (!this.enabled || !this.ctx) return;
    var now = this.ctx.currentTime + 0.03;
    var gap = spacing == null ? 0.1 : spacing;
    var scale = gainScale == null ? 0.72 : gainScale;
    for (var i = 0; i < notes.length; i++) {
      this.bell(notes[i], now + i * gap, Math.max(0.8, 0.95), scale);
    }
  };
  MusicBox.prototype.ping = function (note) {
    if (!this.enabled || !this.ctx) return;
    this.bell(note, this.ctx.currentTime + 0.02, 0.95, 0.34);
  };
  /* The melody is the traditional, public-domain tune Jingle Bells. */
  MusicBox.prototype.melody = [
    ["E4", 1], ["E4", 1], ["E4", 2],
    ["E4", 1], ["E4", 1], ["E4", 2],
    ["E4", 1], ["G4", 1], ["C4", 1], ["D4", 1], ["E4", 4],
    ["F4", 1], ["F4", 1], ["F4", 1.5], ["F4", 0.5],
    ["F4", 1], ["E4", 1], ["E4", 1], ["E4", 0.5], ["E4", 0.5],
    ["E4", 1], ["D4", 1], ["D4", 1], ["E4", 1],
    ["D4", 2], ["G4", 2]
  ];
  MusicBox.prototype.pads = [
    { beat: 0, beats: 4, notes: ["C3", "G3", "C4", "E4"] },
    { beat: 4, beats: 4, notes: ["C3", "G3", "C4", "E4"] },
    { beat: 8, beats: 4, notes: ["C3", "G3", "C4", "E4"] },
    { beat: 12, beats: 4, notes: ["C3", "G3", "C4", "E4"] },
    { beat: 16, beats: 4, notes: ["F3", "C4", "F4", "A4"] },
    { beat: 20, beats: 4, notes: ["C3", "G3", "C4", "E4"] },
    { beat: 24, beats: 4, notes: ["G3", "D4", "G4", "B4"] },
    { beat: 28, beats: 4, notes: ["G3", "D4", "G4", "B4"] }
  ];
  /* Gently pulse the music button at the finale when no sound is on yet. */
  MusicBox.prototype.invite = function (duration) {
    if (this.enabled) return;
    var self = this;
    this.button.classList.remove("is-calling");
    void this.button.offsetWidth;
    this.button.classList.add("is-calling");
    clearTimeout(this.inviteTimer);
    this.inviteTimer = setTimeout(function () {
      self.button.classList.remove("is-calling");
    }, duration || 4200);
  };
  MusicBox.prototype.stopInvite = function () {
    clearTimeout(this.inviteTimer);
    this.button.classList.remove("is-calling");
  };

  /* ========================================================================
     Decorative helpers
     ======================================================================== */
  function buildStarfield() {
    var holder = $("#starfield");
    if (!holder) return;
    var random = makeRandom(20261225);
    var html = "";
    for (var i = 0; i < 64; i++) {
      var x = (random() * 100).toFixed(2);
      var y = (random() * 78).toFixed(2);
      var s = (0.8 + random() * 1.5).toFixed(2);
      var o = (0.18 + random() * 0.55).toFixed(2);
      var d = (2.4 + random() * 3.7).toFixed(2);
      var delay = (-random() * 4).toFixed(2);
      html += '<i style="--x:' + x + '%;--y:' + y + '%;--s:' + s + 'px;--o:' + o + ';--d:' + d + 's;--delay:' + delay + 's"></i>';
    }
    holder.innerHTML = html;
  }

  function buildGlobeSnow() {
    var holder = $("#globeSnowLayer");
    if (!holder) return;
    var random = makeRandom(1225);
    var html = "";
    for (var i = 0; i < 28; i++) {
      var x = (random() * 100).toFixed(2);
      var s = (2 + random() * 3.2).toFixed(1);
      var a = (0.45 + random() * 0.5).toFixed(2);
      var d = (5.8 + random() * 6.8).toFixed(2);
      var delay = (-random() * 12).toFixed(2);
      var drift = ((random() - 0.5) * 28).toFixed(0);
      html += '<i style="--x:' + x + '%;--s:' + s + 'px;--a:' + a + ';--d:' + d + 's;--delay:' + delay + 's;--drift:' + drift + 'px"></i>';
    }
    holder.innerHTML = html;
  }

  /* 44 tiny golden lights, pre-computed to sit inside the tree silhouette. */
  var TREE_LIGHTS = [
    [56.4, 19.2], [46.5, 20.0], [39.0, 26.8], [62.1, 27.1], [55.9, 29.6],
    [61.6, 35.4], [51.7, 35.5], [39.9, 38.4], [64.8, 40.5], [27.6, 41.1],
    [35.0, 42.4], [42.4, 43.0], [48.9, 45.4], [29.0, 46.5], [38.1, 46.9],
    [65.1, 49.9], [43.9, 54.0], [60.3, 58.0], [28.3, 58.3], [42.7, 61.3],
    [81.0, 61.8], [66.1, 62.4], [57.9, 62.9], [46.2, 65.6], [75.2, 66.1],
    [65.3, 67.5], [29.8, 69.8], [49.7, 70.9], [66.3, 72.1], [43.1, 74.0],
    [58.9, 75.0], [31.7, 75.0], [9.8, 75.4], [50.4, 75.9], [20.4, 76.1],
    [81.4, 76.5], [66.5, 79.4], [40.4, 81.1], [25.2, 81.6], [55.0, 82.3],
    [63.1, 86.1], [70.8, 86.4], [24.9, 87.0], [37.4, 87.1]
  ];
  var TREE_LIGHT_COLORS = [
    { c: "#ffd98a", glow: "rgba(255, 205, 120, 0.85)" },
    { c: "#fff2d4", glow: "rgba(255, 236, 199, 0.8)" },
    { c: "#ffbc62", glow: "rgba(255, 173, 87, 0.85)" },
    { c: "#ff9a86", glow: "rgba(255, 130, 111, 0.78)" }
  ];
  var TREE_BAUBLES = [
    { x: 38.0, y: 31.0, s: 3.4, c1: "#ffe4a4", c2: "#b57d2e", delay: 0.9 },
    { x: 62.0, y: 31.0, s: 3.4, c1: "#dd6a63", c2: "#7f1e2a", delay: 1.0 },
    { x: 50.0, y: 48.5, s: 4.6, c1: "#e66e67", c2: "#88212d", delay: 1.1 },
    { x: 38.8, y: 75.0, s: 2.9, c1: "#dd6a63", c2: "#7f1e2a", delay: 1.2 },
    { x: 61.2, y: 75.0, s: 2.9, c1: "#ffe4a0", c2: "#b57a2b", delay: 1.3 },
    { x: 19.0, y: 72.0, s: 3.6, c1: "#ffe6ad", c2: "#c18a3b", delay: 1.4 },
    { x: 81.0, y: 72.0, s: 3.6, c1: "#d65a58", c2: "#7c1d29", delay: 1.5 }
  ];

  function buildTreeDecorations() {
    var lights = $("#treeLights");
    var baubles = $("#treeBaubles");
    if (lights) {
      var random = makeRandom(4242);
      var html = "";
      for (var i = 0; i < TREE_LIGHTS.length; i++) {
        var pos = TREE_LIGHTS[i];
        var col = TREE_LIGHT_COLORS[i % 4 === 0 ? 1 : i % 7 === 0 ? 3 : i % 3 === 0 ? 2 : 0];
        var dur = (2.1 + random() * 2.5).toFixed(2);
        var delay = (-random() * 4).toFixed(2);
        html += '<span class="tree-light" style="--x:' + pos[0] + '%;--y:' + pos[1] + '%;--c:' + col.c + ';--glow:' + col.glow + ';--d:' + dur + 's;--delay:' + delay + 's"></span>';
      }
      lights.innerHTML = html;
    }
    if (baubles) {
      var bhtml = "";
      for (var j = 0; j < TREE_BAUBLES.length; j++) {
        var b = TREE_BAUBLES[j];
        bhtml += '<span class="bauble" style="--x:' + b.x + '%;--y:' + b.y + '%;--s:' + b.s + '%;--c1:' + b.c1 + ';--c2:' + b.c2 + ';--delay:' + b.delay + 's"></span>';
      }
      baubles.innerHTML = bhtml;
    }
  }

  /* ========================================================================
     App — routing and interactions
     ======================================================================== */
  function initApp() {
    var sceneEls = $$(".scene");
    var stepEls = $$(".step");
    var routes = sceneEls.map(function (s) {
      return s.dataset.route;
    });
    var TITLES = {
      "/": "王婧的圣诞夜 · 2026",
      "/snow": "初雪 · 王婧的圣诞夜",
      "/letter": "来信 · 王婧的圣诞夜",
      "/tree": "圣诞树 · 王婧的圣诞夜"
    };
    var currentRoute = null;
    var giftTimer = null;
    var letterTimer = null;
    var letterCtaTimer = null;
    var snowShakeTimer = null;
    var state = {
      giftOpening: false,
      letterOpen: false,
      treeLit: false
    };
    var snowSeen = [false, false, false];
    var snowCount = 0;
    var snowIndex = -1;
    var SNOW_MESSAGES = [
      "愿这个冬天，落在你肩上的都是好运，吹向你的都是温柔。",
      "愿你所念之人平安喜乐，所念之事皆有回响。",
      "愿你眼中有光，手里有糖，心里有暖，日子有盼。"
    ];
    var ORNAMENT_NOTES = ["E5", "G5", "C6", "D5", "A5", "G5"];

    /* Elements */
    var openGiftBtn = $("#openGift");
    var giftBox = $(".gift-box");
    var snowGlobe = $("#snowGlobe");
    var snowMessage = $("#snowMessage");
    var snowMore = $("#snowMore");
    var snowLeft = $("#snowLeft");
    var snowCountEl = $("#snowCount");
    var snowDots = $$("#snowDots i");
    var snowNext = $("#snowNext");
    var envelopeDock = $("#envelopeDock");
    var openLetterBtn = $("#openLetter");
    var letterPaper = $("#letterPaper");
    var letterNext = $("#letterNext");
    var treeScene = $("#scene-tree");
    var treeStar = $("#treeStar");
    var lightTreeBtn = $("#lightTree");
    var wishText = $("#wishText");
    var wishChip = $("#wishChip");
    var liveStatus = $("#liveStatus");
    var ornamentEls = $$(".ornament", treeScene);

    var musicButton = $("#musicToggle");
    var music = new MusicBox(musicButton);
    var sparkles = new Sparkles($("#sparkleCanvas"));
    new Snowfall($("#snowCanvas"));

    sceneEls.forEach(function (scene) {
      scene.tabIndex = -1;
    });

    function routeFromHash() {
      var raw = window.location.hash.replace(/^#/, "");
      if (!raw || raw === "/") return "/";
      var route = raw.charAt(0) === "/" ? raw : "/" + raw;
      return routes.indexOf(route) !== -1 ? route : null;
    }
    function canonicalHash(route) {
      return "#" + route;
    }
    function replaceRouteInUrl(route) {
      try {
        window.history.replaceState(null, "", canonicalHash(route));
      } catch (err) {}
    }
    function burstAt(el, options) {
      if (!el || !el.getBoundingClientRect) return;
      var r = el.getBoundingClientRect();
      sparkles.burst(r.left + r.width / 2, r.top + r.height / 2, options);
    }

    /* ----- Routing ------------------------------------------------------ */
    function showScene(route, moveFocus) {
      if (route === currentRoute) return;
      if (currentRoute === "/") resetGift();
      currentRoute = route;
      sceneEls.forEach(function (scene) {
        var active = scene.dataset.route === route;
        scene.classList.toggle("is-active", active);
        if (active) scene.removeAttribute("aria-hidden");
        else scene.setAttribute("aria-hidden", "true");
        try {
          scene.inert = !active;
        } catch (err) {}
        if (active) {
          scene.scrollTop = 0;
          scene.scrollLeft = 0;
        }
      });
      stepEls.forEach(function (step) {
        if (step.dataset.route === route) step.setAttribute("aria-current", "page");
        else step.removeAttribute("aria-current");
      });
      document.title = TITLES[route] || TITLES["/"];
      if (moveFocus) {
        var activeScene = sceneEls.filter(function (s) {
          return s.dataset.route === route;
        })[0];
        if (activeScene) {
          window.requestAnimationFrame(function () {
            activeScene.focus({ preventScroll: true });
          });
        }
      }
    }
    function go(route) {
      var target = canonicalHash(route);
      if (window.location.hash !== target) window.location.hash = target;
      else showScene(route, true);
    }
    window.addEventListener("hashchange", function () {
      var route = routeFromHash();
      if (route === null) {
        replaceRouteInUrl("/");
        route = "/";
      } else if (window.location.hash && window.location.hash !== canonicalHash(route)) {
        replaceRouteInUrl(route);
      }
      showScene(route, true);
    });

    /* ----- Cover gift --------------------------------------------------- */
    function resetGift() {
      if (giftTimer) {
        clearTimeout(giftTimer);
        giftTimer = null;
      }
      state.giftOpening = false;
      if (!openGiftBtn) return;
      openGiftBtn.disabled = false;
      openGiftBtn.classList.remove("is-opening");
    }
    if (openGiftBtn) {
      openGiftBtn.addEventListener("click", function () {
        if (state.giftOpening) return;
        state.giftOpening = true;
        openGiftBtn.disabled = true;
        openGiftBtn.classList.add("is-opening");
        if (music.enabled) music.chime(["G4", "C5", "E5", "G5"], 0.085, 0.8);
        burstAt(giftBox, {
          count: 30,
          colors: ["#ffe6b1", "#f7c873", "#fff8e8", "#ffd59a"],
          speed: 240,
          speedMin: 70,
          angleMin: -Math.PI * 0.95,
          angleMax: -Math.PI * 0.05,
          gravity: 260,
          life: 1.2,
          size: 3.2
        });
        giftTimer = setTimeout(function () {
          if (currentRoute === "/") go("/snow");
        }, isReduced() ? 220 : 1000);
      });
    }

    /* ----- Snow globe --------------------------------------------------- */
    function updateSnowUI() {
      if (snowCountEl) snowCountEl.textContent = String(snowCount);
      snowDots.forEach(function (dot, i) {
        dot.classList.toggle("is-filled", snowSeen[i]);
      });
      if (snowLeft) snowLeft.textContent = String(3 - snowCount);
      if (snowCount >= 3) {
        if (snowMore) snowMore.hidden = true;
        if (snowNext) snowNext.hidden = false;
      } else {
        if (snowMore) snowMore.hidden = false;
        if (snowNext) snowNext.hidden = true;
      }
    }
    if (snowGlobe) {
      snowGlobe.addEventListener("click", function () {
        var next = snowSeen.indexOf(false);
        if (next === -1) next = (snowIndex + 1) % SNOW_MESSAGES.length;
        if (!snowSeen[next]) {
          snowSeen[next] = true;
          snowCount += 1;
        }
        snowIndex = next;
        if (snowMessage) {
          snowMessage.textContent = SNOW_MESSAGES[next];
          snowMessage.classList.remove("is-changing");
          void snowMessage.offsetWidth;
          snowMessage.classList.add("is-changing");
        }
        updateSnowUI();
        snowGlobe.classList.remove("is-shaking");
        void snowGlobe.offsetWidth;
        snowGlobe.classList.add("is-shaking");
        if (snowShakeTimer) clearTimeout(snowShakeTimer);
        snowShakeTimer = setTimeout(function () {
          snowGlobe.classList.remove("is-shaking");
        }, 920);
        burstAt(snowGlobe, {
          count: 14,
          colors: ["#ffffff", "#f2fbff", "#edf7ff", "#fff2d3"],
          speed: 110,
          speedMin: 25,
          gravity: 90,
          life: 0.95,
          size: 2.2,
          shape: "dot"
        });
        if (music.enabled) {
          var chime = ["E5", "G5", "C6"][next] || "E5";
          music.chime([chime], 0.05, 0.5);
        }
      });
    }
    updateSnowUI();

    /* ----- Letter ------------------------------------------------------- */
    function openLetter() {
      if (!envelopeDock || !letterPaper || state.letterOpen) return;
      state.letterOpen = true;
      var button = openLetterBtn;
      if (button) {
        button.disabled = true;
        button.classList.add("is-opening");
        button.setAttribute("aria-expanded", "true");
      }
      if (music.enabled) music.chime(["E5", "G5", "C6"], 0.12, 0.55);
      burstAt(button, {
        count: 18,
        colors: ["#f5d593", "#fff2d4", "#eab962"],
        speed: 120,
        speedMin: 25,
        gravity: 110,
        life: 1.05,
        size: 2.5
      });
      letterTimer = setTimeout(function () {
        if (envelopeDock) envelopeDock.hidden = true;
        if (letterPaper) {
          letterPaper.hidden = false;
          window.requestAnimationFrame(function () {
            letterPaper.classList.add("is-visible");
          });
        }
        if (currentRoute === "/letter" && letterPaper) {
          letterPaper.focus({ preventScroll: true });
        }
        letterCtaTimer = setTimeout(function () {
          if (letterNext) letterNext.hidden = false;
        }, isReduced() ? 80 : 1250);
      }, isReduced() ? 60 : 640);
    }
    if (openLetterBtn) openLetterBtn.addEventListener("click", openLetter);

    /* ----- Tree --------------------------------------------------------- */
    function setOrnamentState(enabled) {
      ornamentEls.forEach(function (btn) {
        btn.disabled = !enabled;
      });
    }
    function lightTree(trigger) {
      if (state.treeLit) {
        if (trigger === "star") {
          burstAt(treeStar, {
            count: 26,
            colors: ["#ffe6b1", "#f7c873", "#fff8e8", "#ffd59a"],
            speed: 180,
            speedMin: 40,
            gravity: 120,
            life: 1.1,
            size: 3.4
          });
          if (music.enabled) music.chime(["C5", "E5", "G5", "C6"], 0.07, 0.55);
        }
        return;
      }
      state.treeLit = true;
      treeScene.classList.add("is-lit");
      setOrnamentState(true);
      treeStar.setAttribute("aria-pressed", "true");
      treeStar.setAttribute("aria-label", "收集一点星光");
      if (liveStatus) liveStatus.textContent = "圣诞树亮起来了。王婧，圣诞快乐。";
      burstAt(treeStar, {
        count: 46,
        colors: ["#ffe6b1", "#f7c873", "#fff8e8", "#ffd59a"],
        speed: 250,
        speedMin: 55,
        gravity: 140,
        life: 1.45,
        size: 3.6
      });
      window.setTimeout(function () {
        if (!state.treeLit) return;
        ornamentEls.forEach(function (btn, i) {
          window.setTimeout(function () {
            if (!state.treeLit) return;
            burstAt(btn, {
              count: 10,
              colors: ["#ffe6b1", "#f7c873", "#fff8e8"],
              speed: 95,
              speedMin: 20,
              gravity: 90,
              life: 0.85,
              size: 2.2
            });
          }, i * 90);
        });
      }, isReduced() ? 0 : 680);
      if (music.enabled) {
        music.chime(["G5", "C6", "E6", "G6"], 0.085, 0.75);
      } else {
        music.invite(4600);
      }
      if (trigger === "button") {
        treeStar.focus({ preventScroll: true });
      }
    }
    if (lightTreeBtn) {
      lightTreeBtn.addEventListener("click", function () {
        lightTree("button");
      });
    }
    if (treeStar) {
      treeStar.addEventListener("click", function () {
        lightTree("star");
      });
    }
    ornamentEls.forEach(function (btn, i) {
      btn.addEventListener("click", function () {
        if (!state.treeLit) return;
        var wish = btn.dataset.wish || "圣诞快乐。";
        if (wishText) {
          wishText.textContent = wish;
          wishText.classList.remove("is-pop");
          void wishText.offsetWidth;
          wishText.classList.add("is-pop");
        }
        btn.classList.remove("is-tapped");
        void btn.offsetWidth;
        btn.classList.add("is-tapped");
        window.setTimeout(function () {
          btn.classList.remove("is-tapped");
        }, 700);
        burstAt(btn, {
          count: 14,
          colors: ["#ffe6b1", "#f7c873", "#fff8e8"],
          speed: 130,
          speedMin: 20,
          gravity: 95,
          life: 0.95,
          size: 2.5
        });
        if (music.enabled) music.ping(ORNAMENT_NOTES[i % ORNAMENT_NOTES.length]);
      });
    });

    /* Ensure disabled attributes match the initial (unlit) state. */
    setOrnamentState(false);

    /* ----- Initial route ------------------------------------------------ */
    var initialRoute = routeFromHash();
    if (initialRoute === null) {
      replaceRouteInUrl("/");
      initialRoute = "/";
    } else if (window.location.hash && window.location.hash !== canonicalHash(initialRoute)) {
      replaceRouteInUrl(initialRoute);
    }
    showScene(initialRoute, false);
  }

  /* ========================================================================
     Boot
     ======================================================================== */
  function boot() {
    buildStarfield();
    buildGlobeSnow();
    buildTreeDecorations();
    initApp();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
