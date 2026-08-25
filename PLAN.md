# Emily 10K Days Experience - Implementation Plan

## Problem and approach
Build a single-page HTML/CSS/JavaScript interactive experience where Emily advances scene-by-scene via click/tap:
1) intro greeting, 2) one-day particle, 3) ten-day particles, 4) month (~30) particles, 5) year (365) particles, 6) full 10,000-particle boids scene, then a finale where particles assemble into `Happy 10K Emily`.

Primary approach:
- Use one fullscreen canvas and a deterministic scene/state machine.
- Keep boids-style motion across all particle scenes (as requested), scaling counts by scene.
- Use a shared particle engine with parameter presets per scene.
- Use a formation system that transitions boids into text-grid targets at the end.
- Optimize early for 10,000 particles (spatial partitioning, capped draw complexity, and progressive simulation tuning).

## Todo breakdown
1. **Project scaffold (no-global-clutter setup)**
   - Create a minimal static web structure (`index.html`, `styles.css`, `main.js`).
   - Keep dependencies at zero where possible (vanilla browser APIs).
   - If tooling becomes necessary, install only as local dev dependencies (never global).

2. **Scene flow and interaction model**
   - Define scene enum and ordered flow: `INTRO -> ONE_DAY -> TEN_DAYS -> MONTH -> YEAR -> TEN_K -> FORMATION -> OUTRO`.
   - Implement click/tap-only progression with on-screen prompt text and transition guards.
   - Add scene-enter hooks for particle count and caption updates.

3. **Rendering and animation foundation**
   - Set up responsive fullscreen canvas with DPR-aware sizing.
   - Build a `requestAnimationFrame` loop with fixed/limited timestep handling for smooth behavior.
   - Separate update and render stages to keep logic clear and tunable.

4. **Boids particle engine**
   - Implement boid rules: separation, alignment, cohesion, velocity clamp, boundary behavior.
   - Make rules configurable per scene (gentler in low-count scenes, stable at 10K).
   - Seed particles deterministically per scene to keep visuals reproducible.

5. **Performance strategy for 10,000 particles**
   - Add spatial hashing/grid-neighbor lookup to avoid O(n^2) neighbor scans.
   - Use lightweight particle drawing (small circles/points) and avoid expensive per-particle styles.
   - Tune neighbor radius and max neighbors for high-count stability.
   - Include adaptive quality knobs (rule strength/neighbor cap) to preserve responsiveness on slower devices.

6. **Mouse interaction (reactive herding behavior)**
   - Track pointer position and activity state on canvas.
   - Add a subtle local repulsion force so nearby particles move away from the cursor.
   - Apply falloff radius + capped force to avoid chaotic motion and preserve boids coherence.
   - Keep interaction active across particle scenes, including 10K view, with high-count-safe tuning.

7. **Narrative overlays and copy**
   - Intro text: “Hi Emily” + instruction to click to continue.
   - Scene captions: one day, ten days, month (~30), year (365), ten thousand days.
   - Final message timing/caption to support emotional reveal.

8. **Theme tokens and minimal visual system**
   - Implement a minimal default theme: black background, white particles, white text.
   - Centralize colors/sizing into configurable theme tokens/constants.
   - Ensure particle renderer and overlays consume shared theme values (for easy future re-skinning).

9. **10K finale text formation**
   - Rasterize `Happy 10K Emily` into target points on an offscreen canvas/grid.
   - Map particles to nearest/assigned target points.
   - Blend boid behavior into attraction-to-target over time for smooth convergence.
   - Hold formation for a readable pause at the end.

10. **Polish and accessibility**
   - Ensure tap/click targets work on desktop and mobile.
   - Keep readable color contrast and typography.
   - Add reduced-motion fallback toggle behavior if needed (without changing click-flow narrative).

11. **Validation and tuning**
   - Verify scene progression correctness and no skipped states.
   - Verify particle counts match story beats (1, 10, ~30, 365, 10000).
   - Verify pointer repulsion is noticeable but controlled, and does not tank 10K performance.
   - Performance-test 10K scene and formation transition; tune until stable.
   - Cross-check major browsers (at least Chromium-based baseline).

## Notes and considerations
- Isolation requirement: do not install global packages. If any package/tool is needed later, use project-local install only (and for Python-related utilities, use a local virtual environment). For this plan, expected implementation is dependency-free vanilla web and should not require installs.
- Month representation: use 30 particles (simple and intuitive “about a month” visual).
- Year representation: use 365 particles.
- Navigation: click/tap only, no auto-advance, per your choice.
- Behavior consistency: boids-style motion used throughout all particle scenes.
- Aesthetic baseline: minimal black background + white particles/text by default, with theme tokens to enable future color/theme swaps.
- Interactivity: particles should react to cursor movement with slight local repulsion (“herding” feel), not extreme scattering.
- Debugging support: include temporary on-screen sliders for separation, alignment, and cohesion so values can be tuned live and applied immediately.
- 10K performance mode (implemented): frame-skipped boid updates on heavy scenes, tighter TEN_K/FORMATION neighbor budgets, square-dot rendering for heavy scenes, and viewport-keyed cache for final text formation targets.
- Final-slide behavior (implemented): remove literal “Happy 10K Emily” overlay text on formation/outro scenes and strengthen target convergence so the boids themselves visibly spell the message.
- Final formation update (implemented): last slide now resolves into a boid text-shape that spells `Emily`.
- Formation sampling fix (implemented): glyph target extraction now samples text pixels on transparent background (instead of opaque background alpha), preventing fallback rectangle/grid-like targets.
