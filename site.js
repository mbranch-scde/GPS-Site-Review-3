/* Small behaviors: district access form, library filter, in-site guide viewer. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);

  // ---- District access form: opens a mailto to that district's user admin(s)
  const form = $("[data-access]");
  if (form) {
    const data = JSON.parse($("#districts").textContent);
    const sel = $("#district"), btn = $("#district-btn"), to = $("#district-to");
    Object.keys(data).sort().forEach(d => sel.add(new Option(d, d)));
    sel.addEventListener("change", () => {
      const admins = data[sel.value] || [];
      if (!admins.length) {
        btn.classList.add("disabled"); btn.setAttribute("aria-disabled", "true");
        btn.setAttribute("href", "#access"); to.textContent = ""; return;
      }
      const addr = admins.map(a => a.email).join(",");
      const q = "subject=" + encodeURIComponent(form.dataset.subject) + "&body=" + encodeURIComponent(form.dataset.body);
      btn.href = "mailto:" + addr + "?" + q;
      btn.classList.remove("disabled"); btn.removeAttribute("aria-disabled");
      to.textContent = "Your email will go to: " + admins.map(a => a.name).join(" and ");
    });
    btn.addEventListener("click", e => { if (btn.classList.contains("disabled")) e.preventDefault(); });
  }

  // ---- Library: cards are written in library.html; topics, tags, counts and filters are built from them.
  const lib = $("#lib");
  if (lib) {
    const q = $("#q"), nav = $("#f-nav"), fmt = $("#f-format"), empty = $("#empty"), countEl = $("#count");
    const cards = [...lib.querySelectorAll(".resource-card")];
    const split = v => v.split("|");
    cards.forEach(c => {   // decorate each card from its data- attributes and link
      const a = c.querySelector("a.stretch"), title = c.querySelector("h3").textContent;
      a.href += "&n=" + encodeURIComponent(title);
      const f = document.createElement("span"); f.className = "resource-format"; f.textContent = c.dataset.format; c.prepend(f);
      const tags = document.createElement("div"); tags.className = "tag-row";
      [...split(c.dataset.topic), ...split(c.dataset.nav)].forEach(t => { const s = document.createElement("span"); s.className = "tag"; s.innerHTML = t; tags.appendChild(s); });
      c.appendChild(tags);
      const o = document.createElement("span"); o.className = "open"; o.textContent = "Open guide →"; c.appendChild(o);
      c.dataset.text = c.textContent.toLowerCase();
    });
    const total = cards.length;
    document.querySelectorAll("#total-count").forEach(e => e.textContent = total);
    const tb = [...document.querySelectorAll(".topic-button")];
    tb.forEach(b => {
      const n = b.dataset.topic ? cards.filter(c => split(c.dataset.topic).includes(b.dataset.topic)).length : total;
      b.querySelector(".count").textContent = n;
    });
    let topic = new URLSearchParams(location.search).get("topic") || "";
    const apply = () => {
      const s = q.value.trim().toLowerCase();
      let n = 0;
      cards.forEach(c => {
        const show = (!topic || split(c.dataset.topic).includes(topic)) && (!nav.value || split(c.dataset.nav).includes(nav.value)) &&
                     (!fmt.value || c.dataset.format === fmt.value) && c.dataset.text.includes(s);
        c.style.display = show ? "" : "none";
        if (show) n++;
      });
      countEl.textContent = lib.dataset.count.replace("{shown}", n).replace("{total}", total);
      empty.style.display = n ? "none" : "block";
      tb.forEach(b => b.setAttribute("aria-pressed", b.dataset.topic === topic));
    };
    tb.forEach(b => b.addEventListener("click", () => { topic = b.dataset.topic; apply(); }));
    [q, nav, fmt].forEach(el => el.addEventListener("input", apply));
    $("#f-reset").addEventListener("click", () => { q.value = ""; nav.value = ""; fmt.value = ""; topic = ""; apply(); });
    apply();
  }

  // ---- Guide viewer: loads any guide under guides/<topic>/ (?f=path); old ?g=slug&t=type links still work.
  const frame = $("#v-frame");
  if (frame) {
    const LEGACY = {"interactive-district": {"guide": "guides/getting-started/guide-intro-to-administrator-and-teacher-navigator.html"}, "interactive-ois": {"guide": "guides/getting-started/guide-administrator-navigator-ois.html"}, "mtss-in-teacher-navigator": {"guide": "guides/getting-started/guide-mtss-select-students-and-staff.html"}, "teacher-nav-overview": {"one-pager": "guides/getting-started/one-pager-teacher-navigator-overview.html"}, "assessment": {"one-pager": "guides/assessments/one-pager-assessment-dashboard.html"}, "assessment-student-detail": {"one-pager": "guides/assessments/one-pager-assessment-student-detail.html"}, "predictions-and-targets": {"one-pager": "guides/predictions-and-targets/one-pager-predictions-and-targets.html"}, "adm": {"one-pager": "guides/enrollment/one-pager-adm.html", "walkthrough": "guides/enrollment/guide-adm-guided-tour.html"}, "course-grades": {"one-pager": "guides/course-grades/one-pager-course-grades.html"}, "growth-dashboard": {"one-pager": "guides/growth/one-pager-growth-dashboard.html"}, "growth-student-progress": {"one-pager": "guides/growth/one-pager-growth-student-progress.html"}, "high-school-cohort-verification": {"one-pager": "guides/verification/one-pager-high-school-cohort-verification.html"}, "growth-roster-verification": {"one-pager": "guides/verification/one-pager-growth-roster-verification.html"}, "metrics-dashboard": {"one-pager": "guides/accountability/one-pager-metrics-dashboard.html"}, "metric-comparison-dashboard": {"one-pager": "guides/accountability/one-pager-metric-comparison-dashboard.html"}, "on-track-and-ccr": {"one-pager": "guides/college-and-career-readiness/one-pager-on-track-and-ccr.html"}, "sections": {"one-pager": "guides/profiles/one-pager-sections-profile.html"}, "teacher-nav-group": {"one-pager": "guides/mtss-and-interventions/one-pager-groups-and-interventions.html"}};
    const params = new URLSearchParams(location.search);
    let src = params.get("f");
    if (!src && params.get("g") && LEGACY[params.get("g")]) {
      const l = LEGACY[params.get("g")]; src = l[params.get("t")] || Object.values(l)[0];
    }
    const ok = src && /^guides\/[a-z0-9-]+\/[a-z0-9._-]+\.html$/.test(src) && !src.includes("..");   // only guide files can load
    if (!ok) {
      frame.style.display = "none"; $(".viewer-bar").style.display = "none"; $("#v-missing").style.display = "block";
    } else {
      const file = src.split("/").pop();
      frame.src = src;
      const title = params.get("n") || file.replace(/\.html$/, "").replace(/-/g, " ");
      $("#v-title").textContent = title;
      $("#v-new").href = src;
      $("#v-pdf").addEventListener("click", () => {
        try { frame.contentWindow.focus(); frame.contentWindow.print(); }
        catch (e) { window.open(src, "_blank", "noopener"); }
      });
      const dl = $("#v-download");
      dl.href = src; dl.setAttribute("download", file);
      dl.addEventListener("click", e => {
        e.preventDefault();
        fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(bl => {
          const url = URL.createObjectURL(new Blob([bl], { type: "application/octet-stream" }));
          const a = document.createElement("a");
          a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        }).catch(() => { window.location.href = src; });
      });
      document.title = title + " | GPS Navigator Hub";
    }
  }
})();
