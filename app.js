(function () {
  "use strict";

  const data = window.SALES_DATA;
  const announcements = window.SHOP_ANNOUNCEMENTS || [];
  const catalogMeta = window.PRODUCT_CATALOG || {};
  const storePages = window.STORE_PAGES || {};
  const shopBranches = window.SHOP_BRANCHES || {};

  if (!data) {
    document.body.innerHTML =
      '<div style="padding:40px;font-family:serif;">找不到 <code>sales_data.js</code>，請先更新銷售資料。</div>';
    return;
  }

  // 棕黃雙色系統：黃金之詩 = 暖金黃，前田事務處 = 濃郁棕色
  const STORE_STYLE = {
    黃金之詩: { fill: "#D99B26", cls: "gold" },
    前田事務處: { fill: "#633E22", cls: "brown" },
  };
  const DEFAULT_STORE = { fill: "#7A4E2B", cls: "brown" };

  function getStoreStyle(storeName) {
    return STORE_STYLE[storeName] || DEFAULT_STORE;
  }

  function fmtVD(val) {
    return Number(val || 0).toLocaleString("zh-TW", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  // State
  let activeFilter = "ALL";
  let sortMode = "rev_desc";
  let activeStorePage = "黃金之詩";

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

  // Hero KPIs
  function renderHero() {
    const start = data.dateRange?.start || "—";
    const end = data.dateRange?.end || "—";
    document.getElementById("dateRangeBadge").textContent = `統計區間：${start} ～ ${end}`;
    document.getElementById("updatedAtBadge").textContent = `資料更新：${data.updatedAt || "—"}`;

    document.getElementById("kpiTotalRev").textContent = fmtVD(data.totalRevenue);
    document.getElementById("kpiTotalProducts").textContent = `共 ${data.products.length} 項商品`;

    const gold = data.stores.find((s) => s.name === "黃金之詩") || { revenue: 0, share: 0, productCount: 0 };
    const brown = data.stores.find((s) => s.name === "前田事務處") || { revenue: 0, share: 0, productCount: 0 };

    document.getElementById("kpiGoldRev").textContent = fmtVD(gold.revenue);
    document.getElementById("kpiGoldMeta").textContent = `佔比 ${gold.share.toFixed(1)}%・${gold.productCount} 項商品`;

    document.getElementById("kpiBrownRev").textContent = fmtVD(brown.revenue);
    document.getElementById("kpiBrownMeta").textContent = `佔比 ${brown.share.toFixed(1)}%・${brown.productCount} 項商品`;

    document.getElementById("tabCountGold").textContent = `${gold.productCount} 項`;
    document.getElementById("tabCountBrown").textContent = `${brown.productCount} 項`;
  }

  // Single-row infinite scrolling announcement ticker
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

  // Section 1: Products (Bar Chart + Dedicated Per-Store Product Pages)
  function getBarItems() {
    let items = data.products.slice();
    if (activeFilter !== "ALL") {
      items = items.filter((p) => p.store === activeFilter);
    }
    if (sortMode === "rev_desc") {
      items.sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name, "zh-Hant"));
    } else {
      const storeRank = { 黃金之詩: 0, 前田事務處: 1 };
      items.sort(
        (a, b) => (storeRank[a.store] ?? 9) - (storeRank[b.store] ?? 9) || b.revenue - a.revenue
      );
    }
    return items;
  }

  function switchStorePage(storeName) {
    activeStorePage = storeName;
    document.querySelectorAll(".store-tab").forEach((tab) => {
      const isActive = tab.dataset.storePage === storeName;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });
    renderStoreCatalogPage();
  }

  function focusCatalogCard(productName, storeName) {
    if (storeName && storeName !== activeStorePage) {
      switchStorePage(storeName);
    }
    const card = document.querySelector(`.product-card[data-product="${CSS.escape(productName)}"]`);
    if (!card) return;
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.remove("flash-focus");
    void card.offsetWidth;
    card.classList.add("flash-focus");
    setTimeout(() => card.classList.remove("flash-focus"), 1400);
  }

  function renderProductBarChart() {
    const container = document.getElementById("productChart");
    const legendEl = document.getElementById("barLegend");
    container.innerHTML = "";

    if (activeFilter === "ALL") {
      legendEl.innerHTML =
        '<span class="legend-item"><span class="dot dot-gold"></span>黃金之詩</span>' +
        '<span class="legend-item"><span class="dot dot-brown"></span>前田事務處</span>';
    } else {
      const st = getStoreStyle(activeFilter);
      legendEl.innerHTML = `<span class="legend-item"><span class="dot dot-${st.cls}"></span>${escapeHtml(activeFilter)}</span>`;
    }

    const items = getBarItems();
    const scopeTotal = items.reduce((acc, p) => acc + p.revenue, 0) || 1;
    const maxVal = niceMax(Math.max(...items.map((p) => p.revenue), 10));

    const width = 960;
    const rowH = 48;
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
          stroke: i === 0 ? "#C9963A" : "#EFE1C4",
          "stroke-width": i === 0 ? 2 : 1,
          "stroke-dasharray": i === 0 ? "none" : "4 4",
        })
      );

      const lbl = createSvgEl("text", {
        x,
        y: pad.top + plotH + 24,
        "text-anchor": "middle",
        fill: "#6E4E35",
        "font-size": 12.5,
        "font-weight": 500,
      });
      lbl.textContent = `${val} VD`;
      svg.appendChild(lbl);
    }

    const barH = 26;
    items.forEach((p, idx) => {
      const st = getStoreStyle(p.store);
      const yCenter = pad.top + idx * rowH + rowH / 2;
      const yBar = yCenter - barH / 2;
      const barW = Math.max(8, (p.revenue / maxVal) * plotW);
      const scopeShare = ((p.revenue / scopeTotal) * 100).toFixed(1);

      svg.appendChild(
        createSvgEl("rect", {
          x: 0,
          y: pad.top + idx * rowH + 2,
          width: width,
          height: rowH - 4,
          rx: 10,
          fill: idx % 2 === 1 ? "rgba(250, 232, 184, 0.36)" : "transparent",
        })
      );

      svg.appendChild(createSvgEl("circle", { cx: 14, cy: yCenter, r: 5, fill: st.fill }));

      const nameLbl = createSvgEl("text", {
        x: 28,
        y: yCenter + 5,
        fill: "#331F12",
        "font-size": 14,
        "font-weight": 700,
        style: "cursor:pointer;",
      });
      nameLbl.textContent = p.name;
      nameLbl.addEventListener("click", () => focusCatalogCard(p.name, p.store));
      svg.appendChild(nameLbl);

      const rect = createSvgEl("rect", {
        x: pad.left,
        y: yBar,
        width: barW,
        height: barH,
        rx: 13,
        ry: 13,
        fill: st.fill,
        class: "bar-rect",
      });

      const subText =
        activeFilter === "ALL"
          ? `所屬公司：${p.store}・佔總銷售額 ${p.share.toFixed(1)}%（點擊跳至專頁商品）`
          : `所屬公司：${p.store}・佔該公司銷售額 ${scopeShare}%（點擊跳至專頁商品）`;

      rect.addEventListener("mouseenter", (e) =>
        showTooltip(e, p.name, `累計銷售額：${fmtVD(p.revenue)} VD`, subText)
      );
      rect.addEventListener("mousemove", moveTooltip);
      rect.addEventListener("mouseleave", hideTooltip);
      rect.addEventListener("click", () => focusCatalogCard(p.name, p.store));
      svg.appendChild(rect);

      const valLbl = createSvgEl("text", {
        x: pad.left + barW + 12,
        y: yCenter + 5,
        fill: "#331F12",
        "font-size": 13.5,
        "font-weight": 700,
      });
      valLbl.textContent = `${fmtVD(p.revenue)} VD（${activeFilter === "ALL" ? p.share.toFixed(1) : scopeShare}%）`;
      svg.appendChild(valLbl);
    });

    container.appendChild(svg);
  }

  function renderStoreCatalogPage() {
    const panel = document.getElementById("storePagePanel");
    const banner = document.getElementById("storePageBanner");
    const grid = document.getElementById("productCatalog");

    const isBrown = activeStorePage === "前田事務處";
    panel.classList.toggle("theme-brown", isBrown);

    const pageInfo = storePages[activeStorePage] || {
      displayName: activeStorePage,
      enLabel: "STORE CATALOG",
      subtitle: "販售商品實拍解說",
    };
    const storeSummary = data.stores.find((s) => s.name === activeStorePage) || {
      revenue: 0,
      share: 0,
      productCount: 0,
    };

    const bannerHeadingHtml = pageInfo.logo
      ? `<img class="store-page-logo" src="${escapeHtml(pageInfo.logo)}" alt="${escapeHtml(pageInfo.displayName)}" />`
      : `<h3 class="store-page-banner-title">${escapeHtml(pageInfo.displayName)}</h3>`;

    banner.innerHTML = `
      <div>
        <span class="section-kicker dark-kicker">${escapeHtml(pageInfo.enLabel)}</span>
        ${bannerHeadingHtml}
        <p class="store-page-banner-sub">${escapeHtml(pageInfo.subtitle)}</p>
      </div>
      <div class="store-page-banner-stat">
        <span>販售品項</span>
        <strong>${storeSummary.productCount} 項</strong>
      </div>
    `;

    const items = data.products
      .filter((p) => p.store === activeStorePage)
      .sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name, "zh-Hant"));

    grid.innerHTML = items
      .map((p) => {
        const meta = catalogMeta[p.name] || {};
        const img = meta.image || { src: "", caption: p.name };
        const unitPrice =
          typeof meta.unitPrice === "number" ? meta.unitPrice : p.qty ? p.revenue / p.qty : 0;
        const branchCodes = meta.branches || [];
        const special = meta.specialPrice || null;

        const branchChipsHtml = branchCodes
          .map((code) => {
            const b = shopBranches[code];
            const bName = b ? b.name : code;
            const isPromo = special && special.branch === code;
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
              <div class="product-head">
                <h4 class="product-card-title">${escapeHtml(p.name)}</h4>
              </div>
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

    // 專頁底部購買門市指南（含座標）
    let locFooter = panel.querySelector(".store-locations-footer");
    if (!locFooter) {
      locFooter = document.createElement("div");
      locFooter.className = "store-locations-footer";
      panel.appendChild(locFooter);
    }

    const branchMap = {};
    items.forEach((p) => {
      const meta = catalogMeta[p.name] || {};
      const special = meta.specialPrice || null;
      (meta.branches || []).forEach((code) => {
        if (!branchMap[code]) branchMap[code] = [];
        const suffix =
          special && special.branch === code ? `（特價 ${fmtVD(special.price)} VD）` : "";
        branchMap[code].push(p.name + suffix);
      });
    });

    const orderedCodes = ["A", "B", "C"].filter((c) => branchMap[c] && branchMap[c].length);
    locFooter.innerHTML = `
      <h4 class="store-locations-title">購買門市指南（${escapeHtml(pageInfo.displayName)}）</h4>
      <div class="store-locations-grid">
        ${orderedCodes
          .map((code) => {
            const b = shopBranches[code] || { name: code, coords: "" };
            return `
              <div class="location-card">
                <div class="location-card-top">
                  <span class="location-card-name">${escapeHtml(b.name)}</span>
                  ${b.coords ? `<span class="location-card-coords">${escapeHtml(b.coords)}</span>` : ""}
                </div>
                <div class="location-card-items">可購得：${branchMap[code].map(escapeHtml).join("、")}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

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

  // Section 2: Company Pie Chart
  function renderStoreChart() {
    const container = document.getElementById("storeChart");
    const breakdown = document.getElementById("storeBreakdown");
    container.innerHTML = "";

    const stores = data.stores;
    const size = 320;
    const radius = 134;
    const cx = size / 2;
    const cy = size / 2;

    const svg = createSvgEl("svg", {
      viewBox: `0 0 ${size} ${size}`,
      class: "chart-svg pie-svg",
      role: "img",
      "aria-label": "各公司銷售額圓餅圖",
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
          stroke: "#FFFDF8",
          "stroke-width": 3.5,
        })
      );

      if (pct >= 6) {
        const lp = polarToCartesian(cx, cy, radius * 0.58, midAngle);
        const nameTxt = createSvgEl("text", {
          x: lp.x.toFixed(2),
          y: (lp.y - 6).toFixed(2),
          "text-anchor": "middle",
          fill: "#FFFDF8",
          "font-size": 14,
          "font-weight": 700,
          "pointer-events": "none",
        });
        nameTxt.textContent = s.name;
        g.appendChild(nameTxt);

        const pctTxt = createSvgEl("text", {
          x: lp.x.toFixed(2),
          y: (lp.y + 15).toFixed(2),
          "text-anchor": "middle",
          fill: "#FFFDF8",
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
          s.name,
          `總銷售額：${fmtVD(s.revenue)} VD`,
          `營收佔比 ${s.share.toFixed(1)}%（共 ${s.productCount} 項商品）`
        );
      });
      g.addEventListener("mousemove", moveTooltip);
      g.addEventListener("mouseleave", () => {
        g._deactivateVisual();
        highlightCard(null);
        hideTooltip();
      });

      svg.appendChild(g);
    });

    container.appendChild(svg);

    breakdown.innerHTML = stores
      .map((s) => {
        const st = getStoreStyle(s.name);
        return `
          <div class="store-row-card" data-key="${escapeHtml(s.name)}">
            <div class="store-row-top">
              <span class="store-pill ${st.cls}">${escapeHtml(s.name)}</span>
              <span class="store-row-val">${fmtVD(s.revenue)}<small>VD</small></span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${st.cls}" style="width:${s.share}%"></div>
            </div>
            <div class="store-row-sub">
              <span>營收佔比 ${s.share.toFixed(1)}%</span>
              <span>包含 ${s.productCount} 項商品</span>
            </div>
          </div>
        `;
      })
      .join("");

    breakdown.querySelectorAll(".store-row-card").forEach((card) => {
      const key = card.dataset.key;
      const sliceEl = svg.querySelector(`.pie-slice[data-key="${CSS.escape(key)}"]`);
      card.addEventListener("mouseenter", () => {
        card.classList.add("highlighted");
        if (sliceEl && sliceEl._activateVisual) sliceEl._activateVisual();
      });
      card.addEventListener("mouseleave", () => {
        card.classList.remove("highlighted");
        if (sliceEl && sliceEl._deactivateVisual) sliceEl._deactivateVisual();
      });
      card.addEventListener("click", () => {
        switchStorePage(key);
        document.getElementById("catalogSection").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  // Section 3: 資訊頁面（三家門市座標、交通方式與供應商品）
  function renderInfoBranches() {
    const grid = document.getElementById("infoBranchesGrid");
    if (!grid) return;

    const allProductsByBranch = { A: [], B: [], C: [] };
    data.products.forEach((p) => {
      const meta = catalogMeta[p.name] || {};
      const special = meta.specialPrice || null;
      (meta.branches || []).forEach((code) => {
        if (!allProductsByBranch[code]) allProductsByBranch[code] = [];
        allProductsByBranch[code].push({
          name: p.name,
          isPromo: Boolean(special && special.branch === code),
          promoText: special && special.branch === code ? `特價 ${fmtVD(special.price)} VD` : "",
        });
      });
    });

    grid.innerHTML = ["A", "B", "C"]
      .filter((code) => shopBranches[code])
      .map((code) => {
        const b = shopBranches[code];
        const prods = allProductsByBranch[code] || [];
        return `
          <article class="info-branch-card">
            <div class="info-branch-top">
              <h3 class="info-branch-name">${escapeHtml(b.name)}</h3>
              <span class="info-coords-pill">XZ ${escapeHtml(b.coords)}</span>
            </div>
            <p class="info-access-text">${escapeHtml(b.access)}</p>
            ${
              b.tpCommand
                ? `<button type="button" class="copy-tp-btn" data-copy-cmd="${escapeHtml(b.tpCommand)}">複製指令：${escapeHtml(b.tpCommand)}</button>`
                : ""
            }
            <div class="info-products-wrap">
              <span class="info-products-label">門市供應商品（${prods.length} 項）</span>
              <div class="info-product-tags">
                ${prods
                  .map(
                    (it) =>
                      `<span class="info-prod-tag ${it.isPromo ? "promo" : ""}">${escapeHtml(it.name)}${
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

  // Lightbox logic
  const lbEl = document.getElementById("imageLightbox");
  const lbImgEl = document.getElementById("lightboxImg");
  const lbTitleEl = document.getElementById("lightboxTitle");
  const lbCapEl = document.getElementById("lightboxCaption");

  function openLightbox(title, src, caption) {
    lbImgEl.src = src;
    lbImgEl.alt = caption || title;
    lbTitleEl.textContent = title;
    lbCapEl.textContent = caption || "";
    lbEl.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lbEl.hidden = true;
    document.body.style.overflow = "";
  }

  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  lbEl.querySelector("[data-close]").addEventListener("click", closeLightbox);
  document.addEventListener("keydown", (e) => {
    if (!lbEl.hidden && e.key === "Escape") closeLightbox();
  });

  // Bar Chart Filter & Sort bindings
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
      if (activeFilter !== "ALL") {
        switchStorePage(activeFilter);
      }
    });
  });

  const sortBtn = document.getElementById("sortToggleBtn");
  sortBtn.addEventListener("click", () => {
    if (sortMode === "rev_desc") {
      sortMode = "by_store";
      sortBtn.textContent = "排序：依公司分組";
    } else {
      sortMode = "rev_desc";
      sortBtn.textContent = "排序：銷售額高 → 低";
    }
    renderProductBarChart();
  });

  // Dedicated Store Page Tabs
  document.querySelectorAll(".store-tab").forEach((tab) => {
    tab.addEventListener("click", () => switchStorePage(tab.dataset.storePage));
  });

  renderHero();
  renderAnnouncementTicker();
  renderProductBarChart();
  renderStoreCatalogPage();
  renderStoreChart();
  renderInfoBranches();
})();
