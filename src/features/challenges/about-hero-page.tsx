import { HeroConfigPage } from './hero-config-page'
import { aboutHeroApi } from './api'

export function AboutHeroPage() {
  return (
    <HeroConfigPage
      section='ABOUT'
      api={aboutHeroApi}
      title='About Page Hero Configuration'
      description='Configure which hero to display on the public About page'
      defaultHeroLabel='Default About Hero'
    />
  )
}
