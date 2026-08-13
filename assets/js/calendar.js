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
})();
