import { SiteHeader } from '@/components/site/header'
import { Hero } from '@/components/site/hero'
import { Services } from '@/components/site/services'
import { Network } from '@/components/site/network'
import { LoadBoard } from '@/components/site/load-board'
import { Steps, Audience } from '@/components/site/audience'
import { ApplyForm } from '@/components/site/apply-form'
import { SiteFooter } from '@/components/site/footer'

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Services />
        <Network />
        <LoadBoard />
        <Steps />
        <Audience />
        <ApplyForm />
      </main>
      <SiteFooter />
    </>
  )
}
