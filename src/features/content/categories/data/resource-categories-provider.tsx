import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state'
import { ResourceCategoryDTO } from '@/api/types/resources'

type ResourceCategoryDialogType = 'add' | 'edit' | 'delete'

type ResourceCategoryContextType = {
  open: ResourceCategoryDialogType | null
  setOpen: (str: ResourceCategoryDialogType | null) => void
  currentRow: ResourceCategoryDTO | null
  setCurrentRow: React.Dispatch<React.SetStateAction<ResourceCategoryDTO | null>>
}

const ResourceCategoryContext = React.createContext<ResourceCategoryContextType | null>(null)

export function ResourceCategoryProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useDialogState<ResourceCategoryDialogType>(null)
  const [currentRow, setCurrentRow] = useState<ResourceCategoryDTO | null>(null)

  return (
    <ResourceCategoryContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </ResourceCategoryContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useResourceCategories = () => {
  const resourceCategoriesContext = React.useContext(ResourceCategoryContext)

  if (!resourceCategoriesContext) {
    throw new Error('useResourceCategories has to be used within <ResourceCategoryContext>')
  }

  return resourceCategoriesContext
}
