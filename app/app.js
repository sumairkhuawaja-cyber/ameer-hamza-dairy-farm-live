"use strict";
/* Ameer Hamza Dairy Farm — delivery management product. One shared store drives Admin, Rider and Customer. */
const DemoCore = (() => {
  const PRICE_PER_LITRE = 230;
  const WHATSAPP_DISPLAY = "0304 0200070";
  const WHATSAPP_WA_ME = "923040200070";
  const STORAGE_KEY = "ahdf_app_v3";
  const VERSION = 3;

  let _uidCounter = 0;
  function uid(prefix) { _uidCounter += 1; return prefix + Date.now().toString(36) + "-" + _uidCounter + "-" + Math.floor(Math.random() * 9999); }
  function todayKey(d = new Date()) { return d.toISOString().slice(0, 10); }
  function addDays(key, n) { const d = new Date(key + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return todayKey(d); }
  function money(n) { return "Rs " + Number(n || 0).toLocaleString("en-PK", { maximumFractionDigits: 0 }); }
  function dateLabel(key) {
    const d = new Date(key + "T00:00:00Z");
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  }

  const FIRST = ["Ahmed","Fatima","Muhammad","Ayesha","Ali","Maryam","Hassan","Zainab","Usman","Hira","Bilal","Amna","Hamza","Noor","Omar","Sana","Yusuf","Iqra","Talha","Mahnoor","Saad","Anum","Danish","Rabia","Fahad"];
  const LAST = ["Raza","Khan","Ahmed","Malik","Hussain","Shah","Iqbal","Butt","Chaudhry","Aslam","Farooq","Nawaz","Akhtar","Mehmood","Siddiqui","Qureshi","Awan","Bhatti","Gillani","Hashmi","Sheikh","Rana","Dar","Mirza","Baig"];
  const PREFIX = ["0300","0301","0321","0333","0345","0312","0305","0336"];

  function seedState() {
    const today = todayKey();
    const litresPlan = [];
    for (let i = 0; i < 10; i++) litresPlan.push(3);
    for (let i = 0; i < 20; i++) litresPlan.push(2);
    for (let i = 0; i < 20; i++) litresPlan.push(1.5);
    for (let i = 0; i < 25; i++) litresPlan.push(1);
    const customers = [];
    for (let i = 0; i < 75; i++) {
      const name = FIRST[i % 25] + " " + LAST[(i * 3 + Math.floor(i / 25) * 7) % 25];
      const block = String.fromCharCode(65 + (i % 6));
      const street = (i % 14) + 1;
      const house = 3 + ((i * 7) % 96);
      customers.push({
        id: "C" + String(i + 1).padStart(3, "0"),
        name,
        phone: PREFIX[i % PREFIX.length] + "-" + String(1000000 + ((i * 137913) % 8999999)),
        area: "Phase 8, Block " + block,
        address: "House " + house + ", Street " + street + ", Block " + block + ", Phase 8, Islamabad",
        litres: litresPlan[i],
        slot: i % 3 === 2 ? "Evening" : "Day",
        active: true,
        notes: [],
        deliveryNote: "",
        pendingPlan: null,
        extraMilk: null,
        pauseFrom: null,
        pauseTo: null,
        notifPrefs: { whatsapp: true, app: true },
        joined: addDays(today, -(20 + (i % 40))),
        mapX: 8 + ((i * 29) % 84),
        mapY: 8 + ((i * 41) % 82),
      });
    }
    const routeStops = [...customers].sort((a, b) => a.area.localeCompare(b.area) || a.address.localeCompare(b.address)).map((c) => c.id);
    const deliveries = [];
    for (let back = 14; back >= 1; back--) {
      const date = addDays(today, -back);
      customers.forEach((c, idx) => {
        const notHome = (idx * 3 + back) % 23 === 0;
        deliveries.push({
          id: "D-" + date + "-" + c.id, date, customerId: c.id, litres: c.litres,
          status: notHome ? "not_at_home" : "delivered",
          charge: notHome ? 0 : c.litres * PRICE_PER_LITRE,
          time: c.slot === "Day" ? "07:" + String(10 + (idx % 45)).padStart(2, "0") : "18:" + String(10 + (idx % 45)).padStart(2, "0"),
        });
      });
    }
    const todayMarks = {};
    routeStops.slice(0, 20).forEach((id, i) => {
      const c = customers.find((x) => x.id === id);
      const outcome = i === 6 || i === 13 ? "not_at_home" : "delivered";
      todayMarks[id] = { status: outcome, charge: outcome === "delivered" ? c.litres * PRICE_PER_LITRE : 0, at: today + "T07:4" + (i % 10) + ":00" };
      deliveries.push({ id: "D-" + today + "-" + id, date: today, customerId: id, litres: c.litres, status: outcome, charge: todayMarks[id].charge, time: "07:4" + (i % 10) });
    });
    const payments = [];
    customers.forEach((c, i) => {
      if (i % 4 === 3) return;
      const bill14 = deliveries.filter((d) => d.customerId === c.id && d.date < today).reduce((s, d) => s + d.charge, 0);
      const part = i % 3 === 0 ? bill14 : Math.round(bill14 * 0.55);
      if (part > 0) payments.push({ id: "P" + (payments.length + 1), customerId: c.id, amount: part, method: i % 2 ? "Bank transfer" : "Cash", date: addDays(today, -(1 + (i % 5))), receivedBy: "Shehriyaar" });
    });
    const state = {
      version: VERSION,
      seededFor: today,
      owner: { name: "Shehriyaar", role: "Owner / Admin", phone: "0304 0200070", email: "" },
      accounts: [
        { username: "shehriyaar.owner", role: "admin", refId: "owner", displayName: "Shehriyaar", passwordHash: null },
        { username: "ameerhamza.rider", role: "rider", refId: "R1", displayName: "Imran Shahid", passwordHash: null },
        { username: "ameerhamza.customer", role: "customer", refId: customers[10].id, displayName: customers[10].name, passwordHash: null },
      ],
      riders: [{ id: "R1", name: "Imran Shahid", phone: "0301-2345678", username: "imran.shahid", active: true, vehicle: "Honda CD 70 · RWP-4821" }],
      customers,
      route: { date: today, riderId: "R1", stopIds: routeStops, published: true },
      deliveries,
      todayMarks,
      pendingLocations: [
        { id: "L1", source: "Rider", name: "Kashif Mehmood", phone: "0333-5512098", address: "House 41, Street 6, Block D, Phase 8, Islamabad", litres: 2, slot: "Day", status: "PendingApproval", at: addDays(today, -1) },
        { id: "L2", source: "Customer", name: "Shazia Parveen", phone: "0345-9073312", address: "House 12, Street 11, Block B, Phase 8, Islamabad", litres: 1.5, slot: "Evening", status: "PendingApproval", at: today },
        { id: "L3", source: "Rider", name: "Adnan Yousaf", phone: "0321-6642087", address: "House 73, Street 3, Block E, Phase 8, Islamabad", litres: 1, slot: "Day", status: "PendingApproval", at: today },
      ],
      quantityRequests: [
        { id: "Q1", customerId: "C008", litres: 2.5, slot: null, fromDate: addDays(today, 1), status: "PendingApproval", at: today },
        { id: "Q2", customerId: "C021", litres: 1, slot: "Evening", fromDate: addDays(today, 2), status: "PendingApproval", at: today },
      ],
      complaints: [
        { id: "CMP1", customerId: routeStops[4], deliveryId: "D-" + addDays(today, -1) + "-" + routeStops[4], message: "Milk quantity looked less than usual yesterday.", status: "Open", at: today },
      ],
      requests: [
        { id: "REQ1", fromRole: "rider", fromId: "R1", fromName: "Imran Shahid", type: "Route issue", message: "Street 7, Block C is blocked today. I will complete those stops from Street 8 side.", status: "Pending", reply: "", at: today, link: null },
        { id: "REQ2", fromRole: "customer", fromId: customers[10].id, fromName: customers[10].name, type: "General message", message: "Please deliver after 8 in the morning tomorrow if possible.", status: "Pending", reply: "", at: today, link: null },
      ],
      payments,
      paymentProofs: [
        { id: "PP1", customerId: customers[10].id, amount: 1500, method: "Bank transfer", note: "Paid from my bank account today.", status: "Pending", at: today },
      ],
      invoices: [],
      stock: { issued: 125, returnedConfirmed: 0, returnPending: 0, wasted: 0 },
      settings: { pricePerLitre: 230, whatsapp: "0304 0200070", slots: ["Day", "Evening"], complaintWindowDays: 1, monitoringPhase: true, terms: "Pay anytime — no late fee" },
      setupChecklist: [
        { id: "owner-contact", label: "Owner mobile & email", done: false, note: "Add Shehriyaar's mobile and email in Settings" },
        { id: "rider-details", label: "Real rider name, mobile & username", done: false, note: "Update the rider record and login when confirmed" },
        { id: "customer-list", label: "70–80 customer list", done: false, note: "Import the real customer list by CSV" },
        { id: "expense-list", label: "Delivery expense list", done: false, note: "Add when the expense list is provided" },
        { id: "cutoff-time", label: "Quantity-change cutoff time", done: false, note: "One-day notice rule is active" },
        { id: "bank-details", label: "Bank details for bills", done: false, note: "Not printed on bills for now" },
      ],
      selfServiceEvents: [],
      closeCheck: { deliveriesLocked: false, stockReviewed: false, backupTaken: false },
      notifications: [
        { id: "N-seed-1", customerId: routeStops[0], channel: "WhatsApp + App", text: "Your fresh milk has been delivered today. Ameer Hamza Dairy Farm.", at: today, read: false },
        { id: "N-seed-2", customerId: routeStops[6], channel: "WhatsApp + App", text: "Our rider visited today but you were not at home. No charge has been added.", at: today, read: false },
      ],
      audit: [
        { id: "A1", text: "Route published for " + dateLabel(today) + " · 75 stops · 125 L", kind: "blue", at: today },
        { id: "A2", text: "Imran Shahid started today's route", kind: "ok", at: today },
      ],
    };
    generateBills(state);
    return state;
  }

  function audit(state, text, kind = "ok", actor = "System") {
    state.audit.unshift({ id: uid("A"), text, kind, actor, at: todayKey() });
    state.audit = state.audit.slice(0, 80);
  }
  function price(state) { return (state.settings && state.settings.pricePerLitre) || PRICE_PER_LITRE; }
  function notify(state, customerId, text) {
    state.notifications.unshift({ id: uid("N"), customerId, channel: "WhatsApp + App", text, at: todayKey(), read: false });
  }
  function customerById(state, id) { return state.customers.find((c) => c.id === id); }
  function plannedLitres(state) { return state.customers.filter((c) => c.active).reduce((s, c) => s + c.litres, 0); }
  function cycleStart(state) { return addDays(todayKey(), -14); }

  function markStop(state, customerId, outcome, note) {
    if (!["delivered", "not_at_home"].includes(outcome)) throw new Error("Invalid outcome");
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    const today = todayKey();
    const litresToday = effectiveLitres(c, today);
    const charge = outcome === "delivered" ? litresToday * price(state) : 0;
    state.todayMarks[customerId] = { status: outcome, charge, litres: litresToday, note: note || "", at: new Date().toISOString() };
    const did = "D-" + today + "-" + customerId;
    const existing = state.deliveries.find((d) => d.id === did);
    const rec = { id: did, date: today, customerId, litres: litresToday, status: outcome, charge, note: note || "", time: new Date().toTimeString().slice(0, 5) };
    if (existing) Object.assign(existing, rec); else state.deliveries.push(rec);
    notify(state, customerId, outcome === "delivered"
      ? "Assalam-o-Alaikum " + c.name + ", your " + litresToday + " L fresh milk has been delivered today. Ameer Hamza Dairy Farm."
      : "Assalam-o-Alaikum " + c.name + ", our rider visited today but you were not at home. No charge has been added. Ameer Hamza Dairy Farm.");
    audit(state, (outcome === "delivered" ? "Delivered " : "NOT AT HOME ") + litresToday + " L · " + c.name + (note ? " · Note: " + note : ""), outcome === "delivered" ? "ok" : "red", state.riders[0] ? state.riders[0].name : "Rider");
    return state.todayMarks[customerId];
  }
  function billFor(state, customerId) {
    const from = cycleStart(state);
    const total = state.deliveries.filter((d) => d.customerId === customerId && d.date >= from).reduce((s, d) => s + d.charge, 0);
    const paid = state.payments.filter((p) => p.customerId === customerId).reduce((s, p) => s + p.amount, 0);
    const litres = state.deliveries.filter((d) => d.customerId === customerId && d.date >= from && d.status === "delivered").reduce((s, d) => s + d.litres, 0);
    const notHome = state.deliveries.filter((d) => d.customerId === customerId && d.date >= from && d.status === "not_at_home").length;
    return { total, paid, outstanding: total - paid, litres, notHome };
  }
  function generateBills(state, notifyCustomers = false) {
    state.invoices = state.customers.filter((c) => c.active).map((c) => {
      const b = billFor(state, c.id);
      return { id: "INV-" + c.id, customerId: c.id, total: b.total, paid: b.paid, outstanding: b.outstanding, status: b.outstanding <= 0 ? "Paid" : b.paid > 0 ? "Partially paid" : "Unpaid", date: todayKey() };
    });
    if (notifyCustomers) {
      state.invoices.filter((i) => i.outstanding > 0).forEach((i) => notify(state, i.customerId, "Your Ameer Hamza Dairy Farm milk bill is ready. Outstanding: " + money(i.outstanding) + ". Pay anytime — no late fee."));
    }
    audit(state, "Bills generated for " + state.invoices.length + " customers", "blue", state.owner ? state.owner.name : "Owner");
    return state.invoices;
  }
  function recordPayment(state, customerId, amount, method) {
    const amt = Number(amount);
    if (!customerById(state, customerId)) throw new Error("Customer not found");
    if (!amt || amt <= 0) throw new Error("Enter a valid amount");
    const p = { id: uid("P"), customerId, amount: amt, method: method || "Cash", date: todayKey(), receivedBy: state.owner ? state.owner.name : "Shehriyaar" };
    state.payments.unshift(p);
    const inv = state.invoices.find((i) => i.customerId === customerId);
    if (inv) { const b = billFor(state, customerId); inv.paid = b.paid; inv.outstanding = b.outstanding; inv.total = b.total; inv.status = b.outstanding <= 0 ? "Paid" : "Partially paid"; }
    notify(state, customerId, "Payment of " + money(amt) + " received by Ameer Hamza Dairy Farm. Thank you.");
    audit(state, "Payment " + money(amt) + " received · " + customerById(state, customerId).name, "ok", state.owner ? state.owner.name : "Owner");
    return p;
  }
  function totals(state) {
    const marks = Object.values(state.todayMarks);
    const deliveredToday = marks.filter((m) => m.status === "delivered").length;
    const notHomeToday = marks.filter((m) => m.status === "not_at_home").length;
    const deliveredLitresToday = state.deliveries.filter((d) => d.date === todayKey() && d.status === "delivered").reduce((s, d) => s + d.litres, 0);
    const billing = state.customers.reduce((s, c) => s + billFor(state, c.id).total, 0);
    const collected = state.payments.reduce((s, p) => s + p.amount, 0);
    return {
      customers: state.customers.filter((c) => c.active).length,
      plannedLitres: plannedLitres(state),
      deliveredToday, notHomeToday, deliveredLitresToday,
      pendingToday: state.route.stopIds.length - marks.length,
      billing, collected, outstanding: billing - collected,
      stockVariance: state.stock.issued - deliveredLitresToday - state.stock.returnedConfirmed - state.stock.wasted,
      pendingApprovals: state.pendingLocations.filter((l) => l.status === "PendingApproval").length + state.quantityRequests.filter((q) => q.status === "PendingApproval").length + state.complaints.filter((c) => c.status === "Open").length,
    };
  }
  function dailySeries(state, days = 14) {
    const out = [];
    for (let back = days - 1; back >= 0; back--) {
      const date = addDays(todayKey(), -back);
      const ds = state.deliveries.filter((d) => d.date === date);
      out.push({ date, label: dateLabel(date).split(" ").slice(1).join(" "), delivered: ds.filter((d) => d.status === "delivered").length, notHome: ds.filter((d) => d.status === "not_at_home").length, litres: ds.filter((d) => d.status === "delivered").reduce((s, d) => s + d.litres, 0) });
    }
    return out;
  }
  function isPausedOn(c, date) { return c.pauseFrom && c.pauseTo && date >= c.pauseFrom && date <= c.pauseTo; }
  function effectiveLitres(c, date) {
    let litres = c.litres;
    if (c.pendingPlan && date >= c.pendingPlan.fromDate) litres = c.pendingPlan.litres;
    if (c.extraMilk && c.extraMilk.date === date) litres += c.extraMilk.litres;
    return litres;
  }
  function generateRoute(state) {
    const today = todayKey();
    state.customers.forEach((c) => {
      if (c.pendingPlan && today >= c.pendingPlan.fromDate) { c.litres = c.pendingPlan.litres; if (c.pendingPlan.slot) c.slot = c.pendingPlan.slot; c.pendingPlan = null; }
    });
    const active = state.customers.filter((c) => c.active && !(c.skipNext && (!c.skipDate || c.skipDate <= today)) && !isPausedOn(c, today));
    state.customers.forEach((c) => { if (c.skipNext && (!c.skipDate || c.skipDate <= today)) { c.skipNext = false; c.skipDate = null; } });
    const routeLitres = active.reduce((s, c) => s + effectiveLitres(c, today), 0);
    state.route = { date: todayKey(), riderId: state.riders.find((r) => r.active)?.id || "R1", stopIds: [...active].sort((a, b) => a.area.localeCompare(b.area) || a.address.localeCompare(b.address)).map((c) => c.id), published: false, finished: false };
    audit(state, "Route generated · " + state.route.stopIds.length + " stops · " + routeLitres + " L", "blue", state.owner ? state.owner.name : "Owner");
    return { stops: state.route.stopIds.length, litres: routeLitres, day: active.filter((c) => c.slot === "Day").length, evening: active.filter((c) => c.slot === "Evening").length };
  }
  function tomorrowForecast(state) {
    const date = addDays(todayKey(), 1);
    let litres = 0, stops = 0, dayLitres = 0, eveningLitres = 0;
    state.customers.filter((c) => c.active).forEach((c) => {
      if ((c.skipNext && (!c.skipDate || c.skipDate === date)) || isPausedOn(c, date)) return;
      const slot = c.pendingPlan && date >= c.pendingPlan.fromDate && c.pendingPlan.slot ? c.pendingPlan.slot : c.slot;
      const l = effectiveLitres(c, date);
      litres += l; stops++;
      if (slot === "Evening") eveningLitres += l; else dayLitres += l;
    });
    return { date, litres, stops, dayLitres, eveningLitres };
  }
  function finishRoute(state) {
    state.route.finished = true;
    const t = totals(state);
    audit(state, "Route finished · " + t.deliveredToday + " delivered · " + t.notHomeToday + " not at home · " + t.deliveredLitresToday + " L", "ok", state.riders[0] ? state.riders[0].name : "Rider");
    return state.route;
  }
  function publishRoute(state) {
    state.route.published = true;
    audit(state, "Route published to rider · " + state.route.stopIds.length + " stops", "ok", state.owner ? state.owner.name : "Owner");
    return state.route;
  }
  function addLocationRequest(state, data) {
    const req = { id: uid("L"), source: data.source || "Rider", customerId: data.customerId || null, name: data.name, phone: data.phone, address: data.address, litres: Number(data.litres) || 1, slot: data.slot || "Day", status: "PendingApproval", at: todayKey() };
    state.pendingLocations.unshift(req);
    audit(state, "New location submitted by " + req.source + " · " + req.name, "amber", req.source === "Customer" ? req.name : (state.riders[0] ? state.riders[0].name : "Rider"));
    return req;
  }
  function approveLocation(state, id) {
    const req = state.pendingLocations.find((l) => l.id === id);
    if (!req || req.status !== "PendingApproval") return null;
    req.status = "Approved";
    if (req.customerId) {
      const existing = customerById(state, req.customerId);
      if (existing) {
        existing.address = req.address;
        if (!state.route.stopIds.includes(existing.id)) state.route.stopIds.push(existing.id);
        notify(state, existing.id, "Your delivery location has been approved and updated on the route.");
        audit(state, "Location approved · " + existing.name + " address updated", "ok", state.owner ? state.owner.name : "Owner");
        return existing;
      }
    }
    const n = state.customers.length + 1;
    const customer = { id: "C" + String(n).padStart(3, "0"), name: req.name, phone: req.phone, area: "Phase 8", address: req.address, litres: req.litres, slot: req.slot, active: true, notes: [], deliveryNote: "", pendingPlan: null, extraMilk: null, pauseFrom: null, pauseTo: null, notifPrefs: { whatsapp: true, app: true }, joined: todayKey(), mapX: 10 + ((n * 29) % 80), mapY: 10 + ((n * 41) % 75) };
    state.customers.push(customer);
    if (!state.route.stopIds.includes(customer.id)) state.route.stopIds.push(customer.id);
    notify(state, customer.id, "Welcome to Ameer Hamza Dairy Farm. Your delivery location has been approved.");
    audit(state, "Location approved · " + customer.name + " added to route", "ok", state.owner ? state.owner.name : "Owner");
    return customer;
  }
  function rejectLocation(state, id) {
    const req = state.pendingLocations.find((l) => l.id === id);
    if (req) {
      req.status = "Rejected";
      if (req.customerId) notify(state, req.customerId, "Your location change could not be approved. Your current delivery address remains active.");
      audit(state, "Location rejected · " + req.name, "red", state.owner ? state.owner.name : "Owner");
    }
    return req;
  }
  function addCustomer(state, data) {
    const n = state.customers.length + 1;
    const customer = { id: "C" + String(n).padStart(3, "0"), name: data.name, phone: data.phone, area: data.area || "Phase 8", address: data.address, litres: Number(data.litres) || 1, slot: data.slot || "Day", active: true, notes: [], deliveryNote: "", pendingPlan: null, extraMilk: null, pauseFrom: null, pauseTo: null, notifPrefs: { whatsapp: true, app: true }, joined: todayKey(), mapX: 12 + ((n * 31) % 76), mapY: 12 + ((n * 43) % 70) };
    state.customers.push(customer);
    if (!state.route.stopIds.includes(customer.id)) state.route.stopIds.push(customer.id);
    audit(state, "Customer added by owner · " + customer.name, "ok", state.owner ? state.owner.name : "Owner");
    return customer;
  }
  function editCustomer(state, id, data, actor) {
    const c = customerById(state, id);
    if (!c) throw new Error("Customer not found");
    if (data.name) c.name = data.name;
    if (data.phone) c.phone = data.phone;
    if (data.address) c.address = data.address;
    if (data.litres) c.litres = Number(data.litres);
    if (data.slot) c.slot = data.slot;
    if (typeof data.active === "boolean") c.active = data.active;
    audit(state, "Customer updated · " + c.name, "blue", actor || (state.owner ? state.owner.name : "Owner"));
    return c;
  }
  function createAccount(state, data) {
    const username = String(data.username || "").trim();
    if (!username) throw new Error("Enter a username.");
    if (findAccount(state, username)) throw new Error("That username already exists.");
    if (!["rider", "customer"].includes(data.role)) throw new Error("Choose Rider or Customer.");
    const ref = data.role === "rider" ? state.riders.find((r) => r.id === data.refId) : customerById(state, data.refId);
    if (!ref) throw new Error("Choose the rider or customer record first.");
    const account = { username, role: data.role, refId: data.refId, displayName: ref.name, passwordHash: null };
    state.accounts.push(account);
    audit(state, "Login account created · " + username + " · " + ref.name, "ok", state.owner ? state.owner.name : "Owner");
    return account;
  }
  function resetAccountPassword(state, username) {
    const acc = findAccount(state, username);
    if (!acc) throw new Error("Account not found.");
    acc.passwordHash = null;
    audit(state, "Password reset requested · " + acc.username + " (new password will be set at next sign-in)", "amber", state.owner ? state.owner.name : "Owner");
    return acc;
  }
  function addRider(state, data) {
    const rider = { id: "R" + (state.riders.length + 1), name: data.name, phone: data.phone, username: data.username, active: true, vehicle: data.vehicle || "—" };
    state.riders.push(rider);
    if (data.username && !findAccount(state, data.username)) {
      state.accounts.push({ username: data.username, role: "rider", refId: rider.id, displayName: rider.name, passwordHash: null });
    }
    audit(state, "Rider added · " + rider.name, "ok", state.owner ? state.owner.name : "Owner");
    return rider;
  }
  function requestQuantityChange(state, customerId, litres, fromDate, slot) {
    const min = addDays(todayKey(), 1);
    if (!fromDate || fromDate < min) throw new Error("One-day notice is required. Choose tomorrow or a later date.");
    const req = { id: uid("Q"), customerId, litres: Number(litres), slot: slot || null, fromDate, status: "PendingApproval", at: todayKey() };
    state.quantityRequests.unshift(req);
    audit(state, "Quantity change requested · " + (customerById(state, customerId)?.name || customerId), "amber");
    return req;
  }
  function approveQuantityRequest(state, id) {
    const req = state.quantityRequests.find((q) => q.id === id);
    if (!req || req.status !== "PendingApproval") return null;
    req.status = "Approved";
    const c = customerById(state, req.customerId);
    if (c) c.pendingPlan = { litres: req.litres, slot: req.slot || c.slot, fromDate: req.fromDate };
    notify(state, req.customerId, "Your milk plan change to " + req.litres + " L has been approved from " + dateLabel(req.fromDate) + ".");
    audit(state, "Quantity change approved · " + (c ? c.name : req.customerId) + " · " + req.litres + " L from " + dateLabel(req.fromDate), "ok", state.owner ? state.owner.name : "Owner");
    return req;
  }
  function rejectQuantityRequest(state, id) {
    const req = state.quantityRequests.find((q) => q.id === id);
    if (req) { req.status = "Rejected"; notify(state, req.customerId, "Your quantity change request could not be approved. Please contact the farm on WhatsApp."); }
    return req;
  }
  function fileComplaint(state, customerId, deliveryId, message) {
    const d = state.deliveries.find((x) => x.id === deliveryId && x.customerId === customerId);
    if (!d) throw new Error("Delivery not found");
    const age = Math.round((new Date(todayKey() + "T00:00:00Z") - new Date(d.date + "T00:00:00Z")) / 86400000);
    const windowDays = state.settings && state.settings.complaintWindowDays !== undefined ? Number(state.settings.complaintWindowDays) : 1;
    if (age > windowDays) throw new Error("Complaints can only be filed within " + windowDays + " day(s) of delivery. This delivery is outside the complaint window.");
    const cmp = { id: uid("CMP"), customerId, deliveryId, message: message || "Delivery concern", status: "Open", at: todayKey() };
    state.complaints.unshift(cmp);
    audit(state, "Complaint filed · " + (customerById(state, customerId)?.name || customerId), "amber");
    return cmp;
  }
  function resolveComplaint(state, id) {
    const cmp = state.complaints.find((c) => c.id === id);
    if (cmp) { cmp.status = "Resolved"; notify(state, cmp.customerId, "Your delivery complaint has been reviewed and resolved. Thank you for informing us."); }
    return cmp;
  }
  function stockIssue(state, litres) { state.stock.issued = Number(litres) || state.stock.issued; audit(state, "Milk issued to rider · " + state.stock.issued + " L", "blue"); return state.stock; }
  function stockReportReturn(state, litres) { state.stock.returnPending = Number(litres) || 0; audit(state, "Rider reported returned milk · " + state.stock.returnPending + " L (awaiting owner confirmation)", "amber"); return state.stock; }
  function stockConfirmReturn(state) { state.stock.returnedConfirmed += state.stock.returnPending; audit(state, "Owner confirmed returned milk · " + state.stock.returnPending + " L", "ok"); state.stock.returnPending = 0; return state.stock; }
  function stockWaste(state, litres) { state.stock.wasted += Number(litres) || 0; audit(state, "Wasted milk recorded · " + litres + " L", "red"); return state.stock; }
  function markNotificationRead(state, id) { const n = state.notifications.find((x) => x.id === id); if (n) n.read = true; return n; }
  function notifyRider(state, riderId, text) {
    state.notifications.unshift({ id: uid("N"), riderId, customerId: null, channel: "App", text, at: todayKey(), read: false });
  }
  function sendRequest(state, data) {
    const req = { id: uid("REQ"), fromRole: data.fromRole, fromId: data.fromId, fromName: data.fromName, type: data.type, message: data.message || "", status: "Pending", reply: "", at: todayKey(), link: null };
    if (data.fromRole === "rider" && data.type === "Add customer location") {
      const loc = addLocationRequest(state, { source: "Rider", name: data.locName, phone: data.locPhone, address: data.locAddress, litres: data.locLitres, slot: data.locSlot });
      req.link = { kind: "location", id: loc.id };
      req.message = req.message || ("New customer location: " + data.locName + ", " + data.locAddress);
    }
    if (data.fromRole === "customer" && (data.type === "Quantity change" || data.type === "Extra milk")) {
      const q = requestQuantityChange(state, data.fromId, data.litres, data.fromDate, data.slot || null);
      req.link = { kind: "quantity", id: q.id };
      req.message = req.message || ((data.type === "Extra milk" ? "Extra milk" : "Quantity change") + ": " + data.litres + " L from " + dateLabel(data.fromDate));
    }
    if (data.fromRole === "customer" && data.type === "Complaint") {
      const cmp = fileComplaint(state, data.fromId, data.deliveryId, data.message);
      req.link = { kind: "complaint", id: cmp.id };
    }
    if (data.fromRole === "customer" && data.type === "Location change") {
      const c = customerById(state, data.fromId);
      const loc = addLocationRequest(state, { source: "Customer", customerId: data.fromId, name: c ? c.name : data.fromName, phone: c ? c.phone : "", address: data.locAddress, litres: c ? c.litres : 1, slot: c ? c.slot : "Day" });
      req.link = { kind: "location", id: loc.id };
      req.message = req.message || ("Location change to: " + data.locAddress);
    }
    if (data.fromRole === "customer" && (data.type === "Pause delivery" || data.type === "Resume delivery")) {
      req.message = req.message || (data.type === "Pause delivery" ? "Please pause my milk delivery." : "Please resume my milk delivery.");
    }
    if (data.fromRole === "customer" && data.type === "Skip tomorrow") {
      req.skipDate = addDays(todayKey(), 1);
      req.message = req.message || ("Please skip my delivery tomorrow (" + dateLabel(req.skipDate) + ").");
    }
    state.requests.unshift(req);
    audit(state, "Request received · " + req.type + " · " + req.fromName, "amber");
    return req;
  }
  function adminDecideRequest(state, id, decision, reply) {
    const req = state.requests.find((r) => r.id === id);
    if (!req) throw new Error("Request not found");
    if (reply) req.reply = reply;
    if (decision === "approve") {
      req.status = "Approved";
      if (req.link && req.link.kind === "location") {
        const loc = state.pendingLocations.find((l) => l.id === req.link.id);
        if (loc && loc.customerId) {
          const c = customerById(state, loc.customerId);
          if (c) { c.address = loc.address; loc.status = "Approved"; audit(state, "Address updated · " + c.name, "ok"); }
        } else approveLocation(state, req.link.id);
      }
      if (req.link && req.link.kind === "quantity") approveQuantityRequest(state, req.link.id);
      if (req.link && req.link.kind === "complaint") resolveComplaint(state, req.link.id);
      if (req.type === "Skip tomorrow") {
        const c = customerById(state, req.fromId);
        if (c) { c.skipNext = true; c.skipDate = addDays(todayKey(), 1); }
      }
      if (req.type === "Pause delivery" || req.type === "Resume delivery") {
        const c = customerById(state, req.fromId);
        if (c) { c.active = req.type === "Resume delivery"; audit(state, (c.active ? "Plan resumed · " : "Plan paused · ") + c.name, "blue", state.owner ? state.owner.name : "Owner"); }
      }
    } else if (decision === "reject") {
      req.status = "Rejected";
      if (req.link && req.link.kind === "location") rejectLocation(state, req.link.id);
      if (req.link && req.link.kind === "quantity") rejectQuantityRequest(state, req.link.id);
    } else if (decision === "reply") {
      if (!reply) throw new Error("Write a reply first.");
      req.status = "Replied";
    }
    const text = "Reply from Ameer Hamza Dairy Farm on your request (" + req.type + "): " + (req.reply || (req.status === "Approved" ? "Approved." : req.status === "Rejected" ? "Not approved." : "Received."));
    if (req.fromRole === "customer") notify(state, req.fromId, text);
    else notifyRider(state, req.fromId, text);
    audit(state, "Request " + req.status.toLowerCase() + " · " + req.type + " · " + req.fromName, req.status === "Rejected" ? "red" : "ok");
    return req;
  }
  function recordSelfService(state, customerId, type, detail, payload) {
    const c = customerById(state, customerId);
    if (!state.selfServiceEvents) state.selfServiceEvents = [];
    const monitoring = !state.settings || state.settings.monitoringPhase !== false;
    const ev = { id: uid("SS"), customerId, type, detail, payload, status: monitoring ? "Under review" : "Applied", at: todayKey() };
    state.selfServiceEvents.unshift(ev);
    audit(state, "Self-service · " + type + " · " + c.name + " · " + detail, monitoring ? "amber" : "blue", c.name);
    return ev;
  }
  function applySelfService(state, ev) {
    const c = customerById(state, ev.customerId);
    if (!c) return;
    const p = ev.payload || {};
    if (ev.type === "Quantity change") c.pendingPlan = { litres: p.litres, slot: p.slot || c.slot, fromDate: p.fromDate };
    if (ev.type === "Extra milk") c.extraMilk = { litres: p.litres, date: p.date };
    if (ev.type === "Skip tomorrow") { c.skipNext = true; c.skipDate = addDays(todayKey(), 1); }
    if (ev.type === "Pause deliveries") { c.pauseFrom = p.fromDate; c.pauseTo = p.toDate; }
    if (ev.type === "Resume deliveries") { c.pauseFrom = null; c.pauseTo = null; c.skipNext = false; c.skipDate = null; c.active = true; }
  }
  function reviewSelfService(state, id, approve) {
    const ev = (state.selfServiceEvents || []).find((e) => e.id === id);
    if (!ev || ev.status !== "Under review") return null;
    if (approve) { applySelfService(state, ev); ev.status = "Applied"; notify(state, ev.customerId, "Your change is confirmed: " + ev.detail + "."); audit(state, "Monitoring approved · " + ev.type + " · " + ev.detail, "ok", "Owner"); }
    else { ev.status = "Overridden"; notify(state, ev.customerId, "Your change could not be applied: " + ev.detail + ". Please contact the farm."); audit(state, "Monitoring override · " + ev.type + " · " + ev.detail, "amber", "Owner"); }
    return ev;
  }
  function scheduleQuantity(state, customerId, litres, fromDate, slot) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    const min = addDays(todayKey(), 1);
    if (!fromDate || fromDate < min) throw new Error("One-day notice is required. Choose tomorrow or a later date.");
    const plan = { litres: Number(litres), slot: slot || c.slot, fromDate };
    const ev = recordSelfService(state, customerId, "Quantity change", plan.litres + " L (" + plan.slot + ") from " + dateLabel(fromDate), plan);
    if (ev.status === "Applied") { applySelfService(state, ev); notify(state, customerId, "Your milk plan is scheduled: " + plan.litres + " L (" + plan.slot + ") from " + dateLabel(fromDate) + "."); }
    else notify(state, customerId, "Your change is saved and will be confirmed by the farm shortly.");
    return plan;
  }
  function scheduleExtraMilk(state, customerId, litres, date) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    const min = addDays(todayKey(), 1);
    if (!date || date < min) throw new Error("Extra milk needs one-day notice. Choose tomorrow or a later date.");
    const payload = { litres: Number(litres), date };
    const ev = recordSelfService(state, customerId, "Extra milk", "+" + payload.litres + " L on " + dateLabel(date), payload);
    if (ev.status === "Applied") { applySelfService(state, ev); notify(state, customerId, "Extra milk scheduled: +" + payload.litres + " L on " + dateLabel(date) + "."); }
    else notify(state, customerId, "Your extra milk request is saved and will be confirmed by the farm shortly.");
    return payload;
  }
  function skipTomorrow(state, customerId) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    const ev = recordSelfService(state, customerId, "Skip tomorrow", "Skip " + dateLabel(addDays(todayKey(), 1)), {});
    if (ev.status === "Applied") { applySelfService(state, ev); notify(state, customerId, "Tomorrow's delivery is skipped. No charge will be added."); }
    else notify(state, customerId, "Your skip request is saved and will be confirmed by the farm shortly.");
    return ev;
  }
  function pauseDeliveries(state, customerId, fromDate, toDate) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    const min = addDays(todayKey(), 1);
    if (!fromDate || !toDate || toDate < fromDate) throw new Error("Choose a valid pause date range.");
    if (fromDate < min) throw new Error("Pause starts from tomorrow. Choose tomorrow or a later start date.");
    const payload = { fromDate, toDate };
    const ev = recordSelfService(state, customerId, "Pause deliveries", dateLabel(fromDate) + " to " + dateLabel(toDate), payload);
    if (ev.status === "Applied") { applySelfService(state, ev); notify(state, customerId, "Deliveries paused from " + dateLabel(fromDate) + " to " + dateLabel(toDate) + "."); }
    else notify(state, customerId, "Your pause request is saved and will be confirmed by the farm shortly.");
    return ev;
  }
  function resumeDeliveries(state, customerId) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    const ev = recordSelfService(state, customerId, "Resume deliveries", "Resume daily delivery", {});
    if (ev.status === "Applied") { applySelfService(state, ev); notify(state, customerId, "Your milk deliveries have resumed."); }
    else notify(state, customerId, "Your resume request is saved and will be confirmed by the farm shortly.");
    return ev;
  }
  function setDeliveryNote(state, customerId, note) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    c.deliveryNote = note || "";
    audit(state, "Delivery note updated · " + c.name, "blue", c.name);
    return c.deliveryNote;
  }
  function submitPaymentProof(state, customerId, amount, method, note) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    const amt = Number(amount);
    if (!amt || amt <= 0) throw new Error("Enter a valid amount.");
    if (!state.paymentProofs) state.paymentProofs = [];
    const proof = { id: uid("PP"), customerId, amount: amt, method: method || "Bank transfer", note: note || "", status: "Pending", at: todayKey() };
    state.paymentProofs.unshift(proof);
    audit(state, "Payment proof submitted · " + c.name + " · " + money(amt), "amber", c.name);
    return proof;
  }
  function confirmPaymentProof(state, id) {
    const proof = (state.paymentProofs || []).find((p) => p.id === id);
    if (!proof || proof.status !== "Pending") return null;
    proof.status = "Confirmed";
    recordPayment(state, proof.customerId, proof.amount, proof.method);
    return proof;
  }
  function rejectPaymentProof(state, id) {
    const proof = (state.paymentProofs || []).find((p) => p.id === id);
    if (proof) { proof.status = "Rejected"; notify(state, proof.customerId, "Your payment proof could not be confirmed. Please contact the farm on WhatsApp."); }
    return proof;
  }
  function addCustomerNote(state, customerId, text) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    if (!c.notes) c.notes = [];
    c.notes.unshift({ id: uid("NOTE"), text, at: todayKey(), by: state.owner ? state.owner.name : "Shehriyaar" });
    audit(state, "Note added · " + c.name, "blue", state.owner ? state.owner.name : "Shehriyaar");
    return c.notes[0];
  }
  function setNotifPrefs(state, customerId, prefs) {
    const c = customerById(state, customerId);
    if (!c) throw new Error("Customer not found");
    c.notifPrefs = { whatsapp: !!prefs.whatsapp, app: !!prefs.app };
    return c.notifPrefs;
  }
  function setMonitoringPhase(state, enabled) {
    if (!state.settings) state.settings = { pricePerLitre: 230, whatsapp: WHATSAPP_DISPLAY, slots: ["Day", "Evening"], complaintWindowDays: 1, monitoringPhase: true, terms: "Pay anytime — no late fee" };
    const next = !!enabled;
    if (state.settings.monitoringPhase !== next) {
      state.settings.monitoringPhase = next;
      audit(state, next ? "Monitoring Phase switched ON" : "Owner Self-Management Phase switched ON", "blue", state.owner ? state.owner.name : "Owner");
    }
    return state.settings.monitoringPhase;
  }
  function toggleSetupItem(state, id, done) {
    if (!state.setupChecklist) state.setupChecklist = [];
    const item = state.setupChecklist.find((x) => x.id === id);
    if (!item) throw new Error("Setup item not found.");
    item.done = typeof done === "boolean" ? done : !item.done;
    audit(state, "Setup checklist · " + item.label + " · " + (item.done ? "Done" : "Reopened"), item.done ? "ok" : "amber", state.owner ? state.owner.name : "Owner");
    return item;
  }
  function updateSettings(state, data) {
    if (!state.settings) state.settings = { pricePerLitre: 230, whatsapp: WHATSAPP_DISPLAY, slots: ["Day", "Evening"], complaintWindowDays: 1, monitoringPhase: true, terms: "Pay anytime — no late fee" };
    if (data.pricePerLitre) state.settings.pricePerLitre = Number(data.pricePerLitre);
    if (data.whatsapp) state.settings.whatsapp = data.whatsapp;
    if (data.complaintWindowDays !== undefined && data.complaintWindowDays !== "") state.settings.complaintWindowDays = Number(data.complaintWindowDays);
    if (data.terms) state.settings.terms = data.terms;
    if (data.ownerName) state.owner.name = data.ownerName;
    if (data.ownerPhone) state.owner.phone = data.ownerPhone;
    if (data.ownerEmail !== undefined) state.owner.email = data.ownerEmail;
    if (data.monitoringPhase !== undefined) setMonitoringPhase(state, data.monitoringPhase === true || data.monitoringPhase === "true" || data.monitoringPhase === "on");
    audit(state, "Settings updated · milk Rs " + state.settings.pricePerLitre + "/L", "blue", state.owner ? state.owner.name : "Owner");
    return state.settings;
  }
  function parseCsvLine(line) {
    const out = []; let cur = ""; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted;
      } else if (ch === "," && !quoted) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }
  function parseCustomerCsv(state, text) {
    const lines = String(text || "").split(/\r?\n/).filter((l) => l.trim());
    const valid = []; const errors = [];
    if (!lines.length) return { valid, errors: [{ row: 1, message: "CSV file is empty." }] };
    const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
    const start = header.includes("name") && header.includes("phone") ? 1 : 0;
    const seenPhones = new Set(state.customers.map((c) => String(c.phone).replace(/[^0-9]/g, "")));
    const seenAddresses = new Set(state.customers.map((c) => String(c.address).toLowerCase().trim()));
    for (let i = start; i < lines.length; i++) {
      const row = i + 1;
      const cols = parseCsvLine(lines[i]);
      const [name, phone, address, litresRaw, slotRaw] = cols;
      const litres = Number(litresRaw);
      const slot = /evening/i.test(slotRaw || "") ? "Evening" : "Day";
      if (!name || !phone || !address) { errors.push({ row, message: "Name, phone and address are required." }); continue; }
      if (!litres || litres <= 0) { errors.push({ row, message: "Litres must be a positive number." }); continue; }
      const phoneKey = String(phone).replace(/[^0-9]/g, "");
      const addressKey = String(address).toLowerCase().trim();
      if (seenPhones.has(phoneKey)) { errors.push({ row, message: "Duplicate phone: " + phone }); continue; }
      if (seenAddresses.has(addressKey)) { errors.push({ row, message: "Duplicate address: " + address }); continue; }
      seenPhones.add(phoneKey); seenAddresses.add(addressKey);
      valid.push({ name, phone, address, litres, slot });
    }
    return { valid, errors };
  }
  function importCustomerRows(state, rows) {
    const added = rows.map((r) => addCustomer(state, r));
    audit(state, "Customer CSV imported · " + added.length + " record(s)", "ok", state.owner ? state.owner.name : "Owner");
    return added;
  }
  function normalizeState(state) {
    if (!state.settings) state.settings = { pricePerLitre: 230, whatsapp: WHATSAPP_DISPLAY, slots: ["Day", "Evening"], complaintWindowDays: 1, monitoringPhase: true, terms: "Pay anytime — no late fee" };
    if (state.settings.monitoringPhase === undefined) state.settings.monitoringPhase = true;
    if (!state.owner) state.owner = { name: "Shehriyaar", role: "Owner / Admin", phone: WHATSAPP_DISPLAY, email: "" };
    if (!state.paymentProofs) state.paymentProofs = [];
    if (!state.selfServiceEvents) state.selfServiceEvents = [];
    if (!state.closeCheck) state.closeCheck = { deliveriesLocked: false, stockReviewed: false, backupTaken: false };
    if (!state.setupChecklist) state.setupChecklist = [];
    (state.customers || []).forEach((c) => {
      if (!c.notes) c.notes = [];
      if (c.deliveryNote === undefined) c.deliveryNote = "";
      if (c.pendingPlan === undefined) c.pendingPlan = null;
      if (c.extraMilk === undefined) c.extraMilk = null;
      if (c.pauseFrom === undefined) c.pauseFrom = null;
      if (c.pauseTo === undefined) c.pauseTo = null;
      if (!c.notifPrefs) c.notifPrefs = { whatsapp: true, app: true };
    });
    return state;
  }
  function hashPassword(password, username) {
    const s = String(username).toLowerCase() + "::" + String(password);
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const ch = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
  }
  function findAccount(state, username) {
    return (state.accounts || []).find((a) => a.username.toLowerCase() === String(username || "").trim().toLowerCase());
  }
  function validatePassword(password) {
    const p = String(password || "");
    if (p.length < 4) throw new Error("Password must be at least 4 characters.");
    if (p.length > 128) throw new Error("Password must be 128 characters or fewer.");
    return p;
  }
  function login(state, username, password) {
    const acc = findAccount(state, username);
    if (!acc) throw new Error("Username not found. Check the username and try again.");
    validatePassword(password);
    const hash = hashPassword(password, acc.username);
    if (!acc.passwordHash) {
      acc.passwordHash = hash;
      audit(state, "Account password set · " + acc.username, "blue");
      return { account: acc, firstLogin: true };
    }
    if (acc.passwordHash !== hash) throw new Error("Incorrect password. Please try again.");
    return { account: acc, firstLogin: false };
  }
  function changePassword(state, username, currentPassword, newPassword) {
    const acc = findAccount(state, username);
    if (!acc) throw new Error("Account not found.");
    if (acc.passwordHash && acc.passwordHash !== hashPassword(currentPassword, acc.username)) throw new Error("Current password is incorrect.");
    validatePassword(newPassword);
    acc.passwordHash = hashPassword(newPassword, acc.username);
    audit(state, "Password changed · " + acc.username, "blue");
    return true;
  }
  function exportBackup(state) {
    const clean = JSON.parse(JSON.stringify(state));
    (clean.accounts || []).forEach((a) => { a.passwordHash = null; });
    return JSON.stringify({ app: "ahdf", version: VERSION, exportedAt: new Date().toISOString(), state: clean }, null, 2);
  }
  function importBackup(text) {
    const parsed = JSON.parse(text);
    const state = parsed.state || parsed;
    if (!state || !Array.isArray(state.customers) || !state.owner || !Array.isArray(state.deliveries)) throw new Error("Invalid backup file");
    return normalizeState(state);
  }
  function whatsappLink(text) { return "https://wa.me/" + WHATSAPP_WA_ME + "?text=" + encodeURIComponent(text); }

  return { PRICE_PER_LITRE, WHATSAPP_DISPLAY, WHATSAPP_WA_ME, STORAGE_KEY, VERSION, seedState, plannedLitres, customerById, markStop, billFor, generateBills, recordPayment, totals, dailySeries, generateRoute, publishRoute, addLocationRequest, approveLocation, rejectLocation, addCustomer, editCustomer, addRider, requestQuantityChange, approveQuantityRequest, rejectQuantityRequest, fileComplaint, resolveComplaint, stockIssue, stockReportReturn, stockConfirmReturn, stockWaste, markNotificationRead, exportBackup, importBackup, whatsappLink, money, todayKey, addDays, dateLabel, hashPassword, findAccount, login, changePassword, sendRequest, adminDecideRequest, notifyRider, addCustomerNote, setNotifPrefs, updateSettings, price, scheduleQuantity, scheduleExtraMilk, skipTomorrow, pauseDeliveries, resumeDeliveries, setDeliveryNote, submitPaymentProof, confirmPaymentProof, rejectPaymentProof, isPausedOn, effectiveLitres, tomorrowForecast, finishRoute, recordSelfService, reviewSelfService, applySelfService, setMonitoringPhase, toggleSetupItem, createAccount, resetAccountPassword, parseCustomerCsv, importCustomerRows, normalizeState };
})();

