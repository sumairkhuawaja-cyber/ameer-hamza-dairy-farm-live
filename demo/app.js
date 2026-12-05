"use strict";
/* Ameer Hamza Dairy Farm — dummy-data demo. No real records, no server calls. */
const DemoCore = (() => {
  const PRICE_PER_LITRE = 230;
  const WHATSAPP_DISPLAY = "0304 0200070";
  const WHATSAPP_WA_ME = "923040200070";
  const STORAGE_KEY = "ahdf_demo_v1";

  function todayKey(d = new Date()) {
    return d.toISOString().slice(0, 10);
  }
  function addDays(key, n) {
    const d = new Date(key + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return todayKey(d);
  }
  function money(n) {
    return "Rs " + Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 0 });
  }

  function seedState() {
    const today = todayKey();
    const customers = [];
    for (let i = 1; i <= 75; i++) {
      const litres = i <= 25 ? 2 : 1.5;
      customers.push({
        id: "C" + String(i).padStart(3, "0"),
        name: "Demo Customer " + String(i).padStart(2, "0"),
        phone: "0300-0000" + String(100 + i),
        area: "Phase 8, Block " + String.fromCharCode(65 + (i % 6)),
        address: "House " + (10 + i) + ", Street " + ((i % 12) + 1) + ", Phase 8, Islamabad",
        litres,
        slot: i % 2 === 0 ? "Evening" : "Day",
        active: true,
        mapX: 6 + ((i * 37) % 88),
        mapY: 8 + ((i * 53) % 82),
      });
    }
    const deliveries = [];
    for (let back = 6; back >= 1; back--) {
      const date = addDays(today, -back);
      customers.forEach((c, idx) => {
        const notHome = (idx + back) % 17 === 0;
        deliveries.push({
          id: "D-" + date + "-" + c.id,
          date,
          customerId: c.id,
          litres: c.litres,
          status: notHome ? "not_at_home" : "delivered",
          charge: notHome ? 0 : c.litres * PRICE_PER_LITRE,
        });
      });
    }
    const payments = customers.slice(0, 30).map((c, i) => ({
      id: "P" + (i + 1),
      customerId: c.id,
      amount: 1500,
      method: i % 2 ? "Bank" : "Cash",
      date: addDays(today, -2),
    }));
    return {
      version: 1,
      seededFor: today,
      owner: { name: "Shehryar", role: "Owner / Admin" },
      riders: [{ id: "R1", name: "Demo Rider", phone: "0300-0000001", username: "demo.rider", active: true }],
      customers,
      route: { date: today, riderId: "R1", stopIds: customers.map((c) => c.id) },
      deliveries,
      todayMarks: {},
      pendingLocations: [
        { id: "L1", source: "Rider", name: "Demo Customer 76", phone: "0300-0000176", address: "House 88, Street 4, Phase 8, Islamabad", litres: 2, slot: "Day", status: "PendingApproval" },
        { id: "L2", source: "Customer", name: "Demo Customer 77", phone: "0300-0000177", address: "House 91, Street 9, Phase 8, Islamabad", litres: 1, slot: "Evening", status: "PendingApproval" },
      ],
      quantityRequests: [
        { id: "Q1", customerId: "C003", litres: 3, fromDate: addDays(today, 1), status: "PendingApproval" },
      ],
      payments,
      stock: { issued: 125, returnedConfirmed: 0, wasted: 0 },
      notifications: [],
    };
  }

  function plannedLitres(state) {
    return state.customers.filter((c) => c.active).reduce((s, c) => s + c.litres, 0);
  }
  function customerById(state, id) {
    return state.customers.find((c) => c.id === id);
  }
  function markStop(state, customerId, outcome) {
    if (!["delivered", "not_at_home"].includes(outcome)) throw new Error("Invalid outcome");
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    const charge = outcome === "delivered" ? c.litres * PRICE_PER_LITRE : 0;
    state.todayMarks[customerId] = { status: outcome, charge, at: new Date().toISOString() };
    state.notifications.unshift({
      id: "N" + Date.now() + "-" + customerId,
      customerId,
      channel: "WhatsApp + App",
      to: WHATSAPP_DISPLAY,
      text: outcome === "delivered"
        ? "Assalam-o-Alaikum " + c.name + ", your " + c.litres + " L fresh milk has been delivered today. Ameer Hamza Dairy Farm."
        : "Assalam-o-Alaikum " + c.name + ", our rider visited today but you were not at home. No charge has been added. Ameer Hamza Dairy Farm.",
    });
    return state.todayMarks[customerId];
  }
  function billFor(state, customerId) {
    const history = state.deliveries.filter((d) => d.customerId === customerId).reduce((s, d) => s + d.charge, 0);
    const todayCharge = state.todayMarks[customerId] ? state.todayMarks[customerId].charge : 0;
    const paid = state.payments.filter((p) => p.customerId === customerId).reduce((s, p) => s + p.amount, 0);
    return { total: history + todayCharge, paid, outstanding: history + todayCharge - paid };
  }
  function totals(state) {
    const marks = Object.values(state.todayMarks);
    const deliveredToday = marks.filter((m) => m.status === "delivered").length;
    const notHomeToday = marks.filter((m) => m.status === "not_at_home").length;
    const deliveredLitresToday = Object.entries(state.todayMarks)
      .filter(([, m]) => m.status === "delivered")
      .reduce((s, [id]) => s + (customerById(state, id)?.litres || 0), 0);
    const billing = state.customers.reduce((s, c) => s + billFor(state, c.id).total, 0);
    const collected = state.payments.reduce((s, p) => s + p.amount, 0);
    return {
      customers: state.customers.filter((c) => c.active).length,
      plannedLitres: plannedLitres(state),
      deliveredToday, notHomeToday, deliveredLitresToday,
      pendingToday: state.route.stopIds.length - marks.length,
      billing, collected, outstanding: billing - collected,
      stockVariance: state.stock.issued - deliveredLitresToday - state.stock.returnedConfirmed - state.stock.wasted,
    };
  }
  function addLocationRequest(state, data) {
    const req = {
      id: "L" + Date.now(),
      source: data.source || "Rider",
      name: data.name, phone: data.phone, address: data.address,
      litres: Number(data.litres) || 1, slot: data.slot || "Day",
      status: "PendingApproval",
    };
    state.pendingLocations.unshift(req);
    return req;
  }
  function approveLocation(state, id) {
    const req = state.pendingLocations.find((l) => l.id === id);
    if (!req || req.status !== "PendingApproval") return null;
    req.status = "Approved";
    const n = state.customers.length + 1;
    const customer = {
      id: "C" + String(n).padStart(3, "0"), name: req.name, phone: req.phone,
      area: "Phase 8", address: req.address, litres: req.litres, slot: req.slot, active: true,
      mapX: 10 + ((n * 29) % 80), mapY: 10 + ((n * 41) % 75),
    };
    state.customers.push(customer);
    state.route.stopIds.push(customer.id);
    return customer;
  }
  function rejectLocation(state, id) {
    const req = state.pendingLocations.find((l) => l.id === id);
    if (req) req.status = "Rejected";
    return req;
  }
  function addCustomer(state, data) {
    const n = state.customers.length + 1;
    const customer = {
      id: "C" + String(n).padStart(3, "0"), name: data.name, phone: data.phone,
      area: data.area || "Phase 8", address: data.address, litres: Number(data.litres) || 1,
      slot: data.slot || "Day", active: true, mapX: 12 + ((n * 31) % 76), mapY: 12 + ((n * 43) % 70),
    };
    state.customers.push(customer);
    state.route.stopIds.push(customer.id);
    return customer;
  }
  function addRider(state, data) {
    const rider = { id: "R" + (state.riders.length + 1), name: data.name, phone: data.phone, username: data.username, active: true };
    state.riders.push(rider);
    return rider;
  }
  function generateRoute(state) {
    state.route = { date: todayKey(), riderId: state.riders[0]?.id || "R1", stopIds: state.customers.filter((c) => c.active).map((c) => c.id) };
    const day = state.customers.filter((c) => c.active && c.slot === "Day").length;
    return { stops: state.route.stopIds.length, litres: plannedLitres(state), day, evening: state.route.stopIds.length - day };
  }
  function requestQuantityChange(state, customerId, litres) {
    const req = { id: "Q" + Date.now(), customerId, litres: Number(litres), fromDate: addDays(todayKey(), 1), status: "PendingApproval" };
    state.quantityRequests.unshift(req);
    return req;
  }
  function exportBackup(state) {
    return JSON.stringify({ app: "ahdf-demo", exportedAt: new Date().toISOString(), state }, null, 2);
  }
  function importBackup(text) {
    const parsed = JSON.parse(text);
    const state = parsed.state || parsed;
    if (!state || !Array.isArray(state.customers) || !state.owner) throw new Error("Invalid backup file");
    return state;
  }
  function whatsappLink(text) {
    return "https://wa.me/" + WHATSAPP_WA_ME + "?text=" + encodeURIComponent(text);
  }

  return { PRICE_PER_LITRE, WHATSAPP_DISPLAY, WHATSAPP_WA_ME, STORAGE_KEY, seedState, plannedLitres, customerById, markStop, billFor, totals, addLocationRequest, approveLocation, rejectLocation, addCustomer, addRider, generateRoute, requestQuantityChange, exportBackup, importBackup, whatsappLink, money, todayKey };
})();

