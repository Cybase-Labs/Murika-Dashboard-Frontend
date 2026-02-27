import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state'
import { ResourceTagDTO } from '@/api/types/resources'

type ResourceTagDialogType = 'add' | 'edit' | 'delete'

type ResourceTagContextType = {
  open: ResourceTagDialogType | null
  setOpen: (str: ResourceTagDialogType | null) => void
  currentRow: ResourceTagDTO | null
  setCurrentRow: React.Dispatch<React.SetStateAction<ResourceTagDTO | null>>
}

const ResourceTagContext = React.createContext<ResourceTagContextType | null>(null)

export function ResourceTagProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useDialogState<ResourceTagDialogType>(null)
  const [currentRow, setCurrentRow] = useState<ResourceTagDTO | null>(null)

  return (
    <ResourceTagContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </ResourceTagContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useResourceTags = () => {
  const tagContext = React.useContext(ResourceTagContext)

  if (!tagContext) {
    throw new Error('useResourceTags has to be used within <ResourceTagContext>')
  }

  return tagContext
}
