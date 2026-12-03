import { HeroConfigPage } from './hero-config-page'
import { homeHeroApi } from './api'

export function HomeHeroPage() {
  return (
    <HeroConfigPage
      section='HOME'
      api={homeHeroApi}
      title='Home Page Hero Configuration'
      description='Configure which hero to display on the public Home page'
      defaultHeroLabel='Default Home Hero'
    />
  )
}
