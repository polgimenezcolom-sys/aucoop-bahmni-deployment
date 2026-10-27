#!/bin/sh
# =====================================================================
# SJD OpenELIS start wrapper (Phase 2)
# ---------------------------------------------------------------------
# The OpenELIS webapp is exploded to the ephemeral /run/bahmni-lab/bahmni-lab
# on every start, so the UI simplification overlay (custom-simplify.css/.js)
# must be re-appended each boot. This wrapper waits for the served assets to
# appear, appends the overlay once (idempotent), then hands off to the normal
# OpenELIS startup. The overlay runs in the background so it can never block or
# break the application start (exec /start.sh keeps proper PID 1 / signals).
#
# Wired in via `command:` on the openelis service (docker-compose.yml). The
# overlay files themselves live in this same folder (mounted read-only at
# /etc/bahmni_config/openelis/custom), so everything is version-controlled.
# =====================================================================

(
  SRC=/etc/bahmni_config/openelis/custom
  CSS=/run/bahmni-lab/bahmni-lab/css/openElisCore.css
  JS=/run/bahmni-lab/bahmni-lab/scripts/jquery-1.8.0.min.js
  MARK="SJD OpenELIS simplification"

  # wait for the webapp to be exploded (up to ~6 min), then settle
  i=0
  while [ "$i" -lt 120 ]; do
    [ -f "$CSS" ] && [ -f "$JS" ] && break
    i=$((i + 1)); sleep 3
  done
  sleep 5

  # append overlay once (idempotent guard on the marker string)
  if [ -f "$CSS" ] && ! grep -q "$MARK" "$CSS" 2>/dev/null; then
    cat "$SRC/custom-simplify.css" >> "$CSS"
  fi
  if [ -f "$JS" ] && ! grep -q "$MARK" "$JS" 2>/dev/null; then
    printf '\n' >> "$JS"
    cat "$SRC/custom-simplify.js" >> "$JS"
  fi
) &

exec /start.sh
