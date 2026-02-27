import { EStatus } from '@/api/types/common'
import { AddSkillDialog } from './add-skill-dialog'
import { DeleteSkillDialog } from './delete-skill-dialog'
import { EditSkillDialog } from './edit-skill-dialog'
import { useSkills } from '../data/skills-provider'

export function SkillsDialogs() {
  const { open, setOpen, currentRow } = useSkills()
  return (
    <>
      <AddSkillDialog
        key='add-skill'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />

      {currentRow && (
        <>
          <EditSkillDialog
            key={`edit-skill-${currentRow.id}`}
            open={open === 'edit'}
            onOpenChange={() => setOpen('edit')}
            currentRow={currentRow}
          />
          {currentRow.skill_status !== EStatus.DELETED && (
            <DeleteSkillDialog
              key={`delete-skill-${currentRow.id}`}
              open={open === 'delete'}
              onOpenChange={() => setOpen('delete')}
              currentRow={currentRow}
            />
          )}
        </>
      )}
    </>
  )
}