if (typeof module !== "undefined" && module.exports) module.exports = DemoCore;

if (typeof document !== "undefined") {
  const $ = (s) => document.querySelector(s);
  let state;
  try {
    state = JSON.parse(localStorage.getItem(DemoCore.STORAGE_KEY)) || DemoCore.seedState();
    if (!state.customers) state = DemoCore.seedState();
  } catch { state = DemoCore.seedState(); }
  let role = ["admin", "rider", "customer"].includes(new URLSearchParams(location.search).get("role"))
    ? new URLSearchParams(location.search).get("role") : "admin";
  let selectedCustomer = "C001";

  function save() { localStorage.setItem(DemoCore.STORAGE_KEY, JSON.stringify(state)); }
  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  function barChart(title, rows) {
    const max = Math.max(...rows.map((r) => r.value), 1);
    const bars = rows.map((r, i) => {
      const h = Math.max(4, Math.round((r.value / max) * 90));
      return `<g><rect x="${18 + i * 62}" y="${104 - h}" width="38" height="${h}" rx="5" fill="${r.color || "#157347"}"></rect><text x="${37 + i * 62}" y="120" text-anchor="middle" font-size="9" fill="#43534a">${esc(r.label)}</text><text x="${37 + i * 62}" y="${96 - h}" text-anchor="middle" font-size="10" font-weight="700" fill="#123524">${esc(r.display ?? r.value)}</text></g>`;
    }).join("");
    return `<article class="card chart"><h3>${esc(title)}</h3><svg viewBox="0 0 ${36 + rows.length * 62} 128" role="img" aria-label="${esc(title)}">${bars}</svg></article>`;
  }

  function renderAdmin() {
    const t = DemoCore.totals(state);
    const pending = state.pendingLocations.filter((l) => l.status === "PendingApproval");
    const last7 = [];
    for (let back = 6; back >= 1; back--) {
      const d = new Date(); d.setDate(d.getDate() - back);
      const key = d.toISOString().slice(0, 10);
      last7.push({ label: key.slice(5), value: state.deliveries.filter((x) => x.date === key && x.status === "delivered").length });
    }
    $("#adminView").innerHTML = `
      <div class="kpi-grid">
        <article class="card kpi"><span>Active customers</span><strong>${t.customers}</strong><small>Dummy demo data</small></article>
        <article class="card kpi"><span>Planned milk today</span><strong>${t.plannedLitres} L</strong><small>Rs 230 per litre</small></article>
        <article class="card kpi"><span>Delivered today</span><strong>${t.deliveredToday}</strong><small>${t.notHomeToday} NOT AT HOME · ${t.pendingToday} pending</small></article>
        <article class="card kpi"><span>Outstanding</span><strong>${DemoCore.money(t.outstanding)}</strong><small>Collected ${DemoCore.money(t.collected)}</small></article>
      </div>
      <div class="chart-grid">
        ${barChart("Deliveries — last 6 days", last7)}
        ${barChart("Today by status", [
          { label: "Delivered", value: t.deliveredToday, color: "#157347" },
          { label: "Not home", value: t.notHomeToday, color: "#c0392b" },
          { label: "Pending", value: t.pendingToday, color: "#d9a441" },
        ])}
        ${barChart("Billing (Rs)", [
          { label: "Billed", value: t.billing, display: Math.round(t.billing / 1000) + "k", color: "#1d6fb8" },
          { label: "Collected", value: t.collected, display: Math.round(t.collected / 1000) + "k", color: "#157347" },
          { label: "Outstanding", value: t.outstanding, display: Math.round(t.outstanding / 1000) + "k", color: "#d9a441" },
        ])}
        ${barChart("Milk stock today (L)", [
          { label: "Issued", value: state.stock.issued, color: "#1d6fb8" },
          { label: "Delivered", value: t.deliveredLitresToday, color: "#157347" },
          { label: "Returned", value: state.stock.returnedConfirmed, color: "#6c5ce7" },
          { label: "Variance", value: Math.max(t.stockVariance, 0), color: "#d9a441" },
        ])}
      </div>
      <section class="card">
        <div class="card-head"><h3>Location approvals</h3><span class="pill">${pending.length} pending</span></div>
        ${pending.length ? pending.map((l) => `
          <div class="row-item"><div><strong>${esc(l.name)}</strong><small>${esc(l.source)} · ${esc(l.phone)} · ${l.litres} L · ${esc(l.slot)}</small><small>${esc(l.address)}</small></div>
          <div class="row-actions"><button class="btn small" data-approve="${l.id}">Approve</button><button class="btn small danger" data-reject="${l.id}">Reject</button></div></div>`).join("")
        : "<p class='muted'>No pending location approvals.</p>"}
      </section>
      <div class="two-col">
        <form class="card form" id="addCustomerForm"><h3>Add customer (owner)</h3>
          <label>Customer name<input name="name" required placeholder="Demo Customer"></label>
          <label>Phone<input name="phone" required placeholder="0300-0000000"></label>
          <label>Address<input name="address" required placeholder="House, Street, Phase 8"></label>
          <label>Daily litres<input name="litres" type="number" step="0.5" min="0.5" value="1.5" required></label>
          <label>Delivery time<select name="slot"><option>Day</option><option>Evening</option></select></label>
          <button class="btn" type="submit">Add customer</button>
        </form>
        <form class="card form" id="addRiderForm"><h3>Add rider (owner)</h3>
          <label>Rider name<input name="name" required placeholder="Demo Rider"></label>
          <label>Phone<input name="phone" required placeholder="0300-0000000"></label>
          <label>Username<input name="username" required placeholder="demo.rider2"></label>
          <button class="btn" type="submit">Add rider</button>
          <p class="muted">Riders on record: ${state.riders.map((r) => esc(r.name)).join(", ")}</p>
        </form>
      </div>
      <section class="card">
        <div class="card-head"><h3>Route generation</h3><button class="btn small" id="genRouteBtn">Generate today's route</button></div>
        <p class="muted" id="routeSummary">Route for ${esc(state.route.date)}: ${state.route.stopIds.length} stops · ${t.plannedLitres} L planned.</p>
      </section>
      <section class="card">
        <div class="card-head"><h3>Customers</h3><input id="customerSearch" class="search" placeholder="Search customers"></div>
        <div class="table-wrap"><table><thead><tr><th>Customer</th><th>Phone</th><th>Area</th><th>Litres</th><th>Time</th><th>Bill</th><th>Outstanding</th></tr></thead>
        <tbody id="customerRows"></tbody></table></div>
      </section>
      <section class="card">
        <h3>WhatsApp notifications</h3>
        <p class="muted">Notification number: <strong>${DemoCore.WHATSAPP_DISPLAY}</strong>. Delivery marks create notification previews below. Live WhatsApp Cloud API sending starts after provider credentials are added.</p>
        ${state.notifications.slice(0, 4).map((n) => `<div class="row-item"><div><strong>${esc(n.channel)}</strong><small>${esc(n.text)}</small></div><a class="btn small ghost" target="_blank" rel="noopener" href="${DemoCore.whatsappLink(n.text)}">Open WhatsApp</a></div>`).join("") || "<p class='muted'>No notifications yet. Mark a delivery in the Rider view.</p>"}
      </section>
      <section class="card">
        <h3>Backup &amp; restore (demo data)</h3>
        <p class="muted">Export a backup of the current dummy data, restore it later, or reset back to the original dummy seed.</p>
        <div class="row-actions wrap">
          <button class="btn small" id="exportBtn">Export backup</button>
          <label class="btn small ghost file-btn">Restore backup<input type="file" id="importFile" accept="application/json" hidden></label>
          <button class="btn small danger" id="resetBtn">Reset dummy data</button>
        </div>
        <p class="muted" id="backupStatus" role="status"></p>
      </section>`;
    renderCustomerRows("");
    $("#customerSearch").addEventListener("input", (e) => renderCustomerRows(e.target.value));
    $("#addCustomerForm").addEventListener("submit", (e) => { e.preventDefault(); DemoCore.addCustomer(state, Object.fromEntries(new FormData(e.target))); save(); render(); });
    $("#addRiderForm").addEventListener("submit", (e) => { e.preventDefault(); DemoCore.addRider(state, Object.fromEntries(new FormData(e.target))); save(); render(); });
    $("#genRouteBtn").addEventListener("click", () => { const s = DemoCore.generateRoute(state); save(); $("#routeSummary").textContent = `Route generated: ${s.stops} stops · ${s.litres} L · ${s.day} day / ${s.evening} evening.`; });
    $("#exportBtn").addEventListener("click", () => {
      const blob = new Blob([DemoCore.exportBackup(state)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "ahdf-demo-backup.json"; a.click(); URL.revokeObjectURL(a.href);
      $("#backupStatus").textContent = "Backup exported.";
    });
    $("#importFile").addEventListener("change", async (e) => {
      try { state = DemoCore.importBackup(await e.target.files[0].text()); save(); render(); }
      catch { $("#backupStatus").textContent = "That file is not a valid demo backup."; }
    });
    $("#resetBtn").addEventListener("click", () => { state = DemoCore.seedState(); save(); render(); });
    document.querySelectorAll("[data-approve]").forEach((b) => b.addEventListener("click", () => { DemoCore.approveLocation(state, b.dataset.approve); save(); render(); }));
    document.querySelectorAll("[data-reject]").forEach((b) => b.addEventListener("click", () => { DemoCore.rejectLocation(state, b.dataset.reject); save(); render(); }));
  }
  function renderCustomerRows(q) {
    const rows = state.customers.filter((c) => (c.name + c.phone + c.area).toLowerCase().includes(q.toLowerCase())).slice(0, 30);
    $("#customerRows").innerHTML = rows.map((c) => { const b = DemoCore.billFor(state, c.id); return `<tr><td>${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${esc(c.area)}</td><td>${c.litres} L</td><td>${esc(c.slot)}</td><td>${DemoCore.money(b.total)}</td><td>${DemoCore.money(b.outstanding)}</td></tr>`; }).join("");
  }

  function renderRider() {
    const stops = state.route.stopIds.map((id) => DemoCore.customerById(state, id)).filter(Boolean);
    const next = stops.find((c) => !state.todayMarks[c.id]);
    const pts = stops.map((c) => `${c.mapX},${c.mapY}`).join(" ");
    $("#riderView").innerHTML = `
      <section class="card">
        <div class="card-head"><h3>Route map — ${esc(state.route.date)}</h3><span class="pill">${stops.length} stops</span></div>
        <svg class="route-map" viewBox="0 0 100 100" role="img" aria-label="Route map">
          <rect x="0" y="0" width="100" height="100" fill="#eef6f0"></rect>
          <polyline points="${pts}" fill="none" stroke="#157347" stroke-width="0.8" stroke-dasharray="2 1.4"></polyline>
          ${stops.map((c, i) => { const m = state.todayMarks[c.id]; const fill = m ? (m.status === "delivered" ? "#157347" : "#c0392b") : (next && c.id === next.id ? "#d9a441" : "#8aa79a"); return `<circle cx="${c.mapX}" cy="${c.mapY}" r="${next && c.id === next.id ? 2.4 : 1.5}" fill="${fill}"><title>${i + 1}. ${esc(c.name)}</title></circle>`; }).join("")}
        </svg>
        <p class="muted">${next ? "Next stop: <strong>" + esc(next.name) + "</strong> · " + next.litres + " L · " + esc(next.slot) : "All stops completed for today."}</p>
      </section>
      <section class="card">
        <h3>Today's stops</h3>
        <div class="stop-list">
        ${stops.map((c, i) => { const m = state.todayMarks[c.id]; return `
          <div class="row-item ${next && c.id === next.id ? "next" : ""}">
            <div><strong>${i + 1}. ${esc(c.name)}</strong><small>${esc(c.address)} · ${c.litres} L · ${esc(c.slot)}</small>
            <small>${m ? (m.status === "delivered" ? "Delivered · " + DemoCore.money(m.charge) : "NOT AT HOME · Rs 0") : "Pending"}</small></div>
            <div class="row-actions">
              <button class="btn small" data-mark="${c.id}|delivered">Delivered</button>
              <button class="btn small danger" data-mark="${c.id}|not_at_home">Not at home</button>
              <a class="btn small ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}">Directions</a>
            </div>
          </div>`; }).join("")}
        </div>
      </section>
      <form class="card form" id="riderLocationForm">
        <h3>Add customer location (field)</h3>
        <p class="muted">Ask the customer for details, add the location here, and it goes to Shehryar for approval.</p>
        <label>Customer name<input name="name" required></label>
        <label>Phone<input name="phone" required></label>
        <label>Address<input name="address" required></label>
        <label>Daily litres<input name="litres" type="number" step="0.5" min="0.5" value="1.5" required></label>
        <label>Delivery time<select name="slot"><option>Day</option><option>Evening</option></select></label>
        <button class="btn" type="submit">Send for owner approval</button>
        <p class="muted" id="riderLocStatus" role="status"></p>
      </form>`;
    document.querySelectorAll("[data-mark]").forEach((b) => b.addEventListener("click", () => { const [id, outcome] = b.dataset.mark.split("|"); DemoCore.markStop(state, id, outcome); save(); render(); }));
    $("#riderLocationForm").addEventListener("submit", (e) => {
      e.preventDefault();
      DemoCore.addLocationRequest(state, { ...Object.fromEntries(new FormData(e.target)), source: "Rider" });
      save(); render(); $("#riderLocStatus").textContent = "Location sent to Shehryar for approval.";
    });
  }

  function renderCustomer() {
    const c = DemoCore.customerById(state, selectedCustomer) || state.customers[0];
    selectedCustomer = c.id;
    const bill = DemoCore.billFor(state, c.id);
    const history = state.deliveries.filter((d) => d.customerId === c.id).slice(-8).reverse();
    const myNotes = state.notifications.filter((n) => n.customerId === c.id).slice(0, 4);
    $("#customerView").innerHTML = `
      <section class="card">
        <div class="card-head"><h3>Customer view</h3>
        <select id="customerPicker" class="search">${state.customers.map((x) => `<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div>
        <p class="muted">${esc(c.address)} · ${c.litres} L daily · ${esc(c.slot)} delivery · ${esc(c.phone)}</p>
      </section>
      <div class="kpi-grid">
        <article class="card kpi"><span>Bill this period</span><strong>${DemoCore.money(bill.total)}</strong><small>Rs 230 per litre · NOT AT HOME Rs 0</small></article>
        <article class="card kpi"><span>Paid</span><strong>${DemoCore.money(bill.paid)}</strong><small>Received by owner</small></article>
        <article class="card kpi"><span>Outstanding</span><strong>${DemoCore.money(bill.outstanding)}</strong><small>Pay anytime — no late fee</small></article>
      </div>
      <section class="card"><h3>Recent deliveries</h3>
        ${history.map((d) => `<div class="row-item"><div><strong>${esc(d.date)}</strong><small>${d.litres} L</small></div><span class="pill ${d.status === "delivered" ? "ok" : "bad"}">${d.status === "delivered" ? "Delivered · " + DemoCore.money(d.charge) : "NOT AT HOME · Rs 0"}</span></div>`).join("")}
      </section>
      <form class="card form" id="qtyForm"><h3>Change quantity</h3>
        <p class="muted">Quantity changes and extra milk need one-day notice. Your request goes to the owner for approval.</p>
        <label>New daily litres<input name="litres" type="number" step="0.5" min="0.5" value="${c.litres}" required></label>
        <button class="btn" type="submit">Send request</button>
        <p class="muted" id="qtyStatus" role="status"></p>
      </form>
      <section class="card"><h3>Notifications</h3>
        <p class="muted">Delivery notifications are sent on WhatsApp (${DemoCore.WHATSAPP_DISPLAY}) and in the app.</p>
        ${myNotes.map((n) => `<div class="row-item"><div><small>${esc(n.text)}</small></div><a class="btn small ghost" target="_blank" rel="noopener" href="${DemoCore.whatsappLink(n.text)}">WhatsApp</a></div>`).join("") || "<p class='muted'>No notifications yet for this customer.</p>"}
      </section>`;
    $("#customerPicker").addEventListener("change", (e) => { selectedCustomer = e.target.value; render(); });
    $("#qtyForm").addEventListener("submit", (e) => { e.preventDefault(); DemoCore.requestQuantityChange(state, c.id, new FormData(e.target).get("litres")); save(); $("#qtyStatus").textContent = "Request sent. It applies from tomorrow after owner approval."; });
  }

  function render() {
    document.querySelectorAll("[data-role-tab]").forEach((b) => b.classList.toggle("active", b.dataset.roleTab === role));
    $("#adminView").hidden = role !== "admin";
    $("#riderView").hidden = role !== "rider";
    $("#customerView").hidden = role !== "customer";
    if (role === "admin") renderAdmin();
    if (role === "rider") renderRider();
    if (role === "customer") renderCustomer();
    save();
  }
  document.querySelectorAll("[data-role-tab]").forEach((b) => b.addEventListener("click", () => { role = b.dataset.roleTab; render(); }));
  render();
}
