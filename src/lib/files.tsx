import { createContext, useContext, useState, type ReactNode } from 'react'

/** Holds the files the user picked so a tool page can pick them up. Files never leave memory. */
type Ctx = { files: File[]; setFiles: (f: File[]) => void }
const FilesContext = createContext<Ctx>({ files: [], setFiles: () => {} })

export function FilesProvider({ children }: { children: ReactNode }) {
  const [files, setFiles] = useState<File[]>([])
  return <FilesContext.Provider value={{ files, setFiles }}>{children}</FilesContext.Provider>
}

export const useFiles = () => useContext(FilesContext)
