import React, { useEffect, useState } from 'react'
import { ResourceCategoryDTO } from '@/api/types/resources'
import { getResourceCategoriesList } from '@/api/resources'

type ResourceCategoriesContextType = {
    resourceCategories: ResourceCategoryDTO[]
    refreshResourceCategories: () => void
}

const ResourceCategoriesContext = React.createContext<ResourceCategoriesContextType | null>(null)

export function ResourceCategoriesProvider({ children }: { children: React.ReactNode }) {
    const [resourceCategories, setResourceCategories] = useState<ResourceCategoryDTO[]>([])

    const fetchResourceCategories = () => {
        getResourceCategoriesList()
            .then(res => setResourceCategories(res.data))
            .catch(error => console.error('Error fetching resource categories:', error));
    }

    const refreshResourceCategories = () => {
        fetchResourceCategories();
    }

    useEffect(() => {
        fetchResourceCategories();
    }, [])

    return (
        <ResourceCategoriesContext value={{ resourceCategories, refreshResourceCategories }}>
            {children}
        </ResourceCategoriesContext>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useResourceCategories = () => {
    const resourceCategoriesContext = React.useContext(ResourceCategoriesContext)

    if (!resourceCategoriesContext) {
        throw new Error('useResourceCategories has to be used within <ResourceCategoriesContext>')
    }

    return resourceCategoriesContext
}
