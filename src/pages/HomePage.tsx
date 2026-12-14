import {
  DailyChallengeCard,
  DailyPracticeCard,
  HeroBanner,
  MonthlyGoalCard,
  StatsCard,
  StreakCard,
  SuggestionsCard,
} from '@/features/home'

export default function HomePage() {
  return (
    <div className="space-y-4 p-4 lg:p-5">
      <HeroBanner />
      <DailyChallengeCard />

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1fr_1.1fr]">
        <DailyPracticeCard />
        <StatsCard />
        <SuggestionsCard />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.25fr_1fr]">
        <StreakCard />
        <MonthlyGoalCard />
      </section>
    </div>
  )
}
