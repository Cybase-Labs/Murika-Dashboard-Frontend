import { EStatus } from '@/api/types/common'
import { useResourceTags } from '../data/tags-provider'
import { AddTagDialog } from './add-tag-dialog'
import { DeleteTagDialog } from './delete-tag-dialog'
import { EditTagDialog } from './edit-tag-dialog'

export function TagsDialogs() {
  const { open, setOpen, currentRow } = useResourceTags()
  return (
    <>
      <AddTagDialog
        key='add-tag'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />

      {currentRow && (
        <>
          <EditTagDialog
            key={`edit-tag-${currentRow.id}`}
            open={open === 'edit'}
            onOpenChange={() => setOpen('edit')}
            currentRow={currentRow}
          />
          {currentRow.status !== EStatus.DELETED && (
            <DeleteTagDialog
              key={`delete-tag-${currentRow.id}`}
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
