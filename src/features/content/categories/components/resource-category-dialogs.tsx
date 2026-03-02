import { EStatus } from '@/api/types/common'
import { useResourceCategories } from '../data/resource-categories-provider'
import { AddResourceCategoryDialog } from './resource-category/add-resource-category-dialog'
import { DeleteResourceCategoryDialog } from './resource-category/delete-resource-category-dialog'
import { EditResourceCategoryDialog } from './resource-category/edit-resource-category-dialog'

export function ResourceCategoryDialogs() {
  const { open, setOpen, currentRow } = useResourceCategories()
  return (
    <>
      <AddResourceCategoryDialog
        key='add-resource-category'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />

      {currentRow && (
        <>
          <EditResourceCategoryDialog
            key={`edit-resource-category-${currentRow.id}`}
            open={open === 'edit'}
            onOpenChange={() => setOpen('edit')}
            currentRow={currentRow}
          />
          {currentRow.status !== EStatus.DELETED && (
            <DeleteResourceCategoryDialog
              key={`delete-resource-category-${currentRow.id}`}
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
