// src/features/market-ecommerce/sizes.tsx

import {
  createMarketEcommerceSize,
  deleteMarketEcommerceSize,
  getMarketEcommerceSizes,
  updateMarketEcommerceSize,
} from '@/api/market-ecommerce'
import { MarketEcommerceAttributesPage } from './attributes-page'

export function MarketEcommerceSizesPage() {
  return (
    <MarketEcommerceAttributesPage
      variant='sizes'
      queryKey='market-ecommerce-sizes'
      title='Product Sizes'
      subtitle='Manage size options used for ecommerce products such as clothing, art prints, merchandise, and physical items.'
      createLabel='Size'
      editLabel='Size'
      emptyLabel='No sizes found'
      searchPlaceholder='Search sizes...'
      listFn={getMarketEcommerceSizes}
      createFn={createMarketEcommerceSize}
      updateFn={updateMarketEcommerceSize}
      deleteFn={deleteMarketEcommerceSize}
    />
  )
}