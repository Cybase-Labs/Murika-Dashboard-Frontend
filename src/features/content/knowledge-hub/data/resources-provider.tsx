import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state'
import { ResourceDTO } from '@/api/types/resources'

type ResourceDialogType = 'view' | 'edit' | 'delete'

type ResourceContextType = {
  open: ResourceDialogType | null
  setOpen: (str: ResourceDialogType | null) => void
  currentRow: ResourceDTO | null
  setCurrentRow: React.Dispatch<React.SetStateAction<ResourceDTO | null>>
}

const ResourceContext = React.createContext<ResourceContextType | null>(null)

export function ResourcesProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useDialogState<ResourceDialogType>(null)
  const [currentRow, setCurrentRow] = useState<ResourceDTO | null>(null)

  return (
    <ResourceContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </ResourceContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useResources = () => {
  const tagContext = React.useContext(ResourceContext)

  if (!tagContext) {
    throw new Error('useResources has to be used within <ResourceContext>')
  }

  return tagContext
}
