Bahmni.ConceptSet.FormConditions.rules = {
    'Diastolic Data' : function (formName, formFieldValues) {
        var systolic = formFieldValues['Systolic'];
        var diastolic = formFieldValues['Diastolic'];
        if (systolic || diastolic) {
            return {
                enable: ["Posture"]
            }
        } else {
            return {
                disable: ["Posture"]
            }
        }
    },
    'Systolic Data' : function (formName, formFieldValues) {
        var systolic = formFieldValues['Systolic'];
        var diastolic = formFieldValues['Diastolic'];
        if (systolic || diastolic) {
            return {
                enable: ["Posture"]
            }
        } else {
            return {
                disable: ["Posture"]
            }
        }
    }
};

// ============================================================================
// ST. JOHN OF GOD HOSPITAL (SJD) - CLINICAL APP CUSTOM ACTIONS
//
// "SHOW ACTIVE PATIENTS" BUTTON ON THE CLINICAL "All" SEARCH TAB
//
// This file is loaded as a plain <script> by clinical/index.html on every page
// of the Clinical SPA, so a setInterval poller keeps running across AngularJS
// route changes (the same DOM-poller paradigm used by the Registration app's
// fieldValidation.js).
//
// The Clinical patient-search page ("#/default/patient/search") renders one of
// two forms depending on the selected tab:
//   - Unit/queue tabs (OPD, Emergency, ...): a client-side FILTER box, no submit
//     button (their patients are pre-loaded via a searchHandler).
//   - The "All" tab: a real SEARCH form (<input id="patientIdentifier"> + a
//     <button type="submit">) that calls the patient lookup endpoint.
// We therefore only inject the button when the form contains a submit button,
// which uniquely identifies the "All" tab.
//
// WHAT THE BUTTON DOES: it lists every patient with an OPEN VISIT right now
// (across all units), i.e. the same data as the old "Active" tab, via the
// emrapi.sqlSearch.activePatients handler on /bahmnicore/sql.
//
// HOW: Bahmni bundles AngularJS with debugInfoEnabled(false), so
// angular.element(x).scope() is unavailable. But .injector() still resolves
// (it is stored on the app root element, not in debug data). We therefore:
//   1. get the injector from the search input,
//   2. resolve patientService + sessionService + $rootScope,
//   3. walk the scope tree from $rootScope to find the patient-search scope
//      (the one exposing `search.updatePatientList`),
//   4. fetch active patients and hand them to search.updatePatientList(), which
//      renders them as tiles natively (same path the unit tabs use).
// If any of that is unavailable, we fall back to the "%" wildcard lookup so the
// button still does something useful instead of nothing.
// ============================================================================
(function () {
    function injectClinicalShowAllBtn() {
        // Only on the Clinical patient-search page.
        if (window.location.hash.indexOf('/patient/search') === -1) {
            var stale = document.getElementById('sjd-clinical-show-all-btn');
            if (stale) { stale.remove(); }
            return;
        }

        var input = document.getElementById('patientIdentifier');
        if (!input) { return; }

        var form = input.form || (input.closest && input.closest('form'));
        if (!form) { return; }

        // The "All" tab's search form is the only one with a submit button.
        var searchBtn = form.querySelector('button[type="submit"]');
        if (!searchBtn) { return; }

        if (document.getElementById('sjd-clinical-show-all-btn')) { return; }

        var showAllBtn = document.createElement('button');
        showAllBtn.id = 'sjd-clinical-show-all-btn';
        showAllBtn.type = 'button';
        showAllBtn.textContent = 'Show Active Patients';
        // Solid SJD blue. Use the 'background' shorthand with !important because
        // Bahmni's base CSS paints buttons with a white->grey gradient
        // (background-image) that would otherwise sit on top of a plain colour.
        showAllBtn.style.setProperty('background', '#07245c', 'important');
        showAllBtn.style.color = '#ffffff';
        showAllBtn.style.border = 'none';
        showAllBtn.style.borderRadius = '4px';
        showAllBtn.style.padding = '8px 16px';
        showAllBtn.style.marginLeft = '10px';
        showAllBtn.style.fontWeight = 'bold';
        showAllBtn.style.cursor = 'pointer';

        // Fallback: the original "%" wildcard lookup (lists all REGISTERED
        // patients). Only used if the AngularJS active-patients path is
        // unavailable, so the button never becomes a dead control.
        function fallbackWildcard() {
            input.value = '%';
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            setTimeout(function () { searchBtn.click(); }, 50);
        }

        // Find the patient-search scope by walking the scope tree (we cannot use
        // .scope() because Bahmni disables AngularJS debug info).
        function findSearchScope(rootScope) {
            var found = null;
            (function walk(scope) {
                if (found || !scope) { return; }
                if (scope.search && typeof scope.search.updatePatientList === 'function') {
                    found = scope;
                    return;
                }
                for (var child = scope.$$childHead; child; child = child.$$nextSibling) {
                    walk(child);
                }
            })(rootScope);
            return found;
        }

        showAllBtn.onclick = function () {
            try {
                var ng = window.angular;
                var injector = ng && ng.element(input).injector();
                if (!injector) { fallbackWildcard(); return; }

                var $rootScope = injector.get('$rootScope');
                var patientService = injector.get('patientService');
                var sessionService = injector.get('sessionService');
                var $timeout = injector.get('$timeout');

                var searchScope = findSearchScope($rootScope);
                if (!searchScope || !patientService || !sessionService) {
                    fallbackWildcard();
                    return;
                }

                var params = {
                    q: 'emrapi.sqlSearch.activePatients',
                    v: 'full',
                    location_uuid: sessionService.getLoginLocationUuid(),
                    provider_uuid: ($rootScope.currentProvider || {}).uuid
                };

                patientService.findPatients(params).then(function (response) {
                    $timeout(function () {
                        // Clear any typed text so the tile list isn't filtered,
                        // then render the active patients natively.
                        searchScope.search.searchParameter = '';
                        searchScope.search.updatePatientList(response.data || []);
                    });
                }, function () {
                    fallbackWildcard();
                });
            } catch (e) {
                fallbackWildcard();
            }
        };

        searchBtn.parentNode.appendChild(showAllBtn);
    }

    setInterval(injectClinicalShowAllBtn, 1000);
})();