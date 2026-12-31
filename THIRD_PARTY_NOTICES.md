# Third-Party Notices

Greetty studies and adapts UI patterns, editor architecture, and utility logic from the following MIT-licensed open-source repositories. All adapted code retains the copyright notices below.

---

## orcanva

- **Repository:** `orcanva` (OrcDev)
- **License:** MIT License
- **Copyright:** Copyright (c) 2026 OrcDev
- **Areas studied / adapted:**
  - Toolbar & save status (`components/editor/toolbar.tsx`, `components/editor/save-status.tsx`)
  - Layers & arrange actions (`components/editor/panels/layers-panel.tsx`, `arrange-actions.ts`)
  - Properties panel, color/gradient pickers, numeric inputs (`components/editor/panels/properties-panel.tsx`, `element-properties.tsx`, `text-properties.tsx`, `shape-paint-properties.tsx`, `gradient-fields.tsx`, `page-properties.tsx`, `color-picker.tsx`, `number-input.tsx`, `transaction-slider.tsx`)
  - Mobile tools & touch handles (`components/editor/mobile-tools.tsx`, `components/editor/canvas/touch-handles.ts`)
  - Canvas snapping & selection transformer (`components/editor/canvas/snap-guides.tsx`, `snap-targets.ts`, `selection-transformer.tsx`, `workspace-stage.tsx`, `text-edit-overlay.tsx`)
  - Page strip (`components/editor/page-strip.tsx`)
  - Export popover & utilities (`components/editor/export-popover.tsx`, `lib/export/`)
  - Uploads & sharing patterns (`components/editor/panels/uploads-panel.tsx`, `components/editor/share-popover.tsx`)

---

## next-shadcn-dashboard-starter

- **Repository:** `next-shadcn-dashboard-starter` (Kiranism)
- **License:** MIT License
- **Copyright:** Copyright (c) 2023 Kiranism
- **Areas studied / adapted:**
  - Dashboard shell & navigation (`src/components/layout/app-sidebar.tsx`, `header.tsx`, `page-container.tsx`, `user-nav.tsx`, `sidebar-toggle.tsx`)
  - Search input, breadcrumbs, file uploader, status states (`src/components/search-input.tsx`, `breadcrumbs.tsx`, `file-uploader.tsx`, `status-states.tsx`)

---

## open-canva

- **Repository:** `open-canva` (Mahdi)
- **License:** MIT License
- **Copyright:** Copyright (c) 2024 Mahdi
- **Areas studied / adapted:**
  - Layer management & studio menu structure (`app/studio/_components/menu/layers/Layers.js`, `layers/shape/Shape.js`, `layers/text/Text.js`, `layers/image/Image.js`)

---

## OpenDesign

- **Repository:** `OpenDesign` (Clawnify)
- **License:** MIT License
- **Copyright:** Copyright (c) 2026 Clawnify
- **Areas studied / adapted:**
  - App icon & web manifest layout (`icon.svg`, `manifest.json`)
  - Browser-side page rendering & PDF export approach (`src/client/render-page.ts`)
  - Upload gallery & font picker patterns (`src/client/components/upload-gallery.tsx`, `font-picker.tsx`)

---

### MIT License Text (applies to all four projects above)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
