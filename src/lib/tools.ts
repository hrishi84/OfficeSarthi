export type Category = 'pdf' | 'image' | 'zip'
export type FileKind = 'image' | 'pdf' | 'zip' | 'other'

export type Tool = {
  id: string
  category: Category
  icon: string
  /** File kinds this tool can start from; used to suggest tools after a file is dropped. */
  accepts: FileKind[]
  /** Accept attribute for the file picker. */
  inputAccept: string
  multiple?: boolean
}

const IMG = 'image/*'
const PDF = '.pdf,application/pdf'

export const TOOLS: Tool[] = [
  { id: 'scan', category: 'pdf', icon: '📷', accepts: ['image'], inputAccept: IMG, multiple: true },
  { id: 'imagesToPdf', category: 'pdf', icon: '📄', accepts: ['image'], inputAccept: IMG, multiple: true },
  { id: 'mergePdf', category: 'pdf', icon: '📑', accepts: ['pdf'], inputAccept: PDF, multiple: true },
  { id: 'splitPdf', category: 'pdf', icon: '✂️', accepts: ['pdf'], inputAccept: PDF },
  { id: 'organizePdf', category: 'pdf', icon: '🔃', accepts: ['pdf'], inputAccept: PDF },
  { id: 'compressPdf', category: 'pdf', icon: '🗜️', accepts: ['pdf'], inputAccept: PDF },
  { id: 'compressImage', category: 'image', icon: '🗜️', accepts: ['image'], inputAccept: IMG },
  { id: 'formPhoto', category: 'image', icon: '🪪', accepts: ['image'], inputAccept: IMG },
  { id: 'resizeImage', category: 'image', icon: '↔️', accepts: ['image'], inputAccept: IMG },
  { id: 'cropImage', category: 'image', icon: '✂️', accepts: ['image'], inputAccept: IMG },
  { id: 'convertImage', category: 'image', icon: '🔄', accepts: ['image'], inputAccept: IMG },
  { id: 'unzip', category: 'zip', icon: '📂', accepts: ['zip'], inputAccept: '.zip,application/zip' },
  { id: 'zip', category: 'zip', icon: '🗂️', accepts: ['image', 'pdf', 'zip', 'other'], inputAccept: '*/*', multiple: true },
]

export const CATEGORIES: Category[] = ['pdf', 'image', 'zip']

export const toolById = (id: string) => TOOLS.find((t) => t.id === id)

export function fileKind(file: File): FileKind {
  const name = file.name.toLowerCase()
  if (file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/.test(name)) return 'image'
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf'
  if (/zip/.test(file.type) || name.endsWith('.zip')) return 'zip'
  return 'other'
}

/** Tools that make sense for every file in the selection. */
export function toolsForFiles(files: File[]): Tool[] {
  const kinds = new Set(files.map(fileKind))
  return TOOLS.filter((t) => {
    if (files.length > 1 && !t.multiple) return false
    return [...kinds].every((k) => t.accepts.includes(k))
  })
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}
