/* HLD SDE-2 Study Guide — Interactive Animated SVG Diagram Engine (Offline, zero deps) */
(function () {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const ROLE_LABELS = {
    client: 'Client / User',
    edge: 'Edge / Gateway / LB',
    service: 'Service / API',
    worker: 'Worker / Processor',
    queue: 'Queue / Stream',
    db: 'Database / Store',
    cache: 'Cache / In-Memory',
    storage: 'Object / Blob Storage',
    external: 'External / 3rd-Party',
    state: 'State'
  };

  const TYPE_LABELS = {
    arch: 'Architecture',
    sequence: 'Sequence',
    state: 'State Machine',
    decision: 'Decision Tree'
  };

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const k in attrs) {
        if (attrs[k] !== undefined && attrs[k] !== null) node.setAttribute(k, String(attrs[k]));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function wrapLines(text, maxChars) {
    if (!text) return [];
    const rawLines = String(text).split('\n');
    const out = [];
    for (const raw of rawLines) {
      if (raw.length <= maxChars) { out.push(raw); continue; }
      const words = raw.split(/\s+/);
      let line = '';
      for (const w of words) {
        if (!line) line = w;
        else if (line.length + 1 + w.length <= maxChars) line += ' ' + w;
        else { out.push(line); line = w; }
      }
      if (line) out.push(line);
    }
    return out;
  }

  function roleColors(role) {
    const r = ROLE_LABELS[role] ? role : 'service';
    return {
      bg: `var(--r-${r}-bg)`,
      bd: `var(--r-${r}-bd)`,
      tx: `var(--r-${r}-tx)`
    };
  }

  function addDefs(svg, uid) {
    const defs = el('defs', {}, svg);

    const mkArrow = (id, color) => {
      const m = el('marker', {
        id, viewBox: '0 0 10 10', refX: '8.5', refY: '5',
        markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse'
      }, defs);
      el('path', { d: 'M 0 1.2 L 9 5 L 0 8.8 z', fill: color }, m);
    };
    mkArrow(`${uid}-arrow`, 'var(--edge-color)');
    mkArrow(`${uid}-arrow-act`, 'var(--edge-active)');

    const filt = el('filter', { id: `${uid}-shadow`, x: '-12%', y: '-12%', width: '124%', height: '132%' }, defs);
    el('feDropShadow', { dx: '0', dy: '2', stdDeviation: '2.5', 'flood-color': '#0f172a', 'flood-opacity': '0.09' }, filt);
  }

  /* Add animated glowing dot along an SVG path (negative begin = already in motion, never parked at 0,0) */
  function addPacket(parent, pathId, dur, beginDelay, bi) {
    const startOffset = -((Math.abs(beginDelay) % dur)).toFixed(2);
    const c = el('circle', { r: '3.6', class: 'd-packet' }, parent);
    const am = el('animateMotion', {
      dur: `${dur}s`,
      repeatCount: 'indefinite',
      begin: `${startOffset}s`,
      rotate: 'auto'
    }, c);
    const mp = el('mpath', {}, am);
    mp.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `#${pathId}`);
    mp.setAttribute('href', `#${pathId}`);
    if (bi) {
      const revOffset = -(((Math.abs(beginDelay) + dur / 2) % dur)).toFixed(2);
      const c2 = el('circle', { r: '3.1', class: 'd-packet', opacity: '0.8' }, parent);
      const am2 = el('animateMotion', {
        dur: `${dur}s`,
        repeatCount: 'indefinite',
        begin: `${revOffset}s`,
        keyPoints: '1;0',
        keyTimes: '0;1',
        calcMode: 'linear'
      }, c2);
      const mp2 = el('mpath', {}, am2);
      mp2.setAttributeNS('http://www.w3.org/1999/xlink', 'href', `#${pathId}`);
      mp2.setAttribute('href', `#${pathId}`);
    }
  }

  /* =========================================================
     1) ARCHITECTURE / FLOW / STATE MACHINE SVG RENDERER
     ========================================================= */
  function renderArchOrState(spec, uid, isState) {
    const nodes = spec.nodes || [];
    const edges = spec.edges || [];
    const nodeW = spec.nodeW || (isState ? 156 : 186);
    const colGap = spec.colGap || (isState ? 46 : 56);
    const rowGap = spec.rowGap || 46;
    const padX = 40;
    const padY = spec.banner ? 58 : 34;

    // Measure each node's box height
    const measured = {};
    let maxCol = 0, maxRow = 0;
    const colWidths = {};
    const rowHeights = {};

    for (const n of nodes) {
      const w = n.w || nodeW;
      const maxCh = Math.max(14, Math.floor((w - 22) / 6.7));
      const titleLines = wrapLines(n.label, maxCh);
      const subLines = n.sub ? wrapLines(n.sub, Math.max(16, Math.floor((w - 18) / 5.9))) : [];
      const hBox = Math.max(isState ? 46 : 54, 22 + titleLines.length * 16 + (subLines.length ? subLines.length * 13.5 + 6 : 0));
      measured[n.id] = { ...n, w, h: hBox, titleLines, subLines };
      const c = n.col || 0;
      const r = n.row || 0;
      maxCol = Math.max(maxCol, c);
      maxRow = Math.max(maxRow, r);
      colWidths[c] = Math.max(colWidths[c] || 0, w);
      rowHeights[r] = Math.max(rowHeights[r] || 0, hBox);
    }

    const colX = {};
    let cx = padX;
    for (let c = 0; c <= maxCol; c++) {
      colX[c] = cx;
      cx += (colWidths[c] || nodeW) + colGap;
    }
    const rowY = {};
    let cy = padY;
    for (let r = 0; r <= maxRow; r++) {
      rowY[r] = cy;
      cy += (rowHeights[r] || 58) + rowGap;
    }

    // Assign final centered positions inside cell
    for (const id in measured) {
      const m = measured[id];
      const cw = colWidths[m.col || 0] || m.w;
      const rh = rowHeights[m.row || 0] || m.h;
      m.x = colX[m.col || 0] + (cw - m.w) / 2;
      m.y = rowY[m.row || 0] + (rh - m.h) / 2;
      m.cx = m.x + m.w / 2;
      m.cy = m.y + m.h / 2;
    }

    const totalW = Math.max(420, cx - colGap + padX);
    const totalH = Math.max(160, cy - rowGap + 34 + (spec.notes ? spec.notes.length * 20 + 24 : 0));

    const svg = el('svg', { viewBox: `0 0 ${totalW} ${totalH}`, width: totalW, height: totalH, role: 'img', 'aria-label': spec.title || 'Diagram' });
    addDefs(svg, uid);

    // Optional group backgrounds
    if (spec.groups) {
      const gLayer = el('g', {}, svg);
      for (const grp of spec.groups) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const nid of grp.nodes) {
          const m = measured[nid]; if (!m) continue;
          minX = Math.min(minX, m.x); minY = Math.min(minY, m.y);
          maxX = Math.max(maxX, m.x + m.w); maxY = Math.max(maxY, m.y + m.h);
        }
        if (minX < Infinity) {
          el('rect', {
            x: minX - 16, y: minY - 26, width: maxX - minX + 32, height: maxY - minY + 42,
            rx: 14, fill: 'var(--bg-soft)', 'fill-opacity': '0.65',
            stroke: 'var(--border-strong)', 'stroke-width': '1.4', 'stroke-dasharray': '6 4'
          }, gLayer);
          const lbl = el('text', {
            x: minX - 4, y: minY - 9, 'font-size': '11', 'font-weight': '700',
            fill: 'var(--text-subtle)', 'letter-spacing': '0.04em'
          }, gLayer);
          lbl.textContent = grp.label.toUpperCase();
        }
      }
    }

    // Optional top banner arrow (e.g. "Client pulls ---> Server pushes")
    if (spec.banner) {
      const bx1 = padX, bx2 = totalW - padX, by = 22;
      el('line', {
        x1: bx1, y1: by + 12, x2: bx2, y2: by + 12,
        stroke: 'var(--accent)', 'stroke-width': '2.4',
        'marker-end': `url(#${uid}-arrow-act)`
      }, svg);
      const tL = el('text', { x: bx1, y: by + 2, 'font-size': '11.5', 'font-weight': '700', fill: 'var(--text-muted)' }, svg);
      tL.textContent = spec.banner.left;
      const tR = el('text', { x: bx2, y: by + 2, 'font-size': '11.5', 'font-weight': '700', fill: 'var(--accent)', 'text-anchor': 'end' }, svg);
      tR.textContent = spec.banner.right;
    }

    const edgeLayer = el('g', { class: 'edge-layer' }, svg);
    const nodeLayer = el('g', { class: 'node-layer' }, svg);

    const edgeEls = [];
    const nodeEls = {};

    // Helper: pick clean anchor points between two rectangles
    function computePath(a, b, idx, totalSame) {
      const dx = b.cx - a.cx;
      const dy = b.cy - a.cy;
      const sameRow = Math.abs(dy) < 24;
      const sameCol = Math.abs(dx) < 24;
      const offset = totalSame > 1 ? (idx - (totalSame - 1) / 2) * 18 : 0;

      let x1, y1, x2, y2, d;
      if (sameRow) {
        if (dx >= 0) { x1 = a.x + a.w; x2 = b.x; }
        else { x1 = a.x; x2 = b.x + b.w; }
        y1 = a.cy + offset;
        y2 = b.cy + offset;
        const distCols = Math.abs((b.col || 0) - (a.col || 0));
        if (distCols > 1 && !a.straight) {
          const arcY = a.y - 24 - (idx % 2) * 14;
          d = `M ${a.cx} ${a.y} Q ${(a.cx + b.cx) / 2} ${arcY} ${b.cx} ${b.y}`;
          return { d, lx: (a.cx + b.cx) / 2, ly: (a.y + arcY) / 2 + 2 };
        }
        d = `M ${x1} ${y1} L ${x2} ${y2}`;
        return { d, lx: (x1 + x2) / 2, ly: y1 - 8 };
      } else if (sameCol) {
        if (dy >= 0) { y1 = a.y + a.h; y2 = b.y; }
        else { y1 = a.y; y2 = b.y + b.h; }
        x1 = a.cx + offset;
        x2 = b.cx + offset;
        d = `M ${x1} ${y1} L ${x2} ${y2}`;
        return { d, lx: x1 + 8, ly: (y1 + y2) / 2, anchor: 'start' };
      } else {
        // Horizontal or vertical curve depending on dominant delta
        if (Math.abs(dx) >= Math.abs(dy) * 0.9) {
          if (dx >= 0) { x1 = a.x + a.w; x2 = b.x; }
          else { x1 = a.x; x2 = b.x + b.w; }
          y1 = a.cy + offset;
          y2 = b.cy + offset;
          const mx = (x1 + x2) / 2;
          d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
          return { d, lx: mx, ly: (y1 + y2) / 2 - 7 };
        } else {
          if (dy >= 0) { y1 = a.y + a.h; y2 = b.y; }
          else { y1 = a.y; y2 = b.y + b.h; }
          x1 = a.cx + offset;
          x2 = b.cx + offset;
          const my = (y1 + y2) / 2;
          d = `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
          return { d, lx: (x1 + x2) / 2, ly: my - 6 };
        }
      }
    }

    // Count parallel edges between same pair
    const pairCount = {}, pairIdx = {};
    edges.forEach((e) => {
      const key = [e.from, e.to].sort().join('|');
      pairCount[key] = (pairCount[key] || 0) + 1;
    });

    edges.forEach((e, i) => {
      const a = measured[e.from], b = measured[e.to];
      if (!a || !b) return;
      const key = [e.from, e.to].sort().join('|');
      const idx = pairIdx[key] || 0;
      pairIdx[key] = idx + 1;

      const geo = computePath(a, b, idx, pairCount[key]);
      const g = el('g', {
        class: `d-edge${e.dashed ? ' is-dashed' : ''}`,
        'data-from': e.from,
        'data-to': e.to,
        'data-idx': String(i)
      }, edgeLayer);

      const pathId = `${uid}-e-${i}`;
      el('path', {
        id: pathId,
        d: geo.d,
        class: 'edge-line',
        'marker-end': `url(#${uid}-arrow)`,
        'marker-start': e.bi ? `url(#${uid}-arrow)` : undefined
      }, g);
      el('path', { d: geo.d, class: 'edge-flow' }, g);

      const dur = 2.0 + (i % 4) * 0.35;
      addPacket(g, pathId, dur, (i * 0.42) % 2.0, !!e.bi);

      if (e.label) {
        const bg = el('text', {
          x: geo.lx, y: geo.ly,
          'font-size': '10.6', 'font-weight': '600',
          'text-anchor': geo.anchor || 'middle',
          fill: 'var(--bg-canvas)', class: 'edge-label-bg'
        }, g);
        bg.textContent = e.label;
        const tx = el('text', {
          x: geo.lx, y: geo.ly,
          'font-size': '10.6', 'font-weight': '600',
          'text-anchor': geo.anchor || 'middle',
          fill: 'var(--text-muted)'
        }, g);
        tx.textContent = e.label;
      }
      edgeEls.push({ g, edge: e, idx: i });
    });

    // Draw nodes
    for (const id in measured) {
      const m = measured[id];
      const colors = roleColors(m.role || (isState ? 'state' : 'service'));
      const g = el('g', { class: 'd-node', 'data-id': id }, nodeLayer);

      el('rect', {
        x: m.x, y: m.y, width: m.w, height: m.h,
        rx: isState ? m.h / 2 : 10,
        fill: colors.bg,
        stroke: colors.bd,
        'stroke-width': '1.8',
        filter: `url(#${uid}-shadow)`,
        class: 'node-box'
      }, g);

      if (!isState) {
        // Subtle top role accent dot
        el('circle', { cx: m.x + 12, cy: m.y + 12, r: 3.4, fill: colors.bd }, g);
      }

      const contentH = m.titleLines.length * 16 + (m.subLines.length ? m.subLines.length * 13.5 + 4 : 0);
      let ty = m.y + (m.h - contentH) / 2 + 12;

      m.titleLines.forEach((line) => {
        const t = el('text', {
          x: m.cx, y: ty,
          'font-size': isState ? '12' : '12.4',
          'font-weight': '700',
          'text-anchor': 'middle',
          fill: colors.tx
        }, g);
        t.textContent = line;
        ty += 16;
      });

      if (m.subLines.length) {
        ty += 3;
        m.subLines.forEach((line) => {
          const s = el('text', {
            x: m.cx, y: ty,
            'font-size': '10.6',
            'text-anchor': 'middle',
            fill: 'var(--text-muted)'
          }, g);
          s.textContent = line;
          ty += 13.5;
        });
      }

      if (m.sub) {
        const tip = el('title', {}, g);
        tip.textContent = `${m.label}: ${m.sub}`;
      }
      nodeEls[id] = g;
    }

    // Optional footnote strip inside SVG
    if (spec.notes && spec.notes.length) {
      let ny = cy - rowGap + 26;
      spec.notes.forEach((note) => {
        const t = el('text', { x: padX, y: ny, 'font-size': '11', fill: 'var(--text-subtle)' }, svg);
        t.textContent = '• ' + note;
        ny += 19;
      });
    }

    const usedRoles = [...new Set(nodes.map((n) => n.role || (isState ? 'state' : 'service')))];

    return {
      svg,
      usedRoles,
      highlight(activeNodes, activeEdges) {
        const hasFilter = (activeNodes && activeNodes.length) || (activeEdges && activeEdges.length);
        for (const id in nodeEls) {
          const on = !hasFilter || (activeNodes && activeNodes.includes(id));
          nodeEls[id].classList.toggle('is-active', !!(hasFilter && on));
          nodeEls[id].classList.toggle('is-dim', !!(hasFilter && !on));
        }
        edgeEls.forEach(({ g, edge, idx }) => {
          let on = true;
          if (hasFilter) {
            if (activeEdges && activeEdges.length) on = activeEdges.includes(idx);
            else on = activeNodes.includes(edge.from) && activeNodes.includes(edge.to);
          }
          g.classList.toggle('is-active', !!(hasFilter && on));
          g.classList.toggle('is-dim', !!(hasFilter && !on));
          const ln = g.querySelector('path.edge-line');
          if (ln) ln.setAttribute('marker-end', `url(#${uid}-${hasFilter && on ? 'arrow-act' : 'arrow'})`);
        });
      },
      bindHover() {
        for (const id in nodeEls) {
          nodeEls[id].addEventListener('mouseenter', () => {
            if (nodeEls[id].closest('.diagram-card')?.dataset.stepActive === '1') return;
            const connected = [id];
            edgeEls.forEach(({ edge }) => {
              if (edge.from === id) connected.push(edge.to);
              if (edge.to === id) connected.push(edge.from);
            });
            for (const nid in nodeEls) {
              nodeEls[nid].classList.toggle('is-dim', !connected.includes(nid));
              nodeEls[nid].classList.toggle('is-active', nid === id);
            }
            edgeEls.forEach(({ g, edge }) => {
              const hit = edge.from === id || edge.to === id;
              g.classList.toggle('is-dim', !hit);
              g.classList.toggle('is-active', hit);
            });
          });
          nodeEls[id].addEventListener('mouseleave', () => {
            if (nodeEls[id].closest('.diagram-card')?.dataset.stepActive === '1') return;
            this.highlight(null, null);
          });
        }
      }
    };
  }

  /* =========================================================
     2) SEQUENCE DIAGRAM SVG RENDERER
     ========================================================= */
  function renderSequence(spec, uid) {
    const actors = spec.actors || [];
    const messages = spec.messages || [];
    const actorW = 148;
    const actorGap = Math.max(190, Math.min(250, Math.floor(760 / Math.max(1, actors.length))));
    const padX = 48;
    const topY = 26;
    const headerH = 50;
    const rowH = 54;
    const totalW = Math.max(520, padX * 2 + (actors.length - 1) * actorGap + actorW);
    const totalH = topY + headerH + messages.length * rowH + 54;

    const svg = el('svg', { viewBox: `0 0 ${totalW} ${totalH}`, width: totalW, height: totalH, role: 'img', 'aria-label': spec.title || 'Sequence Diagram' });
    addDefs(svg, uid);

    const ax = {};
    actors.forEach((a, i) => { ax[a.id] = padX + actorW / 2 + i * actorGap; });

    // Lifelines
    actors.forEach((a) => {
      el('line', {
        x1: ax[a.id], y1: topY + headerH, x2: ax[a.id], y2: totalH - 36,
        stroke: 'var(--border-strong)', 'stroke-width': '1.8', 'stroke-dasharray': '5 5'
      }, svg);
    });

    // Actor headers
    const nodeEls = {};
    actors.forEach((a) => {
      const c = roleColors(a.role || 'service');
      const g = el('g', { class: 'd-node', 'data-id': a.id }, svg);
      el('rect', {
        x: ax[a.id] - actorW / 2, y: topY, width: actorW, height: headerH, rx: 10,
        fill: c.bg, stroke: c.bd, 'stroke-width': '1.8', filter: `url(#${uid}-shadow)`, class: 'node-box'
      }, g);
      const t = el('text', {
        x: ax[a.id], y: topY + (a.sub ? 22 : 30),
        'font-size': '12.5', 'font-weight': '700', 'text-anchor': 'middle', fill: c.tx
      }, g);
      t.textContent = a.label;
      if (a.sub) {
        const s = el('text', {
          x: ax[a.id], y: topY + 38, 'font-size': '10.4', 'text-anchor': 'middle', fill: 'var(--text-muted)'
        }, g);
        s.textContent = a.sub;
      }
      nodeEls[a.id] = g;
    });

    // Messages
    const msgEls = [];
    messages.forEach((m, i) => {
      const y = topY + headerH + 34 + i * rowH;
      const g = el('g', { class: `d-edge${m.dashed ? ' is-dashed' : ''}`, 'data-idx': String(i) }, svg);

      // Step badge on left
      if (m.tag) {
        const tg = el('text', { x: 14, y: y + 4, 'font-size': '10.5', 'font-weight': '700', fill: 'var(--accent)' }, g);
        tg.textContent = m.tag;
      }

      if (m.note) {
        const w = totalW - padX * 2;
        const x1 = padX, x2 = totalW - padX;
        el('rect', {
          x: x1 + 14, y: y - 14, width: w - 28, height: 28, rx: 8,
          fill: m.kind === 'warn' ? 'var(--danger-soft)' : 'var(--accent-soft)',
          stroke: m.kind === 'warn' ? 'var(--danger)' : 'var(--accent-border)', 'stroke-width': '1.4'
        }, g);
        const nt = el('text', {
          x: (x1 + x2) / 2, y: y + 4, 'font-size': '11.4', 'font-weight': '600',
          'text-anchor': 'middle', fill: m.kind === 'warn' ? 'var(--danger)' : 'var(--text)'
        }, g);
        nt.textContent = m.label;
      } else if (m.from === m.to) {
        const x = ax[m.from];
        const pathId = `${uid}-s-${i}`;
        const d = `M ${x} ${y - 8} L ${x + 48} ${y - 8} L ${x + 48} ${y + 16} L ${x + 2} ${y + 16}`;
        el('path', { id: pathId, d, class: 'edge-line', 'marker-end': `url(#${uid}-arrow)` }, g);
        el('path', { d, class: 'edge-flow' }, g);
        addPacket(g, pathId, 2.2, i * 0.3, false);
        const tx = el('text', { x: x + 56, y: y + 6, 'font-size': '11.2', 'font-weight': '600', fill: 'var(--text)' }, g);
        tx.textContent = m.label;
      } else {
        const x1 = ax[m.from], x2 = ax[m.to];
        const pathId = `${uid}-s-${i}`;
        const d = `M ${x1} ${y} L ${x2} ${y}`;
        el('path', {
          id: pathId, d, class: 'edge-line',
          'marker-end': `url(#${uid}-arrow)`,
          'marker-start': m.bi ? `url(#${uid}-arrow)` : undefined
        }, g);
        el('path', { d, class: 'edge-flow' }, g);
        addPacket(g, pathId, 1.9 + (i % 3) * 0.25, i * 0.35, !!m.bi);

        const lx = (x1 + x2) / 2;
        const bg = el('text', { x: lx, y: y - 8, 'font-size': '11.2', 'font-weight': '600', 'text-anchor': 'middle', class: 'edge-label-bg' }, g);
        bg.textContent = m.label;
        const tx = el('text', { x: lx, y: y - 8, 'font-size': '11.2', 'font-weight': '600', 'text-anchor': 'middle', fill: 'var(--text)' }, g);
        tx.textContent = m.label;
      }
      msgEls.push({ g, m, idx: i });
    });

    const usedRoles = [...new Set(actors.map((a) => a.role || 'service'))];

    return {
      svg,
      usedRoles,
      highlight(activeNodes, activeEdges) {
        const hasFilter = (activeNodes && activeNodes.length) || (activeEdges && activeEdges.length);
        for (const id in nodeEls) {
          const on = !hasFilter || (activeNodes && activeNodes.includes(id));
          nodeEls[id].classList.toggle('is-active', !!(hasFilter && on));
          nodeEls[id].classList.toggle('is-dim', !!(hasFilter && !on));
        }
        msgEls.forEach(({ g, idx }) => {
          const on = !hasFilter || (activeEdges && activeEdges.includes(idx));
          g.classList.toggle('is-active', !!(hasFilter && on));
          g.classList.toggle('is-dim', !!(hasFilter && !on));
          const ln = g.querySelector('path.edge-line');
          if (ln && ln.getAttribute('marker-end')) {
            ln.setAttribute('marker-end', `url(#${uid}-${hasFilter && on ? 'arrow-act' : 'arrow'})`);
          }
        });
      },
      bindHover() {}
    };
  }

  /* =========================================================
     3) INTERACTIVE DECISION TREE RENDERER
     ========================================================= */
  function renderDecision(spec, container) {
    const wrap = h('div', 'decision-ui');
    const list = h('div', 'decision-list');
    const banner = h('div', 'decision-result-banner');
    banner.style.display = 'none';
    const items = spec.items || [];
    let current = 0;
    const answers = {}; // idx -> 'yes' | 'no'

    function update() {
      list.innerHTML = '';
      let winner = null;

      items.forEach((item, i) => {
        const row = h('div', 'decision-row');
        const ans = answers[i];
        if (ans === 'yes') { row.classList.add('is-yes'); winner = item; }
        else if (ans === 'no') row.classList.add('is-no');
        else if (i === current && !winner) row.classList.add('is-current');

        const q = h('div', 'decision-q');
        const idxEl = h('span', 'decision-q-idx', String(i + 1));
        q.appendChild(idxEl);
        q.appendChild(document.createTextNode(item.q));
        row.appendChild(q);

        const btns = h('div', 'decision-btns');
        const yBtn = h('button', 'dec-btn' + (ans === 'yes' ? ' picked-yes' : ''), 'Yes');
        yBtn.type = 'button';
        yBtn.onclick = () => {
          answers[i] = 'yes';
          for (let j = i + 1; j < items.length; j++) delete answers[j];
          current = i;
          update();
        };
        const nBtn = h('button', 'dec-btn' + (ans === 'no' ? ' picked-no' : ''), 'No');
        nBtn.type = 'button';
        nBtn.onclick = () => {
          answers[i] = 'no';
          current = Math.min(items.length - 1, i + 1);
          update();
        };
        btns.appendChild(yBtn);
        btns.appendChild(nBtn);
        row.appendChild(btns);

        const out = h('span', 'decision-ans', '→ ' + item.answer);
        row.appendChild(out);
        list.appendChild(row);
      });

      const allNo = items.length > 0 && items.every((_, i) => answers[i] === 'no');
      if (winner) {
        banner.style.display = 'flex';
        banner.innerHTML = '';
        const msg = h('span');
        msg.innerHTML = `<strong>Recommended:</strong> ${winner.answer}`;
        const rst = h('button', 'diag-btn', 'Reset');
        rst.type = 'button';
        rst.onclick = () => { Object.keys(answers).forEach(k => delete answers[k]); current = 0; update(); };
        banner.appendChild(msg);
        banner.appendChild(rst);
      } else if (allNo && spec.defaultAnswer) {
        banner.style.display = 'flex';
        banner.innerHTML = '';
        const msg = h('span');
        msg.innerHTML = `<strong>Default recommendation:</strong> ${spec.defaultAnswer}`;
        const rst = h('button', 'diag-btn', 'Reset');
        rst.type = 'button';
        rst.onclick = () => { Object.keys(answers).forEach(k => delete answers[k]); current = 0; update(); };
        banner.appendChild(msg);
        banner.appendChild(rst);
      } else {
        banner.style.display = 'none';
      }
    }

    wrap.appendChild(list);
    wrap.appendChild(banner);
    container.appendChild(wrap);
    update();
  }

  /* =========================================================
     BUILD FULL DIAGRAM CARD
     ========================================================= */
  let modalEl = null;
  function openModal(spec, ascii) {
    if (!modalEl) {
      modalEl = h('div', 'diag-modal');
      modalEl.addEventListener('click', (e) => { if (e.target === modalEl) modalEl.classList.remove('open'); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modalEl.classList.remove('open'); });
      document.body.appendChild(modalEl);
    }
    modalEl.innerHTML = '';
    const inner = h('div', 'diag-modal-inner');
    const card = buildCard(spec, ascii, true);
    inner.appendChild(card);
    modalEl.appendChild(inner);
    modalEl.classList.add('open');
  }

  let uidCounter = 0;
  function buildCard(spec, ascii, inModal) {
    const uid = `d${++uidCounter}`;
    const card = h('div', 'diagram-card');
    const type = spec.type || 'arch';
    card.dataset.type = type;

    // Header
    const head = h('div', 'diagram-head');
    const badge = h('span', 'diagram-badge', TYPE_LABELS[type] || 'Diagram');
    badge.dataset.type = type;
    head.appendChild(badge);
    head.appendChild(h('span', 'diagram-title', spec.title || 'System Diagram'));

    const controls = h('div', 'diagram-controls');
    let timer = null;
    let stepIdx = -1;
    let rendered = null;
    const steps = spec.steps || [];

    if (type !== 'decision') {
      const flowBtn = h('button', 'diag-btn is-active', '⏸ Flow');
      flowBtn.type = 'button';
      flowBtn.title = 'Pause or resume edge animation';
      flowBtn.onclick = () => {
        const paused = card.classList.toggle('is-paused');
        flowBtn.classList.toggle('is-active', !paused);
        flowBtn.textContent = paused ? '▶ Flow' : '⏸ Flow';
      };
      controls.appendChild(flowBtn);
    }

    let stepBar = null, stepCounter = null, stepCaption = null, stepDots = [], prevBtn, nextBtn, playBtn;

    function stopWalk() {
      if (timer) { clearInterval(timer); timer = null; }
      if (playBtn) { playBtn.classList.remove('is-active'); playBtn.textContent = '▶ Walkthrough'; }
    }

    function applyStep(idx) {
      stepIdx = idx;
      if (!rendered) return;
      if (idx < 0 || idx >= steps.length) {
        card.dataset.stepActive = '0';
        rendered.highlight(null, null);
        if (stepCounter) stepCounter.textContent = `Interactive`;
        if (stepCaption) stepCaption.textContent = 'Hover any box to trace its connections, or click Walkthrough to step through.';
        stepDots.forEach((d) => d.classList.remove('is-active'));
        if (prevBtn) prevBtn.disabled = true;
        if (nextBtn) nextBtn.disabled = steps.length === 0;
        return;
      }
      const st = steps[idx];
      card.dataset.stepActive = '1';
      rendered.highlight(st.nodes || [], st.edges || []);
      if (stepCounter) stepCounter.textContent = `Step ${idx + 1}/${steps.length}`;
      if (stepCaption) stepCaption.textContent = st.text || '';
      stepDots.forEach((d, di) => d.classList.toggle('is-active', di === idx));
      if (prevBtn) prevBtn.disabled = idx <= 0;
      if (nextBtn) nextBtn.disabled = idx >= steps.length - 1;
    }

    if (type !== 'decision' && steps.length) {
      prevBtn = h('button', 'diag-btn', '‹ Prev');
      prevBtn.type = 'button';
      prevBtn.onclick = () => { stopWalk(); applyStep(Math.max(0, stepIdx - 1)); };

      playBtn = h('button', 'diag-btn', '▶ Walkthrough');
      playBtn.type = 'button';
      playBtn.onclick = () => {
        if (timer) { stopWalk(); return; }
        playBtn.classList.add('is-active');
        playBtn.textContent = '⏹ Stop';
        applyStep(stepIdx >= steps.length - 1 || stepIdx < 0 ? 0 : stepIdx + 1);
        timer = setInterval(() => {
          if (stepIdx >= steps.length - 1) applyStep(0);
          else applyStep(stepIdx + 1);
        }, 2300);
      };

      nextBtn = h('button', 'diag-btn', 'Next ›');
      nextBtn.type = 'button';
      nextBtn.onclick = () => { stopWalk(); applyStep(stepIdx < 0 ? 0 : Math.min(steps.length - 1, stepIdx + 1)); };

      controls.appendChild(prevBtn);
      controls.appendChild(playBtn);
      controls.appendChild(nextBtn);
    }

    let asciiEl = null;
    if (ascii) {
      const aBtn = h('button', 'diag-btn', 'ASCII');
      aBtn.type = 'button';
      aBtn.title = 'Toggle original text diagram';
      aBtn.onclick = () => {
        const open = asciiEl.classList.toggle('open');
        aBtn.classList.toggle('is-active', open);
      };
      controls.appendChild(aBtn);
    }

    if (!inModal && type !== 'decision') {
      const zBtn = h('button', 'diag-btn', '⤢ Zoom');
      zBtn.type = 'button';
      zBtn.title = 'Open larger view';
      zBtn.onclick = () => openModal(spec, ascii);
      controls.appendChild(zBtn);
    } else if (inModal) {
      const cBtn = h('button', 'diag-btn', '✕ Close');
      cBtn.type = 'button';
      cBtn.onclick = () => modalEl.classList.remove('open');
      controls.appendChild(cBtn);
    }

    head.appendChild(controls);
    card.appendChild(head);

    // Canvas
    if (type === 'decision') {
      renderDecision(spec, card);
    } else {
      const canvas = h('div', 'diagram-canvas');
      rendered = type === 'sequence' ? renderSequence(spec, uid) : renderArchOrState(spec, uid, type === 'state');
      canvas.appendChild(rendered.svg);
      rendered.bindHover();
      card.appendChild(canvas);

      if (steps.length) {
        stepBar = h('div', 'diagram-stepbar');
        stepCounter = h('span', 'step-counter', 'Interactive');
        stepCaption = h('span', 'step-caption', 'Hover any box to trace its connections, or click Walkthrough to step through.');
        const dots = h('div', 'step-dots');
        stepDots = steps.map((_, i) => {
          const d = h('button', 'step-dot');
          d.type = 'button';
          d.title = `Step ${i + 1}`;
          d.onclick = () => { stopWalk(); applyStep(i); };
          dots.appendChild(d);
          return d;
        });
        const rst = h('button', 'diag-btn', 'Reset');
        rst.type = 'button';
        rst.onclick = () => { stopWalk(); applyStep(-1); };
        stepBar.appendChild(stepCounter);
        stepBar.appendChild(stepCaption);
        stepBar.appendChild(dots);
        stepBar.appendChild(rst);
        card.appendChild(stepBar);
        applyStep(-1);
      }

      if (rendered.usedRoles && rendered.usedRoles.length > 1) {
        const leg = h('div', 'diagram-legend');
        rendered.usedRoles.forEach((r) => {
          const c = roleColors(r);
          const item = h('span', 'legend-item');
          const sw = h('span', 'legend-swatch');
          sw.style.background = c.bg;
          sw.style.borderColor = c.bd;
          item.appendChild(sw);
          item.appendChild(document.createTextNode(ROLE_LABELS[r] || r));
          leg.appendChild(item);
        });
        card.appendChild(leg);
      }
    }

    if (ascii) {
      asciiEl = h('pre', 'diagram-ascii', ascii);
      card.appendChild(asciiEl);
    }

    return card;
  }

  function mountAll() {
    const hosts = document.querySelectorAll('.diagram-mount[data-spec]');
    hosts.forEach((host) => {
      try {
        const spec = JSON.parse(host.getAttribute('data-spec'));
        const ascii = host.getAttribute('data-ascii') || '';
        const card = buildCard(spec, ascii, false);
        host.replaceWith(card);
      } catch (err) {
        console.error('Diagram render error:', err);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountAll);
  else mountAll();
})();
