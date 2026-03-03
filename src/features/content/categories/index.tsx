import { ConfigDrawer } from "@/components/config-drawer"
import { Header } from "@/components/layout/header"
import { Main } from "@/components/layout/main"
import { ProfileDropdown } from "@/components/profile-dropdown"
import { ThemeSwitch } from "@/components/theme-switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getRouteApi } from "@tanstack/react-router"
import { Search } from "lucide-react"
import { ResourceCategoryTable } from "./components/resource-categories"
import { SupporterCategoriesTable } from "./components/supporter-categories"
import { CreativeCategoriesTable } from "./components/creative-categpories"
import { CreativeCategoryProvider, useCreativeCategories } from "./data/creative-categories-provider"
import { CreativeSupportCategoryProvider, useCreativeSupportCategories } from "./data/creative-support-categories-provider"
import { ResourceCategoryProvider, useResourceCategories } from "./data/resource-categories-provider"
import { Button } from "@/components/ui/button"
import { CreativeCategoryDialogs } from "./components/creative-category-dialogs"
import { SupporterCategoryDialogs } from "./components/supporter-category-dialogs"
import { ResourceCategoryDialogs } from "./components/resource-category-dialogs"

const route = getRouteApi('/_authenticated/content/categories/')

const ManageCategories = () => {
    const search = route.useSearch()
    const navigate = route.useNavigate()
    const { setOpen: setCreativeCategoriesOpen } = useCreativeCategories()
    const { setOpen: setCreativeSupportCategoriesOpen } = useCreativeSupportCategories()
    const { setOpen: setResourceCategoriesOpen } = useResourceCategories()

    return (
        <>
            <Header fixed>
                <Search />
                <div className='ms-auto flex items-center space-x-4'>
                    <ThemeSwitch />
                    <ConfigDrawer />
                    <ProfileDropdown />
                </div>
            </Header>

            <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
                <Tabs
                    orientation='vertical'
                    defaultValue='creative-categories'
                    className='space-y-4'
                >
                    <div className='w-full overflow-x-auto pb-2'>
                        <h1 className='text-lg font-semibold tracking-tight mb-4'>Content Categories</h1>
                        <TabsList>
                            <TabsTrigger value='creative-categories'>Creative</TabsTrigger>
                            <TabsTrigger value='support-categories'>Creative Supporter</TabsTrigger>
                            <TabsTrigger value='resource-categories'>Resource</TabsTrigger>
                        </TabsList>
                    </div>
                    <TabsContent value='creative-categories' className='space-y-4'>
                        <div className='flex flex-wrap items-end justify-between gap-2'>
                            <div>
                                <p className='text-foreground'>
                                    Manage categories for creatives and hubs.
                                </p>
                            </div>
                            <div className='flex gap-2'>
                                <Button
                                    className='space-x-1'
                                    onClick={() => setCreativeCategoriesOpen('add')}
                                >
                                    <span>Add New</span>
                                </Button>
                            </div>
                        </div>
                        <CreativeCategoriesTable search={search} navigate={navigate} />
                    </TabsContent>
                    <TabsContent value='support-categories' className='space-y-4'>
                        <div className='flex flex-wrap items-end justify-between gap-2'>
                            <div>
                                <p className='text-foreground'>
                                    Manage categories for creative supporters.
                                </p>
                            </div>
                            <div className='flex gap-2'>
                                <Button
                                    className='space-x-1'
                                    onClick={() => setCreativeSupportCategoriesOpen('add')}
                                >
                                    <span>Add New</span>
                                </Button>
                            </div>
                        </div>
                        <SupporterCategoriesTable search={search} navigate={navigate} />
                    </TabsContent>
                    <TabsContent value='resource-categories' className='space-y-4'>
                        <div className='flex flex-wrap items-end justify-between gap-2'>
                            <div>
                                <p className='text-foreground'>
                                    Manage categories for resources.
                                </p>
                            </div>
                            <div className='flex gap-2'>
                                <Button
                                    className='space-x-1'
                                    onClick={() => setResourceCategoriesOpen('add')}
                                >
                                    <span>Add New</span>
                                </Button>
                            </div>
                        </div>
                        <ResourceCategoryTable search={search} navigate={navigate} />
                    </TabsContent>
                </Tabs>
            </Main>
            <CreativeCategoryDialogs />
            <SupporterCategoryDialogs />
            <ResourceCategoryDialogs />
        </>
    );
}

export const ManageCategoriesPage = () => {
    return (
        <CreativeCategoryProvider>
            <CreativeSupportCategoryProvider>
                <ResourceCategoryProvider>
                    <ManageCategories />
                </ResourceCategoryProvider>
            </CreativeSupportCategoryProvider>
        </CreativeCategoryProvider>
    )
}
