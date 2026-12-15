/* gate-ui v1 — 關卡頁版面引擎。只放版面程式，不放題目。用法見 README.md */
(function () {
  var KX = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/";
  var RAMP = {
    teal: ["#E1F5EE", "#0F6E56", "#085041", "#9FE1CB"],
    purple: ["#EEEDFE", "#534AB7", "#3C3489", "#CECBF6"],
    coral: ["#FAECE7", "#993C1D", "#712B13", "#F5C4B3"],
    pink: ["#FBEAF0", "#993556", "#72243E", "#F4C0D1"],
    amber: ["#FAEEDA", "#854F0B", "#633806", "#FAC775"],
    blue: ["#E6F1FB", "#185FA5", "#0C447C", "#B5D4F4"],
    green: ["#EAF3DE", "#3B6D11", "#27500A", "#C0DD97"],
    red: ["#FCEBEB", "#A32D2D", "#791F1F", "#F7C1C1"]
  };

  function css() {
    var s = [
      ".gx{font-size:16px;line-height:1.7;padding:.5rem 0}",
      ".gx .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}",
      ".gx .board{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}",
      ".gx .pill{font-size:13px;padding:2px 10px;border-radius:var(--radius);border:0.5px solid var(--border);color:var(--text-secondary)}",
      ".gx .pill.now{border-color:var(--border-accent);color:var(--text-accent);background:var(--bg-accent)}",
      ".gx .pill.done{color:var(--text-success)}",
      ".gx .legend{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}",
      ".gx .legend button{font-size:13px;padding:2px 10px;border:0.5px solid var(--rl);background:var(--rb);color:var(--rf)}",
      ".gx .def{font-size:14px;padding:8px 12px;border-left:3px solid var(--rl);border-radius:0;background:var(--rb);color:var(--rf);margin:4px 0 8px}",
      ".gx .sec{border-top:0.5px solid var(--border);padding:12px 0}",
      ".gx .lab{font-size:13px;color:var(--text-secondary);margin-bottom:4px}",
      ".gx .q{background:var(--surface-2);border:0.5px solid var(--border);border-radius:12px;padding:1rem 1.25rem}",
      ".gx .role{background:var(--rb);color:var(--rf);border-radius:4px;padding:0 4px}",
      ".gx .motto{font-family:var(--font-voice);font-size:17px}",
      ".gx .blank{color:var(--text-muted);font-size:14px}",
      ".gx .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}",
      ".gx .fld{margin:12px 0}",
      ".gx .opt{display:block;font-size:15px;margin:4px 0}",
      ".gx textarea{width:100%;min-height:60px;font:inherit;font-size:15px}",
      ".gx .err{font-size:13px;color:var(--text-danger)}",
      ".gx .note{font-size:13px;color:var(--text-secondary)}",
      ".gx.bw .role{background:none;color:inherit;padding:0}",
      ".gx.bw .q{border-color:var(--border-strong)}"
    ].join("");
    var dk = "", k, r;
    for (k in RAMP) {
      r = RAMP[k];
      s += ".gx .r-" + k + "{--rb:" + r[0] + ";--rf:" + r[2] + ";--rl:" + r[1] + "}";
      dk += ".gx .r-" + k + "{--rb:" + r[2] + ";--rf:" + r[3] + "}";
    }
    s += ":root[data-mode=dark] " + dk.split("}.gx").join("}:root[data-mode=dark] .gx");
    s += "@media (prefers-color-scheme:dark){" + dk.replace(/\.gx/g, ":root:not([data-mode=light]) .gx") + "}";
    return s;
  }

  function addCss(href, text) {
    if (href) {
      if (document.querySelector('link[href="' + href + '"]')) return;
      var l = document.createElement("link");
      l.rel = "stylesheet"; l.href = href; document.head.appendChild(l);
    } else if (!document.getElementById("gx-css")) {
      var st = document.createElement("style");
      st.id = "gx-css"; st.textContent = text; document.head.appendChild(st);
    }
  }

  function loadJs(src) {
    return new Promise(function (ok, no) {
      var s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }

  var katexReady = null;
  function typeset(el) {
    if (!katexReady) {
      addCss(KX + "katex.min.css");
      katexReady = loadJs(KX + "katex.min.js").then(function () {
        return loadJs(KX + "contrib/auto-render.min.js");
      });
    }
    katexReady.then(function () {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    }).catch(function () {});
  }

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // [[角色鍵|文字]] → 角色配色；換行 → <br>
  function fmt(t, d) {
    return esc(t).replace(/\[\[(\w+)\|([\s\S]*?)\]\]/g, function (m, k, x) {
      var r = d.roles && d.roles[k];
      return r ? '<span class="role r-' + r.color + '">' + x + "</span>" : x;
    }).replace(/\n/g, "<br>");
  }

  function h(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function send(text) {
    if (typeof window.sendPrompt === "function") window.sendPrompt(text);
  }

  function board(d) {
    var b = h("div", "board");
    (d.board || []).forEach(function (g) {
      var icon = g.s === "done" ? "ti-check" : g.s === "now" ? "ti-player-play" : "ti-circle";
      b.appendChild(h("span", "pill " + (g.s || ""), '<i class="ti ' + icon + '" aria-hidden="true"></i> ' + esc(g.n)));
    });
    return b;
  }

  function legend(d) {
    var wrap = h("div"), row = h("div", "legend"), box = h("div");
    var open = null;
    Object.keys(d.roles || {}).forEach(function (k) {
      var r = d.roles[k], btn = h("button", "r-" + r.color, esc(r.name));
      btn.type = "button";
      btn.onclick = function () {
        box.innerHTML = "";
        if (open === k) { open = null; return; }
        open = k;
        var df = h("div", "def r-" + r.color, "<b>" + esc(r.name) + "</b>：" + fmt(r.def, d));
        box.appendChild(df); typeset(df);
      };
      row.appendChild(btn);
    });
    wrap.appendChild(row); wrap.appendChild(box);
    return wrap;
  }

  function question(d, small) {
    var q = h("div", "q", (d.src ? '<div class="lab">' + esc(d.src) + "</div>" : "") + fmt(d.q, d));
    if (small) q.style.fontSize = "15px";
    return q;
  }

  // 示範：逐格揭開，已揭開的不消失；走完問 OK
  function demo(root, d) {
    var cells = (d.steps || []).map(function (s, i) {
      return h("div", "sec", '<div class="lab">' + (i + 1) + ". " + esc(s.t) + "</div>" + fmt(s.b, d));
    });
    if (d.ans != null || d.trap) {
      cells.push(h("div", "sec",
        (d.ans != null ? '<div class="lab">答案</div>' + fmt(d.ans, d) : "") +
        (d.trap ? '<div class="lab" style="margin-top:8px">考官陷阱</div>' + fmt(d.trap, d) : "")));
    }
    if (d.motto || d.formula) {
      cells.push(h("div", "sec",
        (d.motto ? '<div class="lab">口訣</div><div class="motto">' + fmt(d.motto, d) + "</div>" : "") +
        (d.formula ? '<div style="margin-top:8px">' + fmt(d.formula, d) + "</div>" : "")));
    }
    var shown = 0, ctl = h("div", "row");
    var next = h("button", null, "下一步");
    next.type = "button";
    cells.forEach(function (c) { c.hidden = true; root.appendChild(c); });
    root.appendChild(ctl);
    ctl.appendChild(next);
    function end() {
      ctl.innerHTML = "";
      var ok = h("button", null, "這段 OK ↗"), ask = h("input"), go = h("button", null, "我有問題 ↗");
      ok.type = go.type = "button";
      ask.placeholder = "卡在第幾步、哪裡怪";
      ask.style.flex = "1";
      ok.onclick = function () { send(d.okMsg || "示範 OK，出換你做"); };
      go.onclick = function () {
        if (!ask.value.trim()) { ask.focus(); return; }
        send("示範有問題：" + ask.value.trim());
      };
      ctl.appendChild(ok); ctl.appendChild(ask); ctl.appendChild(go);
    }
    next.onclick = function () {
      if (shown < cells.length) cells[shown++].hidden = false;
      if (shown >= cells.length) end();
    };
    if (!cells.length) end();
  }

  // 換你做：給定步驟照列，挖空格標示；作答進面板
  function tryIt(root, d) {
    (d.steps || []).forEach(function (s, i) {
      var body = s.blank ? '<span class="blank">▢ 挖空：在下面的作答面板作答（第 ' + esc(s.blank) + " 格）</span>" : fmt(s.b, d);
      root.appendChild(h("div", "sec", '<div class="lab">' + (i + 1) + ". " + esc(s.t) + "</div>" + body));
    });
    panel(root, d);
  }

  function field(f, i, d) {
    var w = h("div", "fld"), n = i + 1, get, el;
    w.appendChild(h("div", "lab", "第 " + n + " 格"));
    w.appendChild(h("div", null, fmt(f.p, d)));
    if (f.type === "num") {
      el = h("input"); el.inputMode = "decimal"; el.placeholder = "數值或式子，例如 3/4";
      w.appendChild(el);
      get = function () { return el.value.trim(); };
    } else if (f.type === "choice" || f.type === "step") {
      var name = "gx" + Math.random().toString(36).slice(2);
      (f.o || []).forEach(function (o) {
        var lb = h("label", "opt"), rd = h("input");
        rd.type = "radio"; rd.name = name; rd.value = o;
        lb.appendChild(rd); lb.appendChild(h("span", null, " " + fmt(o, d)));
        w.appendChild(lb);
      });
      var why = null;
      if (f.type === "step") {
        why = h("input"); why.placeholder = "一句白話理由"; why.style.width = "100%"; why.style.marginTop = "6px";
        w.appendChild(why);
      }
      get = function () {
        var c = w.querySelector("input[type=radio]:checked");
        if (!c) return "";
        if (why && !why.value.trim()) return "";
        return c.value + (why ? "｜理由：" + why.value.trim() : "");
      };
    } else {
      el = h("textarea"); w.appendChild(el);
      get = function () { return el.value.trim(); };
    }
    var er = h("div", "err"); w.appendChild(er);
    w.addEventListener("input", function () { er.textContent = ""; });
    w.addEventListener("change", function () { er.textContent = ""; });
    return { w: w, n: n, p: f.p, get: get, er: er, free: false };
  }

  // 作答面板：數值框、≥4 選項、關鍵一步＋理由、文字；最後固定自由文字框；交卷後隨機抽一格問為什麼
  function panel(root, d) {
    var box = h("div", "sec");
    box.appendChild(h("div", "lab", "作答面板"));
    box.appendChild(question(d, true));
    var fs = (d.panel || []).map(function (f, i) { return field(f, i, d); });
    fs.forEach(function (f) { box.appendChild(f.w); });
    var free = h("textarea"); free.placeholder = "想法、卡點、吐槽（選填）";
    var fw = h("div", "fld"); fw.appendChild(h("div", "lab", "自由欄（選填）")); fw.appendChild(free);
    box.appendChild(fw);
    var ctl = h("div", "row"), sub = h("button", null, "交卷");
    sub.type = "button"; ctl.appendChild(sub); box.appendChild(ctl);
    var stage = 0, pick = null, whyIn = null, whyEr = null;
    sub.onclick = function () {
      if (stage === 0) {
        var bad = false;
        fs.forEach(function (f) { if (!f.get()) { f.er.textContent = "這格還沒填"; bad = true; } });
        if (bad) return;
        stage = 1;
        pick = fs.length ? fs[Math.floor(Math.random() * fs.length)] : null;
        if (!pick) return finish();
        var q = h("div", "fld");
        q.appendChild(h("div", "lab", "抽查：用一句話講第 " + pick.n + " 格為什麼"));
        whyIn = h("input"); whyIn.style.width = "100%"; q.appendChild(whyIn);
        whyEr = h("div", "err"); q.appendChild(whyEr);
        whyIn.oninput = function () { whyEr.textContent = ""; };
        box.insertBefore(q, ctl);
        sub.textContent = "送出";
        whyIn.focus();
      } else if (stage === 1) {
        if (!whyIn.value.trim()) { whyEr.textContent = "先講一句"; return; }
        finish();
      }
    };
    function finish() {
      stage = 2;
      var lines = ["【交卷】" + (d.id || "")];
      fs.forEach(function (f) { lines.push(f.n + ". " + f.get()); });
      if (pick) lines.push("抽查第 " + pick.n + " 格：" + whyIn.value.trim());
      if (free.value.trim()) lines.push("自由欄：" + free.value.trim());
      send(lines.join("\n"));
      sub.textContent = "已送出"; sub.onclick = null;
    }
    root.appendChild(box);
  }

  function boss(root, d) {
    root.appendChild(h("div", "note", "紙上作答，寫完拍照上傳。"));
  }

  function render(target, d) {
    var el = typeof target === "string" ? document.getElementById(target) : target;
    addCss(null, css());
    var root = h("div", "gx" + (d.mode === "boss" ? " bw" : ""));
    root.appendChild(h("h2", "sr", esc(d.sr || "關卡頁")));
    if (d.board) root.appendChild(board(d));
    if (d.roles && d.mode !== "boss") root.appendChild(legend(d));
    if (d.mode !== "panel") root.appendChild(question(d));
    if (d.mode === "demo") demo(root, d);
    else if (d.mode === "try") tryIt(root, d);
    else if (d.mode === "panel") panel(root, d);
    else boss(root, d);
    el.innerHTML = "";
    el.appendChild(root);
    typeset(root);
  }

  window.Gate = { render: render, version: "1" };
})();
