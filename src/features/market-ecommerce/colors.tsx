// src/features/market-ecommerce/colors.tsx

import {
    createMarketEcommerceColor,
    deleteMarketEcommerceColor,
    getMarketEcommerceColors,
    updateMarketEcommerceColor,
} from '@/api/market-ecommerce'
import { MarketEcommerceAttributesPage } from './attributes-page'

export function MarketEcommerceColorsPage() {
    return (
        <MarketEcommerceAttributesPage
            variant='colors'
            queryKey='market-ecommerce-colors'
            title='Product Colors'
            subtitle='Manage color options used for ecommerce product variants, product galleries, and checkout selections.'
            createLabel='Color'
            editLabel='Color'
            emptyLabel='No colors found'
            searchPlaceholder='Search colors...'
            listFn={getMarketEcommerceColors}
            createFn={createMarketEcommerceColor}
            updateFn={updateMarketEcommerceColor}
            deleteFn={deleteMarketEcommerceColor}
        />
    )
}