/* =====================================================================
   SJD OpenELIS simplification overlay  (Phase 2, Hospital San Juan de Dios)
   ---------------------------------------------------------------------
   Runs on every OpenELIS page (appended to a globally-loaded script at
   container start). Two jobs:
     1) tag non-admin sessions with body.oe-operator so custom-simplify.css
        can hide admin-only UI (admin keeps full access);
     2) make the home dashboard image tiles CLICKABLE — a low-IT lab tech
        clicks the picture to open the section (more intuitive than menus).
   Leading ';' guards the concatenation junction; never throws.
   ===================================================================== */
;(function () {
  // home-tile image name  ->  page to open (relative to /openelis/)
  var TILES = [
    ['mainSamples', 'SamplePatientEntry.do'],
    ['mainResults', 'PatientResults.do'],
    ['mainReports', 'Report.do?type=patient&report=patientHaitiClinical']
  ];

  function apply() {
    try {
      // 1) flag operator sessions (superuser 'admin' shows as "Open ELIS")
      var info = document.getElementById('user-info');
      var name = info ? info.textContent : '';
      if (name.indexOf('Open ELIS') === -1 && document.body) {
        document.body.className += ' oe-operator';
      }

      // 2) make the dashboard tiles clickable
      for (var i = 0; i < TILES.length; i++) {
        var img = document.querySelector('img[src*="' + TILES[i][0] + '"]');
        if (!img) continue;
        var cell = (img.closest && img.closest('td')) || img.parentNode;
        (function (c, url) {
          c.style.cursor = 'pointer';
          c.title = 'Open';
          c.addEventListener('click', function () { window.location.href = url; });
        })(cell, TILES[i][1]);
      }
    } catch (e) { /* never break the page */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
})();
