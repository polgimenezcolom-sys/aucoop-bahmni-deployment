VIDEO & IMAGE FILES FOR THE BAHMNI HELP CENTER
================================================

Drop your short screen-recording clips in THIS folder.

Naming: use the filename referenced in ../content.js for each guide, e.g.
  register-new-patient.mp4
  start-visit.mp4
  fill-observation-form.mp4
  order-lab-test.mp4

Recommended format:
  - MP4, H.264 video, AAC audio (plays in every browser, offline)
  - 720p is plenty; keep clips 30-60 seconds
  - A 45s 720p clip is roughly 2-4 MB

How to record on Windows:
  - Press Win+G to open the Game Bar, or use OBS Studio.
  - Record just the Bahmni browser window.
  - Save/export as .mp4 into this folder.

After adding a clip, open ../content.js, find that guide, and change:
  videoReady: false   ->   videoReady: true
The player then replaces the "Video coming soon" placeholder automatically.
