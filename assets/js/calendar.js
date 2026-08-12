/*
 * The calendar HTML is already split into "Upcoming" and "Past performances"
 * when the site is built. A static site can sit untouched for weeks, though,
 * so this re-checks every concert against the visitor's own clock and moves
 * anything that has since finished. Nothing here is needed for the concerts
 * to be readable -- it only corrects which bucket they sit in.
 */
(function () {
  "use strict";

  var upcoming = document.getElementById("upcoming");
  var noEvents = document.getElementById("no-events");
  var past = document.getElementById("past");
  if (!upcoming || !past) return;

  var upcomingList = upcoming.querySelector(".event-list");
  var pastList = past.querySelector(".event-list");
  if (!upcomingList || !pastList) return;

  var now = Date.now();
  var future = [];
  var finished = [];

  Array.prototype.forEach.call(
    document.querySelectorAll(".event[data-when]"),
    function (el) {
      var t = Date.parse(el.getAttribute("data-when"));
      if (isNaN(t)) return; // unparseable date: leave it exactly where it is
      (t >= now ? future : finished).push([t, el]);
    }
  );

  future.sort(function (a, b) { return a[0] - b[0]; });
  finished.sort(function (a, b) { return b[0] - a[0]; });

  future.forEach(function (pair) { upcomingList.appendChild(pair[1]); });
  finished.forEach(function (pair) { pastList.appendChild(pair[1]); });

  upcoming.hidden = future.length === 0;
  past.hidden = finished.length === 0;
  if (noEvents) noEvents.hidden = future.length > 0;

  /* ---------------------------------------------------------------------
   * "Add to calendar" for a single concert.
   *
   * Rather than assembling iCalendar text here -- which would mean a second
   * copy of the escaping and timezone rules, free to drift from the first --
   * this fetches /concerts.ics and lifts out the one VEVENT whose UID matches
   * the concert that was clicked. concerts.ics stays the single source of
   * truth; this is only a filter over it.
   * ------------------------------------------------------------------- */

  // Taken from the link already on the page, so the URL is Jekyll's own
  // relative_url output and there is no second copy of the path to keep in step.
  var feedLink = document.querySelector(".calendar-feed a");
  var FEED = feedLink && feedLink.getAttribute("href");

  var buttons = document.querySelectorAll(".add-to-calendar");
  if (!FEED || !buttons.length || !window.fetch || !window.Blob) return;

  var feedPromise = null;

  function feed() {
    if (!feedPromise) {
      feedPromise = fetch(FEED).then(function (r) {
        if (!r.ok) throw new Error("feed " + r.status);
        return r.text();
      });
    }
    return feedPromise;
  }

  // Everything up to the first VEVENT: version, product id and the VTIMEZONE
  // definition the events' TZID references.
  function preamble(ics) {
    var i = ics.indexOf("BEGIN:VEVENT");
    return i === -1 ? "" : ics.slice(0, i);
  }

  function extract(ics, uid) {
    var events = ics.split("BEGIN:VEVENT");
    for (var i = 1; i < events.length; i++) {
      var body = events[i].split("END:VEVENT")[0];
      if (body.indexOf("UID:" + uid) !== -1) {
        return "BEGIN:VEVENT" + body + "END:VEVENT\r\n";
      }
    }
    return null;
  }

  function download(text, filename) {
    var blob = new Blob([text], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
  }

  Array.prototype.forEach.call(buttons, function (button) {
    var item = button.closest(".event");
    var uid = item && item.getAttribute("data-uid");
    if (!uid) return;

    button.hidden = false;
    button.addEventListener("click", function () {
      button.disabled = true;
      feed().then(function (ics) {
        var vevent = extract(ics, uid);
        if (!vevent) throw new Error("no VEVENT for " + uid);
        download(preamble(ics) + vevent + "END:VCALENDAR\r\n", uid.split("@")[0] + ".ics");
        button.disabled = false;
      }).catch(function () {
        // Fall back to the whole-season feed rather than failing silently.
        button.disabled = false;
        window.location.href = FEED;
      });
    });
  });
})();
