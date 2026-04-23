/* ─── Folio Studio — drawing canvas, drag/drop objects, lasso, stickers ─── */
(function() {
  'use strict';

  /* ── State ── */
  let canvas, ctx, lassoCanvas, lassoCtx, objectsLayer;
  let currentBrush    = 'pen';
  let currentColor    = '#2C2416';
  let brushSize       = 4;
  let brushOpacity    = 1;
  let textFont        = 'DM Sans';
  let textSize        = 20;
  let textColor       = '#2C2416';
  let isDrawing       = false;
  let isLassoMode     = false;
  let lastX           = 0;
  let lastY           = 0;
  let strokes         = []; // for undo
  let selectedObj     = null;
  let dragOffsetX     = 0;
  let dragOffsetY     = 0;
  let _inited         = false; // guard against double-init

  // Lasso
  let lassoPoints = [];
  let isLassoing  = false;

  /* ── Stickers & Washi ── */
  const STICKERS = [
    { emoji:'☕', label:'Coffee', premium:false },
    { emoji:'🏋️', label:'Workout', premium:false },
    { emoji:'🌿', label:'Nature', premium:false },
    { emoji:'⭐', label:'Star', premium:false },
    { emoji:'💗', label:'Heart', premium:false },
    { emoji:'📌', label:'Pin', premium:false },
    { emoji:'📚', label:'Study', premium:false },
    { emoji:'🎵', label:'Music', premium:false },
    { emoji:'✈️', label:'Travel', premium:false },
    { emoji:'🌸', label:'Bloom', premium:false },
    { emoji:'🎨', label:'Art', premium:true },
    { emoji:'🦋', label:'Butterfly', premium:true },
    { emoji:'🌙', label:'Moon', premium:true },
    { emoji:'✨', label:'Sparkle', premium:true },
    { emoji:'🍃', label:'Leaf', premium:true },
    { emoji:'🕯️', label:'Candle', premium:true },
  ];

  const WASHI_STYLES = [
    { id:'rose-floral',    bg:'#F4B8C8', pattern:'repeating-linear-gradient(45deg,#C97A8F22 0,#C97A8F22 6px,transparent 0,transparent 50%)', label:'Rose Floral' },
    { id:'sage-stripe',    bg:'#C8D5B9', pattern:'repeating-linear-gradient(90deg,#7D9E6B33 0,#7D9E6B33 4px,transparent 0,transparent 12px)', label:'Sage Stripe' },
    { id:'lavender-dot',   bg:'#C9B8D7', pattern:'radial-gradient(#9B87B835 1px,transparent 1px)', label:'Lavender Dot' },
    { id:'peach-zigzag',   bg:'#F4C5A0', pattern:'repeating-linear-gradient(135deg,#CC7C5033 0,#CC7C5033 3px,transparent 0,transparent 9px)', label:'Peach Zigzag' },
    { id:'sky-lines',      bg:'#B8D4E8', pattern:'repeating-linear-gradient(0deg,#6C9EBD44 0,#6C9EBD44 1px,transparent 0,transparent 8px)', label:'Sky Lines' },
    { id:'gold-check',     bg:'#F0C878', pattern:'repeating-linear-gradient(45deg,#B87E2E22 0,#B87E2E22 8px,transparent 0,transparent 16px),repeating-linear-gradient(-45deg,#B87E2E22 0,#B87E2E22 8px,transparent 0,transparent 16px)', label:'Gold Check' },
  ];

  /* ── Init ── */
  function init() {
    canvas       = document.getElementById('drawing-canvas');
    lassoCanvas  = document.getElementById('lasso-canvas');
    objectsLayer = document.getElementById('objects-layer');
    if (!canvas) { console.warn('[FolioStudio] canvas not found'); return; }

    // Always resize canvas to match paper layout
    _resizeCanvas();

    // Only bind events + build libraries once
    if (!_inited) {
      _inited = true;
      _bindTools();
      _buildStickerLib();
      _buildWashiLib();
      _bindCanvasEvents();
      _bindObjectLayerEvents();
      _bindStudioActions();
    }
  }

  function _resizeCanvas() {
    const paper = document.getElementById('studio-paper');
    if (!paper || !canvas) return;

    const W = paper.clientWidth  || 320;
    const H = paper.clientHeight || 480;

    if (W === 0 || H === 0) {
      // Layout not ready yet, retry shortly
      setTimeout(_resizeCanvas, 100);
      return;
    }

    // Preserve existing drawing
    let saved = null;
    if (ctx && canvas.width > 0 && canvas.height > 0) {
      try { saved = ctx.getImageData(0, 0, canvas.width, canvas.height); } catch(e) {}
    }

    // Set canvas logical size and CSS size to match paper
    canvas.width      = W;  canvas.height      = H;
    canvas.style.width  = W + 'px';  canvas.style.height  = H + 'px';
    lassoCanvas.width = W;  lassoCanvas.height = H;
    lassoCanvas.style.width = W + 'px'; lassoCanvas.style.height = H + 'px';

    ctx      = canvas.getContext('2d');
    lassoCtx = lassoCanvas.getContext('2d');

    // Fill background
    ctx.fillStyle = '#F5F3E9';
    ctx.fillRect(0, 0, W, H);

    if (saved) {
      try { ctx.putImageData(saved, 0, 0); } catch(e) {}
    } else {
      strokes = [];
      strokes.push(ctx.getImageData(0, 0, W, H));
    }
  }

  /* ── Tool binding ── */
  function _bindTools() {
    // Brush buttons
    document.querySelectorAll('.brush-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.brush-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentBrush = btn.dataset.brush;
        canvas.style.cursor = currentBrush === 'eraser' ? 'cell' : 'crosshair';
      });
    });

    // Draw swatches
    document.querySelectorAll('#draw-swatches .swatch:not(.swatch-picker)').forEach(s => {
      s.addEventListener('click', () => {
        document.querySelectorAll('#draw-swatches .swatch').forEach(x => x.classList.remove('active'));
        s.classList.add('active');
        currentColor = s.dataset.color;
      });
    });
    document.querySelector('.swatch-picker')?.addEventListener('click', () => {
      document.getElementById('custom-color-picker').click();
    });
    document.getElementById('custom-color-picker')?.addEventListener('input', e => {
      currentColor = e.target.value;
    });

    // Sliders
    const sizeSlider = document.getElementById('brush-size');
    sizeSlider?.addEventListener('input', function() {
      brushSize = parseInt(this.value);
      document.getElementById('brush-size-val').textContent = this.value + 'px';
    });
    const opacitySlider = document.getElementById('brush-opacity');
    opacitySlider?.addEventListener('input', function() {
      brushOpacity = parseInt(this.value) / 100;
      document.getElementById('brush-opacity-val').textContent = this.value + '%';
    });

    // Text swatches
    document.querySelectorAll('#text-swatches .swatch').forEach(s => {
      s.addEventListener('click', () => {
        document.querySelectorAll('#text-swatches .swatch').forEach(x => x.classList.remove('active'));
        s.classList.add('active');
        textColor = s.dataset.color;
      });
    });
    document.getElementById('text-font-sel')?.addEventListener('change', function() { textFont = this.value; });
    document.getElementById('text-size-sel')?.addEventListener('change', function() { textSize = parseInt(this.value); });

    // Panel tabs
    document.querySelectorAll('.studio-ptab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.studio-ptab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const panel = tab.dataset.panel;
        document.querySelectorAll('.studio-tool-panel').forEach(p => p.classList.add('hidden'));
        const target = document.getElementById('panel-' + panel);
        if (target) target.classList.remove('hidden');
      });
    });
  }

  /* ── Canvas draw events ── */
  function _getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width  / rect.width;
    const scaleY = canvas.height / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return {
      x: (src.clientX - rect.left) * scaleX,
      y: (src.clientY - rect.top)  * scaleY,
    };
  }

  function _startDraw(e) {
    e.preventDefault();
    const pos = _getPos(e);
    isDrawing = true;
    lastX = pos.x; lastY = pos.y;

    if (currentBrush === 'pen' || currentBrush === 'pencil') {
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    }
    if (currentBrush === 'marker') {
      ctx.globalCompositeOperation = 'multiply';
    }
  }

  function _draw(e) {
    if (!isDrawing) return;
    e.preventDefault();
    const pos = _getPos(e);
    const { x, y } = pos;

    ctx.globalAlpha               = brushOpacity;
    ctx.globalCompositeOperation  = currentBrush === 'eraser'
      ? 'destination-out'
      : currentBrush === 'marker'
      ? 'multiply'
      : 'source-over';
    ctx.strokeStyle = currentColor;
    ctx.fillStyle   = currentColor;
    ctx.lineWidth   = currentBrush === 'marker' ? brushSize * 3 : brushSize;
    ctx.lineCap     = 'round';
    ctx.lineJoin    = 'round';

    if (currentBrush === 'pencil') {
      // Rough pencil: slight jitter
      ctx.globalAlpha = brushOpacity * 0.7;
      const jx = x + (Math.random() - 0.5) * 1.5;
      const jy = y + (Math.random() - 0.5) * 1.5;
      ctx.lineTo(jx, jy);
      ctx.stroke();
    } else if (currentBrush === 'eraser') {
      ctx.beginPath();
      ctx.arc(x, y, brushSize * 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineTo(x, y);
      ctx.stroke();
    }

    lastX = x; lastY = y;
  }

  function _endDraw(e) {
    if (!isDrawing) return;
    isDrawing = false;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
    // Save undo state (last 20)
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    if (strokes.length > 20) strokes.shift();
    strokes.push(snap);
  }

  function _bindCanvasEvents() {
    // Check which mode to use
    const getActivePanel = () => {
      const active = document.querySelector('.studio-ptab.active');
      return active ? active.dataset.panel : 'draw';
    };

    canvas.addEventListener('mousedown', e => {
      const panel = getActivePanel();
      if (panel === 'draw') { _startDraw(e); return; }
      if (panel === 'text') { _placeText(e); return; }
    });
    canvas.addEventListener('mousemove', e => { if (getActivePanel() === 'draw') _draw(e); });
    canvas.addEventListener('mouseup',   e => { if (getActivePanel() === 'draw') _endDraw(e); });
    canvas.addEventListener('mouseleave',e => { if (isDrawing) _endDraw(e); });

    canvas.addEventListener('touchstart', e => {
      const panel = getActivePanel();
      if (panel === 'draw') _startDraw(e);
    }, { passive: false });
    canvas.addEventListener('touchmove',  e => {
      if (getActivePanel() === 'draw') _draw(e);
    }, { passive: false });
    canvas.addEventListener('touchend',   e => {
      if (getActivePanel() === 'draw') _endDraw(e);
    });
  }

  /* ── Text placement ── */
  function _placeText(e) {
    const rect  = canvas.getBoundingClientRect();
    const x     = e.clientX - rect.left;
    const y     = e.clientY - rect.top;
    const paper = document.getElementById('studio-paper');
    const scaleX = paper.offsetWidth  / canvas.width;
    const scaleY = paper.offsetHeight / canvas.height;

    const obj   = _createObj('text', {
      left: x * scaleX,
      top:  y * scaleY,
      content: 'Type here…',
      font: textFont,
      size: textSize,
      color: textColor,
    });
    selectedObj = obj;
    obj.querySelector('.studio-text-obj')?.focus();
  }

  /* ── Object creation ── */
  function _createObj(type, opts) {
    const el = document.createElement('div');
    el.className = 'studio-obj';
    el.style.left   = (opts.left || 50) + 'px';
    el.style.top    = (opts.top  || 50) + 'px';
    el.dataset.type = type;
    el.style.zIndex = objectsLayer.children.length + 1;

    if (type === 'text') {
      el.innerHTML = `<div class="studio-text-obj" contenteditable="true"
        style="font-family:'${opts.font || 'DM Sans'}';font-size:${opts.size || 20}px;color:${opts.color || '#2C2416'}"
        >${opts.content || ''}</div>`;
      el.querySelector('.studio-text-obj')?.addEventListener('input', () => {});
    } else if (type === 'sticker') {
      el.innerHTML = `<div class="studio-sticker-obj">${opts.emoji}</div>`;
    } else if (type === 'washi') {
      el.innerHTML = `<div class="studio-washi-obj" style="background:${opts.bg};background-image:${opts.pattern};background-size:${opts.bgSize || '12px 12px'};width:${opts.width || 140}px;height:${opts.height || 22}px;border-radius:2px;opacity:.85"></div>`;
    }

    objectsLayer.appendChild(el);
    _makeDraggable(el);
    _selectObj(el);
    return el;
  }

  function _selectObj(el) {
    document.querySelectorAll('.studio-obj').forEach(o => o.classList.remove('selected'));
    selectedObj = el;
    if (el) el.classList.add('selected');
  }

  /* ── Draggable ── */
  function _makeDraggable(el) {
    function onStart(e) {
      if (e.target.getAttribute('contenteditable')) return;
      e.preventDefault();
      _selectObj(el);
      const paper  = document.getElementById('studio-paper');
      const rect   = paper.getBoundingClientRect();
      const src    = e.touches ? e.touches[0] : e;
      dragOffsetX  = src.clientX - rect.left - parseFloat(el.style.left);
      dragOffsetY  = src.clientY - rect.top  - parseFloat(el.style.top);

      function onMove(e2) {
        e2.preventDefault();
        const s2   = e2.touches ? e2.touches[0] : e2;
        const newX = s2.clientX - rect.left - dragOffsetX;
        const newY = s2.clientY - rect.top  - dragOffsetY;
        el.style.left = Math.max(0, newX) + 'px';
        el.style.top  = Math.max(0, newY) + 'px';
      }
      function onEnd() {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup',   onEnd);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('touchend',  onEnd);
      }
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup',   onEnd);
      document.addEventListener('touchmove', onMove, { passive:false });
      document.addEventListener('touchend',  onEnd);
    }

    el.addEventListener('mousedown',  onStart);
    el.addEventListener('touchstart', onStart, { passive:false });
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      _selectObj(el);
    });
  }

  /* ── Objects layer: click to deselect ── */
  function _bindObjectLayerEvents() {
    document.getElementById('studio-paper').addEventListener('click', e => {
      if (e.target.id === 'studio-paper' || e.target === objectsLayer) {
        _selectObj(null);
      }
    });
  }

  /* ── Sticker & Washi libraries ── */
  function _buildStickerLib() {
    const grid = document.getElementById('stickers-library');
    if (!grid) return;
    STICKERS.forEach(s => {
      const btn = document.createElement('button');
      btn.className = 'sticker-btn' + (s.premium ? ' premium' : '');
      btn.title    = s.label;
      btn.textContent = s.emoji;
      btn.addEventListener('click', () => {
        if (s.premium) { _showPaywall('sticker'); return; }
        const paper = document.getElementById('studio-paper');
        _createObj('sticker', {
          emoji: s.emoji,
          left: 40 + Math.random() * (paper.offsetWidth  - 80),
          top:  40 + Math.random() * (paper.offsetHeight - 80),
        });
      });
      grid.appendChild(btn);
    });
  }

  function _buildWashiLib() {
    const grid = document.getElementById('washi-library');
    if (!grid) return;
    WASHI_STYLES.forEach(w => {
      const btn = document.createElement('button');
      btn.className = 'washi-btn';
      btn.title     = w.label;
      btn.style.cssText = `background:${w.bg};background-image:${w.pattern};background-size:12px 12px;`;
      btn.addEventListener('click', () => {
        const paper = document.getElementById('studio-paper');
        _createObj('washi', {
          bg: w.bg, pattern: w.pattern, bgSize: '12px 12px',
          left: 20, top: 40 + Math.random() * (paper.offsetHeight - 80),
        });
      });
      grid.appendChild(btn);
    });
  }

  /* ── Studio action buttons ── */
  function _bindStudioActions() {
    // Undo
    document.getElementById('btn-studio-undo')?.addEventListener('click', () => {
      if (strokes.length > 1) {
        strokes.pop();
        ctx.putImageData(strokes[strokes.length - 1], 0, 0);
      }
    });

    // Lasso toggle
    document.getElementById('btn-studio-lasso')?.addEventListener('click', function() {
      isLassoMode = !isLassoMode;
      this.classList.toggle('active', isLassoMode);
      document.getElementById('studio-canvas-wrap').classList.toggle('lasso-active', isLassoMode);
      if (isLassoMode) _bindLasso();
      else             _unbindLasso();
    });

    // Layer up
    document.getElementById('btn-layer-up')?.addEventListener('click', () => {
      if (!selectedObj) return;
      const zi = parseInt(selectedObj.style.zIndex || 1);
      selectedObj.style.zIndex = zi + 1;
    });

    // Layer down
    document.getElementById('btn-layer-down')?.addEventListener('click', () => {
      if (!selectedObj) return;
      const zi = parseInt(selectedObj.style.zIndex || 2);
      selectedObj.style.zIndex = Math.max(1, zi - 1);
    });

    // Delete selected
    document.getElementById('btn-delete-obj')?.addEventListener('click', () => {
      if (!selectedObj) return;
      selectedObj.remove();
      selectedObj = null;
    });

    // Clear all
    document.getElementById('btn-studio-clear')?.addEventListener('click', () => {
      if (!confirm('Clear the canvas? This cannot be undone.')) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#F5F3E9';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      objectsLayer.innerHTML = '';
      strokes.length = 0;
      strokes.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      FolioApp.toast('Canvas cleared 🧹', '');
    });

    // Save page (export as image)
    document.getElementById('btn-studio-save')?.addEventListener('click', async () => {
      // Merge canvas + objects into final image
      const paper  = document.getElementById('studio-paper');
      const link   = document.createElement('a');
      link.download = `folio-studio-${Date.now()}.png`;
      link.href     = canvas.toDataURL('image/png');
      link.click();
      FolioApp.toast('Page saved as image 💾', 'success');
    });
  }

  /* ── Lasso tool ── */
  function _bindLasso() {
    lassoCanvas.style.pointerEvents = 'all';
    lassoCanvas.addEventListener('mousedown',  _lassoStart);
    lassoCanvas.addEventListener('mousemove',  _lassoMove);
    lassoCanvas.addEventListener('mouseup',    _lassoEnd);
    lassoCanvas.addEventListener('touchstart', _lassoStart, { passive:false });
    lassoCanvas.addEventListener('touchmove',  _lassoMove,  { passive:false });
    lassoCanvas.addEventListener('touchend',   _lassoEnd);
  }
  function _unbindLasso() {
    lassoCanvas.style.pointerEvents = 'none';
    lassoCanvas.removeEventListener('mousedown',  _lassoStart);
    lassoCanvas.removeEventListener('mousemove',  _lassoMove);
    lassoCanvas.removeEventListener('mouseup',    _lassoEnd);
  }

  function _getLassoPos(e) {
    const rect = lassoCanvas.getBoundingClientRect();
    const src  = e.touches ? e.touches[0] : e;
    return { x: src.clientX - rect.left, y: src.clientY - rect.top };
  }
  function _lassoStart(e) {
    e.preventDefault();
    isLassoing  = true;
    lassoPoints = [_getLassoPos(e)];
  }
  function _lassoMove(e) {
    if (!isLassoing) return;
    e.preventDefault();
    lassoPoints.push(_getLassoPos(e));
    lassoCtx.clearRect(0, 0, lassoCanvas.width, lassoCanvas.height);
    lassoCtx.beginPath();
    lassoCtx.strokeStyle = 'rgba(155,135,184,0.8)';
    lassoCtx.lineWidth   = 2;
    lassoCtx.setLineDash([5, 3]);
    lassoCtx.moveTo(lassoPoints[0].x, lassoPoints[0].y);
    lassoPoints.forEach(p => lassoCtx.lineTo(p.x, p.y));
    lassoCtx.stroke();
  }
  function _lassoEnd() {
    if (!isLassoing) return;
    isLassoing = false;
    lassoCtx.clearRect(0, 0, lassoCanvas.width, lassoCanvas.height);
    // Find objects within lasso bounds (simplified bounding box check)
    if (lassoPoints.length < 3) return;
    const xs = lassoPoints.map(p => p.x);
    const ys = lassoPoints.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    document.querySelectorAll('.studio-obj').forEach(obj => {
      const l = parseFloat(obj.style.left);
      const t = parseFloat(obj.style.top);
      if (l >= minX && l <= maxX && t >= minY && t <= maxY) {
        obj.classList.add('selected');
      }
    });
    FolioApp.toast('Objects selected', '');
  }

  function _showPaywall(reason) {
    const body = document.getElementById('paywall-body');
    if (body) body.textContent = 'This sticker is part of the Folio Premium collection. Subscribe to unlock all premium stickers and washi tape designs.';
    document.getElementById('paywall-modal-overlay').classList.remove('hidden');
  }

  window.FolioStudio = { init };
})();