if (typeof module !== "undefined" && module.exports) module.exports = DemoCore;

if (typeof document !== "undefined") {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const M = DemoCore.money;

  let state;
  try {
    state = JSON.parse(localStorage.getItem(DemoCore.STORAGE_KEY));
    if (!state || state.version !== DemoCore.VERSION || !Array.isArray(state.customers)) state = DemoCore.seedState();
  } catch { state = DemoCore.seedState(); }

  const SESSION_KEY = "ahdf_session_v3";
  const UI_KEY = "ahdf_ui_v3";
  const WORK_KEY = "ahdf_work_v3";
  const IDLE_MS = 5 * 60 * 1000;
  let session = null;
  try { session = JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { session = null; }
  state = DemoCore.normalizeState(state);
  if (session && (!session.username || !DemoCore.findAccount(state, session.username))) session = null;
  if (session) { const acc0 = DemoCore.findAccount(state, session.username); session.role = acc0.role; session.refId = acc0.refId; }
  let locked = false;
  let sessionExpired = false;
  let loginPromptOpen = false;
  let restoreWorkOnce = false;
  let preservedScroll = { window: 0, phone: 0 };
  let preservedForms = {};
  let loginError = "";
  let role = session ? DemoCore.findAccount(state, session.username).role : null;
  let adminCat = "dashboard";
  let riderCat = "today";
  let custCat = "home";
  let drawerOpen = false;
  let selectedCustomerId = state.customers[0]?.id;
  let custSearch = "", custSlot = "All", custStatus = "All";
  let routeSlot = "All";
  let riderDay = DemoCore.todayKey();
  let mapStopId = null;
  let custHistFilter = "All";
  let routeSearch = "", reqSearch = "", invSearch = "", paySearch = "";
  let selectedInvoiceId = null;
  let printHtml = null;
  let confirmState = null;
  let pendingRestore = null;
  let requestPreset = null;
  function waNum() { return (state.settings && state.settings.whatsapp) || DemoCore.WHATSAPP_DISPLAY; }
  function waLink(text) { return "https://wa.me/" + waNum().replace(/[^0-9]/g, "").replace(/^0/, "92") + "?text=" + encodeURIComponent(text); }
  function csvDownload(filename, rows) {
    const csv = rows.map((r) => r.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); URL.revokeObjectURL(a.href);
  }
  function customerWaLink(c, text) {
    const digits = String(c.phone || "").replace(/[^0-9]/g, "").replace(/^0/, "92");
    return "https://wa.me/" + digits + "?text=" + encodeURIComponent(text);
  }
  function phaseLabel() { return state.settings && state.settings.monitoringPhase === false ? "Owner Self-Management Phase" : "Monitoring Phase"; }
  function complaintWindow(d) {
    const age = Math.round((new Date(DemoCore.todayKey() + "T00:00:00Z") - new Date(d.date + "T00:00:00Z")) / 86400000);
    const windowDays = state.settings && state.settings.complaintWindowDays !== undefined ? Number(state.settings.complaintWindowDays) : 1;
    return { age, windowDays, open: age <= windowDays };
  }
  function applyWork(work) {
    if (!work) return;
    if (work.adminCat) adminCat = work.adminCat;
    if (work.riderCat) riderCat = work.riderCat;
    if (work.custCat) custCat = work.custCat;
    if (work.selectedCustomerId) selectedCustomerId = work.selectedCustomerId;
    if (work.selectedInvoiceId) selectedInvoiceId = work.selectedInvoiceId;
    if (work.mapStopId) mapStopId = work.mapStopId;
    if (work.riderDay) riderDay = work.riderDay;
    if (work.custHistFilter) custHistFilter = work.custHistFilter;
    if (work.routeSlot) routeSlot = work.routeSlot;
    if (work.custSlot) custSlot = work.custSlot;
    if (work.custStatus) custStatus = work.custStatus;
    if (typeof work.custSearch === "string") custSearch = work.custSearch;
    if (typeof work.routeSearch === "string") routeSearch = work.routeSearch;
    if (typeof work.reqSearch === "string") reqSearch = work.reqSearch;
    if (typeof work.invSearch === "string") invSearch = work.invSearch;
    if (typeof work.paySearch === "string") paySearch = work.paySearch;
    if (work.preservedScroll) preservedScroll = work.preservedScroll;
    if (work.preservedForms) preservedForms = work.preservedForms;
  }
  try {
    const work = JSON.parse(localStorage.getItem(WORK_KEY) || "null");
    if (session && work && work.username === session.username) applyWork(work);
    else {
      const ui = JSON.parse(sessionStorage.getItem(UI_KEY) || "{}");
      if (ui.adminCat) adminCat = ui.adminCat;
      if (ui.riderCat) riderCat = ui.riderCat;
      if (ui.custCat) custCat = ui.custCat;
      if (ui.selectedCustomerId) selectedCustomerId = ui.selectedCustomerId;
    }
  } catch { /* fresh session */ }
  function captureForms() {
    const forms = {};
    document.querySelectorAll("#app form").forEach((form, idx) => {
      const key = form.id || form.className || ("form-" + idx);
      const values = {};
      form.querySelectorAll("input,select,textarea").forEach((field) => {
        if (!field.name || field.type === "password" || field.type === "file") return;
        values[field.name] = field.type === "checkbox" ? field.checked : field.value;
      });
      forms[key] = values;
    });
    preservedForms = forms;
  }
  function captureWork() {
    if (!session) return;
    captureForms();
    const pb = document.querySelector(".phone-body");
    preservedScroll = { window: window.scrollY || 0, phone: pb ? pb.scrollTop : 0 };
    persistUi();
  }
  function persistUi() {
    const work = { username: session ? session.username : null, adminCat, riderCat, custCat, selectedCustomerId, selectedInvoiceId, mapStopId, riderDay, custHistFilter, routeSlot, custSlot, custStatus, custSearch, routeSearch, reqSearch, invSearch, paySearch, preservedScroll, preservedForms };
    sessionStorage.setItem(UI_KEY, JSON.stringify(work));
    if (session) localStorage.setItem(WORK_KEY, JSON.stringify(work));
  }
  function restoreFormsAndScroll() {
    if (!restoreWorkOnce) return;
    document.querySelectorAll("#app form").forEach((form, idx) => {
      const key = form.id || form.className || ("form-" + idx);
      const values = preservedForms[key];
      if (!values) return;
      form.querySelectorAll("input,select,textarea").forEach((field) => {
        if (!field.name || field.type === "password" || field.type === "file" || !(field.name in values)) return;
        if (field.type === "checkbox") field.checked = !!values[field.name];
        else field.value = values[field.name];
      });
    });
    const pb = document.querySelector(".phone-body");
    if (pb) pb.scrollTop = preservedScroll.phone || 0;
    window.scrollTo({ top: preservedScroll.window || 0, behavior: "auto" });
    restoreWorkOnce = false;
  }
  function account() { return session ? DemoCore.findAccount(state, session.username) : null; }
  let lastTouchWrite = 0;
  function touchSession() {
    if (!session || locked || sessionExpired) return;
    const now = Date.now();
    session.lastActive = now;
    if (now - lastTouchWrite < 5000) return;
    lastTouchWrite = now;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  function expireSession(openPrompt = false) {
    if (!session || sessionExpired) { if (openPrompt) { loginPromptOpen = true; render(); } return; }
    captureWork();
    sessionExpired = true;
    locked = true;
    loginPromptOpen = openPrompt;
    restoreWorkOnce = true;
    render();
  }
  function checkExpiry() {
    if (session && !sessionExpired && Date.now() - (session.lastActive || 0) > IDLE_MS) expireSession(false);
  }
  function startSession(acc) {
    session = { username: acc.username, role: acc.role, refId: acc.refId, lastActive: Date.now() };
    role = acc.role;
    locked = false;
    sessionExpired = false;
    loginPromptOpen = false;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  function resetToMainPages() {
    adminCat = "dashboard"; riderCat = "today"; custCat = "home";
    drawerOpen = false; preservedScroll = { window: 0, phone: 0 }; preservedForms = {};
  }
  function endSession() {
    session = null; role = null; locked = false; sessionExpired = false; loginPromptOpen = false;
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(WORK_KEY);
    sessionStorage.removeItem(UI_KEY);
    resetToMainPages();
  }
  setInterval(checkExpiry, 5000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") captureWork(); else checkExpiry(); });
  window.addEventListener("focus", checkExpiry);
  window.addEventListener("pageshow", checkExpiry);
  window.addEventListener("beforeunload", captureWork);
  ["pointerdown", "keydown", "wheel", "touchmove", "scroll"].forEach((ev) => document.addEventListener(ev, (e) => {
    if (sessionExpired) {
      if (!loginPromptOpen && !(e.target && e.target.closest && e.target.closest("#loginForm"))) { loginPromptOpen = true; render(); }
      return;
    }
    touchSession();
  }, { passive: true }));

  function save() { localStorage.setItem(DemoCore.STORAGE_KEY, JSON.stringify(state)); }
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2600);
  }
  function eyeSvg() {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3.2"/><path class="eye-slash" d="M4 4l16 16"/></svg>`;
  }
  function passwordField(label, name, attrs = "") {
    return `<label class="f">${label}<span class="pw-wrap"><input name="${name}" type="password" ${attrs}><button type="button" class="pw-eye" data-action="toggle-pw" aria-label="Show password" aria-pressed="false">${eyeSvg()}</button></span></label>`;
  }
  let openingTimer = null;
  function showOpening() { const o = $("#openingOverlay"); if (o) o.hidden = false; }
  function hideOpening() { const o = $("#openingOverlay"); if (o) o.hidden = true; }
  function navigateWithOpening(apply) {
    showOpening();
    clearTimeout(openingTimer);
    openingTimer = setTimeout(() => {
      apply();
      drawerOpen = false;
      preservedScroll = { window: 0, phone: 0 };
      render();
      hideOpening();
      const pb = $(".phone-body"); if (pb) pb.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: "auto" });
    }, 360);
  }
  let revealObserver = null;
  function setupReveal() {
    const els = [...document.querySelectorAll("#app .panel,#app .mcard,#app .stat-strip,#app .mini-stats,#app .notice,#app .detail-grid > *,#app .grid-2 > *,#app .grid-3 > *")];
    if (!els.length) return;
    els.forEach((el) => el.classList.add("reveal"));
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); revealObserver.unobserve(en.target); } });
    }, { threshold: 0.06, rootMargin: "0px 0px -3% 0px" });
    els.forEach((el) => revealObserver.observe(el));
  }
  function statusBadge(status) {
    if (status === "delivered") return '<span class="badge ok">Delivered</span>';
    if (status === "not_at_home") return '<span class="badge bad">Not at home</span>';
    if (status === "PendingApproval") return '<span class="badge warn">Pending approval</span>';
    if (status === "Approved" || status === "Paid" || status === "Resolved") return '<span class="badge ok">' + esc(status) + "</span>";
    if (status === "Rejected") return '<span class="badge bad">Rejected</span>';
    if (status === "Open") return '<span class="badge warn">Open</span>';
    if (status === "Partially paid") return '<span class="badge blue">Partially paid</span>';
    if (status === "Unpaid" || status === "Pending" || status === "Under review") return '<span class="badge warn">' + esc(status) + "</span>";
    if (status === "Replied" || status === "Applied" || status === "Confirmed") return '<span class="badge ok">' + esc(status) + "</span>";
    if (status === "Overridden") return '<span class="badge bad">Overridden</span>';
    return '<span class="badge grey">' + esc(status) + "</span>";
  }
  function barChart(rows, color = "#14713f", unit = "") {
    const max = Math.max(...rows.map((r) => r.value), 1);
    const w = Math.max(rows.length * 34, 120);
    const bars = rows.map((r, i) => {
      const h = Math.max(3, Math.round((r.value / max) * 78));
      return `<g><rect x="${8 + i * 34}" y="${92 - h}" width="20" height="${h}" rx="3" fill="${r.color || color}"><title>${esc(r.label)}: ${r.value}${unit}</title></rect><text x="${18 + i * 34}" y="${86 - h}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#123524">${r.value}</text><text x="${18 + i * 34}" y="106" text-anchor="middle" font-size="7.5" fill="#5d6f63">${esc(r.label)}</text></g>`;
    }).join("");
    return `<div class="chart-box"><svg viewBox="0 0 ${w} 112" role="img">${bars}</svg></div>`;
  }
  function donut(parts) {
    const total = parts.reduce((s, p) => s + p.value, 0) || 1;
    let acc = 0;
    const segs = parts.map((p) => {
      const frac = p.value / total;
      const seg = `<circle cx="50" cy="50" r="38" fill="none" stroke="${p.color}" stroke-width="13" stroke-dasharray="${(frac * 238.8).toFixed(1)} 238.8" stroke-dashoffset="${(-acc * 238.8).toFixed(1)}" transform="rotate(-90 50 50)"><title>${esc(p.label)}: ${p.value}</title></circle>`;
      acc += frac; return seg;
    }).join("");
    const legend = parts.map((p) => `<div class="rowline" style="padding:5px 0"><span class="feed-dot" style="background:${p.color};margin-top:5px"></span><span class="grow">${esc(p.label)}</span><strong class="num">${p.value}</strong></div>`).join("");
    return `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 100 100" style="width:118px;height:118px;flex:none" role="img">${segs}<text x="50" y="54" text-anchor="middle" font-size="13" font-weight="700" fill="#17251d">${total}</text></svg><div style="flex:1;min-width:150px">${legend}</div></div>`;
  }

  /* ---------------- Admin ---------------- */
  const ADMIN_CATS = [
    ["dashboard", "Dashboard"], ["monitoring", "Monitoring"], ["routes", "Routes"], ["customers", "Customers"],
    ["approvals", "Approvals"], ["requests", "Requests"], ["billing", "Billing"], ["payments", "Payments"],
    ["stock", "Stock"], ["reports", "Reports"], ["backup", "Backup"], ["settings", "Settings"],
    ["rider-portal", "Rider Portal"], ["customer-portal", "Customer Portal"], ["profile", "Profile"],
  ];
  function adminNavCounts() {
    const t = DemoCore.totals(state);
    const reviewCount = (state.selfServiceEvents || []).filter((e) => e.status === "Under review").length + (state.paymentProofs || []).filter((p) => p.status === "Pending").length;
    return { approvals: t.pendingApprovals, requests: state.requests.filter((r) => r.status === "Pending").length, customers: t.customers, routes: state.route.stopIds.length, monitoring: reviewCount };
  }
  function adminShell(body) {
    const counts = adminNavCounts();
    const nav = ADMIN_CATS.map(([id, label]) => `<button type="button" class="nav-item ${adminCat === id ? "active" : ""}" data-action="admin-cat" data-cat="${id}">${label}${counts[id] ? `<span class="nav-count">${counts[id]}</span>` : ""}</button>`).join("");
    const title = ADMIN_CATS.find(([id]) => id === adminCat)[1];
    return `<div class="admin-shell">
      <aside class="sidebar" aria-label="Admin categories">
        <div class="side-brand"><strong>Ameer Hamza Dairy Farm</strong><span>Admin Portal · Farmhouse Phase 8</span></div>
        ${nav}
        <div class="side-foot">Fresh milk Rs 230/L<br>WhatsApp ${DemoCore.WHATSAPP_DISPLAY}</div>
      </aside>
      <main class="admin-main">
        <div class="admin-top">
          <h1>${title}</h1>
          <span class="muted">${DemoCore.dateLabel(DemoCore.todayKey())}</span>
          <span class="spacer"></span>
          <input class="inp" id="globalSearch" placeholder="Search customer, phone, area…" value="${esc(custSearch)}" style="max-width:260px" aria-label="Search customers">
          <span class="owner-chip"><span class="avatar">S</span> Shehriyaar · Owner</span>
          <button type="button" class="btn small ghost" data-action="lock-now">Lock now</button>
          <button type="button" class="btn small danger" data-action="logout">Log out</button>
          <button type="button" class="hamb" data-action="open-drawer" aria-label="Open menu">☰</button>
        </div>
        ${body}
      </main>
      <nav class="admin-bottom-nav" aria-label="Admin shortcuts">
        ${[["dashboard", "⌂", "Dashboard"], ["routes", "◎", "Routes"], ["requests", "✉", "Requests"], ["profile", "◉", "Profile"]].map(([id, ic, l]) => `<button type="button" class="${adminCat === id ? "active" : ""}" data-action="admin-cat" data-cat="${id}"><span class="ic">${ic}</span>${l}</button>`).join("")}
      </nav>
    </div>${drawerOpen ? adminDrawer() : ""}`;
  }
  function adminDrawer() {
    const counts = adminNavCounts();
    return `<div class="drawer-backdrop" data-action="close-drawer"></div>
    <div class="drawer" role="dialog" aria-label="Admin menu">
      <div class="drawer-head"><div><strong>Ameer Hamza Dairy Farm</strong><small>Admin Portal</small></div>
      <button type="button" class="drawer-close" data-action="close-drawer" aria-label="Close menu">✕</button></div>
      <nav class="drawer-nav">${ADMIN_CATS.map(([id, label]) => `<button type="button" class="drawer-item ${adminCat === id ? "active" : ""}" data-action="admin-cat" data-cat="${id}">${label}${counts[id] ? `<span class="nav-count">${counts[id]}</span>` : ""}</button>`).join("")}</nav>
      <div class="drawer-foot">Shehriyaar · Owner<br>${phaseLabel()}<br>WhatsApp ${DemoCore.WHATSAPP_DISPLAY}</div>
    </div>`;
  }
  function statStrip() {
    const t = DemoCore.totals(state);
    const pct = state.route.stopIds.length ? Math.round(((t.deliveredToday + t.notHomeToday) / state.route.stopIds.length) * 100) : 0;
    return `<div class="stat-strip">
      <div class="stat"><span>Customers</span><strong>${t.customers}</strong><small>active accounts</small></div>
      <div class="stat"><span>Planned today</span><strong>${t.plannedLitres} L</strong><small>Rs 230 / litre</small></div>
      <div class="stat"><span>Delivered</span><strong>${t.deliveredToday}</strong><small>${t.deliveredLitresToday} L today</small></div>
      <div class="stat"><span>Not at home</span><strong>${t.notHomeToday}</strong><small>Rs 0 charged</small></div>
      <div class="stat"><span>Route progress</span><strong>${pct}%</strong><small>${t.pendingToday} stops left</small></div>
      <div class="stat"><span>Outstanding</span><strong>${M(t.outstanding)}</strong><small>collected ${M(t.collected)}</small></div>
    </div>`;
  }
  function exceptionsList() {
    const t = DemoCore.totals(state);
    const items = [];
    const notHomeToday = Object.entries(state.todayMarks).filter(([, m]) => m.status === "not_at_home");
    if (notHomeToday.length) items.push({ kind: "red", text: notHomeToday.length + " NOT AT HOME today · " + notHomeToday.map(([id]) => DemoCore.customerById(state, id)?.name).filter(Boolean).join(", "), cat: "routes", cta: "Open routes" });
    const openCmp = state.complaints.filter((c) => c.status === "Open");
    if (openCmp.length) items.push({ kind: "amber", text: openCmp.length + " open complaint(s) inside the 1-day window", cat: "approvals", cta: "Review" });
    const pendLoc = state.pendingLocations.filter((l) => l.status === "PendingApproval").length;
    if (pendLoc) items.push({ kind: "amber", text: pendLoc + " location approval(s) waiting", cat: "approvals", cta: "Review" });
    if (t.stockVariance !== 0) items.push({ kind: "amber", text: "Stock variance " + t.stockVariance + " L (issued " + state.stock.issued + " L, delivered " + t.deliveredLitresToday + " L, returned " + state.stock.returnedConfirmed + " L)", cat: "stock", cta: "Reconcile" });
    if (state.stock.returnPending > 0) items.push({ kind: "amber", text: state.stock.returnPending + " L returned milk awaiting owner confirmation", cat: "stock", cta: "Confirm" });
    const unpaid = state.customers.filter((c) => DemoCore.billFor(state, c.id).outstanding > 0).length;
    if (unpaid) items.push({ kind: "blue", text: unpaid + " customers with outstanding balance · " + M(t.outstanding) + " total", cat: "payments", cta: "Open payments" });
    const pendReq = state.requests.filter((r) => r.status === "Pending").length;
    if (pendReq) items.push({ kind: "amber", text: pendReq + " request message(s) waiting for reply", cat: "requests", cta: "Open requests" });
    const pendProofs = (state.paymentProofs || []).filter((p) => p.status === "Pending").length;
    if (pendProofs) items.push({ kind: "amber", text: pendProofs + " payment proof(s) awaiting owner confirmation", cat: "payments", cta: "Confirm payments" });
    const underReview = (state.selfServiceEvents || []).filter((e) => e.status === "Under review").length;
    if (underReview) items.push({ kind: "amber", text: underReview + " customer change(s) under monitoring review", cat: "monitoring", cta: "Review" });
    const paused = state.customers.filter((c) => !c.active || DemoCore.isPausedOn(c, DemoCore.addDays(DemoCore.todayKey(), 1))).length;
    if (paused) items.push({ kind: "blue", text: paused + " paused/inactive customer plan(s)", cat: "customers", cta: "Open customers" });
    return items;
  }
  function adminDashboard() {
    const t = DemoCore.totals(state);
    const series = DemoCore.dailySeries(state, 7);
    const pendingLoc = state.pendingLocations.filter((l) => l.status === "PendingApproval");
    const exceptions = exceptionsList();
    const forecast = DemoCore.tomorrowForecast(state);
    return statStrip() + `
    <section class="panel"><div class="panel-head"><h3>${phaseLabel()}</h3><span class="badge ${state.settings.monitoringPhase === false ? "ok" : "warn"}">${state.settings.monitoringPhase === false ? "Routine changes auto-apply" : "Routine changes are reviewed"}</span><span class="spacer"></span><button class="btn small ghost" data-action="admin-cat" data-cat="monitoring">Open monitoring</button><button class="btn small ghost" data-action="admin-cat" data-cat="settings">Setup &amp; settings</button></div>
    <div class="rowline"><div class="grow"><strong>Tomorrow forecast — ${DemoCore.dateLabel(forecast.date)}</strong><small>${forecast.stops} stops · Day ${forecast.dayLitres} L · Evening ${forecast.eveningLitres} L · launch scale 120–130 L</small></div><strong class="num">${forecast.litres} L</strong><button class="btn small ghost" data-action="admin-cat" data-cat="routes">Route planner</button></div>
    </section>
    <section class="panel alert-list"><div class="panel-head"><h3>Exceptions &amp; alerts</h3><span class="badge ${exceptions.length ? "warn" : "ok"}">${exceptions.length ? exceptions.length + " open" : "All clear"}</span></div>
    ${exceptions.length ? exceptions.map((x) => `<div class="rowline"><span class="feed-dot ${x.kind === "amber" ? "amber" : x.kind === "red" ? "red" : "blue"}"></span><div class="grow">${esc(x.text)}</div><button class="btn small ghost" data-action="admin-cat" data-cat="${x.cat}">${x.cta}</button></div>`).join("") : '<p class="muted">No exceptions. Route, stock, approvals and balances are in order.</p>'}
    </section>
    <div class="grid-2">
      <section class="panel"><div class="panel-head"><h3>Deliveries — last 7 days</h3><span class="spacer"></span><button class="btn small ghost" data-action="admin-cat" data-cat="reports">Open reports</button></div>
      ${barChart(series.map((d) => ({ label: d.label.split(" ")[0], value: d.delivered })))}</section>
      <section class="panel"><div class="panel-head"><h3>Today's route</h3><span class="spacer"></span>${state.route.published ? '<span class="badge ok">Published</span>' : '<span class="badge warn">Draft</span>'}<button class="btn small ghost" data-action="admin-cat" data-cat="routes">Open routes</button></div>
      ${donut([{ label: "Delivered", value: t.deliveredToday, color: "#14713f" }, { label: "Not at home", value: t.notHomeToday, color: "#b3261e" }, { label: "Pending", value: t.pendingToday, color: "#d9a441" }])}
      <div class="progress" style="margin-top:10px"><i style="width:${state.route.stopIds.length ? Math.round(((t.deliveredToday + t.notHomeToday) / state.route.stopIds.length) * 100) : 0}%"></i></div></section>
    </div>
    <div class="grid-2">
      <section class="panel"><div class="panel-head"><h3>Approvals waiting</h3><span class="spacer"></span><span class="badge warn">${t.pendingApprovals} pending</span></div>
      ${pendingLoc.slice(0, 3).map((l) => `<div class="rowline"><div class="grow"><strong>${esc(l.name)}</strong><small>${esc(l.source)} submission · ${l.litres} L · ${esc(l.slot)} · ${esc(l.address)}</small></div><button class="btn small" data-action="approve-loc" data-id="${l.id}">Approve</button><button class="btn small danger" data-action="reject-loc" data-id="${l.id}">Reject</button></div>`).join("") || '<p class="muted">No location approvals waiting.</p>'}
      <div style="margin-top:10px"><button class="btn small ghost" data-action="admin-cat" data-cat="approvals">Review all approvals</button></div></section>
      <section class="panel"><div class="panel-head"><h3>Recent activity</h3></div>
      ${state.audit.slice(0, 6).map((a) => `<div class="feed-item"><span class="feed-dot ${a.kind === "amber" ? "amber" : a.kind === "red" ? "red" : a.kind === "blue" ? "blue" : ""}"></span><div>${esc(a.text)}<div class="muted">${DemoCore.dateLabel(a.at)}</div></div></div>`).join("")}
      </section>
    </div>`;
  }
  function adminMonitoring() {
    const monitoring = state.settings.monitoringPhase !== false;
    const reviews = (state.selfServiceEvents || []).filter((e) => e.status === "Under review");
    const proofs = (state.paymentProofs || []).filter((p) => p.status === "Pending");
    const forecast = DemoCore.tomorrowForecast(state);
    const exceptions = exceptionsList();
    return `
    <section class="panel"><div class="panel-head"><h3>${phaseLabel()}</h3><span class="badge ${monitoring ? "warn" : "ok"}">${monitoring ? "ON" : "Owner manages directly"}</span><span class="spacer"></span><button class="btn small ghost" data-action="admin-cat" data-cat="settings">Change phase in Settings</button></div>
    <p class="muted">${monitoring ? "Customer routine changes are saved here for review before they affect tomorrow's route or billing. Location approvals, payment confirmations and complaints always need owner action." : "Routine customer changes apply automatically for tomorrow. This view keeps the activity record and highlights only exceptions that need owner action."}</p>
    <div class="rowline"><div class="grow"><strong>Tomorrow route forecast</strong><small>${DemoCore.dateLabel(forecast.date)} · ${forecast.stops} stops · Day ${forecast.dayLitres} L · Evening ${forecast.eveningLitres} L</small></div><strong class="num">${forecast.litres} L</strong></div>
    </section>
    <div class="grid-2">
      <section class="panel"><div class="panel-head"><h3>Routine changes to review</h3><span class="badge ${reviews.length ? "warn" : "ok"}">${reviews.length}</span></div>
      ${reviews.length ? reviews.map((e) => { const c = DemoCore.customerById(state, e.customerId); return `<div class="rowline"><div class="grow"><strong>${esc(c ? c.name : e.customerId)} · ${esc(e.type)}</strong><small>${esc(e.detail)} · ${DemoCore.dateLabel(e.at)}</small></div><button class="btn small" data-action="review-ss-approve" data-id="${e.id}">Apply</button><button class="btn small danger" data-action="review-ss-override" data-id="${e.id}">Override</button></div>`; }).join("") : '<p class="muted">No routine changes are waiting. New customer quantity, skip, pause and resume actions will appear here during Monitoring Phase.</p>'}
      </section>
      <section class="panel"><div class="panel-head"><h3>Payment proofs to confirm</h3><span class="badge ${proofs.length ? "warn" : "ok"}">${proofs.length}</span></div>
      ${proofs.length ? proofs.map((p) => { const c = DemoCore.customerById(state, p.customerId); return `<div class="rowline"><div class="grow"><strong>${esc(c ? c.name : p.customerId)} · ${M(p.amount)}</strong><small>${esc(p.method)} · ${DemoCore.dateLabel(p.at)}${p.note ? " · " + esc(p.note) : ""}</small></div><button class="btn small" data-action="confirm-proof" data-id="${p.id}">Confirm</button><button class="btn small danger" data-action="reject-proof" data-id="${p.id}">Reject</button></div>`; }).join("") : '<p class="muted">No payment proofs are waiting. Customers submit proof from their Bill screen; only the owner can confirm payment.</p>'}
      </section>
    </div>
    <section class="panel alert-list"><div class="panel-head"><h3>Exceptions needing attention</h3><span class="badge ${exceptions.length ? "warn" : "ok"}">${exceptions.length ? exceptions.length + " open" : "All clear"}</span></div>
    ${exceptions.length ? exceptions.map((x) => `<div class="rowline"><span class="feed-dot ${x.kind === "amber" ? "amber" : x.kind === "red" ? "red" : "blue"}"></span><div class="grow">${esc(x.text)}</div><button class="btn small ghost" data-action="admin-cat" data-cat="${x.cat}">${x.cta}</button></div>`).join("") : '<p class="muted">No exceptions. Route, stock, approvals and balances are in order.</p>'}
    </section>
    <section class="panel"><div class="panel-head"><h3>Live activity</h3><span class="spacer"></span><button class="btn small ghost" data-action="csv-audit">Export activity CSV</button></div>
    ${state.audit.slice(0, 30).map((a) => `<div class="feed-item"><span class="feed-dot ${a.kind === "amber" ? "amber" : a.kind === "red" ? "red" : a.kind === "blue" ? "blue" : ""}"></span><div>${esc(a.text)}<div class="muted">${DemoCore.dateLabel(a.at)}${a.actor ? " · " + esc(a.actor) : ""}</div></div></div>`).join("")}
    </section>`;
  }
  function adminRoutes() {
    const t = DemoCore.totals(state);
    const stops = state.route.stopIds.map((id) => DemoCore.customerById(state, id)).filter(Boolean)
      .filter((c) => routeSlot === "All" || c.slot === routeSlot)
      .filter((c) => !routeSearch || (c.name + " " + c.phone + " " + c.address).toLowerCase().includes(routeSearch.toLowerCase()));
    return statStrip() + `
    <section class="panel">
      <div class="panel-head"><h3>Route — ${DemoCore.dateLabel(state.route.date)}</h3>
      ${state.route.published ? '<span class="badge ok">Published to rider</span>' : '<span class="badge warn">Draft — not published</span>'}
      <span class="spacer"></span>
      <button class="btn small ghost" data-action="gen-route">Generate route</button>
      <button class="btn small ghost" data-action="print-route">Print route sheet</button>
      <button class="btn small" data-action="publish-route" ${state.route.published ? "disabled" : ""}>Publish to rider</button></div>
      <p class="muted">Rider: ${esc(state.riders.find((r) => r.id === state.route.riderId)?.name || "—")} · ${state.route.stopIds.length} stops · ${t.plannedLitres} L planned · ${t.deliveredToday} delivered · ${t.notHomeToday} not at home · ${t.pendingToday} pending${state.route.finished ? " · route finished" : ""}</p>
      <div class="rowline"><div class="grow"><strong>Tomorrow forecast — ${DemoCore.dateLabel(DemoCore.tomorrowForecast(state).date)}</strong><small>${DemoCore.tomorrowForecast(state).stops} stops · Day ${DemoCore.tomorrowForecast(state).dayLitres} L · Evening ${DemoCore.tomorrowForecast(state).eveningLitres} L · stock to prepare ${DemoCore.tomorrowForecast(state).litres} L</small></div><strong class="num">${DemoCore.tomorrowForecast(state).litres} L</strong></div>
      <div class="progress" style="margin:10px 0"><i style="width:${state.route.stopIds.length ? Math.round(((t.deliveredToday + t.notHomeToday) / state.route.stopIds.length) * 100) : 0}%"></i></div>
      <div class="toolbar" style="margin-top:8px">
        <input class="inp" id="routeSearch" placeholder="Search stop, phone or address…" value="${esc(routeSearch)}" aria-label="Search route stops">
        <div class="filter-chips" role="group" aria-label="Filter by delivery time">
        ${["All", "Day", "Evening"].map((s) => `<button type="button" class="chip ${routeSlot === s ? "active" : ""}" data-action="route-slot" data-slot="${s}">${s} (${s === "All" ? state.route.stopIds.length : state.customers.filter((c) => c.active && c.slot === s).length})</button>`).join("")}
        </div>
      </div>
      <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>#</th><th>Customer</th><th>Address</th><th>Time</th><th class="num">Litres</th><th>Status</th><th class="num">Charge</th></tr></thead><tbody>
      ${stops.map((c) => { const m = state.todayMarks[c.id]; const idx = state.route.stopIds.indexOf(c.id) + 1; return `<tr><td>${idx}</td><td><strong>${esc(c.name)}</strong><div class="muted">${esc(c.phone)}</div></td><td>${esc(c.address)}${c.deliveryNote ? `<div class="muted">Note: ${esc(c.deliveryNote)}</div>` : ""}</td><td>${esc(c.slot)}</td><td class="num">${DemoCore.effectiveLitres(c, DemoCore.todayKey())} L</td><td>${m ? statusBadge(m.status) : '<span class="badge grey">Pending</span>'}</td><td class="num">${m ? M(m.charge) : "—"}</td></tr>`; }).join("")}
      </tbody></table></div>
    </section>`;
  }
  function filteredCustomers() {
    return state.customers.filter((c) => {
      const q = custSearch.toLowerCase();
      const matchQ = !q || (c.name + " " + c.phone + " " + c.area + " " + c.address).toLowerCase().includes(q);
      const matchSlot = custSlot === "All" || c.slot === custSlot;
      const b = DemoCore.billFor(state, c.id);
      const matchStatus = custStatus === "All" || (custStatus === "Outstanding" ? b.outstanding > 0 : custStatus === "Paid" ? b.outstanding <= 0 : (!c.active || DemoCore.isPausedOn(c, DemoCore.addDays(DemoCore.todayKey(), 1))));
      return matchQ && matchSlot && matchStatus;
    });
  }
  function adminCustomers() {
    const rows = filteredCustomers();
    const sel = DemoCore.customerById(state, selectedCustomerId);
    return `
    <section class="panel">
      <div class="panel-head"><h3>Customers (${rows.length})</h3><span class="spacer"></span>
      <div class="filter-chips">${["All", "Day", "Evening"].map((s) => `<button type="button" class="chip ${custSlot === s ? "active" : ""}" data-action="cust-slot" data-slot="${s}">${s}</button>`).join("")}</div>
      <div class="filter-chips">${["All", "Outstanding", "Paid", "Paused"].map((s) => `<button type="button" class="chip ${custStatus === s ? "active" : ""}" data-action="cust-status" data-status="${s}">${s}</button>`).join("")}</div>
      <button class="btn small ghost" data-action="csv-customers">Export CSV</button><button class="btn small ghost" data-action="print-customers">Print list</button></div>
      <div class="table-wrap"><table><thead><tr><th>Customer</th><th>Phone</th><th>Area</th><th>Plan</th><th class="num">Bill</th><th class="num">Paid</th><th class="num">Outstanding</th><th></th></tr></thead><tbody>
      ${rows.slice(0, 40).map((c) => { const b = DemoCore.billFor(state, c.id); return `<tr class="clickable ${sel && sel.id === c.id ? "selected" : ""}" data-action="select-customer" data-id="${c.id}"><td><strong>${esc(c.name)}</strong><div class="muted">${esc(c.address)}</div></td><td>${esc(c.phone)}</td><td>${esc(c.area)}</td><td>${c.litres} L · ${esc(c.slot)}</td><td class="num">${M(b.total)}</td><td class="num">${M(b.paid)}</td><td class="num">${M(b.outstanding)}</td><td><button class="btn small ghost" data-action="select-customer" data-id="${c.id}">View</button></td></tr>`; }).join("")}
      </tbody></table></div>
      ${rows.length > 40 ? '<p class="muted" style="margin-top:8px">Showing first 40 matches. Use search to narrow the list.</p>' : ""}
    </section>
    ${sel ? customerDetail(sel) : ""}
    <section class="panel"><h3 style="margin-bottom:10px">Add customer</h3>
      <form id="addCustomerForm" class="form-grid">
        <label class="f">Customer name<input name="name" required placeholder="e.g. Ahmed Raza"></label>
        <label class="f">Phone<input name="phone" required placeholder="03xx-xxxxxxx"></label>
        <label class="f full">Address<input name="address" required placeholder="House, Street, Block, Phase 8, Islamabad"></label>
        <label class="f">Daily litres<input name="litres" type="number" step="0.5" min="0.5" value="1.5" required></label>
        <label class="f">Delivery time<select name="slot"><option>Day</option><option>Evening</option></select></label>
        <div class="full"><button class="btn" type="submit">Add customer</button></div>
      </form>
    </section>
    <section class="panel"><h3 style="margin-bottom:10px">Riders</h3>
      ${state.riders.map((r) => `<div class="rowline"><div class="grow"><strong>${esc(r.name)}</strong><small>${esc(r.phone)} · ${esc(r.username)} · ${esc(r.vehicle || "")}</small></div>${r.active ? '<span class="badge ok">Active</span>' : '<span class="badge grey">Inactive</span>'}</div>`).join("")}
      <form id="addRiderForm" class="form-grid" style="margin-top:12px">
        <label class="f">Rider name<input name="name" required placeholder="e.g. Imran Shahid"></label>
        <label class="f">Phone<input name="phone" required placeholder="03xx-xxxxxxx"></label>
        <label class="f">Username<input name="username" required placeholder="rider.username"></label>
        <label class="f">Vehicle<input name="vehicle" placeholder="Honda CD 70"></label>
        <div class="full"><button class="btn" type="submit">Add rider</button></div>
      </form>
    </section>`;
  }
  function customerDetail(c) {
    const b = DemoCore.billFor(state, c.id);
    const pays = state.payments.filter((p) => p.customerId === c.id);
    const hist = state.deliveries.filter((d) => d.customerId === c.id).slice(-7).reverse();
    return `<section class="panel"><div class="panel-head"><h3>${esc(c.name)}</h3><span class="badge ${c.active ? "ok" : "grey"}">${c.active ? "Active" : "Paused"}</span><span class="spacer"></span>
      <a class="btn small ghost" target="_blank" rel="noopener" href="${DemoCore.whatsappLink("Assalam-o-Alaikum " + c.name + ", this is Ameer Hamza Dairy Farm.")}">WhatsApp customer</a>
      <button class="btn small ghost" data-action="toggle-customer-active" data-id="${c.id}">${c.active ? "Pause plan" : "Resume plan"}</button></div>
    <div class="detail-grid">
      <div>
        <dl class="kv"><dt>Phone</dt><dd>${esc(c.phone)}</dd><dt>Address</dt><dd>${esc(c.address)}</dd><dt>Map pin</dt><dd>${state.pendingLocations.some((l) => l.customerId === c.id && l.status === "PendingApproval") ? "Address change awaiting approval" : "Approved location on route"}</dd><dt>Plan</dt><dd>${c.litres} L daily · ${esc(c.slot)}</dd><dt>Delivery note</dt><dd>${esc(c.deliveryNote || "—")}</dd><dt>Scheduled change</dt><dd>${c.pendingPlan ? c.pendingPlan.litres + " L · " + esc(c.pendingPlan.slot) + " from " + DemoCore.dateLabel(c.pendingPlan.fromDate) : c.extraMilk ? "+" + c.extraMilk.litres + " L extra on " + DemoCore.dateLabel(c.extraMilk.date) : c.skipNext ? "Skipping " + DemoCore.dateLabel(c.skipDate || DemoCore.addDays(DemoCore.todayKey(), 1)) : c.pauseFrom ? "Paused " + DemoCore.dateLabel(c.pauseFrom) + " to " + DemoCore.dateLabel(c.pauseTo) : "None"}</dd><dt>Customer since</dt><dd>${DemoCore.dateLabel(c.joined)}</dd><dt>Current bill</dt><dd>${M(b.total)} (${b.litres} L delivered, ${b.notHome} not at home)</dd><dt>Outstanding</dt><dd>${M(b.outstanding)}</dd></dl>
        <h4 style="margin:14px 0 6px;font-size:13.5px">Self-service activity</h4>
        ${(state.selfServiceEvents || []).filter((e) => e.customerId === c.id).slice(0, 4).map((e) => `<div class="rowline"><div class="grow"><strong>${esc(e.type)}</strong><small>${esc(e.detail)} · ${DemoCore.dateLabel(e.at)}</small></div>${statusBadge(e.status)}</div>`).join("") || '<p class="muted">No self-service changes recorded.</p>'}
        <h4 style="margin:14px 0 6px;font-size:13.5px">Payment proofs</h4>
        ${(state.paymentProofs || []).filter((p) => p.customerId === c.id).slice(0, 3).map((p) => `<div class="rowline"><div class="grow"><strong>${M(p.amount)}</strong><small>${esc(p.method)} · ${DemoCore.dateLabel(p.at)}</small></div>${statusBadge(p.status)}</div>`).join("") || '<p class="muted">No payment proofs submitted.</p>'}
        <h4 style="margin:14px 0 6px;font-size:13.5px">Requests from this customer</h4>
        ${state.requests.filter((r) => r.fromRole === "customer" && r.fromId === c.id).slice(0, 4).map((r) => `<div class="rowline"><div class="grow"><strong>${esc(r.type)}</strong><small>${esc(r.message)} · ${DemoCore.dateLabel(r.at)}</small></div>${statusBadge(r.status)}</div>`).join("") || '<p class="muted">No requests from this customer.</p>'}
        <h4 style="margin:14px 0 6px;font-size:13.5px">Notes</h4>
        ${(c.notes || []).map((n) => `<div class="rowline"><div class="grow">${esc(n.text)}<small>${DemoCore.dateLabel(n.at)} · ${esc(n.by)}</small></div></div>`).join("") || '<p class="muted">No notes yet.</p>'}
        <form id="customerNoteForm" data-id="${c.id}" style="display:flex;gap:6px;margin-top:8px"><input class="inp" name="text" placeholder="Add a note…" required style="flex:1"><button class="btn small" type="submit">Add note</button></form>
        <h4 style="margin:14px 0 6px;font-size:13.5px">Recent deliveries</h4>
        ${hist.map((d) => `<div class="rowline"><div class="grow"><strong>${DemoCore.dateLabel(d.date)}</strong><small>${d.litres} L · ${esc(d.time || "")}</small></div>${statusBadge(d.status)}<strong class="num">${M(d.charge)}</strong></div>`).join("")}
      </div>
      <div>
        <h4 style="margin:0 0 8px;font-size:13.5px">Edit customer</h4>
        <form id="editCustomerForm" class="form-grid" data-id="${c.id}">
          <label class="f">Name<input name="name" value="${esc(c.name)}" required></label>
          <label class="f">Phone<input name="phone" value="${esc(c.phone)}" required></label>
          <label class="f full">Address<input name="address" value="${esc(c.address)}" required></label>
          <label class="f">Daily litres<input name="litres" type="number" step="0.5" min="0.5" value="${c.litres}" required></label>
          <label class="f">Delivery time<select name="slot"><option ${c.slot === "Day" ? "selected" : ""}>Day</option><option ${c.slot === "Evening" ? "selected" : ""}>Evening</option></select></label>
          <div class="full"><button class="btn small" type="submit">Save changes</button></div>
        </form>
        <h4 style="margin:16px 0 8px;font-size:13.5px">Record payment</h4>
        <form id="detailPaymentForm" class="form-grid" data-id="${c.id}">
          <label class="f">Amount (Rs)<input name="amount" type="number" min="1" required placeholder="e.g. 2000"></label>
          <label class="f">Method<select name="method"><option>Cash</option><option>Bank transfer</option></select></label>
          <div class="full"><button class="btn small" type="submit">Record payment</button></div>
        </form>
        <h4 style="margin:16px 0 6px;font-size:13.5px">Payments received</h4>
        ${pays.length ? pays.map((p) => `<div class="rowline"><div class="grow"><strong>${M(p.amount)}</strong><small>${esc(p.method)} · ${DemoCore.dateLabel(p.date)} · received by ${esc(p.receivedBy)}</small></div></div>`).join("") : '<p class="muted">No payments recorded yet.</p>'}
      </div>
    </div></section>`;
  }
  function adminApprovals() {
    const locs = state.pendingLocations.filter((l) => l.status === "PendingApproval");
    const qtys = state.quantityRequests.filter((q) => q.status === "PendingApproval");
    const cmps = state.complaints.filter((c) => c.status === "Open");
    return `
    <section class="panel"><div class="panel-head"><h3>Location approvals</h3><span class="badge warn">${locs.length} pending</span></div>
    ${locs.length ? locs.map((l) => `<div class="rowline"><div class="grow"><strong>${esc(l.name)}</strong><small>${esc(l.source)} submission · ${esc(l.phone)} · ${l.litres} L · ${esc(l.slot)} · ${DemoCore.dateLabel(l.at)}</small><small>${esc(l.address)}</small></div><button class="btn small" data-action="approve-loc" data-id="${l.id}">Approve</button><button class="btn small danger" data-action="reject-loc" data-id="${l.id}">Reject</button></div>`).join("") : '<p class="muted">No location approvals waiting. Rider and customer submissions will appear here.</p>'}
    </section>
    <section class="panel"><div class="panel-head"><h3>Quantity &amp; plan requests</h3><span class="badge warn">${qtys.length} pending</span></div>
    ${qtys.length ? qtys.map((q) => { const c = DemoCore.customerById(state, q.customerId); return `<div class="rowline"><div class="grow"><strong>${esc(c ? c.name : q.customerId)}</strong><small>Request: ${q.litres} L${q.slot ? " · " + esc(q.slot) : ""} from ${DemoCore.dateLabel(q.fromDate)} · current plan ${c ? c.litres + " L · " + c.slot : "—"}</small></div><button class="btn small" data-action="approve-qty" data-id="${q.id}">Approve</button><button class="btn small danger" data-action="reject-qty" data-id="${q.id}">Reject</button></div>`; }).join("") : '<p class="muted">No quantity requests waiting.</p>'}
    </section>
    <section class="panel"><div class="panel-head"><h3>Complaints</h3><span class="badge warn">${cmps.length} open</span></div>
    ${cmps.length ? cmps.map((cmp) => { const c = DemoCore.customerById(state, cmp.customerId); const d = state.deliveries.find((x) => x.id === cmp.deliveryId); return `<div class="rowline"><div class="grow"><strong>${esc(c ? c.name : cmp.customerId)}</strong><small>${esc(cmp.message)} · delivery ${d ? DemoCore.dateLabel(d.date) : ""} · filed ${DemoCore.dateLabel(cmp.at)}</small></div><button class="btn small" data-action="resolve-complaint" data-id="${cmp.id}">Resolve</button></div>`; }).join("") : '<p class="muted">No open complaints.</p>'}
    </section>`;
  }
  let reqFilter = "All";
  function adminRequests() {
    const reqs = state.requests.filter((r) => reqFilter === "All" || r.fromRole === reqFilter)
      .filter((r) => !reqSearch || (r.fromName + " " + r.type + " " + r.message + " " + r.status).toLowerCase().includes(reqSearch.toLowerCase()));
    return `<section class="panel"><div class="panel-head"><h3>Requests inbox</h3><span class="badge warn">${state.requests.filter((r) => r.status === "Pending").length} pending</span><span class="spacer"></span>
    <input class="inp" id="reqSearch" placeholder="Search requests…" value="${esc(reqSearch)}" style="max-width:220px">
    <div class="filter-chips">${[["All", "All"], ["rider", "Rider"], ["customer", "Customer"]].map(([v, l]) => `<button type="button" class="chip ${reqFilter === v ? "active" : ""}" data-action="req-filter" data-filter="${v}">${l}</button>`).join("")}</div></div>
    <p class="muted">Messages from the Rider and Customer portals arrive here. Approve, reject, or reply — the sender sees the status and reply in their Requests and Notifications.</p>
    ${reqs.length ? reqs.map((r) => `<div class="rowline" style="align-items:flex-start"><div class="grow"><strong>${esc(r.fromName)}</strong> <span class="badge ${r.fromRole === "rider" ? "blue" : "ok"}">${r.fromRole === "rider" ? "Rider" : "Customer"}</span> <span class="badge grey">${esc(r.type)}</span>
      <small>${esc(r.message)}</small><small>${DemoCore.dateLabel(r.at)} · Status: ${esc(r.status)}${r.reply ? " · Reply: " + esc(r.reply) : ""}</small>
      <form class="req-reply-form" data-id="${r.id}" style="display:flex;gap:6px;margin-top:7px;flex-wrap:wrap">
        <input class="inp" name="reply" placeholder="Write a reply…" value="${esc(r.reply || "")}" style="flex:1;min-width:180px">
        <button class="btn small" type="submit" name="decision" value="approve">Approve</button>
        <button class="btn small danger" type="submit" name="decision" value="reject">Reject</button>
        <button class="btn small ghost" type="submit" name="decision" value="reply">Reply only</button>
      </form></div></div>`).join("") : '<p class="muted">No requests in this filter.</p>'}
    </section>`;
  }
  function invoiceDetailHtml(inv) {
    const c = DemoCore.customerById(state, inv.customerId);
    const b = DemoCore.billFor(state, inv.customerId);
    const lines = state.deliveries.filter((d) => d.customerId === inv.customerId && d.date >= DemoCore.addDays(DemoCore.todayKey(), -14)).slice(-14);
    return `<h2>Ameer Hamza Dairy Farm</h2><p class="muted">Farmhouse Phase 8, Islamabad · WhatsApp ${waNum()}</p>
    <h3 style="margin:12px 0 4px">Invoice ${esc(inv.id)}</h3>
    <p><strong>${esc(c ? c.name : inv.customerId)}</strong> · ${esc(c ? c.address : "")} · ${esc(c ? c.phone : "")}</p>
    <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Date</th><th>Litres</th><th>Status</th><th class="num">Charge</th></tr></thead><tbody>
    ${lines.map((d) => `<tr><td>${DemoCore.dateLabel(d.date)}</td><td>${d.litres} L</td><td>${d.status === "delivered" ? "Delivered" : "Not at home"}</td><td class="num">${M(d.charge)}</td></tr>`).join("")}
    </tbody></table></div>
    <div class="bill-lines" style="margin-top:10px"><div class="bl"><span>Total</span><strong>${M(b.total)}</strong></div><div class="bl"><span>Paid</span><strong>${M(b.paid)}</strong></div><div class="bl total"><span>Outstanding</span><strong>${M(b.outstanding)}</strong></div></div>
    <p class="muted" style="margin-top:8px">Milk Rs ${DemoCore.price(state)} per litre · Not at home charged Rs 0 · Pay anytime — no late fee · Payments are received by the owner.</p>`;
  }
  function adminBilling() {
    const t = DemoCore.totals(state);
    const cc = state.closeCheck || {};
    const invoices = state.invoices.filter((inv) => { const c = DemoCore.customerById(state, inv.customerId); return !invSearch || (inv.id + " " + (c ? c.name : "")).toLowerCase().includes(invSearch.toLowerCase()); });
    const selInv = state.invoices.find((i) => i.id === selectedInvoiceId);
    return `
    <section class="panel"><div class="panel-head"><h3>Month-end close checklist</h3></div>
      <div class="rowline"><span class="badge ${cc.deliveriesLocked ? "ok" : "warn"}">${cc.deliveriesLocked ? "Done" : "Open"}</span><div class="grow"><strong>Deliveries locked</strong><small>Lock the cycle before final billing</small></div><button class="btn small ghost" data-action="close-lock">${cc.deliveriesLocked ? "Unlock" : "Lock deliveries"}</button></div>
      <div class="rowline"><span class="badge ${state.invoices.length ? "ok" : "warn"}">${state.invoices.length ? "Done" : "Open"}</span><div class="grow"><strong>Invoices generated</strong><small>${state.invoices.length} invoices in this cycle</small></div><button class="btn small ghost" data-action="gen-bills">Generate bills</button></div>
      <div class="rowline"><span class="badge ${state.payments.length ? "ok" : "warn"}">${state.payments.length ? "Done" : "Open"}</span><div class="grow"><strong>Payments recorded</strong><small>${state.payments.length} payments · collected ${M(t.collected)}</small></div><button class="btn small ghost" data-action="admin-cat" data-cat="payments">Open payments</button></div>
      <div class="rowline"><span class="badge ${cc.stockReviewed ? "ok" : "warn"}">${cc.stockReviewed ? "Done" : "Open"}</span><div class="grow"><strong>Stock variance reviewed</strong><small>Current variance ${t.stockVariance} L</small></div><button class="btn small ghost" data-action="close-stock">${cc.stockReviewed ? "Reviewed" : "Mark reviewed"}</button></div>
      <div class="rowline"><span class="badge ${cc.backupTaken ? "ok" : "warn"}">${cc.backupTaken ? "Done" : "Open"}</span><div class="grow"><strong>Backup taken</strong><small>Export a backup before closing</small></div><button class="btn small ghost" data-action="export-backup">Export backup</button></div>
    </section>
    <section class="panel"><div class="panel-head"><h3>Current billing cycle</h3><span class="spacer"></span><input class="inp" id="invSearch" placeholder="Search invoice or customer…" value="${esc(invSearch)}" style="max-width:240px"><button class="btn small" data-action="gen-bills">Generate bills</button></div>
    <p class="muted">Cycle from ${DemoCore.dateLabel(DemoCore.addDays(DemoCore.todayKey(), -14))} to ${DemoCore.dateLabel(DemoCore.todayKey())} · Rs ${DemoCore.price(state)} per litre · NOT AT HOME charged Rs 0 · pay anytime, no late fee. Total billed ${M(t.billing)} · collected ${M(t.collected)} · outstanding ${M(t.outstanding)}.</p>
    <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Invoice</th><th>Customer</th><th class="num">Total</th><th class="num">Paid</th><th class="num">Outstanding</th><th>Status</th><th></th></tr></thead><tbody>
    ${invoices.slice(0, 40).map((inv) => { const c = DemoCore.customerById(state, inv.customerId); return `<tr class="clickable ${selInv && selInv.id === inv.id ? "selected" : ""}" data-action="select-invoice" data-id="${inv.id}"><td>${esc(inv.id)}</td><td><strong>${esc(c ? c.name : inv.customerId)}</strong></td><td class="num">${M(inv.total)}</td><td class="num">${M(inv.paid)}</td><td class="num">${M(inv.outstanding)}</td><td>${statusBadge(inv.status)}</td><td><button class="btn small ghost" data-action="goto-payment" data-id="${inv.customerId}">Record payment</button></td></tr>`; }).join("")}
    </tbody></table></div></section>
    ${selInv ? `<section class="panel"><div class="panel-head"><h3>Invoice detail — ${esc(selInv.id)}</h3><span class="spacer"></span><button class="btn small" data-action="print-invoice" data-id="${selInv.id}">Print / download invoice</button></div>${invoiceDetailHtml(selInv)}</section>` : ""}`;
  }
  function adminPayments() {
    const t = DemoCore.totals(state);
    const outstandingAll = state.customers.map((c) => ({ c, b: DemoCore.billFor(state, c.id) })).filter((x) => x.b.outstanding > 0).sort((a, b) => b.b.outstanding - a.b.outstanding);
    const outstanding = outstandingAll.filter(({ c }) => !paySearch || (c.name + " " + c.phone + " " + c.area).toLowerCase().includes(paySearch.toLowerCase())).slice(0, 12);
    const proofs = (state.paymentProofs || []).filter((p) => p.status === "Pending");
    const unpaidCount = state.invoices.filter((i) => i.status === "Unpaid").length;
    const partialCount = state.invoices.filter((i) => i.status === "Partially paid").length;
    const paidCount = state.invoices.filter((i) => i.status === "Paid").length;
    const recentPayments = state.payments.filter((p) => { const c = DemoCore.customerById(state, p.customerId); return !paySearch || ((c ? c.name : "") + " " + p.method + " " + p.amount).toLowerCase().includes(paySearch.toLowerCase()); });
    return `
    <section class="panel"><div class="panel-head"><h3>Payment proofs awaiting owner confirmation</h3><span class="badge ${proofs.length ? "warn" : "ok"}">${proofs.length}</span><span class="spacer"></span><input class="inp" id="paySearch" placeholder="Search payments or customers…" value="${esc(paySearch)}" style="max-width:260px"></div>
    ${proofs.length ? proofs.map((p) => { const c = DemoCore.customerById(state, p.customerId); return `<div class="rowline"><div class="grow"><strong>${esc(c ? c.name : p.customerId)} · ${M(p.amount)}</strong><small>${esc(p.method)} · ${DemoCore.dateLabel(p.at)}${p.note ? " · " + esc(p.note) : ""} · outstanding ${M(DemoCore.billFor(state, p.customerId).outstanding)}</small></div><button class="btn small" data-action="confirm-proof" data-id="${p.id}">Confirm payment</button><button class="btn small danger" data-action="reject-proof" data-id="${p.id}">Reject</button></div>`; }).join("") : '<p class="muted">No payment proofs are waiting. A customer proof never marks a bill paid until Shehriyaar confirms it here.</p>'}
    </section>
    <div class="stat-strip four">
      <div class="stat"><span>Outstanding</span><strong>${M(t.outstanding)}</strong><small>${outstandingAll.length} customers</small></div>
      <div class="stat"><span>Unpaid invoices</span><strong>${unpaidCount}</strong><small>no payment yet</small></div>
      <div class="stat"><span>Partially paid</span><strong>${partialCount}</strong><small>balance remains</small></div>
      <div class="stat"><span>Paid invoices</span><strong>${paidCount}</strong><small>settled this cycle</small></div>
    </div>
    <div class="grid-2">
    <section class="panel"><h3 style="margin-bottom:10px">Record payment (owner)</h3>
      <form id="paymentForm" class="form-grid">
        <label class="f full">Customer<select name="customerId">${state.customers.map((c) => `<option value="${c.id}" ${c.id === selectedCustomerId ? "selected" : ""}>${esc(c.name)} — outstanding ${M(DemoCore.billFor(state, c.id).outstanding)}</option>`).join("")}</select></label>
        <label class="f">Amount (Rs)<input name="amount" type="number" min="1" required placeholder="e.g. 2500"></label>
        <label class="f">Method<select name="method"><option>Cash</option><option>Bank transfer</option></select></label>
        <div class="full"><button class="btn" type="submit">Record payment</button></div>
      </form>
      <p class="muted" style="margin-top:10px">Payments are received by the owner only. Collected so far: ${M(t.collected)}.</p>
    </section>
    <section class="panel"><h3 style="margin-bottom:8px">Highest outstanding</h3>
      ${outstanding.map(({ c, b }) => `<div class="rowline"><div class="grow"><strong>${esc(c.name)}</strong><small>${esc(c.area)} · ${c.litres} L · ${esc(c.slot)}</small></div><strong class="num">${M(b.outstanding)}</strong><button class="btn small ghost" data-action="goto-payment" data-id="${c.id}">Pay</button></div>`).join("") || '<p class="muted">No outstanding balances.</p>'}
    </section></div>
    <section class="panel"><h3 style="margin-bottom:8px">Recent payments</h3>
      <div class="table-wrap"><table><thead><tr><th>Date</th><th>Customer</th><th>Method</th><th>Received by</th><th class="num">Amount</th></tr></thead><tbody>
      ${recentPayments.slice(0, 20).map((p) => { const c = DemoCore.customerById(state, p.customerId); return `<tr><td>${DemoCore.dateLabel(p.date)}</td><td>${esc(c ? c.name : p.customerId)}</td><td>${esc(p.method)}</td><td>${esc(p.receivedBy)}</td><td class="num">${M(p.amount)}</td></tr>`; }).join("")}
      </tbody></table></div>
    </section>`;
  }
  function adminStock() {
    const t = DemoCore.totals(state);
    return `
    <div class="stat-strip five">
      <div class="stat"><span>Issued</span><strong>${state.stock.issued} L</strong><small>to rider today</small></div>
      <div class="stat"><span>Delivered</span><strong>${t.deliveredLitresToday} L</strong><small>${t.deliveredToday} stops</small></div>
      <div class="stat"><span>Returned</span><strong>${state.stock.returnedConfirmed} L</strong><small>owner confirmed</small></div>
      <div class="stat"><span>Return pending</span><strong>${state.stock.returnPending} L</strong><small>awaiting confirmation</small></div>
      <div class="stat"><span>Variance</span><strong>${t.stockVariance} L</strong><small>wasted ${state.stock.wasted} L</small></div>
    </div>
    <div class="grid-2">
    <section class="panel"><h3 style="margin-bottom:10px">Issue milk to rider</h3>
      <form id="stockIssueForm" class="form-grid"><label class="f">Litres issued<input name="litres" type="number" step="0.5" min="0" value="${state.stock.issued}" required></label>
      <div style="align-self:end"><button class="btn" type="submit">Update issued</button></div></form>
      <h3 style="margin:16px 0 8px">Returned milk confirmation</h3>
      ${state.stock.returnPending > 0 ? `<div class="rowline"><div class="grow"><strong>${state.stock.returnPending} L reported returned</strong><small>Reported by rider — owner confirmation required</small></div><button class="btn small" data-action="confirm-return">Confirm return</button></div>` : '<p class="muted">No returned milk awaiting confirmation. The rider reports returns from the Rider app Stock screen.</p>'}
    </section>
    <section class="panel"><h3 style="margin-bottom:10px">Record wasted milk</h3>
      <form id="stockWasteForm" class="form-grid"><label class="f">Litres wasted<input name="litres" type="number" step="0.5" min="0" required placeholder="e.g. 1.5"></label>
      <div style="align-self:end"><button class="btn ghost" type="submit">Record waste</button></div></form>
      <h3 style="margin:16px 0 8px">Reconciliation</h3>
      <dl class="kv"><dt>Issued</dt><dd>${state.stock.issued} L</dd><dt>Delivered</dt><dd>${t.deliveredLitresToday} L</dd><dt>Returned (confirmed)</dt><dd>${state.stock.returnedConfirmed} L</dd><dt>Wasted</dt><dd>${state.stock.wasted} L</dd><dt>Variance</dt><dd>${t.stockVariance} L</dd></dl>
    </section></div>`;
  }
  function adminReports() {
    const series = DemoCore.dailySeries(state, 14);
    const t = DemoCore.totals(state);
    const dayC = state.customers.filter((c) => c.active && c.slot === "Day");
    const eveC = state.customers.filter((c) => c.active && c.slot === "Evening");
    const notHome = state.deliveries.filter((d) => d.status === "not_at_home").slice(-10).reverse();
    return `
    <div class="grid-2">
      <section class="panel"><h3 style="margin-bottom:8px">Deliveries per day (14 days)</h3>${barChart(series.map((d) => ({ label: d.label.split(" ")[0], value: d.delivered })))}</section>
      <section class="panel"><h3 style="margin-bottom:8px">Litres delivered per day</h3>${barChart(series.map((d) => ({ label: d.label.split(" ")[0], value: Math.round(d.litres) })), "#1d6fb8")}</section>
    </div>
    <div class="grid-2">
      <section class="panel"><h3 style="margin-bottom:8px">Plan split</h3>
        <div class="rowline"><div class="grow"><strong>Day delivery</strong><small>${dayC.length} customers</small></div><strong class="num">${dayC.reduce((s, c) => s + c.litres, 0)} L</strong></div>
        <div class="rowline"><div class="grow"><strong>Evening delivery</strong><small>${eveC.length} customers</small></div><strong class="num">${eveC.reduce((s, c) => s + c.litres, 0)} L</strong></div>
        <div class="rowline"><div class="grow"><strong>Billing this cycle</strong><small>collected ${M(t.collected)}</small></div><strong class="num">${M(t.billing)}</strong></div>
      </section>
      <section class="panel"><h3 style="margin-bottom:8px">Recent NOT AT HOME</h3>
        ${notHome.map((d) => { const c = DemoCore.customerById(state, d.customerId); return `<div class="rowline"><div class="grow"><strong>${esc(c ? c.name : d.customerId)}</strong><small>${DemoCore.dateLabel(d.date)} · ${d.litres} L · Rs 0 charged</small></div>${statusBadge(d.status)}</div>`; }).join("") || '<p class="muted">No missed deliveries recorded.</p>'}
      </section>
    </div>
    <section class="panel"><div class="panel-head"><h3>Reports &amp; exports</h3><span class="spacer"></span><button class="btn small ghost" data-action="print-daily-report">Print daily report</button><button class="btn small ghost" data-action="print-billing-report">Print billing report</button></div>
      <div class="toolbar">
        <button class="btn small" data-action="csv-deliveries">Deliveries CSV</button>
        <button class="btn small" data-action="csv-invoices">Invoices CSV</button>
        <button class="btn small" data-action="csv-payments">Payments CSV</button>
        <button class="btn small" data-action="csv-customers">Customers CSV</button>
        <button class="btn small ghost" data-action="print-customers">Print customer list</button>
      </div>
      <div class="grid-2" style="margin-top:12px">
        <div><h4 style="font-size:13.5px;margin-bottom:6px">Rider performance — last 7 days</h4>
        ${DemoCore.dailySeries(state, 7).reverse().map((d) => `<div class="rowline"><div class="grow"><strong>${DemoCore.dateLabel(d.date)}</strong><small>${esc(state.riders[0] ? state.riders[0].name : "Rider")} · ${d.litres} L</small></div><span class="badge ok">${d.delivered} delivered</span><span class="badge bad">${d.notHome} not home</span></div>`).join("")}
        </div>
        <div><h4 style="font-size:13.5px;margin-bottom:6px">Monthly billing summary</h4>
          <dl class="kv"><dt>Total billed</dt><dd>${M(t.billing)}</dd><dt>Collected</dt><dd>${M(t.collected)}</dd><dt>Outstanding</dt><dd>${M(t.outstanding)}</dd><dt>Tomorrow forecast</dt><dd>${DemoCore.tomorrowForecast(state).litres} L · ${DemoCore.tomorrowForecast(state).stops} stops</dd></dl>
        </div>
      </div>
    </section>
    <section class="panel"><div class="panel-head"><h3>WhatsApp message previews</h3><span class="badge ok">${waNum()}</span></div>
      <p class="muted">Preview the message, then open WhatsApp to send it from the farm number. Delivery marks and payment confirmations also create in-app notifications.</p>
      ${(() => {
        const delivered = state.deliveries.filter((d) => d.status === "delivered").slice(-1)[0];
        const dc = delivered ? DemoCore.customerById(state, delivered.customerId) : null;
        const topDue = state.customers.map((c) => ({ c, b: DemoCore.billFor(state, c.id) })).filter((x) => x.b.outstanding > 0).sort((a, b) => b.b.outstanding - a.b.outstanding)[0];
        const replied = state.requests.find((r) => r.reply);
        const previews = [
          ["Delivered", dc ? "Assalam-o-Alaikum " + dc.name + ", your " + delivered.litres + " L fresh milk has been delivered today. Ameer Hamza Dairy Farm." : "Delivered message preview will appear after a delivery mark."],
          ["Bill ready", topDue ? "Assalam-o-Alaikum " + topDue.c.name + ", your Ameer Hamza Dairy Farm milk bill is ready. Outstanding: " + M(topDue.b.outstanding) + ". Pay anytime — no late fee." : "Bill-ready preview will appear when a balance is outstanding."],
          ["Payment reminder", topDue ? "Assalam-o-Alaikum " + topDue.c.name + ", a gentle reminder: your milk balance is " + M(topDue.b.outstanding) + ". Pay anytime. Ameer Hamza Dairy Farm." : "Payment reminder preview will appear when a balance is outstanding."],
          ["Request reply", replied ? "Reply from Ameer Hamza Dairy Farm on your request (" + replied.type + "): " + replied.reply : "Request-reply preview will appear after Admin replies to a request."],
        ];
        return previews.map(([label, text]) => `<div class="rowline"><div class="grow"><strong>${label}</strong><small>${esc(text)}</small></div><a class="btn small ghost" target="_blank" rel="noopener" href="${waLink(text)}">Open WhatsApp</a></div>`).join("");
      })()}
      <h4 style="margin:14px 0 6px;font-size:13.5px">Recent notifications</h4>
      ${state.notifications.slice(0, 8).map((n) => { const c = DemoCore.customerById(state, n.customerId); return `<div class="rowline"><div class="grow"><strong>${esc(c ? c.name : (n.riderId ? "Rider" : n.customerId))}</strong><small>${esc(n.text)}</small></div><a class="btn small ghost" target="_blank" rel="noopener" href="${waLink(n.text)}">Open WhatsApp</a></div>`; }).join("") || '<p class="muted">No notifications yet.</p>'}
    </section>`;
  }
  function adminBackup() {
    return `
    <section class="panel"><h3 style="margin-bottom:8px">Data backup &amp; restore</h3>
      <p class="muted">Export a full backup of farm records (customers, routes, deliveries, payments, stock), restore it later, or reset the records to the starting set. Records can be replaced with live customer data without changing any screen or workflow.</p>
      <div class="toolbar" style="margin-top:12px">
        <button class="btn" data-action="export-backup">Export backup</button>
        <label class="btn ghost" style="cursor:pointer">Restore backup<input type="file" id="importFile" accept="application/json" hidden></label>
        <button class="btn danger" data-action="reset-data">Reset records</button>
      </div>
      <p class="muted" id="backupStatus" role="status" style="margin-top:10px"></p>
      ${pendingRestore ? `<div class="notice amber" style="margin-top:12px"><strong>Restore preview — check before confirming</strong>
        <div class="muted" style="margin-top:6px">Customers: ${pendingRestore.state.customers.length} · Deliveries: ${pendingRestore.state.deliveries.length} · Payments: ${pendingRestore.state.payments.length} · Requests: ${(pendingRestore.state.requests || []).length} · Records date: ${DemoCore.dateLabel(pendingRestore.state.seededFor || DemoCore.todayKey())}</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn small" data-action="restore-confirm">Confirm restore</button><button class="btn small ghost" data-action="restore-cancel">Cancel</button></div></div>` : ""}
      <dl class="kv" style="margin-top:12px"><dt>Customers</dt><dd>${state.customers.length}</dd><dt>Deliveries recorded</dt><dd>${state.deliveries.length}</dd><dt>Payments recorded</dt><dd>${state.payments.length}</dd><dt>WhatsApp number</dt><dd>${DemoCore.WHATSAPP_DISPLAY}</dd><dt>Records date</dt><dd>${DemoCore.dateLabel(state.seededFor)}</dd></dl>
      <p class="muted" style="margin-top:10px">Backups never include account passwords.</p>
    </section>
    <section class="panel"><h3 style="margin-bottom:8px">Account security</h3>
      <p class="muted">Signed in as <strong>${esc(session ? session.username : "")}</strong>. The portal locks after 5 minutes without activity.</p>
      <form id="changePasswordForm" class="form-grid" style="margin-top:10px">
        ${passwordField("Current password", "current", 'autocomplete="current-password" required')}
        ${passwordField("New password", "next", 'autocomplete="new-password" maxlength="128" required')}
        <div class="full"><button class="btn small" type="submit">Change password</button></div>
      </form>
    </section>`;
  }
  let previewRiderTab = "today";
  let previewCustTab = "home";
  let previewCustomerId = null;
  function adminRiderPortal() {
    const rider = state.riders.find((r) => r.id === state.route.riderId) || state.riders[0];
    const stops = state.route.stopIds.map((id) => DemoCore.customerById(state, id)).filter(Boolean);
    const t = DemoCore.totals(state);
    let body = "";
    if (previewRiderTab === "today") {
      body = `<div class="progress" style="margin-bottom:10px"><i style="width:${stops.length ? Math.round(((t.deliveredToday + t.notHomeToday) / stops.length) * 100) : 0}%"></i></div>
      <p class="muted">${t.deliveredToday} delivered · ${t.notHomeToday} not at home · ${t.pendingToday} pending · ${t.deliveredLitresToday} L delivered</p>
      ${stops.slice(0, 25).map((c, i) => { const m = state.todayMarks[c.id]; return `<div class="rowline"><span class="stop-no ${m ? (m.status === "delivered" ? "done" : "missed") : ""}" style="${m ? "" : ""}">${i + 1}</span><div class="grow"><strong>${esc(c.name)}</strong><small>${esc(c.address)} · ${c.litres} L · ${esc(c.slot)}</small></div>${m ? statusBadge(m.status) : '<span class="badge grey">Pending</span>'}</div>`; }).join("")}
      ${stops.length > 25 ? '<p class="muted">Showing first 25 stops in preview. Full route is under Routes.</p>' : ""}`;
    } else if (previewRiderTab === "map") {
      body = routeMapSvg(stops, null) + `<p class="muted" style="margin-top:8px">${stops.length} sequenced stops · green delivered · red not at home · amber next stop.</p>`;
    } else {
      const series = DemoCore.dailySeries(state, 7).reverse();
      body = series.map((d) => `<div class="rowline"><div class="grow"><strong>${DemoCore.dateLabel(d.date)}</strong><small>${d.litres} L delivered</small></div><span class="badge ok">${d.delivered} delivered</span><span class="badge bad">${d.notHome} not at home</span></div>`).join("");
    }
    return `<section class="panel"><div class="panel-head"><h3>Rider Portal preview — ${esc(rider ? rider.name : "")}</h3><span class="badge blue">Owner preview</span><span class="spacer"></span><button class="btn small ghost" data-action="admin-cat" data-cat="routes">Manage route</button></div>
    <p class="muted">This is what the rider sees after signing in with the rider account. Route, stock and approvals are managed from the Admin categories.</p>
    <div class="filter-chips" style="margin:10px 0">${[["today", "Today"], ["map", "Route Map"], ["history", "History"]].map(([id, l]) => `<button type="button" class="chip ${previewRiderTab === id ? "active" : ""}" data-action="preview-rider-tab" data-tab="${id}">${l}</button>`).join("")}</div>
    ${body}</section>`;
  }
  function adminCustomerPortal() {
    if (!previewCustomerId || !DemoCore.customerById(state, previewCustomerId)) previewCustomerId = state.customers[0]?.id;
    const c = DemoCore.customerById(state, previewCustomerId);
    const b = DemoCore.billFor(state, c.id);
    const todayMark = state.todayMarks[c.id];
    let body = "";
    if (previewCustTab === "home") {
      body = `<dl class="kv"><dt>Today</dt><dd>${todayMark ? (todayMark.status === "delivered" ? "Delivered · " + M(todayMark.charge) : "Not at home · Rs 0") : "Delivery pending"}</dd><dt>Plan</dt><dd>${c.litres} L daily · ${esc(c.slot)}</dd><dt>Address</dt><dd>${esc(c.address)}</dd><dt>Outstanding</dt><dd>${M(b.outstanding)}</dd></dl>`;
    } else if (previewCustTab === "deliveries") {
      body = state.deliveries.filter((d) => d.customerId === c.id).slice(-10).reverse().map((d) => `<div class="rowline"><div class="grow"><strong>${DemoCore.dateLabel(d.date)}</strong><small>${d.litres} L</small></div>${statusBadge(d.status)}<strong class="num">${M(d.charge)}</strong></div>`).join("");
    } else {
      body = `<div class="bill-lines"><div class="bl"><span>Milk delivered (${b.litres} L × Rs 230)</span><strong>${M(b.total)}</strong></div><div class="bl"><span>Not at home (${b.notHome})</span><strong>Rs 0</strong></div><div class="bl"><span>Paid</span><strong>${M(b.paid)}</strong></div><div class="bl total"><span>Outstanding</span><strong>${M(b.outstanding)}</strong></div></div><p class="muted" style="margin-top:8px">Pay anytime — no late fee. Payments are received by the owner.</p>`;
    }
    return `<section class="panel"><div class="panel-head"><h3>Customer Portal preview</h3><span class="badge blue">Owner preview</span><span class="spacer"></span>
    <select class="inp" id="previewCustomerSelect" style="max-width:280px">${state.customers.map((x) => `<option value="${x.id}" ${x.id === c.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>
    <button class="btn small ghost" data-action="goto-customer" data-id="${c.id}">Manage customer</button></div>
    <p class="muted">This is what ${esc(c.name)} sees after signing in with the customer account. Bills, payments and approvals are managed from the Admin categories.</p>
    <div class="filter-chips" style="margin:10px 0">${[["home", "Home"], ["deliveries", "Deliveries"], ["bill", "Bill"]].map(([id, l]) => `<button type="button" class="chip ${previewCustTab === id ? "active" : ""}" data-action="preview-cust-tab" data-tab="${id}">${l}</button>`).join("")}</div>
    ${body}</section>`;
  }
  let csvPreview = null;
  function tomorrowForecast() {
    let litres = 0, stops = 0;
    state.customers.filter((c) => c.active).forEach((c) => {
      if (c.skipNext) return;
      litres += c.litres; stops++;
    });
    return { litres, stops };
  }
  function adminSettings() {
    const st = state.settings || { pricePerLitre: 230, whatsapp: DemoCore.WHATSAPP_DISPLAY, complaintWindowDays: 1, monitoringPhase: true, terms: "Pay anytime — no late fee" };
    const checklist = state.setupChecklist || [];
    return `<div class="grid-2">
    <section class="panel"><h3 style="margin-bottom:10px">Farm settings</h3>
      <form id="settingsForm" class="form-grid">
        <label class="f">Owner name<input name="ownerName" value="${esc(state.owner.name)}" required></label>
        <label class="f">Owner mobile<input name="ownerPhone" value="${esc(state.owner.phone || "")}" placeholder="Owner mobile"></label>
        <label class="f full">Owner email<input name="ownerEmail" type="email" value="${esc(state.owner.email || "")}" placeholder="Owner email"></label>
        <label class="f">Milk price (Rs / litre)<input name="pricePerLitre" type="number" min="1" value="${st.pricePerLitre}" required></label>
        <label class="f">WhatsApp notification number<input name="whatsapp" value="${esc(st.whatsapp)}" required></label>
        <label class="f">Complaint window (days)<input name="complaintWindowDays" type="number" min="0" value="${st.complaintWindowDays}" required></label>
        <label class="f">Payment terms<input name="terms" value="${esc(st.terms)}" required></label>
        <label class="f full">Operating phase<select name="monitoringPhase"><option value="true" ${st.monitoringPhase !== false ? "selected" : ""}>Monitoring Phase — review routine changes</option><option value="false" ${st.monitoringPhase === false ? "selected" : ""}>Owner Self-Management Phase — routine changes auto-apply</option></select></label>
        <div class="full"><button class="btn" type="submit">Save settings</button></div>
      </form>
      <dl class="kv" style="margin-top:12px"><dt>Current phase</dt><dd>${phaseLabel()}</dd><dt>Delivery slots</dt><dd>Day · Evening</dd><dt>Delivery</dt><dd>Daily</dd><dt>Price rule</dt><dd>Same price for all customers</dd><dt>Not at home</dt><dd>Skip · Rs 0 · excluded from bill</dd></dl>
    </section>
    <section class="panel"><h3 style="margin-bottom:8px">Real-data setup checklist</h3>
      ${checklist.map((item) => `<div class="rowline"><span class="badge ${item.done ? "ok" : "warn"}">${item.done ? "Done" : "Later"}</span><div class="grow"><strong>${esc(item.label)}</strong><small>${esc(item.note)}</small></div><button class="btn small ghost" data-action="setup-toggle" data-id="${item.id}">${item.done ? "Reopen" : "Mark done"}</button></div>`).join("")}
      <p class="muted" style="margin-top:8px">Only records change when real data arrives — screens, categories, workflows and calculations stay the same.</p>
    </section></div>
    <div class="grid-2">
    <section class="panel"><h3 style="margin-bottom:8px">Accounts &amp; access</h3>
      ${state.accounts.map((a) => `<div class="rowline"><div class="grow"><strong>${esc(a.username)}</strong><small>${esc(a.displayName)} · ${esc(a.role)} · password ${a.passwordHash ? "set" : "not set yet"}</small></div><button class="btn small ghost" data-action="reset-password" data-id="${esc(a.username)}">Reset password</button></div>`).join("")}
      <form id="createAccountForm" class="form-grid" style="margin-top:12px">
        <label class="f">Username<input name="username" required placeholder="e.g. customer.username"></label>
        <label class="f">Account type<select name="role" id="accountRole"><option value="customer">Milk customer</option><option value="rider">Rider</option></select></label>
        <label class="f full">Record<select name="refId" id="accountRef">${state.customers.map((c) => `<option value="${c.id}">${esc(c.name)} — customer</option>`).join("")}${state.riders.map((r) => `<option value="${r.id}">${esc(r.name)} — rider</option>`).join("")}</select></label>
        <div class="full"><button class="btn small" type="submit">Create login account</button></div>
      </form>
      <p class="muted" style="margin-top:8px">A reset password is set again at the next sign-in. Password values are never shown or exported.</p>
    </section>
    <section class="panel"><h3 style="margin-bottom:8px">Owner help guide</h3>
      <div class="rowline"><span class="badge ok">1</span><div class="grow"><strong>Daily route</strong><small>Open Routes, generate the route, check tomorrow forecast, then publish to the rider.</small></div></div>
      <div class="rowline"><span class="badge ok">2</span><div class="grow"><strong>Approvals &amp; requests</strong><small>Approve locations in Approvals. Reply to rider and milk-customer messages in Requests.</small></div></div>
      <div class="rowline"><span class="badge ok">3</span><div class="grow"><strong>Billing &amp; payments</strong><small>Generate bills in Billing. Record cash/bank payments or confirm payment proofs in Payments.</small></div></div>
      <div class="rowline"><span class="badge ok">4</span><div class="grow"><strong>Stock &amp; reports</strong><small>Confirm returned milk in Stock. Print or export reports from Reports.</small></div></div>
      <div class="rowline"><span class="badge ok">5</span><div class="grow"><strong>Backup</strong><small>Export a backup from Backup before month-end closing or data replacement.</small></div></div>
    </section></div>
    <section class="panel"><h3 style="margin-bottom:8px">Import customer records (CSV)</h3>
      <p class="muted">Columns: name, phone, address, litres, slot. Rows are validated first; duplicate phone/address rows are flagged before import.</p>
      <div class="toolbar" style="margin-top:10px">
        <button class="btn small ghost" data-action="csv-template">Download CSV template</button>
        <label class="btn small" style="cursor:pointer">Choose CSV file<input type="file" id="csvFile" accept=".csv,text/csv" hidden></label>
      </div>
      <div id="csvPreviewBox">${csvPreview ? csvPreviewHtml() : ""}</div>
    </section>`;
  }
  function csvPreviewHtml() {
    if (!csvPreview) return "";
    return `<div style="margin-top:12px"><p class="muted">${csvPreview.valid.length} valid row(s) · ${csvPreview.errors.length} problem row(s)</p>
    ${csvPreview.errors.map((e) => `<div class="rowline"><span class="badge bad">Row ${e.row}</span><div class="grow">${esc(e.message)}</div></div>`).join("")}
    ${csvPreview.valid.slice(0, 8).map((r) => `<div class="rowline"><div class="grow"><strong>${esc(r.name)}</strong><small>${esc(r.phone)} · ${esc(r.address)} · ${r.litres} L · ${esc(r.slot)}</small></div><span class="badge ok">Valid</span></div>`).join("")}
    ${csvPreview.valid.length ? '<div style="margin-top:10px;display:flex;gap:8px"><button class="btn small" data-action="csv-import">Import valid rows</button><button class="btn small ghost" data-action="csv-cancel">Cancel</button></div>' : ""}</div>`;
  }
  function adminProfile() {
    return `<section class="panel"><h3 style="margin-bottom:10px">Owner profile</h3>
      <dl class="kv"><dt>Name</dt><dd>Shehriyaar</dd><dt>Role</dt><dd>Owner · Admin</dd><dt>Username</dt><dd>${esc(session.username)}</dd><dt>Farm</dt><dd>Ameer Hamza Dairy Farm · Farmhouse Phase 8, Islamabad</dd><dt>Phase</dt><dd>${phaseLabel()}</dd><dt>WhatsApp</dt><dd>${DemoCore.WHATSAPP_DISPLAY}</dd></dl>
      <h3 style="margin-top:16px;margin-bottom:8px">Change password</h3>
      <form id="changePasswordForm" class="form-grid">
        ${passwordField("Current password", "current", 'autocomplete="current-password" required')}
        ${passwordField("New password", "next", 'autocomplete="new-password" maxlength="128" required')}
        <div class="full"><button class="btn small" type="submit">Change password</button></div>
      </form>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button type="button" class="btn ghost" data-action="lock-now">Lock now</button><button type="button" class="btn danger" data-action="logout">Log out</button></div>
    </section>`;
  }
  function renderAdmin() {
    const bodies = { dashboard: adminDashboard, monitoring: adminMonitoring, routes: adminRoutes, customers: adminCustomers, approvals: adminApprovals, requests: adminRequests, billing: adminBilling, payments: adminPayments, stock: adminStock, reports: adminReports, backup: adminBackup, settings: adminSettings, "rider-portal": adminRiderPortal, "customer-portal": adminCustomerPortal, profile: adminProfile };
    $("#app").innerHTML = adminShell(bodies[adminCat]());
  }

  /* ---------------- Login / lock ---------------- */
  function loginScreen(lockedMode) {
    const acc = account();
    return `<div class="phone-wrap"><div class="phone" style="min-height:auto">
      <div class="phone-head"><div class="ph-top"><span class="avatar" style="width:38px;height:38px;font-size:14px">AH</span>
      <div><h1>Ameer Hamza Dairy Farm</h1><div class="ph-sub">Farmhouse Phase 8, Islamabad · Fresh milk delivery</div></div></div></div>
      <div class="phone-body">
        <div class="mcard"><h3>${lockedMode ? "Session expired" : "Sign in"}</h3>
        <p class="muted">${lockedMode ? "Not used for 5 minutes. Sign in again to continue — your open work is still here." : "Sign in with your farm account to continue."}</p>
        <form id="loginForm" style="display:grid;gap:10px;margin-top:12px">
          <label class="f">Username<input name="username" autocomplete="username" required value="${lockedMode && acc ? esc(acc.username) : ""}" ${lockedMode ? "readonly" : ""} placeholder="Your username"></label>
          ${passwordField("Password", "password", 'autocomplete="current-password" maxlength="128" required placeholder="Your password"')}
          ${loginError ? `<p class="notice amber" role="alert" style="margin:0">${esc(loginError)}</p>` : ""}
          <button class="btn block" type="submit">${lockedMode ? "Unlock" : "Sign in"}</button>
        </form>
        <p class="muted" style="margin-top:12px">First time signing in? The password you enter will be set for your account. Letters, numbers and symbols such as @ and ! are allowed.</p>
        <p class="muted">Farm WhatsApp: <a href="https://wa.me/${DemoCore.WHATSAPP_WA_ME}" target="_blank" rel="noopener">${DemoCore.WHATSAPP_DISPLAY}</a></p>
        </div>
      </div>
    </div></div>`;
  }

  function expiredOverlay() {
    const acc = account();
    if (!loginPromptOpen) {
      return `<div class="expired-overlay" data-action="expired-login" role="dialog" aria-modal="true" aria-label="Session expired">
        <div class="expired-box">
          <h3>Session expired</h3>
          <p class="muted">Not used for 5 minutes. Your open work is still here. Log in again to continue.</p>
          <button type="button" class="btn block" data-action="expired-login">Log in again</button>
        </div>
      </div>`;
    }
    return `<div class="expired-overlay" role="dialog" aria-modal="true" aria-label="Session expired">
      <div class="expired-box">
        <h3>Session expired</h3>
        <p class="muted">Sign in again to continue — your open work is still here.</p>
        <form id="loginForm" style="display:grid;gap:10px;margin-top:12px">
          <label class="f">Username<input name="username" autocomplete="username" required value="${acc ? esc(acc.username) : ""}" readonly></label>
          ${passwordField("Password", "password", 'autocomplete="current-password" maxlength="128" required placeholder="Your password"')}
          ${loginError ? `<p class="notice amber" role="alert" style="margin:0">${esc(loginError)}</p>` : ""}
          <button class="btn block" type="submit">Unlock</button>
        </form>
      </div>
    </div>`;
  }

  /* ---------------- Shared phone shell ---------------- */
  function phoneDrawer(cats, active, actionName, title, sub) {
    return `<div class="drawer-backdrop" data-action="close-drawer"></div>
    <div class="drawer" role="dialog" aria-label="${esc(title)} menu">
      <div class="drawer-head"><div><strong>${esc(title)}</strong><small>${esc(sub)}</small></div>
      <button type="button" class="drawer-close" data-action="close-drawer" aria-label="Close menu">✕</button></div>
      <nav class="drawer-nav">${cats.map(([id, label]) => `<button type="button" class="drawer-item ${active === id ? "active" : ""}" data-action="${actionName}" data-cat="${id}">${label}</button>`).join("")}</nav>
      <div class="drawer-foot">
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn small ghost" data-action="lock-now">Lock now</button>
          <button type="button" class="btn small danger" data-action="logout">Log out</button>
        </div>
        <div style="margin-top:8px">Ameer Hamza Dairy Farm · WhatsApp ${DemoCore.WHATSAPP_DISPLAY}</div>
      </div>
    </div>`;
  }
  function routeMapSvg(stops, selectedId) {
    const next = stops.find((c) => !state.todayMarks[c.id]);
    const pts = stops.map((c) => c.mapX + "," + c.mapY).join(" ");
    let streets = "";
    for (let i = 1; i < 6; i++) streets += `<line x1="${i * 17}" y1="0" x2="${i * 17}" y2="100" stroke="#d7e4da" stroke-width="1.6"/><line x1="0" y1="${i * 17}" x2="100" y2="${i * 17}" stroke="#d7e4da" stroke-width="1.6"/>`;
    return `<svg class="map-svg" viewBox="0 0 100 100" role="img" aria-label="Route map">
      <rect width="100" height="100" fill="#f2f7f3"></rect>${streets}
      <polyline points="${pts}" fill="none" stroke="#14713f" stroke-width="0.9" stroke-dasharray="2.2 1.5"></polyline>
      ${stops.map((c, i) => { const m = state.todayMarks[c.id]; const fill = m ? (m.status === "delivered" ? "#14713f" : "#b3261e") : (next && c.id === next.id ? "#d9a441" : "#7d9b88"); const sel = selectedId === c.id; return `<g class="map-pin" data-action="map-stop" data-id="${c.id}"><circle cx="${c.mapX}" cy="${c.mapY}" r="${sel ? 3.4 : 2.2}" fill="${fill}" stroke="#fff" stroke-width="0.7"><title>${i + 1}. ${esc(c.name)}</title></circle><text x="${c.mapX}" y="${c.mapY + 0.9}" text-anchor="middle" font-size="2.4" font-weight="700" fill="#fff">${i + 1}</text></g>`; }).join("")}
    </svg>`;
  }
  function stopActions(c, withNote = false) {
    const m = state.todayMarks[c.id];
    if (m) return `<span class="badge ${m.status === "delivered" ? "ok" : "bad"}">${m.status === "delivered" ? "Delivered · " + M(m.charge) : "Not at home · Rs 0"}</span>`;
    return `${withNote ? `<input class="inp" data-note-for="${c.id}" placeholder="Delivery note (optional)" style="min-height:36px">` : ""}
      <button type="button" class="btn small" data-action="mark" data-id="${c.id}" data-outcome="delivered">Delivered</button>
      <button type="button" class="btn small danger" data-action="mark" data-id="${c.id}" data-outcome="not_at_home">Not at home</button>
      <a class="btn small ghost" target="_blank" rel="noopener" href="${customerWaLink(c, "Assalam-o-Alaikum " + c.name + ", Ameer Hamza Dairy Farm rider is on the way with your milk.")}">WhatsApp</a>`;
  }

  /* ---------------- Rider app ---------------- */
  const RIDER_CATS = [["today", "Today"], ["map", "Route Map"], ["history", "History"], ["addloc", "Add Location"], ["requests", "Requests"], ["stock", "Stock"], ["notifications", "Notifications"], ["profile", "Profile"]];
  function myRider() { const acc = account(); return state.riders.find((r) => r.id === (acc ? acc.refId : "R1")) || state.riders[0]; }
  function riderStops() { return state.route.stopIds.map((id) => DemoCore.customerById(state, id)).filter(Boolean); }
  function riderBody() {
    const rider = myRider();
    const stops = riderStops();
    const t = DemoCore.totals(state);
    const next = stops.find((c) => !state.todayMarks[c.id]);
    if (riderCat === "today") {
      const done = t.deliveredToday + t.notHomeToday;
      return `<div class="mini-stats">
        <div class="mini-stat"><span>Stops</span><strong>${stops.length}</strong></div>
        <div class="mini-stat"><span>Done</span><strong>${done}</strong></div>
        <div class="mini-stat"><span>Left</span><strong>${t.pendingToday}</strong></div>
      </div>
      <div class="progress" style="margin-bottom:12px"><i style="width:${stops.length ? Math.round((done / stops.length) * 100) : 0}%"></i></div>
      ${state.route.published ? "" : '<div class="notice amber">Today\'s route is being prepared. Stops will appear here once published.</div>'}
      ${next ? `<div class="mcard next-panel"><h3>Next stop</h3><strong>${esc(next.name)}</strong>
        <p class="muted">${esc(next.address)} · ${DemoCore.effectiveLitres(next, DemoCore.todayKey())} L · ${esc(next.slot)}</p>
        ${next.deliveryNote ? `<p class="muted">Customer note: ${esc(next.deliveryNote)}</p>` : ""}
        <div class="stop-actions">${stopActions(next, true)}
        <a class="btn small ghost" href="tel:${esc(next.phone.replace(/[^0-9+]/g, ""))}">Call</a>
        <a class="btn small ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(next.address)}">Directions</a></div></div>` : '<div class="notice">All stops completed for today. Well done.</div>'}
      <div class="mcard"><h3>Today's route</h3>
      ${stops.map((c, i) => { const m = state.todayMarks[c.id]; return `<div class="stop-row ${m ? (m.status === "delivered" ? "done" : "missed") : next && c.id === next.id ? "next" : ""}">
        <span class="stop-no">${i + 1}</span>
        <div class="stop-main"><strong>${esc(c.name)}</strong><small>${esc(c.address)} · ${DemoCore.effectiveLitres(c, DemoCore.todayKey())} L · ${esc(c.slot)}</small>
        ${c.deliveryNote ? `<small>Customer note: ${esc(c.deliveryNote)}</small>` : ""}
        <div class="stop-actions">${stopActions(c)}<a class="btn small ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}">Directions</a></div></div></div>`; }).join("")}
      </div>
      <div class="mcard"><h3>End-of-day summary</h3>
        <div class="bill-lines"><div class="bl"><span>Delivered</span><strong>${t.deliveredToday} stops · ${t.deliveredLitresToday} L</strong></div>
        <div class="bl"><span>Not at home</span><strong>${t.notHomeToday} stops · Rs 0</strong></div>
        <div class="bl"><span>Stock balance</span><strong>${t.stockVariance} L</strong></div></div>
        ${state.route.finished ? '<p class="notice" style="margin-top:10px">Route finished for today.</p>' : `<button type="button" class="btn block" style="margin-top:10px" data-action="rider-finish">Finish route</button>`}
      </div>`;
    }
    if (riderCat === "map") {
      const sel = DemoCore.customerById(state, mapStopId) || next;
      return `<div class="mcard"><h3>Route map — ${DemoCore.dateLabel(state.route.date)}</h3>
      ${routeMapSvg(stops, sel ? sel.id : null)}
      <p class="muted" style="margin-top:8px">Tap a numbered stop to see its details. Green: delivered · Red: not at home · Amber: next stop.</p></div>
      ${sel ? `<div class="mcard"><h3>Stop ${stops.indexOf(sel) + 1} · ${esc(sel.name)}</h3>
        <p class="muted">${esc(sel.address)} · ${DemoCore.effectiveLitres(sel, DemoCore.todayKey())} L · ${esc(sel.slot)} · ${esc(sel.phone)}</p>
        ${sel.deliveryNote ? `<p class="muted">Customer note: ${esc(sel.deliveryNote)}</p>` : ""}
        <div class="stop-actions">${stopActions(sel, true)}
        <a class="btn small ghost" href="tel:${esc(sel.phone.replace(/[^0-9+]/g, ""))}">Call</a>
        <a class="btn small ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sel.address)}">Directions</a></div></div>` : ""}`;
    }
    if (riderCat === "history") {
      const series = DemoCore.dailySeries(state, 7).reverse();
      const dayStops = state.deliveries.filter((d) => d.date === riderDay);
      return `<div class="mcard"><h3>Delivery history</h3>
      ${series.map((d) => `<div class="hist-row"><div class="grow"><strong>${DemoCore.dateLabel(d.date)}</strong><small>${d.litres} L delivered</small></div><span class="badge ok">${d.delivered} delivered</span><span class="badge bad">${d.notHome} not home</span><button type="button" class="btn small ghost" data-action="rider-day" data-date="${d.date}">View</button></div>`).join("")}
      </div>
      <div class="mcard"><h3>${DemoCore.dateLabel(riderDay)}</h3>
      ${dayStops.length ? dayStops.slice(0, 30).map((d) => { const c = DemoCore.customerById(state, d.customerId); return `<div class="hist-row"><div class="grow"><strong>${esc(c ? c.name : d.customerId)}</strong><small>${d.litres} L · ${esc(d.time || "")}</small></div>${statusBadge(d.status)}<strong class="num">${M(d.charge)}</strong></div>`; }).join("") : '<p class="muted">No deliveries recorded for this day.</p>'}
      </div>`;
    }
    if (riderCat === "addloc") {
      const mine = state.pendingLocations.filter((l) => l.source === "Rider");
      return `<div class="mcard"><h3>Add customer location</h3>
      <p class="muted">Ask the customer for their details, add the location here, and it will be sent for approval. Approved locations join the route.</p>
      <form id="riderLocationForm" style="display:grid;gap:10px;margin-top:10px">
        <label class="f">Customer name<input name="name" required></label>
        <label class="f">Phone<input name="phone" required placeholder="03xx-xxxxxxx"></label>
        <label class="f">Address<input name="address" required placeholder="House, Street, Block, Phase 8"></label>
        <label class="f">Daily litres<input name="litres" type="number" step="0.5" min="0.5" value="1.5" required></label>
        <label class="f">Delivery time<select name="slot"><option>Day</option><option>Evening</option></select></label>
        <button class="btn block" type="submit">Send for approval</button>
      </form></div>
      <div class="mcard"><h3>My submissions</h3>
      ${mine.length ? mine.map((l) => `<div class="hist-row"><div class="grow"><strong>${esc(l.name)}</strong><small>${esc(l.address)} · ${l.litres} L · ${esc(l.slot)}</small></div>${statusBadge(l.status)}</div>`).join("") : '<p class="muted">No locations submitted yet.</p>'}
      </div>`;
    }
    if (riderCat === "requests") {
      const mine = state.requests.filter((r) => r.fromRole === "rider" && r.fromId === rider.id);
      return `<div class="mcard"><h3>Send a request</h3>
      <p class="muted">Send a message to the farm office. Replies appear here and in Notifications.</p>
      <div class="filter-chips" style="margin-top:8px">
        <button type="button" class="chip" data-action="rider-template" data-type="Route issue" data-message="Route issue: please advise for today's route.">Route issue</button>
        <button type="button" class="chip" data-action="rider-template" data-type="Stock return note" data-message="Stock return note: returned milk is ready for owner confirmation.">Stock note</button>
        <button type="button" class="chip" data-action="rider-template" data-type="Customer not at home note" data-message="Customer not at home note: customer was unavailable at delivery time.">Not at home note</button>
        <button type="button" class="chip" data-action="rider-template" data-type="Add customer location" data-message="">Add location</button>
      </div>
      <form id="riderRequestForm" style="display:grid;gap:10px;margin-top:10px">
        <label class="f">Request type<select name="type" id="riderReqType">
          <option>Add customer location</option><option>Route issue</option><option>Stock return note</option><option>Customer not at home note</option><option>General message</option></select></label>
        <div id="riderReqLocFields" style="display:grid;gap:10px">
          <label class="f">Customer name<input name="locName"></label>
          <label class="f">Phone<input name="locPhone" placeholder="03xx-xxxxxxx"></label>
          <label class="f">Address<input name="locAddress" placeholder="House, Street, Block, Phase 8"></label>
          <label class="f">Daily litres<input name="locLitres" type="number" step="0.5" min="0.5" value="1.5"></label>
          <label class="f">Delivery time<select name="locSlot"><option>Day</option><option>Evening</option></select></label>
        </div>
        <label class="f">Message<textarea class="inp" name="message" placeholder="Write your message…"></textarea></label>
        <button class="btn block" type="submit">Send request</button>
      </form></div>
      <div class="mcard"><h3>My requests</h3>
      ${mine.length ? mine.map((r) => `<div class="hist-row"><div class="grow"><strong>${esc(r.type)}</strong><small>${esc(r.message)}</small><small>${DemoCore.dateLabel(r.at)}${r.reply ? " · Reply: " + esc(r.reply) : ""}</small></div>${statusBadge(r.status)}</div>`).join("") : '<p class="muted">No requests sent yet.</p>'}
      </div>`;
    }
    if (riderCat === "stock") {
      return `<div class="mini-stats">
        <div class="mini-stat"><span>Issued</span><strong>${state.stock.issued} L</strong></div>
        <div class="mini-stat"><span>Delivered</span><strong>${t.deliveredLitresToday} L</strong></div>
        <div class="mini-stat"><span>Returned</span><strong>${state.stock.returnedConfirmed} L</strong></div>
      </div>
      <div class="mcard"><h3>Report returned milk</h3>
      <p class="muted">Returned milk is accepted after owner confirmation. ${state.stock.returnPending > 0 ? state.stock.returnPending + " L is awaiting confirmation." : ""}</p>
      <form id="riderReturnForm" style="display:grid;gap:10px;margin-top:10px">
        <label class="f">Returned litres<input name="litres" type="number" step="0.5" min="0" required placeholder="e.g. 4.5"></label>
        <button class="btn block" type="submit">Report return</button>
      </form></div>
      <div class="mcard"><h3>Today's summary</h3>
        <div class="bill-lines"><div class="bl"><span>Issued</span><strong>${state.stock.issued} L</strong></div>
        <div class="bl"><span>Delivered</span><strong>${t.deliveredLitresToday} L</strong></div>
        <div class="bl"><span>Returned (confirmed)</span><strong>${state.stock.returnedConfirmed} L</strong></div>
        <div class="bl total"><span>Balance with rider</span><strong>${t.stockVariance} L</strong></div></div>
      </div>`;
    }
    if (riderCat === "notifications") {
      const notes = state.notifications.filter((n) => n.riderId === rider.id);
      return `<div class="mcard"><h3>Notifications</h3>
      ${notes.length ? notes.map((n) => `<div class="hist-row"><div class="grow"><strong>${n.read ? "" : "● "}Farm office</strong><small>${esc(n.text)}</small><small>${DemoCore.dateLabel(n.at)}</small></div>${n.read ? "" : `<button type="button" class="btn small ghost" data-action="read-note" data-id="${n.id}">Mark read</button>`}</div>`).join("") : '<p class="muted">No notifications yet. Replies to your requests will appear here.</p>'}
      </div>`;
    }
    return `<div class="mcard"><h3>Profile</h3>
      <dl class="kv"><dt>Name</dt><dd>${esc(rider.name)}</dd><dt>Phone</dt><dd>${esc(rider.phone)}</dd><dt>Username</dt><dd>${esc(session.username)}</dd><dt>Vehicle</dt><dd>${esc(rider.vehicle || "—")}</dd><dt>Route</dt><dd>${stops.length} stops · ${t.plannedLitres} L</dd></dl>
      <h3 style="margin-top:16px">Change password</h3>
      <form id="changePasswordForm" style="display:grid;gap:10px;margin-top:8px">
        ${passwordField("Current password", "current", 'autocomplete="current-password" required')}
        ${passwordField("New password", "next", 'autocomplete="new-password" maxlength="128" required')}
        <button class="btn block" type="submit">Change password</button>
      </form>
      <div style="display:flex;gap:8px;margin-top:14px"><button type="button" class="btn ghost" data-action="lock-now" style="flex:1">Lock now</button><button type="button" class="btn danger" data-action="logout" style="flex:1">Log out</button></div>
    </div>`;
  }
  function renderRider() {
    const rider = myRider();
    const title = RIDER_CATS.find(([id]) => id === riderCat)[1];
    $("#app").innerHTML = `<div class="phone-wrap"><div class="phone">
      <div class="phone-head"><div class="ph-top">
        <div class="ph-title"><h1>${title}</h1><div class="ph-sub">${esc(rider.name)} · ${DemoCore.dateLabel(DemoCore.todayKey())}</div></div>
        <button type="button" class="hamb" data-action="open-drawer" aria-label="Open menu">☰</button>
      </div></div>
      <div class="phone-body">${riderBody()}</div>
      <nav class="bottom-nav" aria-label="Rider categories">
        ${[["today", "⌂", "Today"], ["map", "◎", "Map"], ["history", "☰", "History"], ["requests", "✉", "Requests"]].map(([id, ic, l]) => `<button type="button" class="${riderCat === id ? "active" : ""}" data-action="rider-cat" data-cat="${id}"><span class="ic">${ic}</span>${l}</button>`).join("")}
        <button type="button" class="${riderCat === "profile" ? "active" : ""}" data-action="rider-cat" data-cat="profile"><span class="ic">◉</span>Profile</button>
      </nav>
    </div></div>${drawerOpen ? phoneDrawer(RIDER_CATS, riderCat, "rider-cat", "Rider App", rider.name + " · " + session.username) : ""}`;
  }

  /* ---------------- Customer app ---------------- */
  const CUST_CATS = [["home", "Home"], ["deliveries", "Deliveries"], ["bill", "Bill"], ["plan", "Plan"], ["requests", "Requests"], ["notifications", "Notifications"], ["profile", "Profile"]];
  function myCustomer() { const acc = account(); return DemoCore.customerById(state, acc ? acc.refId : null) || state.customers[0]; }
  function custBody() {
    const c = myCustomer();
    const b = DemoCore.billFor(state, c.id);
    const todayMark = state.todayMarks[c.id];
    const hist = state.deliveries.filter((d) => d.customerId === c.id).slice().reverse();
    if (custCat === "home") {
      const tomorrow = DemoCore.addDays(DemoCore.todayKey(), 1);
      const tomorrowText = DemoCore.isPausedOn(c, tomorrow) ? "Paused" : (c.skipNext && (!c.skipDate || c.skipDate === tomorrow)) ? "Skipped · Rs 0" : DemoCore.effectiveLitres(c, tomorrow) + " L · " + (c.pendingPlan && tomorrow >= c.pendingPlan.fromDate ? c.pendingPlan.slot : c.slot);
      const myChanges = (state.selfServiceEvents || []).filter((e) => e.customerId === c.id).slice(0, 3);
      return `<div class="mcard"><h3>Assalam-o-Alaikum, ${esc(c.name.split(" ")[0])}</h3>
        <p class="muted">${esc(c.address)}</p>
        <div class="notice" style="margin-top:10px">${todayMark ? (todayMark.status === "delivered" ? "Today's milk has been delivered. " + (todayMark.litres || c.litres) + " L · " + M(todayMark.charge) + "." : "Our rider visited today but you were not at home. No charge has been added.") : "Today's delivery is on the way. Plan: " + DemoCore.effectiveLitres(c, DemoCore.todayKey()) + " L · " + c.slot + " delivery."}</div>
        <div class="mini-stats" style="margin:0">
          <div class="mini-stat"><span>Plan</span><strong>${c.litres} L</strong></div>
          <div class="mini-stat"><span>Tomorrow</span><strong>${tomorrowText}</strong></div>
          <div class="mini-stat"><span>Outstanding</span><strong>${M(b.outstanding)}</strong></div>
        </div>
        <h3 style="margin-top:14px">Quick actions</h3>
        <div class="stop-actions" style="margin-top:8px">
          <button type="button" class="btn small" data-action="cust-cat" data-cat="plan">Change tomorrow quantity</button>
          <button type="button" class="btn small ghost" data-action="cust-cat" data-cat="plan">Extra milk</button>
          <button type="button" class="btn small ghost" data-action="cust-skip">Skip tomorrow</button>
          <button type="button" class="btn small ghost" data-action="cust-cat" data-cat="plan">Pause deliveries</button>
          <button type="button" class="btn small ghost" data-action="cust-cat" data-cat="bill">View bill</button>
          <button type="button" class="btn small ghost" data-action="cust-cat" data-cat="deliveries">Track today delivery</button>
          <button type="button" class="btn small ghost" data-action="cust-cat" data-cat="requests">Send request</button>
          <a class="btn small ghost" target="_blank" rel="noopener" href="${waLink("Assalam-o-Alaikum, this is " + c.name + ". I need help with my milk delivery.")}">WhatsApp farm</a>
        </div>
        ${myChanges.length ? `<h3 style="margin-top:14px">My scheduled changes</h3>${myChanges.map((e) => `<div class="hist-row"><div class="grow"><strong>${esc(e.type)}</strong><small>${esc(e.detail)}</small></div>${statusBadge(e.status)}</div>`).join("")}` : ""}
      </div>
      <div class="mcard"><h3>Recent deliveries</h3>
      ${hist.slice(0, 4).map((d) => `<div class="hist-row"><div class="grow"><strong>${DemoCore.dateLabel(d.date)}</strong><small>${d.litres} L</small></div>${statusBadge(d.status)}<strong class="num">${M(d.charge)}</strong></div>`).join("")}
      </div>`;
    }
    if (custCat === "deliveries") {
      const rows = hist.filter((d) => custHistFilter === "All" || d.status === custHistFilter);
      const calDays = [];
      for (let back = 13; back >= 0; back--) {
        const date = DemoCore.addDays(DemoCore.todayKey(), -back);
        calDays.push({ date, d: hist.find((x) => x.date === date) });
      }
      return `<div class="mcard"><h3>Delivery calendar — last 14 days</h3>
      <div class="cal-grid">${calDays.map(({ date, d }) => `<div class="cal-cell ${d ? (d.status === "delivered" ? "ok" : "bad") : ""} ${date === DemoCore.todayKey() ? "today" : ""}"><strong>${DemoCore.dateLabel(date).split(" ")[1]}</strong><small>${d ? (d.status === "delivered" ? d.litres + " L" : "Not home") : "—"}</small></div>`).join("")}</div>
      </div>
      <div class="mcard"><h3>Delivery note for rider</h3>
      <form id="custDeliveryNoteForm" style="display:grid;gap:8px"><textarea class="inp" name="deliveryNote" placeholder="e.g. Please ring the bell twice.">${esc(c.deliveryNote || "")}</textarea><button class="btn block" type="submit">Save delivery note</button></form>
      </div>
      <div class="mcard"><h3>Delivery history</h3>
      <div class="filter-chips" style="margin-bottom:8px">${[["All", "All"], ["delivered", "Delivered"], ["not_at_home", "Not at home"]].map(([v, l]) => `<button type="button" class="chip ${custHistFilter === v ? "active" : ""}" data-action="cust-hist-filter" data-filter="${v}">${l}</button>`).join("")}</div>
      ${rows.slice(0, 20).map((d) => { const w = complaintWindow(d); const openCmp = state.complaints.find((x) => x.deliveryId === d.id && x.status === "Open"); return `<div class="hist-row"><div class="grow"><strong>${DemoCore.dateLabel(d.date)}</strong><small>${d.litres} L · ${esc(d.time || "")} · ${openCmp ? "Complaint open" : w.open ? "Complaint window open" : "Complaint window closed"}</small></div>${statusBadge(d.status)}<strong class="num">${M(d.charge)}</strong>${openCmp ? '<span class="badge warn">Complaint open</span>' : w.open ? `<button type="button" class="btn small ghost" data-action="cust-complaint" data-id="${d.id}">Complaint</button>` : '<span class="badge grey">Closed</span>'}</div>`; }).join("") || '<p class="muted">No deliveries in this filter.</p>'}
      </div>`;
    }
    if (custCat === "bill") {
      const pays = state.payments.filter((p) => p.customerId === c.id);
      const proofs = (state.paymentProofs || []).filter((p) => p.customerId === c.id);
      return `<div class="mcard"><h3>Bill — current cycle</h3>
      <div class="bill-lines">
        <div class="bl"><span>Milk delivered (${b.litres} L × Rs ${DemoCore.price(state)})</span><strong>${M(b.total)}</strong></div>
        <div class="bl"><span>Not at home (${b.notHome} days)</span><strong>Rs 0</strong></div>
        <div class="bl"><span>Paid</span><strong>${M(b.paid)}</strong></div>
        <div class="bl total"><span>Outstanding</span><strong>${M(b.outstanding)}</strong></div>
      </div>
      <p class="muted" style="margin-top:10px">Pay anytime — no late fee. Payments are received and confirmed by the owner (cash or bank transfer). Bank details are not printed on the bill for now.</p>
      <div class="stop-actions" style="margin-top:10px"><button type="button" class="btn small" data-action="cust-print-bill">Print / download bill</button>
      <a class="btn small ghost" target="_blank" rel="noopener" href="${waLink("Assalam-o-Alaikum, this is " + c.name + ". I would like to pay my milk bill of " + M(b.outstanding) + ".")}">Pay via WhatsApp</a></div>
      </div>
      <div class="mcard"><h3>Submit payment proof</h3>
      <p class="muted">After paying, submit the amount here. Your bill updates only after owner confirmation.</p>
      <form id="custPaymentProofForm" style="display:grid;gap:10px;margin-top:10px">
        <label class="f">Amount paid (Rs)<input name="amount" type="number" min="1" required placeholder="e.g. 2000"></label>
        <label class="f">Method<select name="method"><option>Bank transfer</option><option>Cash</option></select></label>
        <label class="f">Note<input name="note" placeholder="e.g. Paid from my bank account"></label>
        <button class="btn block" type="submit">Submit for owner confirmation</button>
      </form>
      ${proofs.length ? `<h3 style="margin-top:14px">My payment proofs</h3>${proofs.map((p) => `<div class="hist-row"><div class="grow"><strong>${M(p.amount)}</strong><small>${esc(p.method)} · ${DemoCore.dateLabel(p.at)}${p.note ? " · " + esc(p.note) : ""}</small></div>${statusBadge(p.status)}</div>`).join("")}` : ""}
      </div>
      <div class="mcard"><h3>Payments received</h3>
      ${pays.length ? pays.map((p) => `<div class="hist-row"><div class="grow"><strong>${M(p.amount)}</strong><small>${esc(p.method)} · ${DemoCore.dateLabel(p.date)}</small></div><span class="badge ok">Received</span></div>`).join("") : '<p class="muted">No payments recorded yet.</p>'}
      </div>`;
    }
    if (custCat === "plan") {
      const tomorrow = DemoCore.addDays(DemoCore.todayKey(), 1);
      const myChanges = (state.selfServiceEvents || []).filter((e) => e.customerId === c.id);
      return `<div class="mcard"><h3>My milk plan</h3>
      <dl class="kv"><dt>Daily quantity</dt><dd>${c.litres} L</dd><dt>Delivery time</dt><dd>${esc(c.slot)}</dd><dt>Price</dt><dd>Rs ${DemoCore.price(state)} per litre</dd><dt>Tomorrow</dt><dd>${DemoCore.isPausedOn(c, tomorrow) ? "Paused" : (c.skipNext && (!c.skipDate || c.skipDate === tomorrow)) ? "Skipped · Rs 0" : DemoCore.effectiveLitres(c, tomorrow) + " L"}</dd><dt>Address</dt><dd>${esc(c.address)}</dd><dt>Customer since</dt><dd>${DemoCore.dateLabel(c.joined)}</dd><dt>Status</dt><dd>${c.active ? "Active" : "Paused"}</dd></dl>
      <p class="muted" style="margin-top:10px">Quantity changes, extra milk, skip and pause need one-day notice and apply from tomorrow.</p>
      </div>
      <div class="mcard"><h3>Change quantity / delivery time</h3>
      <form id="custQuantityForm" style="display:grid;gap:10px">
        <label class="f">Daily litres<input name="litres" type="number" step="0.5" min="0.5" value="${c.pendingPlan ? c.pendingPlan.litres : c.litres}" required></label>
        <label class="f">From date<input name="fromDate" type="date" min="${tomorrow}" value="${tomorrow}" required></label>
        <label class="f">Delivery time<select name="slot"><option ${c.slot === "Day" ? "selected" : ""}>Day</option><option ${c.slot === "Evening" ? "selected" : ""}>Evening</option></select></label>
        <button class="btn block" type="submit">Save quantity change</button>
      </form></div>
      <div class="mcard"><h3>Extra milk</h3>
      <form id="custExtraForm" style="display:grid;gap:10px">
        <label class="f">Extra litres<input name="litres" type="number" step="0.5" min="0.5" value="1" required></label>
        <label class="f">Date<input name="date" type="date" min="${tomorrow}" value="${tomorrow}" required></label>
        <button class="btn block" type="submit">Save extra milk</button>
      </form></div>
      <div class="mcard"><h3>Skip, pause &amp; resume</h3>
      <div class="stop-actions"><button type="button" class="btn small ghost" data-action="cust-skip">Skip tomorrow</button>
      <button type="button" class="btn small ghost" data-action="cust-resume">Resume deliveries</button></div>
      <form id="custPauseForm" style="display:grid;gap:10px;margin-top:12px">
        <label class="f">Pause from<input name="fromDate" type="date" min="${tomorrow}" value="${tomorrow}" required></label>
        <label class="f">Pause to<input name="toDate" type="date" min="${tomorrow}" value="${DemoCore.addDays(DemoCore.todayKey(), 3)}" required></label>
        <button class="btn block" type="submit">Pause deliveries</button>
      </form></div>
      <div class="mcard"><h3>My scheduled changes</h3>
      ${myChanges.length ? myChanges.map((e) => `<div class="hist-row"><div class="grow"><strong>${esc(e.type)}</strong><small>${esc(e.detail)} · ${DemoCore.dateLabel(e.at)}</small></div>${statusBadge(e.status)}</div>`).join("") : '<p class="muted">No scheduled changes yet.</p>'}
      </div>`;
    }
    if (custCat === "requests") {
      const mine = state.requests.filter((r) => r.fromRole === "customer" && r.fromId === c.id);
      const recent = hist.slice(0, 3);
      return `<div class="mcard"><h3>Send a request</h3>
      <p class="muted">Send a message to the farm. Replies appear here and in Notifications. Routine quantity, skip and pause changes can also be saved directly in Plan.</p>
      <div class="filter-chips" style="margin-top:8px">
        <button type="button" class="chip" data-action="cust-template" data-type="Quantity change" data-message="Please change my milk quantity from tomorrow.">Quantity</button>
        <button type="button" class="chip" data-action="cust-template" data-type="Extra milk" data-message="Please add extra milk for the selected date.">Extra milk</button>
        <button type="button" class="chip" data-action="cust-template" data-type="Skip tomorrow" data-message="Please skip my delivery tomorrow.">Skip tomorrow</button>
        <button type="button" class="chip" data-action="cust-template" data-type="Location change" data-message="">Location</button>
        <button type="button" class="chip" data-action="cust-template" data-type="Complaint" data-message="I have a concern about this delivery.">Complaint</button>
        <button type="button" class="chip" data-action="cust-template" data-type="General message" data-message="Assalam-o-Alaikum, I need help with my milk delivery.">General</button>
      </div>
      <form id="custRequestForm" style="display:grid;gap:10px;margin-top:10px">
        <label class="f">Request type<select name="type" id="custReqType">
          ${["Quantity change", "Extra milk", "Skip tomorrow", "Location change", "Complaint", "General message"].map((t) => `<option ${requestPreset && requestPreset.type === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <div id="custReqQtyFields" style="display:grid;gap:10px">
          <label class="f">Litres<input name="litres" type="number" step="0.5" min="0.5" value="${c.litres}"></label>
          <label class="f">From date<input name="fromDate" type="date" min="${DemoCore.addDays(DemoCore.todayKey(), 1)}" value="${DemoCore.addDays(DemoCore.todayKey(), 1)}"></label>
          <label class="f">Delivery time<select name="slot"><option value="">Keep current (${esc(c.slot)})</option><option>Day</option><option>Evening</option></select></label>
        </div>
        <div id="custReqLocFields" hidden style="display:grid;gap:10px">
          <label class="f">New address<input name="locAddress" placeholder="House, Street, Block, Phase 8"></label>
        </div>
        <div id="custReqCmpFields" hidden style="display:grid;gap:10px">
          <label class="f">Delivery<select name="deliveryId">${recent.map((d) => `<option value="${d.id}" ${requestPreset && requestPreset.deliveryId === d.id ? "selected" : ""}>${DemoCore.dateLabel(d.date)} · ${d.litres} L · ${d.status === "delivered" ? "Delivered" : "Not at home"} · ${complaintWindow(d).open ? "window open" : "window closed"}</option>`).join("")}</select></label>
          <p class="muted">Complaints can be filed within ${state.settings.complaintWindowDays} day(s) of delivery. Expired deliveries are closed for refund/change.</p>
        </div>
        <label class="f">Message<textarea class="inp" name="message" placeholder="Write your message…"></textarea></label>
        <p class="notice amber" id="custReqError" role="alert" hidden style="margin:0"></p>
        <button class="btn block" type="submit">Send request</button>
      </form></div>
      <div class="mcard"><h3>My requests &amp; scheduled changes</h3>
      ${mine.length ? mine.map((r) => `<div class="hist-row"><div class="grow"><strong>${esc(r.type)}</strong><small>${esc(r.message)}</small><small>${DemoCore.dateLabel(r.at)}${r.reply ? " · Reply: " + esc(r.reply) : ""}</small></div>${statusBadge(r.status)}</div>`).join("") : '<p class="muted">No message requests sent yet.</p>'}
      ${(state.selfServiceEvents || []).filter((e) => e.customerId === c.id).map((e) => `<div class="hist-row"><div class="grow"><strong>${esc(e.type)}</strong><small>${esc(e.detail)} · ${DemoCore.dateLabel(e.at)}</small></div>${statusBadge(e.status)}</div>`).join("")}
      </div>
      <div class="mcard"><h3>Help</h3>
        <div class="hist-row"><div class="grow"><strong>Milk price</strong><small>Rs ${DemoCore.price(state)} per litre, same for all customers.</small></div></div>
        <div class="hist-row"><div class="grow"><strong>Skip / not at home</strong><small>No charge. Skipped and not-at-home days are Rs 0 in the bill.</small></div></div>
        <div class="hist-row"><div class="grow"><strong>Quantity notice</strong><small>Quantity changes and extra milk need one-day notice and apply from tomorrow.</small></div></div>
        <div class="hist-row"><div class="grow"><strong>Complaint window</strong><small>Complaints are accepted within ${state.settings.complaintWindowDays} day(s) of delivery.</small></div></div>
        <div class="hist-row"><div class="grow"><strong>Payment</strong><small>Pay anytime — no late fee. The owner confirms every payment.</small></div></div>
      </div>`;
    }
    if (custCat === "notifications") {
      const notes = state.notifications.filter((n) => n.customerId === c.id);
      return `<div class="mcard"><h3>Notifications</h3>
      <p class="muted">Delivery and payment updates are also sent on WhatsApp (${DemoCore.WHATSAPP_DISPLAY}).</p>
      ${notes.length ? notes.map((n) => `<div class="hist-row"><div class="grow"><strong>${n.read ? "" : "● "}Ameer Hamza Dairy Farm</strong><small>${esc(n.text)}</small><small>${DemoCore.dateLabel(n.at)}</small></div><a class="btn small ghost" target="_blank" rel="noopener" href="${DemoCore.whatsappLink(n.text)}">WhatsApp</a>${n.read ? "" : `<button type="button" class="btn small ghost" data-action="read-note" data-id="${n.id}">Mark read</button>`}</div>`).join("") : '<p class="muted">No notifications yet.</p>'}
      </div>`;
    }
    const pendingLoc = state.pendingLocations.find((l) => l.customerId === c.id && l.status === "PendingApproval");
    return `<div class="mcard"><h3>Profile</h3>
      <form id="custProfileForm" style="display:grid;gap:10px">
        <label class="f">Name<input name="name" value="${esc(c.name)}" required></label>
        <label class="f">Phone<input name="phone" value="${esc(c.phone)}" required></label>
        <label class="f">Household delivery note<textarea class="inp" name="deliveryNote" placeholder="e.g. Ring the bell twice.">${esc(c.deliveryNote || "")}</textarea></label>
        <div class="switch-row"><div class="grow"><strong>WhatsApp updates</strong><small>Delivery, bill and reply updates on WhatsApp</small></div><input type="checkbox" name="whatsappPref" ${c.notifPrefs && c.notifPrefs.whatsapp ? "checked" : ""}></div>
        <div class="switch-row"><div class="grow"><strong>App notifications</strong><small>Updates inside this app</small></div><input type="checkbox" name="appPref" ${c.notifPrefs && c.notifPrefs.app ? "checked" : ""}></div>
        <button class="btn block" type="submit">Save profile</button>
      </form>
      <dl class="kv" style="margin-top:12px"><dt>Username</dt><dd>${esc(session.username)}</dd><dt>Plan</dt><dd>${c.litres} L · ${esc(c.slot)}</dd><dt>Address</dt><dd>${esc(c.address)}</dd><dt>Location status</dt><dd>${pendingLoc ? "Pending approval — new address is waiting" : "Approved"}</dd><dt>Customer since</dt><dd>${DemoCore.dateLabel(c.joined)}</dd></dl>
      </div>
      <div class="mcard"><h3>Change delivery location</h3>
      <p class="muted">A new address becomes the live delivery address only after farm approval. Your current address stays active until then.</p>
      <form id="custLocationForm" style="display:grid;gap:10px;margin-top:10px">
        <label class="f">New address<input name="locAddress" required placeholder="House, Street, Block, Phase 8, Islamabad"></label>
        <button class="btn block" type="submit">Send location for approval</button>
      </form>
      ${pendingLoc ? `<p class="notice amber" style="margin-top:10px">Pending approval: ${esc(pendingLoc.address)}</p>` : ""}
      </div>
      <div class="mcard"><h3>Security</h3>
      <h3 style="margin-top:16px">Change password</h3>
      <form id="changePasswordForm" style="display:grid;gap:10px;margin-top:8px">
        ${passwordField("Current password", "current", 'autocomplete="current-password" required')}
        ${passwordField("New password", "next", 'autocomplete="new-password" maxlength="128" required')}
        <button class="btn block" type="submit">Change password</button>
      </form>
      <div style="display:flex;gap:8px;margin-top:14px"><button type="button" class="btn ghost" data-action="lock-now" style="flex:1">Lock now</button><button type="button" class="btn danger" data-action="logout" style="flex:1">Log out</button></div>
    </div>`;
  }
  function renderCustomer() {
    const c = myCustomer();
    const title = CUST_CATS.find(([id]) => id === custCat)[1];
    const unread = state.notifications.filter((n) => n.customerId === c.id && !n.read).length;
    $("#app").innerHTML = `<div class="phone-wrap"><div class="phone">
      <div class="phone-head"><div class="ph-top">
        <div class="ph-title"><h1>${title}</h1><div class="ph-sub">${esc(c.name)} · ${c.litres} L · ${esc(c.slot)}</div></div>
        <button type="button" class="hamb" data-action="open-drawer" aria-label="Open menu">☰</button>
      </div></div>
      <div class="phone-body">${custBody()}</div>
      <nav class="bottom-nav" aria-label="Customer categories">
        ${[["home", "⌂", "Home"], ["deliveries", "☰", "Deliveries"], ["bill", "▤", "Bill"], ["requests", "✉", "Requests"]].map(([id, ic, l]) => `<button type="button" class="${custCat === id ? "active" : ""}" data-action="cust-cat" data-cat="${id}"><span class="ic">${ic}</span>${l}</button>`).join("")}
        <button type="button" class="${custCat === "profile" ? "active" : ""}" data-action="cust-cat" data-cat="profile"><span class="ic">◉</span>Profile</button>
      </nav>
    </div></div>${drawerOpen ? phoneDrawer(CUST_CATS.map(([id, l]) => [id, id === "notifications" && unread ? `Notifications (${unread})` : l]), custCat, "cust-cat", "Customer App", c.name + " · " + session.username) : ""}`;
  }

  /* ---------------- Wiring ---------------- */
  function render() {
    persistUi();
    const chip = $("#sessionChip");
    if (chip) chip.textContent = session && !sessionExpired ? (account() ? account().displayName + " · " + session.username : "") : "";
    if (!session) { $("#app").innerHTML = loginScreen(false); setupReveal(); return; }
    if (role === "admin") renderAdmin();
    else if (role === "rider") renderRider();
    else renderCustomer();
    if (sessionExpired) $("#app").insertAdjacentHTML("beforeend", expiredOverlay());
    if (printHtml) $("#app").insertAdjacentHTML("beforeend", `<div class="print-overlay"><div class="print-sheet"><div class="print-actions"><button type="button" class="btn small ghost" data-action="close-print">Close</button><button type="button" class="btn small" data-action="do-print">Print / Save PDF</button></div>${printHtml}</div></div>`);
    if (confirmState) $("#app").insertAdjacentHTML("beforeend", `<div class="confirm-overlay"><div class="confirm-box"><h3>${esc(confirmState.title)}</h3><p class="muted">${esc(confirmState.body)}</p><div style="display:flex;gap:8px;margin-top:14px"><button type="button" class="btn ghost" data-action="confirm-cancel" style="flex:1">Cancel</button><button type="button" class="btn danger" data-action="confirm-ok" style="flex:1">${esc(confirmState.confirmLabel || "Confirm")}</button></div></div></div>`);
    const gs = $("#globalSearch");
    if (gs) gs.addEventListener("input", (e) => { custSearch = e.target.value; if (adminCat !== "customers") { adminCat = "customers"; } render(); const n = $("#globalSearch"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
    const imp = $("#importFile");
    if (imp) imp.addEventListener("change", async (e) => {
      try {
        pendingRestore = { state: DemoCore.importBackup(await e.target.files[0].text()) };
        render(); toast("Backup preview ready. Confirm restore to apply it.");
      } catch { pendingRestore = null; const s = $("#backupStatus"); if (s) s.textContent = "That file is not a valid backup."; toast("Restore failed — invalid backup file."); }
    });
    const csvf = $("#csvFile");
    if (csvf) csvf.addEventListener("change", async (e) => {
      try {
        csvPreview = DemoCore.parseCustomerCsv(state, await e.target.files[0].text());
        render(); toast(csvPreview.valid.length + " valid CSV row(s) ready.");
      } catch { toast("Could not read that CSV file."); }
    });
    [["routeSearch", (v) => { routeSearch = v; }], ["invSearch", (v) => { invSearch = v; }], ["reqSearch", (v) => { reqSearch = v; }], ["paySearch", (v) => { paySearch = v; }]].forEach(([id, setter]) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", (e) => { setter(e.target.value); render(); const n = document.getElementById(id); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
    });
    const ar = $("#accountRole");
    if (ar) ar.addEventListener("change", () => {
      const ref = $("#accountRef");
      if (!ref) return;
      ref.innerHTML = ar.value === "rider" ? state.riders.map((r) => `<option value="${r.id}">${esc(r.name)} — rider</option>`).join("") : state.customers.map((c) => `<option value="${c.id}">${esc(c.name)} — customer</option>`).join("");
    });
    const pc = $("#previewCustomerSelect");
    if (pc) pc.addEventListener("change", (e) => { previewCustomerId = e.target.value; render(); });
    const rrt = $("#riderReqType");
    if (rrt) rrt.addEventListener("change", () => { $("#riderReqLocFields").hidden = rrt.value !== "Add customer location"; });
    const crt = $("#custReqType");
    if (crt) {
      const sync = () => {
        $("#custReqQtyFields").hidden = !(crt.value === "Quantity change" || crt.value === "Extra milk");
        $("#custReqLocFields").hidden = crt.value !== "Location change";
        $("#custReqCmpFields").hidden = crt.value !== "Complaint";
      };
      crt.addEventListener("change", sync); sync();
    }
    setupReveal();
    restoreFormsAndScroll();
    if (sessionExpired && loginPromptOpen) { const p = document.querySelector('.expired-box input[name="password"]'); if (p) p.focus(); }
    if (drawerOpen) { const cb = $(".drawer-close"); if (cb) cb.focus(); }
  }

  const ACTIONS = {
    "open-drawer": () => { drawerOpen = true; render(); },
    "close-drawer": () => { drawerOpen = false; render(); },
    "toggle-pw": (el) => {
      const wrap = el.closest(".pw-wrap");
      const input = wrap ? wrap.querySelector("input") : null;
      if (!input) return;
      const start = input.selectionStart, end = input.selectionEnd;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      el.classList.toggle("is-visible", show);
      el.setAttribute("aria-pressed", String(show));
      el.setAttribute("aria-label", show ? "Hide password" : "Show password");
      input.focus({ preventScroll: true });
      try { input.setSelectionRange(start, end); } catch { /* selection restore is best-effort */ }
    },
    "expired-login": () => { if (sessionExpired) { loginPromptOpen = true; render(); } },
    "lock-now": () => { drawerOpen = false; expireSession(true); },
    "logout": () => { endSession(); drawerOpen = false; loginError = ""; render(); toast("Signed out."); },
    "admin-cat": (el) => { navigateWithOpening(() => { adminCat = el.dataset.cat; }); },
    "rider-cat": (el) => { navigateWithOpening(() => { riderCat = el.dataset.cat; }); },
    "cust-cat": (el) => { navigateWithOpening(() => { custCat = el.dataset.cat; }); },
    "preview-rider-tab": (el) => { navigateWithOpening(() => { previewRiderTab = el.dataset.tab; }); },
    "preview-cust-tab": (el) => { navigateWithOpening(() => { previewCustTab = el.dataset.tab; }); },
    "goto-customer": (el) => { navigateWithOpening(() => { selectedCustomerId = el.dataset.id; adminCat = "customers"; }); },
    "goto-payment": (el) => { navigateWithOpening(() => { selectedCustomerId = el.dataset.id; adminCat = "payments"; }); },
    "route-slot": (el) => { routeSlot = el.dataset.slot; render(); },
    "cust-slot": (el) => { custSlot = el.dataset.slot; render(); },
    "cust-status": (el) => { custStatus = el.dataset.status; render(); },
    "req-filter": (el) => { reqFilter = el.dataset.filter; render(); },
    "cust-hist-filter": (el) => { custHistFilter = el.dataset.filter; render(); },
    "select-customer": (el) => { selectedCustomerId = el.dataset.id; render(); },
    "toggle-customer-active": (el) => { const c = DemoCore.customerById(state, el.dataset.id); DemoCore.editCustomer(state, el.dataset.id, { active: !c.active }); save(); render(); toast(c.active ? "Plan paused for " + c.name + "." : "Plan resumed for " + c.name + "."); },
    "approve-loc": (el) => { const c = DemoCore.approveLocation(state, el.dataset.id); save(); render(); toast(c ? c.name + " approved and added to the route." : "Already handled."); },
    "reject-loc": (el) => { DemoCore.rejectLocation(state, el.dataset.id); save(); render(); toast("Location rejected."); },
    "approve-qty": (el) => { DemoCore.approveQuantityRequest(state, el.dataset.id); save(); render(); toast("Quantity change approved."); },
    "reject-qty": (el) => { DemoCore.rejectQuantityRequest(state, el.dataset.id); save(); render(); toast("Quantity change rejected."); },
    "resolve-complaint": (el) => { DemoCore.resolveComplaint(state, el.dataset.id); save(); render(); toast("Complaint resolved."); },
    "gen-route": () => { const s = DemoCore.generateRoute(state); save(); render(); toast("Route generated: " + s.stops + " stops · " + s.litres + " L. Publish it to the rider."); },
    "publish-route": () => { DemoCore.publishRoute(state); save(); render(); toast("Route published to the rider."); },
    "gen-bills": () => { DemoCore.generateBills(state, true); save(); render(); toast("Bills generated. Customers with a balance were notified."); },
    "confirm-return": () => { DemoCore.stockConfirmReturn(state); save(); render(); toast("Returned milk confirmed."); },
    "export-backup": () => {
      const blob = new Blob([DemoCore.exportBackup(state)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "ameer-hamza-dairy-farm-backup.json"; a.click(); URL.revokeObjectURL(a.href);
      if (!state.closeCheck) state.closeCheck = {};
      state.closeCheck.backupTaken = true;
      save(); render(); toast("Backup exported. Passwords are not included.");
    },
    "reset-data": () => { confirmState = { title: "Reset records?", body: "This replaces current records with the starting record set. Account passwords stay set. Export a backup first if you need the current records.", confirmLabel: "Reset records", action: "reset" }; render(); },
    "confirm-cancel": () => { confirmState = null; render(); },
    "confirm-ok": () => {
      const action = confirmState && confirmState.action;
      confirmState = null;
      if (action === "reset") {
        const hashes = {};
        (state.accounts || []).forEach((a) => { hashes[a.username] = a.passwordHash; });
        state = DemoCore.seedState();
        (state.accounts || []).forEach((a) => { if (hashes[a.username]) a.passwordHash = hashes[a.username]; });
        pendingRestore = null; csvPreview = null;
        save(); render(); toast("Records reset to the starting set.");
      } else render();
    },
    "restore-cancel": () => { pendingRestore = null; render(); toast("Restore cancelled."); },
    "restore-confirm": () => {
      if (!pendingRestore) return;
      const hashes = {};
      (state.accounts || []).forEach((a) => { hashes[a.username] = a.passwordHash; });
      state = DemoCore.normalizeState(pendingRestore.state);
      (state.accounts || []).forEach((a) => { if (!a.passwordHash && hashes[a.username]) a.passwordHash = hashes[a.username]; });
      pendingRestore = null;
      save(); render(); toast("Backup restored.");
    },
    "close-print": () => { printHtml = null; render(); },
    "do-print": () => { window.print(); },
    "print-route": () => {
      const stops = state.route.stopIds.map((id) => DemoCore.customerById(state, id)).filter(Boolean);
      printHtml = `<h2>Route sheet — ${DemoCore.dateLabel(state.route.date)}</h2><p class="muted">Rider: ${esc(state.riders.find((r) => r.id === state.route.riderId)?.name || "")} · ${stops.length} stops</p><div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>#</th><th>Customer</th><th>Address</th><th>Time</th><th>Litres</th><th>Status</th></tr></thead><tbody>${stops.map((c, i) => { const m = state.todayMarks[c.id]; return `<tr><td>${i + 1}</td><td>${esc(c.name)}<div class="muted">${esc(c.phone)}</div></td><td>${esc(c.address)}</td><td>${esc(c.slot)}</td><td>${DemoCore.effectiveLitres(c, DemoCore.todayKey())} L</td><td>${m ? (m.status === "delivered" ? "Delivered" : "Not at home") : "Pending"}</td></tr>`; }).join("")}</tbody></table></div>`;
      render();
    },
    "select-invoice": (el) => { selectedInvoiceId = el.dataset.id; render(); },
    "print-invoice": (el) => { const inv = state.invoices.find((i) => i.id === el.dataset.id); if (inv) { printHtml = invoiceDetailHtml(inv); render(); } },
    "close-lock": () => { if (!state.closeCheck) state.closeCheck = {}; state.closeCheck.deliveriesLocked = !state.closeCheck.deliveriesLocked; save(); render(); toast(state.closeCheck.deliveriesLocked ? "Deliveries locked for month-end close." : "Deliveries unlocked."); },
    "close-stock": () => { if (!state.closeCheck) state.closeCheck = {}; state.closeCheck.stockReviewed = true; save(); render(); toast("Stock variance marked reviewed."); },
    "review-ss-approve": (el) => { DemoCore.reviewSelfService(state, el.dataset.id, true); save(); render(); toast("Change applied to tomorrow's plan."); },
    "review-ss-override": (el) => { DemoCore.reviewSelfService(state, el.dataset.id, false); save(); render(); toast("Change overridden. Customer notified."); },
    "confirm-proof": (el) => { DemoCore.confirmPaymentProof(state, el.dataset.id); save(); render(); toast("Payment confirmed and recorded."); },
    "reject-proof": (el) => { DemoCore.rejectPaymentProof(state, el.dataset.id); save(); render(); toast("Payment proof rejected. Customer notified."); },
    "setup-toggle": (el) => { DemoCore.toggleSetupItem(state, el.dataset.id); save(); render(); toast("Setup checklist updated."); },
    "reset-password": (el) => { DemoCore.resetAccountPassword(state, el.dataset.id); save(); render(); toast("Password reset. A new password will be set at next sign-in."); },
    "csv-template": () => { csvDownload("customer-import-template.csv", [["name", "phone", "address", "litres", "slot"], ["Ahmed Raza", "0300-1234567", "House 1, Street 1, Block A, Phase 8, Islamabad", "1.5", "Day"]]); toast("CSV template downloaded."); },
    "csv-import": () => { if (!csvPreview || !csvPreview.valid.length) return; const added = DemoCore.importCustomerRows(state, csvPreview.valid); csvPreview = null; save(); render(); toast(added.length + " customer record(s) imported."); },
    "csv-cancel": () => { csvPreview = null; render(); toast("CSV import cancelled."); },
    "csv-customers": () => { csvDownload("customers.csv", [["Name", "Phone", "Area", "Address", "Litres", "Slot", "Outstanding"], ...state.customers.map((c) => [c.name, c.phone, c.area, c.address, c.litres, c.slot, DemoCore.billFor(state, c.id).outstanding])]); toast("Customers CSV downloaded."); },
    "csv-deliveries": () => { csvDownload("deliveries.csv", [["Date", "Customer", "Litres", "Status", "Charge"], ...state.deliveries.map((d) => { const c = DemoCore.customerById(state, d.customerId); return [d.date, c ? c.name : d.customerId, d.litres, d.status, d.charge]; })]); toast("Deliveries CSV downloaded."); },
    "csv-invoices": () => { csvDownload("invoices.csv", [["Invoice", "Customer", "Total", "Paid", "Outstanding", "Status"], ...state.invoices.map((i) => { const c = DemoCore.customerById(state, i.customerId); return [i.id, c ? c.name : i.customerId, i.total, i.paid, i.outstanding, i.status]; })]); toast("Invoices CSV downloaded."); },
    "csv-payments": () => { csvDownload("payments.csv", [["Date", "Customer", "Method", "Received by", "Amount"], ...state.payments.map((p) => { const c = DemoCore.customerById(state, p.customerId); return [p.date, c ? c.name : p.customerId, p.method, p.receivedBy, p.amount]; })]); toast("Payments CSV downloaded."); },
    "csv-audit": () => { csvDownload("activity.csv", [["Date", "Actor", "Activity"], ...state.audit.map((a) => [a.at, a.actor || "", a.text])]); toast("Activity CSV downloaded."); },
    "print-customers": () => { printHtml = `<h2>Customer list</h2><p class="muted">${state.customers.length} customers · Ameer Hamza Dairy Farm</p><div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Customer</th><th>Phone</th><th>Address</th><th>Plan</th><th>Outstanding</th></tr></thead><tbody>${state.customers.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${esc(c.address)}</td><td>${c.litres} L · ${esc(c.slot)}</td><td>${M(DemoCore.billFor(state, c.id).outstanding)}</td></tr>`).join("")}</tbody></table></div>`; render(); },
    "print-daily-report": () => { const t = DemoCore.totals(state); printHtml = `<h2>Daily delivery report — ${DemoCore.dateLabel(DemoCore.todayKey())}</h2><div class="bill-lines" style="margin-top:10px"><div class="bl"><span>Stops</span><strong>${state.route.stopIds.length}</strong></div><div class="bl"><span>Delivered</span><strong>${t.deliveredToday} · ${t.deliveredLitresToday} L</strong></div><div class="bl"><span>Not at home</span><strong>${t.notHomeToday} · Rs 0</strong></div><div class="bl"><span>Pending</span><strong>${t.pendingToday}</strong></div><div class="bl total"><span>Tomorrow forecast</span><strong>${DemoCore.tomorrowForecast(state).litres} L</strong></div></div>`; render(); },
    "print-billing-report": () => { const t = DemoCore.totals(state); printHtml = `<h2>Billing report</h2><div class="bill-lines" style="margin-top:10px"><div class="bl"><span>Total billed</span><strong>${M(t.billing)}</strong></div><div class="bl"><span>Collected</span><strong>${M(t.collected)}</strong></div><div class="bl total"><span>Outstanding</span><strong>${M(t.outstanding)}</strong></div></div><div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Invoice</th><th>Customer</th><th>Total</th><th>Paid</th><th>Outstanding</th><th>Status</th></tr></thead><tbody>${state.invoices.map((i) => { const c = DemoCore.customerById(state, i.customerId); return `<tr><td>${esc(i.id)}</td><td>${esc(c ? c.name : i.customerId)}</td><td>${M(i.total)}</td><td>${M(i.paid)}</td><td>${M(i.outstanding)}</td><td>${esc(i.status)}</td></tr>`; }).join("")}</tbody></table></div>`; render(); },
    "mark": (el) => { const noteEl = document.querySelector(`[data-note-for="${el.dataset.id}"]`); const m = DemoCore.markStop(state, el.dataset.id, el.dataset.outcome, noteEl ? noteEl.value : ""); save(); render(); toast(el.dataset.outcome === "delivered" ? "Delivered · " + M(m.charge) + " added to the bill." : "Marked not at home · Rs 0 charged."); },
    "rider-finish": () => { DemoCore.finishRoute(state); save(); render(); toast("Route finished. Summary saved."); },
    "rider-template": (el) => { const type = $("#riderReqType"); const msg = document.querySelector('#riderRequestForm textarea[name="message"]'); if (type) { type.value = el.dataset.type; type.dispatchEvent(new Event("change")); } if (msg) msg.value = el.dataset.message || ""; toast("Template added."); },
    "cust-template": (el) => { const type = $("#custReqType"); const msg = document.querySelector('#custRequestForm textarea[name="message"]'); if (type) { type.value = el.dataset.type; type.dispatchEvent(new Event("change")); } if (msg) msg.value = el.dataset.message || ""; toast("Template added."); },
    "cust-skip": () => { try { DemoCore.skipTomorrow(state, myCustomer().id); save(); render(); toast(state.settings.monitoringPhase === false ? "Tomorrow skipped. No charge will be added." : "Skip saved. The farm will confirm shortly."); } catch (err) { toast(err.message); } },
    "cust-resume": () => { try { DemoCore.resumeDeliveries(state, myCustomer().id); save(); render(); toast(state.settings.monitoringPhase === false ? "Deliveries resumed." : "Resume saved. The farm will confirm shortly."); } catch (err) { toast(err.message); } },
    "cust-complaint": (el) => { navigateWithOpening(() => { requestPreset = { type: "Complaint", deliveryId: el.dataset.id }; custCat = "requests"; }); },
    "cust-print-bill": () => { const c = myCustomer(); const inv = state.invoices.find((i) => i.customerId === c.id) || { id: "INV-" + c.id, customerId: c.id }; printHtml = invoiceDetailHtml(inv); render(); },
    "map-stop": (el) => { mapStopId = el.dataset.id; render(); },
    "rider-day": (el) => { riderDay = el.dataset.date; render(); },
    "read-note": (el) => { DemoCore.markNotificationRead(state, el.dataset.id); save(); render(); },
  };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (sessionExpired) {
      if (loginPromptOpen && e.target.closest(".expired-box")) {
        if (el && el.dataset.action === "toggle-pw") { e.preventDefault(); ACTIONS["toggle-pw"](el, e); }
        return;
      }
      if (el && el.dataset.action === "expired-login") {
        e.preventDefault(); ACTIONS["expired-login"](el, e); return;
      }
      e.preventDefault(); loginPromptOpen = true; render(); return;
    }
    if (!el) return;
    const fn = ACTIONS[el.dataset.action];
    if (fn) { e.preventDefault(); touchSession(); fn(el, e); }
  });
  document.addEventListener("keydown", (e) => {
    if (sessionExpired) { if (!loginPromptOpen) { loginPromptOpen = true; render(); } return; }
    if (e.key !== "Escape") return;
    if (confirmState) { confirmState = null; render(); }
    else if (printHtml) { printHtml = null; render(); }
    else if (drawerOpen) { drawerOpen = false; render(); }
  });
  document.addEventListener("submit", (e) => {
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));
    const done = (msg) => { save(); render(); if (msg) toast(msg); };
    try {
      if (form.id === "loginForm") {
        e.preventDefault();
        showOpening();
        setTimeout(() => {
          try {
            const wasUnlock = !!session && sessionExpired;
            const res = DemoCore.login(state, data.username, data.password);
            save(); startSession(res.account); loginError = "";
            if (wasUnlock) restoreWorkOnce = true; else resetToMainPages();
            render(); hideOpening();
            toast(res.firstLogin ? "Password set. Welcome, " + res.account.displayName + "." : "Welcome back, " + res.account.displayName + ".");
          } catch (err) { loginError = err.message; if (sessionExpired) loginPromptOpen = true; render(); hideOpening(); }
        }, 420);
        return;
      }
      if (!session || locked || sessionExpired) { e.preventDefault(); if (sessionExpired) { loginPromptOpen = true; render(); } return; }
      e.preventDefault();
      touchSession();
      if (form.id === "addCustomerForm") { const c = DemoCore.addCustomer(state, data); selectedCustomerId = c.id; done(c.name + " added and placed on the route."); }
      else if (form.id === "addRiderForm") { const r = DemoCore.addRider(state, data); done("Rider " + r.name + " added."); }
      else if (form.id === "editCustomerForm") { DemoCore.editCustomer(state, form.dataset.id, data); done("Customer updated."); }
      else if (form.id === "detailPaymentForm") { DemoCore.recordPayment(state, form.dataset.id, data.amount, data.method); done("Payment recorded."); }
      else if (form.id === "paymentForm") { DemoCore.recordPayment(state, data.customerId, data.amount, data.method); done("Payment recorded."); }
      else if (form.id === "stockIssueForm") { DemoCore.stockIssue(state, data.litres); done("Issued milk updated."); }
      else if (form.id === "stockWasteForm") { DemoCore.stockWaste(state, data.litres); done("Wasted milk recorded."); }
      else if (form.id === "riderLocationForm") { DemoCore.addLocationRequest(state, { ...data, source: "Rider" }); done("Location sent for approval."); }
      else if (form.id === "riderReturnForm") { DemoCore.stockReportReturn(state, data.litres); done("Return reported. Owner confirmation is pending."); }
      else if (form.id === "riderRequestForm") {
        const rider = myRider();
        DemoCore.sendRequest(state, { fromRole: "rider", fromId: rider.id, fromName: rider.name, type: data.type, message: data.message, locName: data.locName, locPhone: data.locPhone, locAddress: data.locAddress, locLitres: data.locLitres, locSlot: data.locSlot });
        done("Request sent to the farm office.");
      }
      else if (form.id === "settingsForm") { DemoCore.updateSettings(state, data); done("Settings saved."); }
      else if (form.id === "customerNoteForm") { DemoCore.addCustomerNote(state, form.dataset.id, data.text); done("Note added."); }
      else if (form.id === "createAccountForm") { const acc = DemoCore.createAccount(state, data); done("Login account created for " + acc.displayName + "."); }
      else if (form.id === "custQuantityForm") { DemoCore.scheduleQuantity(state, myCustomer().id, data.litres, data.fromDate, data.slot); done(state.settings.monitoringPhase === false ? "Quantity change scheduled." : "Change saved. The farm will confirm shortly."); }
      else if (form.id === "custExtraForm") { DemoCore.scheduleExtraMilk(state, myCustomer().id, data.litres, data.date); done(state.settings.monitoringPhase === false ? "Extra milk scheduled." : "Extra milk saved. The farm will confirm shortly."); }
      else if (form.id === "custPauseForm") { DemoCore.pauseDeliveries(state, myCustomer().id, data.fromDate, data.toDate); done(state.settings.monitoringPhase === false ? "Deliveries paused." : "Pause saved. The farm will confirm shortly."); }
      else if (form.id === "custPaymentProofForm") { DemoCore.submitPaymentProof(state, myCustomer().id, data.amount, data.method, data.note); done("Payment proof submitted for owner confirmation."); }
      else if (form.id === "custDeliveryNoteForm") { DemoCore.setDeliveryNote(state, myCustomer().id, data.deliveryNote); done("Delivery note saved for the rider."); }
      else if (form.id === "custLocationForm") {
        const c = myCustomer();
        DemoCore.sendRequest(state, { fromRole: "customer", fromId: c.id, fromName: c.name, type: "Location change", message: "Location change to: " + data.locAddress, locAddress: data.locAddress });
        done("Location sent for approval. Your current address stays active until approval.");
      }
      else if (form.id === "custRequestForm") {
        const c = myCustomer();
        try {
          if (data.type === "Quantity change") DemoCore.scheduleQuantity(state, c.id, data.litres, data.fromDate, data.slot || c.slot);
          else if (data.type === "Extra milk") DemoCore.scheduleExtraMilk(state, c.id, data.litres, data.fromDate);
          else if (data.type === "Skip tomorrow") DemoCore.skipTomorrow(state, c.id);
          else DemoCore.sendRequest(state, { fromRole: "customer", fromId: c.id, fromName: c.name, type: data.type, message: data.message, litres: data.litres, fromDate: data.fromDate, slot: data.slot || null, locAddress: data.locAddress, deliveryId: data.deliveryId });
          requestPreset = null;
          done(data.type === "Quantity change" || data.type === "Extra milk" || data.type === "Skip tomorrow" ? (state.settings.monitoringPhase === false ? "Change scheduled." : "Change saved. The farm will confirm shortly.") : "Request sent to the farm.");
        } catch (err) {
          const box = $("#custReqError");
          if (box) { box.hidden = false; box.textContent = err.message; } else toast(err.message);
        }
      }
      else if (form.id === "custProfileForm") {
        const c = myCustomer();
        DemoCore.editCustomer(state, c.id, { name: data.name, phone: data.phone }, c.name);
        DemoCore.setDeliveryNote(state, c.id, data.deliveryNote || "");
        DemoCore.setNotifPrefs(state, c.id, { whatsapp: data.whatsappPref === "on", app: data.appPref === "on" });
        done("Profile saved.");
      }
      else if (form.id === "changePasswordForm") { DemoCore.changePassword(state, session.username, data.current, data.next); done("Password changed."); }
      else if (form.classList.contains("req-reply-form")) {
        const decision = e.submitter ? e.submitter.value : "reply";
        DemoCore.adminDecideRequest(state, form.dataset.id, decision, data.reply);
        done(decision === "approve" ? "Request approved. The sender has been notified." : decision === "reject" ? "Request rejected. The sender has been notified." : "Reply sent.");
      }
    } catch (err) { toast(err.message || "Something went wrong."); }
  });

  if (session && Date.now() - (session.lastActive || 0) > IDLE_MS) {
    sessionExpired = true; locked = true; loginPromptOpen = false; restoreWorkOnce = true;
    render();
  } else if (session) {
    restoreWorkOnce = true;
    showOpening();
    render();
    setTimeout(hideOpening, 420);
  } else {
    render();
  }
}
