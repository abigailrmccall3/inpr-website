// Loads the map, partners and statuses from Airtable (through /api/data).
// If anything fails, the page keeps the built-in lists, so it never breaks.
(function () {
  var CC = { "Poland": "PL", "Türkiye": "TR", "China": "CN", "Brazil": "BR", "Mexico": "MX", "India": "IN", "Peru": "PE" };
  var COL = { Current: "#1f4bff", Historic: "#6b5e4e", Testing: "#c45c16" };
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function coords(c) {
    var m = String(c || "").match(/(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)/);
    return m ? [+m[1], +m[2]] : null;
  }

  // Card shown when a marker is clicked (now with status and photo from Airtable)
  window.open = function (e) {
    var g = G[e[0]], ph = e[6] == null ? null : g.p[e[6]], st = e[7] || "Current";
    var noNum = /^(not confirmed|)$/i.test(e[3] || "");
    info.innerHTML = '<div class="det"><div class="ph">' +
      (ph ? '<img src="' + esc(ph[0]) + '" alt="' + esc(e[1] + ", " + ph[1]) + '"><div class="cap">Photo: ' + esc(ph[1]) + "</div>"
          : '<div class="nophoto">Photo coming soon</div>') +
      '</div><div class="tx"><small class="chip">' + esc(st) + "</small>" +
      (noNum ? "" : ' <small class="chip">' + esc(e[3]) + "</small>") +
      "<h3>" + esc(e[1]) + '</h3><small style="color:var(--muted);font-weight:600;letter-spacing:.06em;text-transform:uppercase">' +
      esc(e[2]) + " · " + esc(g.c) + "</small><p>" + esc(g.s) + "</p></div></div>";
    info.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  function render() {
    mks.innerHTML = "";
    E.forEach(function (e) {
      var q = pj(e[4], e[5]), c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", q[0].toFixed(1)); c.setAttribute("cy", q[1].toFixed(1));
      c.setAttribute("r", 5 * vb[2] / 1000); c.setAttribute("class", "mk");
      c.setAttribute("fill", COL[e[7]] || COL.Current);
      c.setAttribute("tabindex", 0); c.setAttribute("role", "button");
      c.setAttribute("aria-label", e[1] + ", " + e[2] + ", " + G[e[0]].c);
      c.onclick = function (ev) { ev.stopPropagation(); window.open(e); };
      c.onkeydown = function (ev) { if (ev.key === "Enter") window.open(e); };
      mks.appendChild(c);
    });
    document.querySelectorAll(".h").forEach(function (p) {
      var k = p.getAttribute("data-c");
      p.onclick = function () {
        var e = E.filter(function (x) { return CC[G[x[0]].c] === k; })[0];
        if (e) window.open(e);
      };
    });
  }

  function partners(rows) {
    var P = {};
    rows.forEach(function (r) {
      if (!r.partner) return;
      var d = String(r.partnerDetails || "");
      var name = String(r.partnerName || d.split(/\s(?:is|s)\s(?:a|an|the)\s/)[0]).trim();
      if (!name) return;
      var p = P[name] || (P[name] = { c: r.country, l: r.level, pl: [] });
      var pl = String(r.place || "").replace(/\s*Metropolitan\s+Mun\.?/i, "").replace(/\s*Mun\.?$/i, "").trim();
      if (pl && !/^national/i.test(pl) && p.pl.indexOf(pl) < 0) p.pl.push(pl);
    });
    var arr = Object.keys(P).map(function (n) {
      return [n, P[n].c || "", P[n].l ? "Government level: " + P[n].l : "", P[n].pl.length ? P[n].pl : null];
    });
    if (arr.length) people("partners", arr, "Partner profiles are loading soon.");
  }

  fetch("/api/data")
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (d) {
      var g2 = {}, e2 = [];
      d.rows.forEach(function (r, i) {
        var c = coords(r.coords);
        if (!c) return; // a row appears on the map only when it has coordinates
        var k = "r" + i, file = r.photo ? String(r.photo).trim() : "";
        g2[k] = { c: r.country || "", s: r.summary || "", p: file ? [["images/" + file, r.place || r.country || ""]] : [] };
        e2.push([k, r.name || "", r.place || "", r.number || "", c[0], c[1], file ? 0 : undefined, r.status || "Current"]);
      });
      if (e2.length) { G = g2; E = e2; render(); }
      partners(d.rows);
      if (d.members && d.members.length) {
        people("members", d.members.map(function (m) { return [m.name, m.area || "", m.category || ""]; }), "Coming soon.");
      }
    })
    .catch(function () { /* keep the built-in lists */ });
})();
