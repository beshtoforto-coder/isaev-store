import { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { DropletIcon, PencilEdit01Icon } from '@hugeicons/core-free-icons'

import { GlassTabs } from '@/components/liquid-glass'
import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from '@/components/liquid-glass/glass-accordion'
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from '@/components/liquid-glass/glass-dialog'
import { FLAVORS, type ReviewItem } from '@/data/catalog'

interface AboutScreenProps {
  theme: 'dark' | 'light'
  flavorIndex: number
  onSelectFlavor: (index: number) => void
  reviews: ReviewItem[]
  onAddReview: (review: Omit<ReviewItem, 'id' | 'date' | 'demo'>) => void
}

export function AboutScreen({
  theme,
  flavorIndex,
  onSelectFlavor,
  reviews,
  onAddReview,
}: AboutScreenProps) {
  const isDark = theme === 'dark'
  const [rating, setRating] = useState(5)
  const flavor = FLAVORS[flavorIndex]

  const handleFlavorChange = (id: string) => {
    const next = FLAVORS.findIndex((f) => f.id === id)
    if (next >= 0) onSelectFlavor(next)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Шапка */}
      <header className="flex h-14 shrink-0 items-center justify-between px-4 pt-2">
        <div className="flex items-center gap-2">
          <HugeiconsIcon icon={DropletIcon} className="size-5 opacity-90" />
          <h1 className="text-[20px] font-semibold tracking-tight">О вкусе</h1>
        </div>
        <span className="text-xs font-medium opacity-75">{flavor.volume} мл</span>
      </header>

      {/* Выбор вкуса */}
      <div className="flex shrink-0 justify-center overflow-x-auto px-4 pb-3 no-scrollbar">
        <GlassTabs
          aria-label="Выбор вкуса для описания"
          size="sm"
          value={flavor.id}
          onValueChange={handleFlavorChange}
          highlightClassName={isDark ? 'bg-neutral-800' : 'bg-white'}
          className={isDark ? 'bg-black/35' : 'bg-black/[0.08]'}
          options={FLAVORS.map((f) => ({
            value: f.id,
            label: f.name,
          }))}
        />
      </div>

      {/* Скроллящийся контент: превью + GlassAccordion + отзывы */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-4 no-scrollbar">
        {/* Компактная плашка выбранного вкуса */}
        <div
          className={`flex items-center gap-3.5 rounded-[24px] border p-3 ${
            isDark ? 'border-white/15 bg-black/25' : 'border-black/10 bg-white/65'
          }`}
        >
          <img
            src={flavor.photo}
            alt={flavor.name}
            className="size-16 shrink-0 rounded-2xl object-cover"
          />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight">{flavor.name}</h2>
            <p className="mt-1 text-xs leading-relaxed opacity-80">{flavor.tagline}</p>
          </div>
        </div>

        {/* GlassAccordion (variant="tiles"): без пользовательских rounded/h/my на item по правилам скилла */}
        <GlassAccordion variant="tiles" defaultValue={['ingredients']} tint={isDark ? 0.45 : 0.72}>
          <GlassAccordionItem value="ingredients">
            <GlassAccordionTrigger>Состав напитка</GlassAccordionTrigger>
            <GlassAccordionContent>
              <p className="text-sm leading-relaxed">{flavor.ingredients}</p>
            </GlassAccordionContent>
          </GlassAccordionItem>

          <GlassAccordionItem value="nutrition">
            <GlassAccordionTrigger>Пищевая ценность на 100 мл</GlassAccordionTrigger>
            <GlassAccordionContent>
              <p className="text-sm leading-relaxed">{flavor.nutrition}</p>
            </GlassAccordionContent>
          </GlassAccordionItem>

          <GlassAccordionItem value="clean">
            <GlassAccordionTrigger>11 витаминов и без сахара</GlassAccordionTrigger>
            <GlassAccordionContent>
              <p className="text-sm leading-relaxed">
                Основа напитка — яблочный сок прямого отжима и фруктовое пюре. Без добавленного
                сахара, подсластителей, искусственных ароматизаторов и усилителей вкуса.
              </p>
            </GlassAccordionContent>
          </GlassAccordionItem>
        </GlassAccordion>

        {/* Секция отзывов + GlassDialog «Оставить отзыв» */}
        <section className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Отзывы</h2>
              <p className="text-xs opacity-65">Демо-отзывы сохраняются локально</p>
            </div>

            <GlassDialog modal="trap-focus">
              <GlassDialogTrigger
                size="sm"
                icon={<HugeiconsIcon icon={PencilEdit01Icon} />}
                iconPosition="start"
              >
                Написать
              </GlassDialogTrigger>
              <GlassDialogContent inline>
                <GlassDialogTitle>Оставить отзыв</GlassDialogTitle>
                <GlassDialogDescription>
                  Вкус: {flavor.name}. Отзыв сохранится только в этом макете.
                </GlassDialogDescription>

                <form
                  method="dialog"
                  className="flex flex-col gap-3"
                  onSubmit={(event) => {
                    const fd = new FormData(event.currentTarget)
                    const name = String(fd.get('name') ?? '').trim()
                    const text = String(fd.get('text') ?? '').trim()
                    if (!name || !text) return
                    onAddReview({ name, flavorIndex, rating, text })
                    setRating(5)
                  }}
                >
                  <input
                    name="name"
                    required
                    minLength={2}
                    maxLength={40}
                    placeholder="Ваше имя"
                    aria-label="Ваше имя"
                    autoComplete="off"
                    className="h-11 rounded-full bg-current/10 px-4 text-sm outline-none placeholder:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF]"
                  />

                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs opacity-75">Оценка</span>
                    <div className="flex gap-1" role="radiogroup" aria-label="Оценка от 1 до 5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`${star} из 5`}
                          className={`flex size-8 cursor-pointer items-center justify-center rounded-full text-sm transition ${
                            star <= rating ? 'bg-amber-400/25 text-amber-300' : 'bg-current/10 opacity-45'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    name="text"
                    required
                    minLength={5}
                    maxLength={320}
                    rows={3}
                    placeholder="Как вам вкус?"
                    aria-label="Текст отзыва"
                    className="rounded-2xl bg-current/10 p-3.5 text-sm outline-none placeholder:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3291FF]"
                  />

                  <GlassDialogFooter>
                    <GlassDialogClose>Отмена</GlassDialogClose>
                    <GlassDialogClose type="submit" variant="solid">
                      Сохранить
                    </GlassDialogClose>
                  </GlassDialogFooter>
                </form>
              </GlassDialogContent>
            </GlassDialog>
          </div>

          <div className="space-y-2">
            {reviews.map((r) => (
              <article
                key={r.id}
                className={`rounded-2xl border p-3.5 ${
                  isDark ? 'border-white/12 bg-black/20' : 'border-black/8 bg-white/65'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{r.name}</span>
                  <span
                    className={`text-xs ${isDark ? 'text-amber-300' : 'text-amber-600'}`}
                    aria-label={`Оценка ${r.rating} из 5`}
                  >
                    {'★'.repeat(r.rating)}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed opacity-85">{r.text}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] opacity-55">
                  <span>{FLAVORS[r.flavorIndex].name}</span>
                  <span>{r.demo ? 'Пример' : r.date}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
