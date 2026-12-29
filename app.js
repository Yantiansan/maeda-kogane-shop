(function () {
  "use strict";

  const data = window.SALES_DATA;
  const announcements = window.SHOP_ANNOUNCEMENTS || [];
  const catalogMeta = window.PRODUCT_CATALOG || {};
  const salesBranches = window.SALES_BRANCHES || {};
  const koganeBranches = window.KOGANE_BRANCHES || {};
  const museumInfo = window.MUSEUM_INFO || { coords: "(-3781, 3631)" };
  const museumCollection = window.MUSEUM_COLLECTION || { floor1: [], floor2: [] };
  const museumSpecialExhibition = window.MUSEUM_SPECIAL_EXHIBITION || null;
  const deliveryHubs = window.DELIVERY_HUBS || [];

  if (!data) {
    document.body.innerHTML =
      '<div style="padding:40px;font-family:serif;">找不到 <code>sales_data.js</code>，請先更新銷售資料。</div>';
    return;
  }

  // 兩大商業部門配色：前田事務處 銷售部 = 森林綠，Kogane、黃金之詩 = 暖金黃
  const STORE_STYLE = {
    前田事務處: { fill: "#26634D", cls: "green", displayName: "前田事務處 銷售部", pageId: "sales" },
    黃金之詩: { fill: "#D99B26", cls: "gold", displayName: "Kogane、黃金之詩", pageId: "kogane" },
  };
  const DEFAULT_STORE = { fill: "#26634D", cls: "green", displayName: "前田事務處", pageId: "sales" };

  const VALID_PAGES = new Set(["home", "station", "sales", "kogane", "museum"]);

  function normalizePageId(raw) {
    if (raw === "delivery") return "station";
    return VALID_PAGES.has(raw) ? raw : "home";
  }

  function getStoreStyle(storeName) {
    return STORE_STYLE[storeName] || DEFAULT_STORE;
  }

  function fmtVD(val) {
    return Number(val || 0).toLocaleString("zh-TW", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  let activeFilter = "ALL";
  let sortMode = "rev_desc";

  // =========================================================
  // Multi-page Router (#home / #station / #sales / #kogane / #museum)
  // =========================================================
  function navigateToPage(pageId, { updateHash = true, focusProduct = null } = {}) {
    const target = normalizePageId(pageId);
    document.body.dataset.activePage = target;

    document.querySelectorAll(".page-view").forEach((el) => {
      const isMatch = el.id === `page-${target}`;
      el.hidden = !isMatch;
      el.classList.toggle("active", isMatch);
    });

    // 左上角「回到首頁」按鈕僅在子頁顯示
    const homeBtn = document.getElementById("navHomeBtn");
    if (homeBtn) {
      homeBtn.hidden = target === "home";
    }

    // 右上角四部門圓章標示目前所在分頁
    document.querySelectorAll(".nav-stamp").forEach((el) => {
      el.classList.toggle("is-current", el.dataset.pageLink === target);
    });

    if (updateHash) {
      const desiredHash = `#${target}`;
      if (window.location.hash !== desiredHash) {
        history.pushState(null, "", desiredHash);
      }
    }

    if (target === "museum") {
      showMuseumOverview({ scrollTop: false });
    }

    if (focusProduct) {
      requestAnimationFrame(() => {
        const card = document.querySelector(`.product-card[data-product="${CSS.escape(focusProduct)}"]`);
        if (card) {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
          card.classList.remove("flash-focus");
          void card.offsetWidth;
          card.classList.add("flash-focus");
          setTimeout(() => card.classList.remove("flash-focus"), 1500);
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  function syncFromHash() {
    const raw = (window.location.hash || "#home").replace(/^#/, "");
    const page = normalizePageId(raw);
    navigateToPage(page, { updateHash: false });
  }

  // Tooltip
  const tooltipEl = document.getElementById("chartTooltip");
  function showTooltip(evt, title, detail, sub) {
    tooltipEl.innerHTML = `<strong>${escapeHtml(title)}</strong><div>${escapeHtml(detail)}</div>${
      sub ? `<div class="tt-sub">${escapeHtml(sub)}</div>` : ""
    }`;
    tooltipEl.hidden = false;
    moveTooltip(evt);
  }

  function moveTooltip(evt) {
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY - rect.height - 10;
    if (x + rect.width > window.innerWidth - 10) x = evt.clientX - rect.width - pad;
    if (y < 10) y = evt.clientY + pad;
    tooltipEl.style.left = `${x}px`;
    tooltipEl.style.top = `${y}px`;
  }

  function hideTooltip() {
    tooltipEl.hidden = true;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function describePieSlice(cx, cy, r, startAngle, endAngle) {
    const sweep = endAngle - startAngle;
    if (sweep >= 359.99) {
      return [`M ${cx} ${cy - r}`, `A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r}`, "Z"].join(" ");
    }
    const start = polarToCartesian(cx, cy, r, startAngle);
    const end = polarToCartesian(cx, cy, r, endAngle);
    const largeArc = sweep > 180 ? 1 : 0;
    return [
      `M ${cx} ${cy}`,
      `L ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
      `A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
      "Z",
    ].join(" ");
  }

  function niceMax(val) {
    if (val <= 5) return 5;
    if (val <= 10) return 10;
    const mag = Math.pow(10, Math.floor(Math.log10(val)));
    const norm = val / mag;
    let step = 1;
    if (norm <= 1.2) step = 1.2;
    else if (norm <= 1.5) step = 1.5;
    else if (norm <= 2) step = 2;
    else if (norm <= 2.5) step = 2.5;
    else if (norm <= 5) step = 5;
    else if (norm <= 8) step = 8;
    else step = 10;
    return Math.ceil(step * mag);
  }

  function renderHeaderMeta() {
    const start = data.dateRange?.start || "—";
    const end = data.dateRange?.end || "—";
    document.getElementById("dateRangeBadge").textContent = `財報區間：${start} ～ ${end}`;
    document.getElementById("updatedAtBadge").textContent = `更新：${data.updatedAt || "—"}`;
    document.getElementById("kpiTotalRev").textContent = `${fmtVD(data.totalRevenue)} VD`;

    const salesStore = data.stores.find((s) => s.name === "前田事務處") || { productCount: 4, revenue: 0 };
    const koganeStore = data.stores.find((s) => s.name === "黃金之詩") || { productCount: 5, revenue: 0 };

    document.getElementById("salesCountBadge").textContent = `${salesStore.productCount} 項`;
    document.getElementById("koganeCountBadge").textContent = `${koganeStore.productCount} 項`;
    const heroSalesEl = document.getElementById("heroSalesMeta");
    if (heroSalesEl) heroSalesEl.textContent = `Prime Maeda Sakamoto・格魯卡聖誕村（${salesStore.productCount} 項商品）`;
    const heroKoganeEl = document.getElementById("heroKoganeMeta");
    if (heroKoganeEl) heroKoganeEl.textContent = `黃金町本舖・小舖・臨時舖（${koganeStore.productCount} 項商品）`;
  }

  function renderAnnouncementTicker() {
    const track = document.getElementById("announcementTicker");
    if (!announcements.length) {
      track.innerHTML = '<span class="ticker-item">目前沒有最新公告</span>';
      return;
    }
    const singleLoop = announcements
      .map(
        (item) => `
          <span class="ticker-item">
            <span class="ticker-tag">${escapeHtml(item.tag || "公告")}</span>
            <span class="ticker-date">${escapeHtml(item.date || "")}</span>
            <span>${escapeHtml(item.text || "")}</span>
            <span class="ticker-sep" aria-hidden="true">◆</span>
          </span>
        `
      )
      .join("");
    track.innerHTML = singleLoop + singleLoop;
  }

  function renderDepartmentCatalog(containerId, storeKey, branchDict) {
    const grid = document.getElementById(containerId);
    const items = data.products
      .filter((p) => p.store === storeKey)
      .sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name, "zh-Hant"));

    grid.innerHTML = items
      .map((p) => {
        const meta = catalogMeta[p.name] || {};
        const img = meta.image || { src: "", caption: p.name };
        const unitPrice =
          typeof meta.unitPrice === "number" ? meta.unitPrice : p.qty ? p.revenue / p.qty : 0;
        const branchIds = meta.branches || [];
        const special = meta.specialPrice || null;

        const branchChipsHtml = branchIds
          .map((bid) => {
            const b = branchDict[bid];
            const bName = b ? b.name : bid;
            const isPromo = special && special.branch === bid;
            return `<span class="branch-chip ${isPromo ? "branch-promo" : ""}">${escapeHtml(bName)}${
              isPromo ? `（特價 ${fmtVD(special.price)} VD）` : ""
            }</span>`;
          })
          .join("");

        return `
          <article class="product-card" data-product="${escapeHtml(p.name)}">
            <div class="product-media" data-open-lightbox="true">
              <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.caption)}" loading="lazy" />
              ${
                meta.spec
                  ? `<div class="media-badges"><span class="card-spec-chip">${escapeHtml(meta.spec)}</span></div>`
                  : ""
              }
            </div>
            <div class="product-body">
              <h4 class="product-card-title">${escapeHtml(p.name)}</h4>
              <p class="product-desc">${escapeHtml(meta.desc || "門市精選販售商品。")}</p>
              <div class="product-branches">
                <span class="product-branches-label">販售地點</span>
                <div class="branch-chips">${branchChipsHtml}</div>
              </div>
              <div class="product-footer">
                <div class="product-price-row">
                  <span class="product-rev-label">單個售價</span>
                  <span class="product-rev-val">${fmtVD(unitPrice)} VD<small>/ 個</small></span>
                </div>
                ${
                  special
                    ? `<div class="product-special-note">★ ${escapeHtml(special.label)}</div>`
                    : ""
                }
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll(".product-card").forEach((card) => {
      const name = card.dataset.product;
      const meta = catalogMeta[name] || {};
      const img = meta.image;
      const mediaEl = card.querySelector("[data-open-lightbox]");
      if (mediaEl && img && img.src) {
        mediaEl.addEventListener("click", () => openLightbox(name, img.src, img.caption));
      }
    });
  }

  function renderDepartmentBranches(containerId, storeKey, branchDict, orderedIds, cardClass) {
    const grid = document.getElementById(containerId);
    const items = data.products.filter((p) => p.store === storeKey);

    const byBranch = {};
    orderedIds.forEach((id) => {
      byBranch[id] = [];
    });

    items.forEach((p) => {
      const meta = catalogMeta[p.name] || {};
      const special = meta.specialPrice || null;
      (meta.branches || []).forEach((bid) => {
        if (!byBranch[bid]) byBranch[bid] = [];
        byBranch[bid].push({
          name: p.name,
          isPromo: Boolean(special && special.branch === bid),
          promoText: special && special.branch === bid ? `特價 ${fmtVD(special.price)} VD` : "",
        });
      });
    });

    grid.innerHTML = orderedIds
      .filter((bid) => branchDict[bid])
      .map((bid) => {
        const b = branchDict[bid];
        const prods = byBranch[bid] || [];
        return `
          <article class="branch-info-card ${cardClass}">
            <div class="branch-info-top">
              <h4 class="branch-info-name">${escapeHtml(b.name)}</h4>
              <span class="branch-coords-pill">XZ ${escapeHtml(b.coords)}</span>
            </div>
            <p class="branch-access-text">${escapeHtml(b.access)}</p>
            ${
              b.tpCommand
                ? `<button type="button" class="copy-tp-btn" data-copy-cmd="${escapeHtml(b.tpCommand)}">複製指令：${escapeHtml(b.tpCommand)}</button>`
                : ""
            }
            <div class="branch-products-wrap">
              <span class="branch-products-label">門市供應商品（${prods.length} 項）</span>
              <div class="branch-product-tags">
                ${prods
                  .map(
                    (it) =>
                      `<span class="branch-prod-tag ${it.isPromo ? "promo" : ""}">${escapeHtml(it.name)}${
                        it.promoText ? `・${escapeHtml(it.promoText)}` : ""
                      }</span>`
                  )
                  .join("")}
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll(".copy-tp-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cmd = btn.dataset.copyCmd;
        const orig = btn.textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cmd).then(() => {
            btn.textContent = `已複製：${cmd}`;
            setTimeout(() => {
              btn.textContent = orig;
            }, 1600);
          });
        }
      });
    });
  }

  // Home Finance Report: Department Pie Chart
  function renderStoreChart() {
    const container = document.getElementById("storeChart");
    const breakdown = document.getElementById("storeBreakdown");
    container.innerHTML = "";

    const stores = data.stores;
    const size = 320;
    const radius = 132;
    const cx = size / 2;
    const cy = size / 2;

    const svg = createSvgEl("svg", {
      viewBox: `0 0 ${size} ${size}`,
      class: "chart-svg pie-svg",
      role: "img",
      "aria-label": "兩大部門銷售額圓餅圖",
    });

    const total = stores.reduce((acc, s) => acc + s.revenue, 0) || 1;
    let currentAngle = 0;

    function highlightCard(key) {
      breakdown.querySelectorAll(".store-row-card").forEach((card) => {
        card.classList.toggle("highlighted", key !== null && card.dataset.key === key);
      });
    }

    stores.forEach((s) => {
      const st = getStoreStyle(s.name);
      const pct = (s.revenue / total) * 100;
      const angle = (s.revenue / total) * 360;
      const startAngle = currentAngle;
      const endAngle = currentAngle + angle;
      const midAngle = startAngle + angle / 2;
      currentAngle = endAngle;

      const g = createSvgEl("g", { class: "pie-slice", "data-key": s.name });
      g.appendChild(
        createSvgEl("path", {
          d: describePieSlice(cx, cy, radius, startAngle, endAngle),
          fill: st.fill,
          stroke: "#FFFFFF",
          "stroke-width": 3.5,
        })
      );

      if (pct >= 6) {
        const lp = polarToCartesian(cx, cy, radius * 0.58, midAngle);
        const shortLabel = s.name === "前田事務處" ? "銷售部" : "黃金之詩";
        const nameTxt = createSvgEl("text", {
          x: lp.x.toFixed(2),
          y: (lp.y - 6).toFixed(2),
          "text-anchor": "middle",
          fill: "#FFFFFF",
          "font-size": 14,
          "font-weight": 700,
          "pointer-events": "none",
        });
        nameTxt.textContent = shortLabel;
        g.appendChild(nameTxt);

        const pctTxt = createSvgEl("text", {
          x: lp.x.toFixed(2),
          y: (lp.y + 15).toFixed(2),
          "text-anchor": "middle",
          fill: "#FFFFFF",
          "font-size": 17,
          "font-weight": 700,
          "pointer-events": "none",
        });
        pctTxt.textContent = `${pct.toFixed(1)}%`;
        g.appendChild(pctTxt);
      }

      const offsetRad = ((midAngle - 90) * Math.PI) / 180;
      const dx = Math.cos(offsetRad) * 8;
      const dy = Math.sin(offsetRad) * 8;

      g._activateVisual = () => {
        if (stores.length > 1) {
          g.setAttribute("transform", `translate(${dx.toFixed(2)}, ${dy.toFixed(2)})`);
        }
      };
      g._deactivateVisual = () => g.removeAttribute("transform");

      g.addEventListener("mouseenter", (e) => {
        g._activateVisual();
        highlightCard(s.name);
        showTooltip(
          e,
          st.displayName,
          `累計銷售額：${fmtVD(s.revenue)} VD`,
          `營收佔比 ${s.share.toFixed(1)}%（點擊進入部門頁面）`
        );
      });
      g.addEventListener("mousemove", moveTooltip);
      g.addEventListener("mouseleave", () => {
        g._deactivateVisual();
        highlightCard(null);
        hideTooltip();
      });
      g.addEventListener("click", () => {
        hideTooltip();
        navigateToPage(st.pageId);
      });

      svg.appendChild(g);
    });

    container.appendChild(svg);

    breakdown.innerHTML = stores
      .map((s) => {
        const st = getStoreStyle(s.name);
        return `
          <div class="store-row-card" data-key="${escapeHtml(s.name)}" data-target="${st.pageId}">
            <div class="store-row-top">
              <span class="store-pill ${st.cls}">${escapeHtml(st.displayName)}</span>
              <span class="store-row-val">${fmtVD(s.revenue)}<small>VD</small></span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${st.cls}" style="width:${s.share}%"></div>
            </div>
            <div class="store-row-sub">
              <span>營收佔比 ${s.share.toFixed(1)}%</span>
              <span>共 ${s.productCount} 項商品 → 進入部門頁</span>
            </div>
          </div>
        `;
      })
      .join("");

    breakdown.querySelectorAll(".store-row-card").forEach((card) => {
      const key = card.dataset.key;
      const pageId = card.dataset.target;
      const sliceEl = svg.querySelector(`.pie-slice[data-key="${CSS.escape(key)}"]`);
      card.addEventListener("mouseenter", () => {
        card.classList.add("highlighted");
        if (sliceEl && sliceEl._activateVisual) sliceEl._activateVisual();
      });
      card.addEventListener("mouseleave", () => {
        card.classList.remove("highlighted");
        if (sliceEl && sliceEl._deactivateVisual) sliceEl._deactivateVisual();
      });
      card.addEventListener("click", () => navigateToPage(pageId));
    });
  }

  // Home Finance Report: Product Bar Chart
  function renderProductBarChart() {
    const container = document.getElementById("productChart");
    const legendEl = document.getElementById("barLegend");
    container.innerHTML = "";

    if (activeFilter === "ALL") {
      legendEl.innerHTML =
        '<span class="legend-item"><span class="dot dot-green"></span>前田事務處 銷售部</span>' +
        '<span class="legend-item"><span class="dot dot-gold"></span>Kogane、黃金之詩</span>';
    } else {
      const st = getStoreStyle(activeFilter);
      legendEl.innerHTML = `<span class="legend-item"><span class="dot dot-${st.cls}"></span>${escapeHtml(st.displayName)}</span>`;
    }

    let items = data.products.slice();
    if (activeFilter !== "ALL") {
      items = items.filter((p) => p.store === activeFilter);
    }
    if (sortMode === "rev_desc") {
      items.sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name, "zh-Hant"));
    } else {
      const rank = { 前田事務處: 0, 黃金之詩: 1 };
      items.sort((a, b) => (rank[a.store] ?? 9) - (rank[b.store] ?? 9) || b.revenue - a.revenue);
    }

    const scopeTotal = items.reduce((acc, p) => acc + p.revenue, 0) || 1;
    const maxVal = niceMax(Math.max(...items.map((p) => p.revenue), 10));

    const width = 960;
    const rowH = 46;
    const pad = { top: 14, right: 170, bottom: 38, left: 220 };
    const plotW = width - pad.left - pad.right;
    const plotH = items.length * rowH;
    const height = pad.top + plotH + pad.bottom;

    const svg = createSvgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      class: "chart-svg",
      role: "img",
      "aria-label": "各商品銷售額橫向長條圖",
    });

    // 先繪製所有背景列，再繪製軸線與格線，確保 0 VD 基準線全程單一均勻色不被半透明列切斷
    items.forEach((_, idx) => {
      svg.appendChild(
        createSvgEl("rect", {
          x: 0,
          y: pad.top + idx * rowH + 2,
          width: width,
          height: rowH - 4,
          rx: 4,
          fill: "rgba(232, 244, 238, 0.55)",
        })
      );
    });

    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const val = Math.round((maxVal / ticks) * i);
      const x = pad.left + (val / maxVal) * plotW;

      svg.appendChild(
        createSvgEl("line", {
          x1: x,
          y1: pad.top,
          x2: x,
          y2: pad.top + plotH,
          stroke: i === 0 ? "#8dbba5" : "#dce8e1",
          "stroke-width": i === 0 ? 1.8 : 1,
          "stroke-dasharray": i === 0 ? "none" : "4 4",
        })
      );

      const lbl = createSvgEl("text", {
        x,
        y: pad.top + plotH + 24,
        "text-anchor": "middle",
        fill: "#4a6b5c",
        "font-size": 12.5,
        "font-weight": 500,
      });
      lbl.textContent = `${val} VD`;
      svg.appendChild(lbl);
    }

    const barH = 24;
    items.forEach((p, idx) => {
      const st = getStoreStyle(p.store);
      const yCenter = pad.top + idx * rowH + rowH / 2;
      const yBar = yCenter - barH / 2;
      const barW = Math.max(8, (p.revenue / maxVal) * plotW);
      const scopeShare = ((p.revenue / scopeTotal) * 100).toFixed(1);

      svg.appendChild(createSvgEl("circle", { cx: 14, cy: yCenter, r: 5, fill: st.fill }));

      const goProduct = () => {
        hideTooltip();
        navigateToPage(st.pageId, { focusProduct: p.name });
      };

      const nameLbl = createSvgEl("text", {
        x: 28,
        y: yCenter + 5,
        fill: "#183D30",
        "font-size": 14,
        "font-weight": 700,
        style: "cursor:pointer;",
      });
      nameLbl.textContent = p.name;
      nameLbl.addEventListener("click", goProduct);
      svg.appendChild(nameLbl);

      const rect = createSvgEl("rect", {
        x: pad.left,
        y: yBar,
        width: barW,
        height: barH,
        rx: 12,
        ry: 12,
        fill: st.fill,
        class: "bar-rect",
      });

      const subText =
        activeFilter === "ALL"
          ? `${st.displayName}・佔總銷售額 ${p.share.toFixed(1)}%（點擊前往該商品）`
          : `${st.displayName}・佔部門銷售額 ${scopeShare}%（點擊前往該商品）`;

      rect.addEventListener("mouseenter", (e) =>
        showTooltip(e, p.name, `累計銷售額：${fmtVD(p.revenue)} VD`, subText)
      );
      rect.addEventListener("mousemove", moveTooltip);
      rect.addEventListener("mouseleave", hideTooltip);
      rect.addEventListener("click", goProduct);
      svg.appendChild(rect);

      const valLbl = createSvgEl("text", {
        x: pad.left + barW + 12,
        y: yCenter + 5,
        fill: "#183D30",
        "font-size": 13.5,
        "font-weight": 700,
      });
      valLbl.textContent = `${fmtVD(p.revenue)} VD（${activeFilter === "ALL" ? p.share.toFixed(1) : scopeShare}%）`;
      svg.appendChild(valLbl);
    });

    container.appendChild(svg);
  }

  // Lightbox
  const lbEl = document.getElementById("imageLightbox");
  const lbImgEl = document.getElementById("lightboxImg");
  const lbTitleEl = document.getElementById("lightboxTitle");
  const lbCapEl = document.getElementById("lightboxCaption");

  function openLightbox(title, src, caption, { lightStage = false } = {}) {
    lbImgEl.src = src;
    lbImgEl.alt = caption || title;
    lbTitleEl.textContent = title;
    lbCapEl.textContent = caption || "";
    lbEl.classList.toggle("lightbox-light-stage", Boolean(lightStage));
    lbEl.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lbEl.hidden = true;
    lbEl.classList.remove("lightbox-light-stage");
    document.body.style.overflow = "";
  }

  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  lbEl.querySelector("[data-close]").addEventListener("click", closeLightbox);
  document.addEventListener("keydown", (e) => {
    if (!lbEl.hidden && e.key === "Escape") closeLightbox();
  });

  const museumZoom = document.getElementById("museumHeroZoom");
  if (museumZoom) {
    museumZoom.addEventListener("click", () =>
      openLightbox("寺坂美術館 · Terasaka Art Museum", "images/terasaka_museum.jpg", "純白螺旋穹頂與常設畫廊大廳實景")
    );
  }

  // Navigation link bindings
  document.querySelectorAll("[data-page-link]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      navigateToPage(el.dataset.pageLink);
    });
  });

  window.addEventListener("hashchange", syncFromHash);
  window.addEventListener("popstate", syncFromHash);

  // Bar Filter & Sort
  document.querySelectorAll(".seg-btn[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn[data-filter]").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      activeFilter = btn.dataset.filter;
      renderProductBarChart();
    });
  });

  const sortBtn = document.getElementById("sortToggleBtn");
  sortBtn.addEventListener("click", () => {
    if (sortMode === "rev_desc") {
      sortMode = "by_store";
      sortBtn.textContent = "排序：依部門分組";
    } else {
      sortMode = "rev_desc";
      sortBtn.textContent = "排序：銷售額高 → 低";
    }
    renderProductBarChart();
  });

  const MUSEUM_FLOOR_META = {
    1: {
      key: "floor1",
      kicker: "MAEDA HALL · 1F · PHOTOGRAPHY & CRAFT GALLERY",
      title: "前田廳 一樓｜攝影展區・手工展區",
    },
    2: {
      key: "floor2",
      kicker: "MAEDA HALL · 2F · SKETCH, CHALKBOARD & DESIGN",
      title: "前田廳 二樓｜素描・黑板畫・設計類",
      zones: ["素描", "黑板畫", "設計類"],
    },
    3: {
      key: "floor3",
      kicker: "MAEDA HALL · 3F · PERMANENT EXHIBITION",
      title: "前田廳 三樓常設展｜寺坂美術館館史",
    },
  };

  function showMuseumOverview({ scrollTop = true } = {}) {
    const overview = document.getElementById("museumOverview");
    const detail = document.getElementById("museumFloorDetail");
    if (overview) overview.hidden = false;
    if (detail) detail.hidden = true;
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function renderMuseumHistorySection() {
    const section = document.getElementById("museumHistorySection");
    const container = document.getElementById("museumHistoryContainer");
    const kickerEl = document.getElementById("historySectionKicker");
    const titleEl = document.getElementById("historySectionTitle");
    const badgeEl = document.getElementById("historySectionBadge");

    if (!section || !container) return;
    if (!museumSpecialExhibition || !Array.isArray(museumSpecialExhibition.entries) || !museumSpecialExhibition.entries.length) {
      section.hidden = true;
      return;
    }

    section.hidden = false;
    if (kickerEl && museumSpecialExhibition.kicker) kickerEl.textContent = museumSpecialExhibition.kicker;
    if (titleEl && museumSpecialExhibition.title) titleEl.textContent = museumSpecialExhibition.title;
    if (badgeEl) {
      badgeEl.textContent = museumSpecialExhibition.badgeText || `常設展・${museumSpecialExhibition.entries.length} 篇紀實`;
    }

    const entries = museumSpecialExhibition.entries;
    container.innerHTML = `
      ${
        museumSpecialExhibition.subtitle
          ? `<p class="museum-history-intro">${escapeHtml(museumSpecialExhibition.subtitle)}</p>`
          : ""
      }
      <div class="museum-timeline">
        ${entries
          .map((entry, eIdx) => {
            const imgs = entry.images || [];
            const thanks = entry.thanks || [];
            const jumps = entry.jumpFloors || [];
            return `
              <article class="museum-timeline-item">
                <div class="museum-timeline-rail">
                  <span class="museum-timeline-date">${escapeHtml(entry.date)}</span>
                  <span class="museum-timeline-step">${escapeHtml(entry.step || "")}</span>
                </div>
                <div class="museum-timeline-card">
                  <h4>${escapeHtml(entry.heading)}</h4>
                  <p class="museum-timeline-body">${escapeHtml(entry.body)}</p>
                  ${
                    thanks.length
                      ? `<div class="museum-thanks-row">
                          <span class="museum-thanks-label">特別鳴謝創作者</span>
                          <div class="museum-thanks-chips">
                            ${thanks.map((name) => `<span class="museum-thanks-chip">${escapeHtml(name)}</span>`).join("")}
                          </div>
                        </div>`
                      : ""
                  }
                  ${
                    jumps.length
                      ? `<div class="museum-history-jumps">
                          ${jumps
                            .map(
                              (j) =>
                                `<button type="button" class="museum-jump-btn" data-jump-floor="${j.floor}">${escapeHtml(j.label)}</button>`
                            )
                            .join("")}
                        </div>`
                      : ""
                  }
                  ${
                    imgs.length
                      ? `<div class="museum-history-gallery ${imgs.length > 1 ? "gallery-two" : "gallery-one"}">
                          ${imgs
                            .map(
                              (img, iIdx) => `
                              <figure class="museum-history-fig">
                                <div class="museum-history-media${img.isLogo ? " is-logo" : ""}${img.contain ? " is-contain" : ""}" data-history-zoom="${eIdx}-${iIdx}" title="點擊放大檢視">
                                  <img src="${escapeHtml(img.src)}" alt="${escapeHtml(img.caption || entry.heading)}" loading="lazy" />
                                </div>
                                <figcaption class="museum-history-cap">
                                  <span>${escapeHtml(img.caption || "")}</span>
                                  ${
                                    img.credit
                                      ? `<span class="museum-history-credit">${
                                          img.creditUrl
                                            ? `<a href="${escapeHtml(img.creditUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(img.credit)}</a>`
                                            : escapeHtml(img.credit)
                                        }</span>`
                                      : ""
                                  }
                                </figcaption>
                              </figure>
                            `
                            )
                            .join("")}
                        </div>`
                      : ""
                  }
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;

    container.querySelectorAll("[data-history-zoom]").forEach((el) => {
      const [eIdx, iIdx] = el.dataset.historyZoom.split("-").map(Number);
      const entry = entries[eIdx];
      const img = entry && entry.images && entry.images[iIdx];
      if (!img) return;
      const cap = [img.caption || "", img.credit || ""].filter(Boolean).join(" ｜ ");
      el.addEventListener("click", () =>
        openLightbox(`${entry.date} · ${entry.heading}`, img.src, cap, {
          lightStage: Boolean(img.isLogo),
        })
      );
    });

    container.querySelectorAll("[data-jump-floor]").forEach((btn) => {
      btn.addEventListener("click", () => openMuseumFloor(Number(btn.dataset.jumpFloor)));
    });
  }

  let activeMuseumZoneFilter = "ALL";

  function renderMuseumArtCardHtml(art, idx) {
    const displayTitle = art.title ? art.title : `${art.zone}作品`;
    return `
      <article class="museum-art-card" data-art-idx="${idx}">
        <div class="museum-art-frame" data-open-art="true">
          <img src="${escapeHtml(art.src)}" alt="${escapeHtml(displayTitle)}" loading="lazy" />
        </div>
        <div class="museum-art-placard">
          <div class="museum-art-top">
            <span class="museum-art-zone">${escapeHtml(art.zone)}</span>
            <span class="museum-art-date">${escapeHtml(art.collectionDate)}</span>
          </div>
          ${art.title ? `<h4 class="museum-art-title">${escapeHtml(art.title)}</h4>` : ""}
          ${art.description ? `<p class="museum-art-desc">${escapeHtml(art.description)}</p>` : ""}
          ${art.note ? `<p class="museum-art-note">備註：${escapeHtml(art.note)}</p>` : ""}
          <div class="museum-art-meta">
            <span class="museum-art-artist">作者：${escapeHtml(art.artist)}</span>
            ${
              art.createdDate
                ? `<span class="museum-art-created">${escapeHtml(art.createdDate)}</span>`
                : ""
            }
          </div>
        </div>
      </article>
    `;
  }

  function bindMuseumArtCards(containerEl, fullList) {
    containerEl.querySelectorAll(".museum-art-card").forEach((card) => {
      const idx = Number(card.dataset.artIdx);
      const art = fullList[idx];
      const frame = card.querySelector("[data-open-art]");
      if (!art || !frame) return;
      const modalTitle = art.title ? art.title : `${art.zone}・${art.artist}`;
      const modalCap = [
        art.description || "",
        art.note ? `備註：${art.note}` : "",
        `作者：${art.artist}`,
        art.createdDate || "",
        art.collectionDate || "",
      ]
        .filter(Boolean)
        .join(" ｜ ");
      frame.addEventListener("click", () => openLightbox(modalTitle, art.src, modalCap));
    });
  }

  function renderFloorCollectionView(floorNum, { resetFilter = false } = {}) {
    const meta = MUSEUM_FLOOR_META[floorNum];
    if (!meta) return;

    const grid = document.getElementById("activeFloorGrid");
    const groupedEl = document.getElementById("activeFloorGrouped");
    const filtersEl = document.getElementById("activeFloorFilters");
    const emptyEl = document.getElementById("activeFloorEmpty");
    const list = museumCollection[meta.key] || [];

    if (resetFilter) activeMuseumZoneFilter = "ALL";

    if (!list.length) {
      if (filtersEl) filtersEl.hidden = true;
      if (grid) {
        grid.innerHTML = "";
        grid.hidden = true;
      }
      if (groupedEl) {
        groupedEl.innerHTML = "";
        groupedEl.hidden = true;
      }
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    const zones = Array.isArray(meta.zones) ? meta.zones : null;
    if (zones && filtersEl && groupedEl) {
      filtersEl.hidden = false;
      const counts = {};
      zones.forEach((z) => {
        counts[z] = list.filter((a) => a.zone === z).length;
      });

      filtersEl.innerHTML = `
        <button type="button" class="museum-zone-pill ${activeMuseumZoneFilter === "ALL" ? "active" : ""}" data-zone-filter="ALL">全部 (${list.length})</button>
        ${zones
          .map(
            (z) =>
              `<button type="button" class="museum-zone-pill ${activeMuseumZoneFilter === z ? "active" : ""}" data-zone-filter="${escapeHtml(z)}">${escapeHtml(z)} (${counts[z] || 0})</button>`
          )
          .join("")}
      `;

      filtersEl.querySelectorAll("[data-zone-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeMuseumZoneFilter = btn.dataset.zoneFilter || "ALL";
          renderFloorCollectionView(floorNum, { resetFilter: false });
        });
      });

      if (activeMuseumZoneFilter === "ALL") {
        grid.innerHTML = "";
        grid.hidden = true;
        groupedEl.hidden = false;
        groupedEl.innerHTML = zones
          .map((z) => {
            const indexed = list
              .map((art, idx) => ({ art, idx }))
              .filter((x) => x.art.zone === z);
            if (!indexed.length) return "";
            return `
              <section class="museum-zone-group">
                <div class="museum-zone-group-head">
                  <h4>${escapeHtml(z)}</h4>
                  <span>${indexed.length} 件</span>
                </div>
                <div class="museum-art-grid">
                  ${indexed.map((x) => renderMuseumArtCardHtml(x.art, x.idx)).join("")}
                </div>
              </section>
            `;
          })
          .join("");
        bindMuseumArtCards(groupedEl, list);
      } else {
        groupedEl.innerHTML = "";
        groupedEl.hidden = true;
        grid.hidden = false;
        const indexed = list
          .map((art, idx) => ({ art, idx }))
          .filter((x) => x.art.zone === activeMuseumZoneFilter);
        grid.innerHTML = indexed.map((x) => renderMuseumArtCardHtml(x.art, x.idx)).join("");
        bindMuseumArtCards(grid, list);
      }
      return;
    }

    // Default flat grid (1F)
    if (filtersEl) {
      filtersEl.innerHTML = "";
      filtersEl.hidden = true;
    }
    if (groupedEl) {
      groupedEl.innerHTML = "";
      groupedEl.hidden = true;
    }
    grid.hidden = false;
    grid.innerHTML = list.map((art, idx) => renderMuseumArtCardHtml(art, idx)).join("");
    bindMuseumArtCards(grid, list);
  }

  function openMuseumFloor(floorNum) {
    const meta = MUSEUM_FLOOR_META[floorNum];
    if (!meta) return;

    // 3F 為常設館史展，常駐於美術館頁面下方，點擊三樓直接平滑捲動至該區
    if (Number(floorNum) === 3) {
      showMuseumOverview({ scrollTop: false });
      const historySec = document.getElementById("museumHistorySection");
      if (historySec) {
        requestAnimationFrame(() => {
          historySec.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
      return;
    }

    const overview = document.getElementById("museumOverview");
    const detail = document.getElementById("museumFloorDetail");
    const kickerEl = document.getElementById("activeFloorKicker");
    const titleEl = document.getElementById("activeFloorTitle");
    const countEl = document.getElementById("activeFloorCount");

    if (overview) overview.hidden = true;
    if (detail) detail.hidden = false;

    document.querySelectorAll(".floor-switch-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.museumFloor) === Number(floorNum));
    });

    const list = museumCollection[meta.key] || [];
    if (kickerEl) kickerEl.textContent = meta.kicker;
    if (titleEl) titleEl.textContent = meta.title;
    if (countEl) {
      countEl.textContent = list.length ? `共 ${list.length} 件館藏` : "籌備中";
    }

    renderFloorCollectionView(floorNum, { resetFilter: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function initMuseumInteractions() {
    const coordsEl = document.getElementById("museumCoordsVal");
    if (coordsEl && museumInfo.coords) {
      coordsEl.textContent = `XZ ${museumInfo.coords}`;
    }

    const f1Count = (museumCollection.floor1 || []).length;
    const f2Count = (museumCollection.floor2 || []).length;
    const f3HistoryCount =
      museumSpecialExhibition && Array.isArray(museumSpecialExhibition.entries)
        ? museumSpecialExhibition.entries.length
        : 0;

    const cta1 = document.getElementById("floor1TriggerCta");
    const cta2 = document.getElementById("floor2TriggerCta");
    const cta3 = document.getElementById("floor3TriggerCta");
    if (cta1) cta1.textContent = `點擊瀏覽一樓館藏（${f1Count} 件） →`;
    if (cta2) cta2.textContent = `點擊瀏覽二樓館藏（${f2Count} 件） →`;
    if (cta3) {
      cta3.textContent = f3HistoryCount
        ? "點擊前往下方館史常設展 ↓"
        : "點擊查看三樓常設展區 ↓";
    }

    renderMuseumHistorySection();

    document.querySelectorAll("[data-museum-floor]").forEach((btn) => {
      btn.addEventListener("click", () => openMuseumFloor(Number(btn.dataset.museumFloor)));
    });

    const backBtn = document.getElementById("museumBackOverviewBtn");
    if (backBtn) {
      backBtn.addEventListener("click", () => showMuseumOverview({ scrollTop: true }));
    }
  }

  let activeFloorFilter = "ALL";
  let expandedFloorKey = null;

  function renderDeliveryFloors() {
    const hub = deliveryHubs[0];
    const listEl = document.getElementById("deliveryFloorList");
    if (!hub || !listEl) return;

    const tagMeta = {
      delivery: { text: "收送貨處", cls: "tag-delivery" },
      lobby: { text: "服務台・據點", cls: "tag-lobby" },
      tenant: { text: "進駐單位", cls: "tag-tenant" },
      vacant: { text: "空位・招商", cls: "tag-vacant" },
    };

    const floors = (hub.floors || []).filter((f) => {
      if (activeFloorFilter === "ALL") return true;
      return f.category === activeFloorFilter;
    });

    listEl.innerHTML = floors
      .map((item, idx) => {
        const t = tagMeta[item.category] || { text: "樓層", cls: "tag-tenant" };
        const hasPlan = Boolean(item.floorPlan && item.floorPlan.src);
        const isOpen = hasPlan && expandedFloorKey === item.floor;
        return `
          <div class="floor-entry${isOpen ? " is-expanded" : ""}">
            <div class="floor-row floor-cat-${escapeHtml(item.category)}${hasPlan ? " floor-row-clickable" : ""}${isOpen ? " is-open" : ""}"
                 ${hasPlan ? `role="button" tabindex="0" aria-expanded="${isOpen}" data-floor-idx="${idx}" title="點擊展開或收合 ${escapeHtml(item.floor)} 平面圖"` : ""}>
              <span class="floor-num">${escapeHtml(item.floor)}</span>
              <span class="floor-name">${escapeHtml(item.label)}</span>
              <div class="floor-badges">
                ${
                  hasPlan
                    ? `<span class="floor-plan-pill">${isOpen ? "收合平面圖 ▴" : "展開平面圖 ▾"}</span>`
                    : ""
                }
                <span class="floor-tag ${t.cls}">${escapeHtml(t.text)}</span>
              </div>
            </div>
            ${
              isOpen
                ? `
              <div class="floor-plan-drawer">
                <div class="floor-plan-drawer-head">
                  <div>
                    <strong>${escapeHtml(item.floorPlan.title)}</strong>
                    <p>${escapeHtml(item.floorPlan.caption)}</p>
                  </div>
                  <button type="button" class="floor-plan-zoom-btn" data-zoom-floor-idx="${idx}">放大檢視 ↗</button>
                </div>
                <div class="floor-plan-stage" data-zoom-floor-idx="${idx}" title="點擊放大檢視">
                  <img src="${escapeHtml(item.floorPlan.src)}" alt="${escapeHtml(item.floorPlan.title)}" />
                </div>
              </div>
            `
                : ""
            }
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll(".floor-row-clickable").forEach((row) => {
      const idx = Number(row.dataset.floorIdx);
      const item = floors[idx];
      if (!item || !item.floorPlan) return;
      const togglePlan = () => {
        expandedFloorKey = expandedFloorKey === item.floor ? null : item.floor;
        renderDeliveryFloors();
      };
      row.addEventListener("click", togglePlan);
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          togglePlan();
        }
      });
    });

    listEl.querySelectorAll("[data-zoom-floor-idx]").forEach((el) => {
      const idx = Number(el.dataset.zoomFloorIdx);
      const item = floors[idx];
      if (!item || !item.floorPlan) return;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openLightbox(item.floorPlan.title, item.floorPlan.src, item.floorPlan.caption, {
          lightStage: true,
        });
      });
    });
  }

  function initDeliveryPage() {
    const hub = deliveryHubs[0];
    if (!hub) return;

    const titleEl = document.getElementById("deliveryHubTitle");
    const coordsEl = document.getElementById("deliveryHubCoords");
    const accessEl = document.getElementById("deliveryHubAccess");
    const countEl = document.getElementById("deliveryCountVal");
    const copyBtn = document.getElementById("deliveryCopyTpBtn");
    const posterZoom = document.getElementById("deliveryPosterZoom");

    if (titleEl) titleEl.textContent = hub.name;
    if (coordsEl && hub.coords) coordsEl.textContent = `XZ ${hub.coords}`;
    if (accessEl && hub.access) accessEl.textContent = hub.access;

    const deliveryCount = (hub.floors || []).filter((f) => f.category === "delivery").length;
    if (countEl) countEl.textContent = `${deliveryCount} 處`;

    const deliveryFilterBtn = document.querySelector('.delivery-filter-btn[data-floor-filter="delivery"]');
    if (deliveryFilterBtn) {
      deliveryFilterBtn.textContent = `收送貨處 (${deliveryCount})`;
    }

    if (copyBtn && hub.tpCommand) {
      copyBtn.dataset.copyCmd = hub.tpCommand;
      copyBtn.textContent = `複製傳送指令：${hub.tpCommand}`;
      copyBtn.addEventListener("click", () => {
        const cmd = copyBtn.dataset.copyCmd;
        const orig = `複製傳送指令：${cmd}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cmd).then(() => {
            copyBtn.textContent = `已複製：${cmd}`;
            setTimeout(() => {
              copyBtn.textContent = orig;
            }, 1600);
          });
        }
      });
    }

    if (posterZoom && hub.directoryImage) {
      posterZoom.addEventListener("click", () =>
        openLightbox(
          `${hub.name}｜樓層導覽圖`,
          hub.directoryImage,
          `1F–12F 進駐與收送貨處一覽・座標 XZ ${hub.coords}`
        )
      );
    }

    document.querySelectorAll(".delivery-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".delivery-filter-btn").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        activeFloorFilter = btn.dataset.floorFilter || "ALL";
        renderDeliveryFloors();
      });
    });

    renderDeliveryFloors();
  }

  // Init
  renderHeaderMeta();
  renderAnnouncementTicker();
  renderDepartmentCatalog("salesCatalog", "前田事務處", salesBranches);
  renderDepartmentBranches(
    "salesBranchGrid",
    "前田事務處",
    salesBranches,
    ["MAEDA_SAKAMOTO", "GRUKA_VILLAGE"],
    "sales-branch-card"
  );
  renderDepartmentCatalog("koganeCatalog", "黃金之詩", koganeBranches);
  renderDepartmentBranches(
    "koganeBranchGrid",
    "黃金之詩",
    koganeBranches,
    ["A", "B", "C"],
    "kogane-branch-card"
  );
  initMuseumInteractions();
  initDeliveryPage();
  renderStoreChart();
  renderProductBarChart();
  syncFromHash();
})();
