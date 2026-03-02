import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state'
import { CreativeSupporterCategoryDTO } from '@/api/types/portfolio'

type CreativeSupportCategoryDialogType = 'add' | 'edit' | 'delete'

type CreativeSupportCategoryContextType = {
  open: CreativeSupportCategoryDialogType | null
  setOpen: (str: CreativeSupportCategoryDialogType | null) => void
  currentRow: CreativeSupporterCategoryDTO | null
  setCurrentRow: React.Dispatch<React.SetStateAction<CreativeSupporterCategoryDTO | null>>
}

const CreativeSupportCategoryContext = React.createContext<CreativeSupportCategoryContextType | null>(null)

export function CreativeSupportCategoryProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useDialogState<CreativeSupportCategoryDialogType>(null)
  const [currentRow, setCurrentRow] = useState<CreativeSupporterCategoryDTO | null>(null)

  return (
    <CreativeSupportCategoryContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </CreativeSupportCategoryContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCreativeSupportCategories = () => {
  const creativeSupportCategoriesContext = React.useContext(CreativeSupportCategoryContext)

  if (!creativeSupportCategoriesContext) {
    throw new Error('useCreativeSupportCategories has to be used within <CreativeSupportCategoryContext>')
  }

  return creativeSupportCategoriesContext
}
