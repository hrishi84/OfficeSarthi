/** Which UI this build shows. `VITE_UI=v2` builds the task-first design (served at /v2/). */
export const UI: 'v1' | 'v2' = import.meta.env.VITE_UI === 'v2' ? 'v2' : 'v1'
export const isV2 = UI === 'v2'
document.documentElement.dataset.ui = UI
