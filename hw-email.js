/* Emails a copy of each submitted homework to the teacher's list (set in the "Geometry Homework Email"
   Apps Script). It watches the page's own submit: when results go to the class sheet (or Google Form),
   the same answers are sent as an email. Nothing on the page changes. */
(function () {
  var CLASS = "Algebra 9";
  var EMAIL_URL = "https://script.google.com/macros/s/AKfycbxGZrKq9iwjxFt5f_Ts2vhju4461rer0DJv8l5EZ54XlhbSbD6IMf9SvsweC_Wq5kZMQw/exec";
  if (!/github\.io$/.test(location.hostname) || !window.fetch) return;   // preview copies send nothing
  var realFetch = window.fetch.bind(window);
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var TD = 'style="border:1px solid #ccc;padding:6px;vertical-align:top"';
  function page(title, who, line, head, rows) {
    return '<div style="font-family:Arial,sans-serif;font-size:14px"><h2 style="margin:0">' + esc(CLASS) + ": " + esc(title) + "</h2><p><b>" + esc(who) + "</b>" + (line ? " · " + line : "") + "</p>" +
      '<table style="border-collapse:collapse;width:100%"><tr>' + head.map(function (h) { return "<th " + TD + ">" + h + "</th>"; }).join("") + "</tr>" + rows + "</table></div>";
  }
  function send(subject, html) {
    realFetch(EMAIL_URL, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ subject: subject.slice(0, 200), html: html }) }).catch(function () {});
  }
  function fromSheet(b) {   // results going to the class sheet
    var key = Array.isArray(window.HW_KEY) ? window.HW_KEY : null;
    var rows = (b.answers || []).map(function (a, i) {
      var c = b.correct ? b.correct[i] : null, mark = c === true ? "✓" : c === false ? "✗" : "✎ grade", col = c === true ? "#1a7f37" : c === false ? "#c62828" : "#8a6d00";
      return "<tr><td " + TD + "><b>" + (i + 1) + "</b></td><td style=\"border:1px solid #ccc;padding:6px;vertical-align:top;color:" + col + "\"><b>" + mark + "</b></td><td " + TD + ">" + esc(a) + "</td>" + (key ? "<td " + TD + ">" + esc(key[i] == null ? "" : key[i]) + "</td>" : "") + "<td " + TD + ">" + esc((b.work || [])[i] || "").replace(/\n/g, "<br>") + "</td></tr>";
    }).join("");
    var line = (b.total != null ? "Score: <b>" + esc(b.score) + " / " + esc(b.total) + "</b>" : "") + (b.minutes != null ? " · " + esc(b.minutes) + " min active" : "");
    send(CLASS + ": " + b.tab + " — " + b.name + (b.total != null ? " (" + b.score + "/" + b.total + ")" : ""), page(b.tab, b.name, line, key ? ["#", "Result", "Student's answer", "Correct answer", "Work"] : ["#", "Result", "Answer", "Work"], rows));
  }
  function fromForm(params) {   // results going to a Google Form
    var vals = []; params.forEach(function (v, k) { if (/^entry\./.test(k)) vals.push(v); });
    if (!vals.length) return;
    var title = document.title, who = vals[0];
    var rows = vals.slice(1).map(function (v) { return "<tr><td " + TD + ">" + esc(v).replace(/\n/g, "<br>") + "</td></tr>"; }).join("");
    send(CLASS + ": " + title + " — " + who, page(title, who, "", ["Results"], rows));
  }
  window.fetch = function (url, opt) {
    try {
      var u = String(url && url.url || url), body = opt && opt.body;
      if (/script\.google\.com\/macros/.test(u) && u !== EMAIL_URL && typeof body === "string") {
        var b = JSON.parse(body);
        if (b && b.tab && b.name && Array.isArray(b.answers) && !b.action) fromSheet(b);
      } else if (/docs\.google\.com\/forms/.test(u) && body && typeof body.forEach === "function") {
        fromForm(body);
      }
    } catch (e) {}
    return realFetch(url, opt);
  };
  // some older pages post to the Google Form through a hidden form instead of fetch
  var realSubmit = HTMLFormElement.prototype.submit;
  HTMLFormElement.prototype.submit = function () {
    try { if (/docs\.google\.com\/forms/.test(this.action)) fromForm(new FormData(this)); } catch (e) {}
    return realSubmit.call(this);
  };
})();
