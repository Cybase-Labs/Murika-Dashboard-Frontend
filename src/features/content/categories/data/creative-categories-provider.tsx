import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state'
import { CreativeCategoryDTO } from '@/api/types/portfolio'

type CreativeCategoryDialogType = 'add' | 'edit' | 'delete'

type CreativeCategoryContextType = {
  open: CreativeCategoryDialogType | null
  setOpen: (str: CreativeCategoryDialogType | null) => void
  currentRow: CreativeCategoryDTO | null
  setCurrentRow: React.Dispatch<React.SetStateAction<CreativeCategoryDTO | null>>
}

const CreativeCategoryContext = React.createContext<CreativeCategoryContextType | null>(null)

export function CreativeCategoryProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useDialogState<CreativeCategoryDialogType>(null)
  const [currentRow, setCurrentRow] = useState<CreativeCategoryDTO | null>(null)

  return (
    <CreativeCategoryContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </CreativeCategoryContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCreativeCategories = () => {
  const creativeCategoriesContext = React.useContext(CreativeCategoryContext)

  if (!creativeCategoriesContext) {
    throw new Error('useCreativeCategories has to be used within <CreativeCategoryContext>')
  }

  return creativeCategoriesContext
}
