import { useCreativeSupportCategories } from '../data/creative-support-categories-provider'
import { AddSupporterCategoryDialog } from './supporter-category/add-supporter-category-dialog'
import { DeleteSupporterCategoryDialog } from './supporter-category/delete-supporter-category-dialog'
import { EditSupporterCategoryDialog } from './supporter-category/edit-supporter-category-dialog'

export function SupporterCategoryDialogs() {
  const { open, setOpen, currentRow } = useCreativeSupportCategories()
  return (
    <>
      <AddSupporterCategoryDialog
        key='add-supporter-category'
        open={open === 'add'}
        onOpenChange={() => setOpen('add')}
      />

      {currentRow && (
        <>
          <EditSupporterCategoryDialog
            key={`edit-supporter-category-${currentRow.id}`}
            open={open === 'edit'}
            onOpenChange={() => setOpen('edit')}
            currentRow={currentRow}
          />
          {currentRow.is_active && (
            <DeleteSupporterCategoryDialog
              key={`delete-supporter-category-${currentRow.id}`}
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
