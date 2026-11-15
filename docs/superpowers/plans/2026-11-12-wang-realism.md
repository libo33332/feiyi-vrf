# 王海洋 18 条方案真实感优化 Implementation Plan

> **For agentic workers:** Execute the independent scene tasks with `superpowers:dispatching-parallel-agents`; keep Blender and shared asset authoring in the parent session. The user's current request authorizes implementation. Do not commit, push, create branches, or change page layout.

**Goal:** Improve all component classes in the 18 assigned schemes, integrate Blender-authored detail assets into the interactive scenes, and render the final scene families.

**Architecture:** Preserve the existing per-folder library player and animation state machines. Add one local `realism-assets.js` and one copied `assets/retrofit-components.glb` per scene folder; no cross-folder imports. Preserve verified Feiyi product meshes and attach mechanical details to their existing mounting groups. Apply consistent lighting only to these library scenes.

**Tech Stack:** Blender 5.2.3 LTS through existing MCP, Three.js 0.180, GLTFLoader/GLTFExporter, Vite, Python/Playwright on D:.

**Spec:** Current user request plus the accepted five-stage platform and prior 18-entry acceptance document at `D:/AI-3D/work/feiyi-wang-library-20261112/王海洋-18条方案本地验收.md`.

## Global Constraints

- Only local changes. No upload, commit, new branch, reset or deletion of previous work.
- Keep top navigation, main canvas, right BOM and bottom five-stage player unchanged.
- Source of truth: rows 47,59,78,143,155,161,169,185,191,195,201,206,214,221,228,237,242,263.
- All new resources, caches and Blender files in D:/AI-3D.
- Preserve meaningful mechanical connections and the original installation timing/state behavior.
- Do not label generic equipment as an exact manufacturer product. Preserve original estimated energy metrics and their existing limitations.
- No paid online generation. Local Blender modeling/rendering and existing assets are sufficient.

## Task 1: Component audit and asset contract

- [x] Inventory visible component categories for terminal, tower, evaporative, new-build 6/8/12.
- [x] Record each category as retained, material-refined, geometry-refined, or replaced, with evidence.
- [x] Preserve the live Blender scene and create a new named scene for component production.

**Files:** Local audit reports under `D:/AI-3D/work/feiyi-realism-20261112/`.

**Interfaces:** `detailPart(parent, key, {position=[0,0,0], scale=1, rotation=[0,0,0]}={})` returns a THREE.Group with `userData.ready`. Roots use metres, Y-up, front +Z. Cabinet devices origin is center of rear mounting face. Pipe fittings origin is pipe center, flow axis +X. Detail asset names and measured dimensions are recorded in `component-manifest.json`.

## Task 2: Blender component production

**Files:** `D:/AI-3D/work/feiyi-realism-20261112/build_components.py`, `components.blend`, component GLB and PNG renders; copied local assets in the four scene folders.

- [x] Model bevelled cabinet circuit breaker, contactor, power supply, meter, terminal strip, variable-frequency drive, instrument probe, pressure transmitter, motorised globe valve, Y-strainer, EC fan, valve mounting hardware.
- [x] Use correct material classes: bare metal metallic 1, painted/plastic/rubber metallic 0; retain edge highlights and construction seams.
- [x] Add flange bolts, gasket seams, cable glands, screw recesses, vents, display face, ferrules and mounting clips where readable.
- [x] Export Y-up GLB with explicit root names; verify triangle counts, materials, size and successful re-import.
- [x] Use actual MCP render calls and inspect render output before accepting.

## Task 3: Independent scene refinements

**Terminal files:** `exhibits/terminal/library-model.js`, `library-geometry.js` and local supporting files.

- [x] Audit AHU casing, coil fins, fan, duct seams, dampers, supports, water valve and probe mounting, room sensors, thermostat plates and control cabinets.
- [x] Replace crude cabinet placeholders and generic valve details using the component contract; retain actual FQ11/FQ12/F18G shapes.
- [x] Improve water-cooled cabinet and EC module, preserving lifting and connection animation.

**Tower files:** `exhibits/tower/library-model.js` and local supporting files.

- [x] Add casing seams, service panels, fan grill detail, base hardware and credible twin-inlet plumbing.
- [x] Refine original VFD, electric protection, thermowell, outdoor sensing mount and control wire termination.
- [x] Keep three tower operating states legible, with restrained flow indicators.

**Evaporative files:** `exhibits/evaporative/library-model.js`, `library-parts.js` and local supporting files.

- [x] Refine finned heat-exchanger, wet media, brackets, tank fittings, pump and instrument connections.
- [x] Replace generic valve/filter/electrical placeholders, retain actual A02FG and FQ11.
- [x] Keep wetting and low-liquid/high-humidity protection behavior.

**New-build files:** `exhibits/new-build/plans/a6.js`, `plans/a8.js`, `storage-model.js` and local supporting files.

- [x] Retain F18G and electric-valve official assets; improve backboxes, headers, flange fasteners, pipe insulation, mounting supports and cabinet detail.
- [x] Improve storage pump, HX, measurement ports and control cabinet.

## Task 4: Unified local scene lighting

**Files:** per-folder `realism-look.js`; per-folder `library-runtime.js`, and new-build plan initialization for a6/a8.

- [x] Keep existing background and page style. Use neutral studio environment, softer key/fill/rim and balanced exposure.
- [x] Improve metal response and painted surface roughness without recoloring product labels.
- [x] Do not modify global `src/scene-kit.js` or other authors' scenes.

## Task 5: Browser and Blender validation

- [x] Revisit all 18 routes and verify no browser/page/resource failures, all five stages and no missing component groups.
- [x] Check representative first/middle/final installation frames, repeated device completion and quantity synchronization.
- [x] Export all 18 final scene GLBs from the actual browser scenes into D:, preserving applied transforms and materials.
- [x] Import and render all 18 actual scene assemblies in Blender; inspect output for missing/overlapping equipment.
- [x] Run `npm run typecheck`, `npm run lint`, `npm run check`, `npm run build` and `git diff --check` once the final code is stable.
- [x] Write the audit/acceptance report with real file paths, verification evidence and remaining source-data limitations.

## Progress

- Initial inspection: confirmed live Blender 5.2.3 and existing project. Component deficiencies: overly flat lighting, uniformly simplified material response, primitive electrical gear, valve/pipe mounting detail, and equipment panel construction.
- Asset integration and local lighting complete. All component renders accepted. Terminal/tower/evaporative functional checks passed; new-build acceptance underway. All four project checks passed; further duct corner geometry repair identified during actual render review, followed by focused re-export and re-render.
- Final source verified: full duct corner shells, complete EC old-fan removal, painted chiller material, and isolated ghost-material lamp updates. All three new-build scenes and actual parent-sidebar quantity inputs accepted. Final project checks and independent live-page/gallery checks passed. Refinement Cycles images are processing before the final source/image consistency check.
- Final delivery complete: all 18 actual scene images rendered at 1440×960 / 80 Cycles samples, including 10 refined re-renders, with no failed renders. Final source/image consistency checks passed; all component copies match; the final Blender source is saved. Contact sheet, gallery, manifest and audit report are current. Local scene endpoint returns HTTP 200. No commits, pushes or uploads.
