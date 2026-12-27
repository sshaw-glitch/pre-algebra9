/* "Switching computers?" box: save / load unfinished homework with a name + 4-digit PIN.
   Works like the box on the Geometry pages. Work is kept in the Drafts tab of this class's Google Sheet.
   Each page calls HWSave({ key, sec, tab, name, draft }):
     key   = where the page keeps its work in this browser
     sec   = where the page keeps its active time
     tab   = assignment name for the Drafts tab
     name  = id of the name box
     draft = true on pages that do not remember answers themselves (this file then does it) */
window.HWSave = function (opt) {
  var URL = "https://script.google.com/macros/s/AKfycbyKmcknXg54Jz5krwlQZjWAVHZUDxaLGGsJOHzbSJir6AUyvgP7vzh89s8fYyZzeXQbJA/exec";
  var LIVE = /github\.io$/.test(location.hostname);   // preview copies don't send anything
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  var nameEl = document.getElementById(opt.name);

  if (opt.draft) {
    var fields = [].slice.call(document.querySelectorAll("#" + opt.name + ", #questions input, #questions textarea"));
    var btn = document.getElementById("submitBtn"), old = {};
    try { old = JSON.parse(get(opt.key)) || {}; } catch (e) {}
    fields.forEach(function (f) { if (typeof old[f.id] === "string") f.value = old[f.id]; });
    fields.forEach(function (f) {
      f.addEventListener("input", function () { var o = {}; fields.forEach(function (x) { o[x.id] = x.value; }); put(opt.key, JSON.stringify(o)); });
    });
    // once the homework is turned in, forget the unfinished copy
    new MutationObserver(function () { if (btn.textContent === "Submitted") put(opt.key, null); }).observe(btn, { childList: true, characterData: true, subtree: true });
  }

  var css = document.createElement("style");
  css.textContent = "#cloud{background:var(--surface,#fff);color:var(--ink,#1a1a1a);border:1px solid var(--line,#ccc);border-radius:14px;padding:14px 16px;margin:12px 0;text-align:left}" +
    "#cloud label{display:block;font-weight:400}#cloud .r{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}" +
    "#cloud input{font:inherit;width:100px;max-width:100px;min-height:44px;padding:8px 12px;border:1.5px solid var(--line,#ccc);border-radius:10px;background:var(--surface,#fff);color:inherit}" +
    "#cloud button{font:inherit;font-weight:600;width:auto;min-height:44px;padding:8px 14px;border:2px solid var(--accent,#2457c5);border-radius:10px;background:var(--surface,#fff);color:var(--accent,#2457c5);cursor:pointer}" +
    "#cloud input:focus-visible,#cloud button:focus-visible{outline:3px solid var(--accent,#2457c5);outline-offset:2px}#hwmsg{display:block;font-weight:600;margin-top:8px}#hwmsg:empty{display:none}";
  document.head.appendChild(css);
  var box = document.createElement("div"); box.id = "cloud";
  box.innerHTML = '<label for="hwpin">Switching computers? Make up a 4-digit PIN, then click <b>Save my work</b>. On the other computer, type the same name and PIN and click <b>Load my work</b>.</label>' +
    '<div class="r"><input id="hwpin" type="text" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN"><button id="hwsave" type="button">Save my work</button><button id="hwload" type="button">Load my work</button></div>' +
    '<span id="hwmsg" role="status"></span>';
  var card = nameEl.closest(".card"); card.parentNode.insertBefore(box, card.nextSibling);
  if (/flex|grid/.test(getComputedStyle(card.parentNode).display)) box.style.margin = "0";   // the page already spaces its cards
  // some drills use number keys to answer, so keep typing in this box to itself
  ["keydown", "keyup", "keypress"].forEach(function (t) { box.addEventListener(t, function (e) { e.stopPropagation(); }); });

  var pin = document.getElementById("hwpin"), msg = document.getElementById("hwmsg"), busy = false, sure = false;
  function any(x) { return x && typeof x === "object" ? Object.keys(x).some(function (k) { return any(x[k]); }) : !!x; }
  // any answer besides the name counts as work
  function hasWork() {
    try {
      var o = JSON.parse(get(opt.key)) || {};
      if (opt.draft) return Object.keys(o).some(function (k) { return k !== opt.name && o[k]; });
      if (o.done && !Array.isArray(o.done)) return true;
      if (Array.isArray(o.tries) && (o.current > 0 || o.tries.some(Number))) return true;
      if (o.ans && Object.keys(o.ans).some(function (k) { return o.ans[k] != null && o.ans[k] !== ""; })) return true;
      return any(o.answers) || any(o.work);
    } catch (e) { return false; }
  }
  function call(action, extra) {
    if (busy) return null;
    var nm = nameEl.value.trim(), pv = pin.value.trim();
    if (!nm) { msg.textContent = "Type your name first."; nameEl.focus(); return null; }
    if (!/^\d{4}$/.test(pv)) { msg.textContent = "Your PIN must be 4 digits."; pin.focus(); return null; }
    if (!LIVE) { msg.textContent = "Saving to another computer only works on the class website."; return null; }
    var o = { action: action, tab: opt.tab, name: nm, pin: pv }; for (var k in extra) o[k] = extra[k];
    busy = true; msg.textContent = action === "saveDraft" ? "Saving…" : "Loading…";
    return fetch(URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(o) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: "Could not reach the server. Check your internet." }; })
      .then(function (r) { busy = false; return r; });
  }
  document.getElementById("hwsave").addEventListener("click", function () {
    sure = false;
    var work = get(opt.key);
    if (!work) { msg.textContent = "Answer something first, then save."; return; }
    var p = call("saveDraft", { data: JSON.stringify({ v: 1, work: work, sec: +get(opt.sec) || 0 }) }); if (!p) return;
    p.then(function (r) { msg.textContent = r.ok ? "Saved at " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + ". Remember your PIN." : r.error || "It did not save. Try again."; });
  });
  document.getElementById("hwload").addEventListener("click", function () {
    if (!sure && LIVE && nameEl.value.trim() && /^\d{4}$/.test(pin.value.trim()) && hasWork()) {
      sure = true; msg.textContent = "This replaces the work on this computer. Click Load my work again to do it."; return;
    }
    sure = false;
    var p = call("loadDraft", {}); if (!p) return;
    p.then(function (r) {
      if (!r.ok) { msg.textContent = r.error || "No saved work found."; return; }
      try {
        var d = JSON.parse(r.data); JSON.parse(d.work);
        put(opt.key, d.work); put(opt.sec, Math.max(+d.sec || 0, 0)); location.reload();
      } catch (e) { msg.textContent = "The saved work could not be read."; }
    });
  });
};
