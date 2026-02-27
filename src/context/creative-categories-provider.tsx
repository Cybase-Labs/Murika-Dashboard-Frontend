import React, { useEffect, useState } from 'react'
import { CreativeCategoryDTO } from '@/api/types/portfolio'
import { getCreativeCategoriesList } from '@/api/portfolio'

type CreativeCategoriesContextType = {
    search: string | undefined
    creativeCategories: CreativeCategoryDTO[]
    setSearch: (search: string | undefined) => void
    refreshCreativeCategories: () => void
}

const CreativeCategoriesContext = React.createContext<CreativeCategoriesContextType | null>(null)

export function CreativeCategoriesProvider({ children }: { children: React.ReactNode }) {
    const [search, setSearch] = useState<string | undefined>(undefined)
    const [creativeCategories, setCreativeCategories] = useState<CreativeCategoryDTO[]>([])

    const fetchCreativeCategories = () => {
        getCreativeCategoriesList(search)
            .then(res => setCreativeCategories(res.data))
            .catch(error => console.error('Error fetching creative categories:', error));
    }

    const refreshCreativeCategories = () => {
        fetchCreativeCategories();
    }

    useEffect(() => {
        fetchCreativeCategories();
    }, [])

    return (
        <CreativeCategoriesContext value={{ creativeCategories, search, setSearch, refreshCreativeCategories }}>
            {children}
        </CreativeCategoriesContext>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCreativeCategories = () => {
    const creativeCategoriesContext = React.useContext(CreativeCategoriesContext)

    if (!creativeCategoriesContext) {
        throw new Error('useCreativeCategories has to be used within <CreativeCategoriesContext>')
    }

    return creativeCategoriesContext
}
