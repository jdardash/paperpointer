/* Paperpointer contact form. No server of our own.
   With data-key set on the form (a Web3Forms access key, free, 250 messages a month), the form posts
   there and the message arrives in the owner's inbox. With no key, or if that post fails, it opens the
   visitor's email program with the message filled in (mailto). data-booking, when set to a booking-page
   address (for example a Google Calendar appointment schedule), shows a "Pick a time" button.
   A trial request keeps the exact subject owner/sales.py TRIAL_SUBJECT looks for, so `sales.py trials`
   still finds it (tests/test_site_contact.py checks this). */
var paperpointerContact = (function () {
  var TRIAL_SUBJECT = "Paperpointer trial request";
  var labels = { quote: "Price quote", demo: "Demo", trial: "Free trial", question: "Question" };

  function subjectOf(f) {
    if (f.want === "trial") return TRIAL_SUBJECT;
    return "Paperpointer: " + (labels[f.want] || "Contact") + (f.business ? " for " + f.business : "");
  }

  function bodyOf(f) {
    return [
      "What we would like: " + (labels[f.want] || f.want),
      "Name: " + f.name,
      "Business name: " + f.business,
      "Email: " + f.email,
      "Phone: " + f.phone,
      "City: " + f.city,
      "",
      f.message
    ].join("\n");
  }

  return { TRIAL_SUBJECT: TRIAL_SUBJECT, labels: labels, subjectOf: subjectOf, bodyOf: bodyOf };
})();

if (typeof module !== "undefined" && module.exports) module.exports = paperpointerContact;

(function () {
  if (typeof document === "undefined") return;
  var form = document.getElementById("contact-form");
  if (!form) return;
  var C = paperpointerContact;
  var want = document.getElementById("cf-want");
  var status = document.getElementById("cf-status");

  document.querySelectorAll("a[data-want]").forEach(function (a) {
    a.addEventListener("click", function () {
      if (want && C.labels[a.getAttribute("data-want")]) want.value = a.getAttribute("data-want");
    });
  });

  var booking = form.getAttribute("data-booking");
  if (booking && /^https:\/\//.test(booking)) {
    var link = document.getElementById("booking-link");
    link.href = booking;
    link.target = "_blank";
    link.rel = "noopener";
    document.getElementById("booking").hidden = false;
  }

  function fields() {
    var f = {};
    ["want", "name", "business", "email", "phone", "city", "message"].forEach(function (k) {
      var el = form.elements[k];
      f[k] = el ? String(el.value || "").trim() : "";
    });
    return f;
  }

  function mailtoOf(f) {
    return "mailto:" + form.getAttribute("data-mailto") + "?subject=" + encodeURIComponent(C.subjectOf(f)) +
      "&body=" + encodeURIComponent(C.bodyOf(f));
  }

  function showFallback(f, failed) {
    var to = form.getAttribute("data-mailto");
    status.textContent = "";
    if (failed) status.appendChild(document.createTextNode("The form could not send just now. "));
    var a = document.createElement("a");
    a.href = mailtoOf(f);
    a.textContent = "Open your email with the message filled in";
    status.appendChild(a);
    status.appendChild(document.createTextNode(", or email " + to + " or call (310) 717-7537."));
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    var f = fields();
    if (form.elements.botcheck && form.elements.botcheck.checked) {   // a bot filled the hidden box
      status.textContent = "Thank you.";
      return;
    }
    var key = form.getAttribute("data-key");
    var endpoint = form.getAttribute("data-endpoint");
    if (!key || !endpoint || !window.fetch) {     // still inside the click, so the mail program may open
      window.location.href = mailtoOf(f);
      showFallback(f, false);
      return;
    }
    status.textContent = "Sending...";
    var payload = {
      access_key: key,
      subject: C.subjectOf(f),
      from_name: "Paperpointer website",
      replyto: f.email,
      botcheck: false
    };
    Object.keys(f).forEach(function (k) { payload[k] = f[k]; });
    payload["Business name"] = f.business;
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.success) {
        form.reset();
        status.textContent = "Thank you. Josh replies within one working day.";
      } else {
        showFallback(f, true);   // after a failed post, a link the visitor clicks, not an automatic redirect
      }
    }).catch(function () { showFallback(f, true); });
  });
})();
