import { EStatus } from '@/api/types/common'
import { useCreativeCategories } from '../data/creative-categories-provider'
import { AddCreativeCategoryDialog } from './creative-category/add-creative-category-dialog'
import { DeleteCreativeCategoryDialog } from './creative-category/delete-creative-category-dialog'
import { EditCreativeCategoryDialog } from './creative-category/edit-creative-category-dialog'

export function CreativeCategoryDialogs() {
  const { open, setOpen, currentRow } = useCreativeCategories()
  return (
    <>
      <AddCreativeCategoryDialog
        key='add-creative-category'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />

      {currentRow && (
        <>
          <EditCreativeCategoryDialog
            key={`edit-creative-category-${currentRow.id}`}
            open={open === 'edit'}
            onOpenChange={() => setOpen('edit')}
            currentRow={currentRow}
          />
          {currentRow.category_status !== EStatus.DELETED && (
            <DeleteCreativeCategoryDialog
              key={`delete-creative-category-${currentRow.id}`}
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
