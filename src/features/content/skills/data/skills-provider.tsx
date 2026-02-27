import React, { useState } from 'react'
import useDialogState from '@/hooks/use-dialog-state'
import { SkillDTO } from '@/api/types/portfolio'

type SkillDialogType = 'add' | 'edit' | 'delete'

type SkillContextType = {
  open: SkillDialogType | null
  setOpen: (str: SkillDialogType | null) => void
  currentRow: SkillDTO | null
  setCurrentRow: React.Dispatch<React.SetStateAction<SkillDTO | null>>
}

const SkillContext = React.createContext<SkillContextType | null>(null)

export function SkillProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useDialogState<SkillDialogType>(null)
  const [currentRow, setCurrentRow] = useState<SkillDTO | null>(null)

  return (
    <SkillContext value={{ open, setOpen, currentRow, setCurrentRow }}>
      {children}
    </SkillContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSkills = () => {
  const skillContext = React.useContext(SkillContext)

  if (!skillContext) {
    throw new Error('useSkills has to be used within <SkillContext>')
  }

  return skillContext
}
