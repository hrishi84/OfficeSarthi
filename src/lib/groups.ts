/** v2 home: four plain tasks. A group with one tool opens that tool directly. */
export type Group = { id: string; icon: string; tools: string[] }

export const GROUPS: Group[] = [
  { id: 'scan', icon: 'scan', tools: ['scan', 'imagesToPdf'] },
  { id: 'photo', icon: 'photo', tools: ['compressImage', 'resizeImage', 'cropImage', 'convertImage'] },
  { id: 'form', icon: 'formPhoto', tools: ['formPhoto'] },
  { id: 'zip', icon: 'unzip', tools: ['unzip', 'zip'] },
]

export const groupById = (id: string) => GROUPS.find((g) => g.id === id)
export const groupHref = (g: Group) => (g.tools.length === 1 ? `/tool/${g.tools[0]}` : `/group/${g.id}`)
export const groupOfTool = (toolId: string) => GROUPS.find((g) => g.tools.includes(toolId))
