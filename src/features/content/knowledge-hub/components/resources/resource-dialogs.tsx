export function ResourceDialogs() {
    // const { open, setOpen } = useResources()

    return (
        <>

            {/* {currentRow && (
                <>
                    <EditResourceDialog
                        key={`edit-resource-${currentRow.id}`}
                        open={open === 'edit'}
                        onOpenChange={() => setOpen('edit')}
                        currentRow={currentRow}
                    />
                    {currentRow.status !== EStatus.DELETED && (
                        <DeleteResourceDialog
                            key={`delete-resource-${currentRow.id}`}
                            open={open === 'delete'}
                            onOpenChange={() => setOpen('delete')}
                            currentRow={currentRow}
                        />
                    )}
                </>
            )} */}
        </>
    )
}
