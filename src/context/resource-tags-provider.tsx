import React, { useEffect, useState } from 'react'
import { ResourceTagDTO } from '@/api/types/resources'
import { getResourceTagsList } from '@/api/resources'
import { EStatus } from '@/api/types/common'

type ResourceTagsContextType = {
    resourceTags: ResourceTagDTO[]
    refreshResourceTags: () => void
}

const ResourceTagsContext = React.createContext<ResourceTagsContextType | null>(null)

export function ResourceTagsProvider({ children }: { children: React.ReactNode }) {
    const [resourceTags, setResourceTags] = useState<ResourceTagDTO[]>([])

    const fetchResourceTags = () => {
        getResourceTagsList(EStatus.ACTIVE)
            .then(res => setResourceTags(res.data))
            .catch(error => console.error('Error fetching resource tags:', error));
    }

    const refreshResourceTags = () => {
        fetchResourceTags();
    }

    useEffect(() => {
        fetchResourceTags();
    }, [])

    return (
        <ResourceTagsContext value={{ resourceTags, refreshResourceTags }}>
            {children}
        </ResourceTagsContext>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useResourceTags = () => {
    const resourceTagsContext = React.useContext(ResourceTagsContext)

    if (!resourceTagsContext) {
        throw new Error('useResourceTags has to be used within <ResourceTagsContext>')
    }

    return resourceTagsContext
}
