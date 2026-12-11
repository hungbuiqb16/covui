import { AlertTriangle, ArrowLeft, BarChart3, HeartPulse, History, LineChart, Shapes, Timer, type LucideIcon } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'
import { puzzlesUrl } from '../hooks/usePuzzleQuery'
import { customPuzzleExists, useCustomPuzzles } from '../store/useCustomPuzzles'
import { bestRun, usePuzzleProfile } from '../store/usePuzzleProfile'
import { PROVISIONAL_RD } from '../utils/glicko'
import { reviewSummary } from '../utils/pick'
import { dailyStreak, MIN_THEME_ATTEMPTS, practiceAttempts, ratingHistory, summarize, themeStats, weakestTheme } from '../utils/stats'
import { RatingChart } from './RatingChart'

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="gap-0.5 rounded-xl px-4 py-3 shadow-none">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </Card>
  )
}

function Section({ icon: Icon, title, action, children }: { icon: LucideIcon; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Card className="gap-3 rounded-xl p-4 shadow-none">
      <div className="flex items-center gap-2">
        <Icon className="size-4 text-gold" />
        <h2 className="flex-1 text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  )
}

/** Full statistics of the puzzle training: rating over time, results, tactical weaknesses, runs. */
export function PuzzleStats() {
  const rating = usePuzzleProfile((s) => s.rating)
  const attempts = usePuzzleProfile((s) => s.attempts)
  const runs = usePuzzleProfile((s) => s.runs)
  const streak = usePuzzleProfile((s) => s.streak)
  const bestStreak = usePuzzleProfile((s) => s.bestStreak)
  const custom = useCustomPuzzles((s) => s.items)

  const data = useMemo(() => {
    const practice = practiceAttempts(attempts)
    const themes = themeStats(practice)
    const review = reviewSummary(attempts, customPuzzleExists(custom))
    return {
      summary: summarize(practice),
      history: ratingHistory(attempts),
      // Weakest first; themes never played go last.
      themes: [...themes].sort((a, b) => (a.accuracy ?? 101) - (b.accuracy ?? 101)),
      weakest: weakestTheme(themes),
      daily: dailyStreak(attempts),
      reviewDue: review.due,
      reviewTotal: review.total,
    }
  }, [attempts, custom])

  const { summary, history, themes, weakest } = data
  const provisional = rating.rd > PROVISIONAL_RD

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 lg:p-5">
      <div className="flex items-center gap-3">
        <Button asChild variant="outline" size="sm" className="gap-1.5 bg-card">
          <Link to={ROUTES.PUZZLES}>
            <ArrowLeft /> Câu đố
          </Link>
        </Button>
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <BarChart3 className="size-5 text-gold" /> Thống kê câu đố
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile
          label="Điểm câu đố"
          value={`${Math.round(rating.rating)}${provisional ? '?' : ''}`}
          hint={provisional ? 'Đang xác định' : `±${Math.round(rating.rd * 2)}`}
        />
        <Tile label="Độ chính xác" value={summary.accuracy === null ? '–' : `${summary.accuracy}%`} hint={`${summary.total} câu`} />
        <Tile label="Đúng / Sai" value={`${summary.solved} / ${summary.failed}`} />
        <Tile label="Thời gian giải TB" value={summary.avgSeconds === null ? '–' : `${summary.avgSeconds}s`} hint="Các câu giải đúng" />
        <Tile label="Chuỗi giải đúng" value={String(streak)} hint={`Dài nhất: ${bestStreak}`} />
        <Tile label="Câu hằng ngày" value={`${data.daily} ngày`} hint="Liên tiếp" />
      </div>

      {weakest && (
        <Card className="flex-row flex-wrap items-center gap-3 rounded-xl border-amber-500/40 bg-amber-500/10 px-4 py-3 shadow-none">
          <AlertTriangle className="size-5 shrink-0 text-amber-400" />
          <p className="min-w-0 flex-1 text-sm">
            Điểm yếu lớn nhất: <b>{weakest.label}</b>. Bạn giải đúng {weakest.solved}/{weakest.total} câu (
            {weakest.accuracy}%). Không tính Đua giờ / Sinh tồn.
          </p>
          <Button asChild size="sm" className="bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] font-semibold">
            <Link to={puzzlesUrl('themed', weakest.key)}>Luyện ngay</Link>
          </Button>
        </Card>
      )}

      <Section icon={LineChart} title="Điểm theo thời gian">
        {history.length >= 2 ? (
          <RatingChart points={history} />
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">Giải thêm vài câu tính điểm để xem biểu đồ điểm.</p>
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Section icon={Shapes} title="Theo chủ đề chiến thuật">
          {/* Doubles as the table view: every value is written out, the bar only helps comparing. */}
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] text-muted-foreground">
              <tr>
                <th className="pb-1.5 font-normal">Chủ đề</th>
                <th className="pb-1.5 font-normal">Độ chính xác</th>
                <th className="pb-1.5 text-right font-normal">Đúng/Tổng</th>
                <th className="pb-1.5" />
              </tr>
            </thead>
            <tbody>
              {themes.map((t) => {
                const isWeakest = weakest?.key === t.key
                return (
                  <tr key={t.key} className="border-t border-border/60">
                    <td className="py-1.5 pr-2">
                      <span className="font-medium">{t.label}</span>
                      {isWeakest && (
                        <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1 text-[10px] text-amber-400">
                          <AlertTriangle className="size-2.5" /> Yếu nhất
                        </span>
                      )}
                    </td>
                    <td className="w-[38%] py-1.5 pr-2">
                      {t.accuracy === null ? (
                        <span className="text-xs text-muted-foreground">Chưa có</span>
                      ) : (
                        <div className="flex items-center gap-2" title={`${t.accuracy}% trên ${t.total} câu`}>
                          <div className="h-2 flex-1 rounded-full bg-track">
                            <div
                              className={cn('h-full rounded-full bg-gold-dark dark:bg-gold', t.total < MIN_THEME_ATTEMPTS && 'opacity-50')}
                              style={{ width: `${Math.max(t.accuracy, 2)}%` }}
                            />
                          </div>
                          <span className="w-9 text-right text-xs tabular-nums">{t.accuracy}%</span>
                        </div>
                      )}
                    </td>
                    <td className="py-1.5 text-right text-xs text-muted-foreground tabular-nums">
                      {t.solved}/{t.total}
                    </td>
                    <td className="py-1.5 pl-2 text-right">
                      <Link to={puzzlesUrl('themed', t.key)} className="text-xs text-gold hover:underline">
                        Luyện
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="text-[11px] text-muted-foreground">
            Chủ đề có dưới {MIN_THEME_ATTEMPTS} câu được tô nhạt và chưa tính là điểm yếu.
          </p>
        </Section>

        <div className="space-y-4">
          <Section icon={Timer} title="Kỷ lục">
            <div className="grid grid-cols-3 gap-2 text-center">
              {(
                [
                  ['Đua giờ 3 phút', 'rush3', Timer],
                  ['Đua giờ 5 phút', 'rush5', Timer],
                  ['Sinh tồn', 'survival', HeartPulse],
                ] as const
              ).map(([label, variant, Icon]) => (
                <div key={variant} className="rounded-lg bg-panel-2 px-2 py-2.5">
                  <Icon className="mx-auto size-4 text-muted-foreground" />
                  <p className="mt-1 text-2xl font-bold tabular-nums">{bestRun(runs, variant)}</p>
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{runs.length} lượt Đua giờ / Sinh tồn đã chơi.</p>
          </Section>

          <Section
            icon={History}
            title="Ôn lại câu sai"
            action={
              <Link to={puzzlesUrl('review')} className="text-xs text-gold hover:underline">
                Ôn ngay
              </Link>
            }
          >
            <p className="text-sm">
              <b className="text-lg tabular-nums">{data.reviewDue}</b> câu đến hạn ôn hôm nay
            </p>
            <p className="text-xs text-muted-foreground">
              {data.reviewTotal} câu trong danh sách. Mỗi câu quay lại ngay sau khi sai, rồi sau 1 ngày và 3 ngày; giải đúng 3 lần liên
              tiếp là thuộc.
            </p>
          </Section>
        </div>
      </div>
    </div>
  )
}
