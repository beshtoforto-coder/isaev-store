import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight02Icon } from '@hugeicons/core-free-icons'
import { Field, FieldLabel } from '@ui-sdk/react/field'

import { GlassButton, GlassCard, GlassTabs } from '@/components/liquid-glass'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { sweepFrom, sweepPage } from '@/components/liquid-glass/glass-sweep'
import { ThemeToggle } from '@/components/ThemeToggle'

interface LoginScreenProps {
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  onSuccess: () => void
}

type AuthMode = 'signin' | 'join'
type AuthPhase = 'idle' | 'verifying' | 'granted'

export function LoginScreen({ theme, onToggleTheme, onSuccess }: LoginScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin')
  const [phase, setPhase] = useState<AuthPhase>('idle')
  const [fullName, setFullName] = useState('Beshto')
  const [email, setEmail] = useState('beshto@isaev.store')
  const [password, setPassword] = useState('isaev2026')
  const [activeDot, setActiveDot] = useState<0 | 1 | 2>(0)

  const submitBtnRef = useRef<HTMLDivElement>(null)
  const isDark = theme === 'dark'
  const accent = isDark ? '#ff6b4a' : '#e85d3f'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (phase !== 'idle') return
    if (!email.trim() || !password.trim()) return

    setPhase('verifying')
    setActiveDot(1)

    await new Promise((r) => setTimeout(r, 520))
    setPhase('granted')
    setActiveDot(2)

    await new Promise((r) => setTimeout(r, 620))

    const openApp = () => {
      flushSync(() => {
        onSuccess()
      })
    }

    const anchor = submitBtnRef.current
    if (anchor) {
      const played = sweepPage({
        ...sweepFrom(anchor, 'center'),
        colors: isDark
          ? ['#141518', '#ff6b4a', '#ff9478', '#ffe4dc']
          : ['#c8492d', '#e85d3f', '#f4a28c', '#f8f6f0'],
        work: Promise.resolve(),
        change: openApp,
      })
      if (!played) openApp()
    } else {
      openApp()
    }
  }

  const title =
    phase === 'granted'
      ? 'Вы вошли'
      : mode === 'signin'
        ? 'С возвращением'
        : 'Создать аккаунт'

  const subtitle =
    phase === 'granted'
      ? 'Добро пожаловать в пространство isaev'
      : mode === 'signin'
        ? 'Войдите в пространство isaev'
        : 'Это займёт десять секунд'

  return (
    <div className="flex h-full min-h-0 flex-col px-5 pt-5 pb-8 text-neutral-900 dark:text-white">
      {/* Верхняя панель: логотип isaev® по центру + переключатель темы ☾/☀ справа */}
      <div className="relative flex h-11 items-center justify-center">
        <span className="brand-wordmark inline-flex items-start text-[32px] leading-none text-neutral-900 dark:text-white">
          isaev
          <sup className="mt-1 ml-0.5 font-sans text-[9px] opacity-75">®</sup>
        </span>

        <div className="absolute right-0">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>

      {/* Центральная стеклянная карточка в духе видео-референса */}
      <GlassCard
        tint={isDark ? 0.48 : 0.72}
        blur={8}
        className="my-auto rounded-[36px] px-5 py-6 text-neutral-900 dark:text-white"
      >
        {/* Переключатель Вход / Регистрация */}
        <div className="flex justify-center">
          <GlassTabs
            aria-label="Режим входа"
            size="sm"
            value={mode}
            onValueChange={(v) => {
              if (phase !== 'idle') return
              setMode(v as AuthMode)
              setActiveDot(0)
            }}
            highlightClassName={isDark ? 'bg-neutral-800' : 'bg-white'}
            className={isDark ? 'bg-black/35' : 'bg-black/[0.07]'}
            options={[
              { value: 'signin', label: 'Вход' },
              { value: 'join', label: 'Регистрация' },
            ]}
          />
        </div>

        {/* Центральный круглый биометрический медальон с дугой прогресса / галочкой */}
        <div className="mt-6 flex justify-center">
          <div
            className={`relative flex size-[116px] items-center justify-center rounded-full border ${
              isDark
                ? 'border-white/15 bg-black/25 shadow-[inset_0_4px_14px_rgba(0,0,0,0.45),0_10px_28px_rgba(0,0,0,0.28)]'
                : 'border-black/[0.06] bg-black/[0.04] shadow-[inset_6px_6px_14px_rgba(29,27,25,0.11),inset_-6px_-6px_14px_rgba(255,255,255,0.92)]'
            }`}
          >
            {/* Вращающаяся дуга прогресса / завершённое кольцо */}
            <svg
              viewBox="0 0 120 120"
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 size-full -rotate-90 ${
                phase === 'verifying' ? 'animate-spin' : ''
              }`}
              style={phase === 'verifying' ? { animationDuration: '0.85s' } : undefined}
            >
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.12)' : 'rgba(29,27,25,0.10)'}
                strokeWidth="2.5"
              />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke={accent}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={339.3}
                strokeDashoffset={
                  phase === 'granted' ? 0 : phase === 'verifying' ? 235 : 272
                }
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>

            {/* Внутренний выпуклый диск */}
            <div
              className={`flex size-[84px] items-center justify-center rounded-full border ${
                isDark
                  ? 'border-white/20 bg-white/10 shadow-[0_8px_20px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.4)]'
                  : 'border-white/90 bg-gradient-to-br from-white to-[#efece4] shadow-[6px_6px_16px_rgba(29,27,25,0.12),-5px_-5px_14px_rgba(255,255,255,0.95)]'
              }`}
            >
              {phase === 'granted' ? (
                <svg
                  className="size-9"
                  style={{ color: accent }}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg
                  className="size-9 text-neutral-900/90 dark:text-white/90"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
                  <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
                  <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
                  <path d="M2 12a10 10 0 0 1 18-6" />
                  <path d="M2 16h.01" />
                  <path d="M21.8 16c.2-2 .131-5.354 0-6" />
                  <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
                  <path d="M8.65 22c.21-.66.45-1.32.57-2" />
                  <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
                </svg>
              )}
            </div>
          </div>
        </div>

        {/* Заголовок и подзаголовок */}
        <div className="mt-5 text-center">
          <h1 className="text-[24px] leading-tight font-semibold tracking-tight text-neutral-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-1 text-xs text-neutral-600 dark:text-white/70">{subtitle}</p>
        </div>

        {/* Форма с предзаполненными логином и паролем */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          {mode === 'join' && (
            <Field name="name" className="flex flex-col gap-1">
              <FieldLabel className="sr-only">Имя</FieldLabel>
              <GlassInput
                size="md"
                value={fullName}
                onValueChange={(v) => setFullName(v)}
                onFocus={() => setActiveDot(0)}
                placeholder="Ваше имя"
                clearLabel="Очистить имя"
                disabled={phase !== 'idle'}
                start={
                  <svg className="size-4 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M5 20a7 7 0 0 1 14 0" />
                  </svg>
                }
                className="w-full"
              />
            </Field>
          )}

          <Field name="email" className="flex flex-col gap-1">
            <FieldLabel className="sr-only">Email</FieldLabel>
            <GlassInput
              size="md"
              type="email"
              required
              value={email}
              onValueChange={(v) => setEmail(v)}
              onFocus={() => setActiveDot(0)}
              placeholder="Email"
              clearLabel="Очистить email"
              disabled={phase !== 'idle'}
              start={
                <svg className="size-4 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="5" width="18" height="14" rx="3" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
              }
              className="w-full"
            />
          </Field>

          <Field name="password" className="flex flex-col gap-1">
            <FieldLabel className="sr-only">Пароль</FieldLabel>
            <GlassInput
              size="md"
              type="password"
              required
              value={password}
              onValueChange={(v) => setPassword(v)}
              onFocus={() => setActiveDot(1)}
              placeholder="Пароль"
              clearLabel="Очистить пароль"
              disabled={phase !== 'idle'}
              start={
                <svg className="size-4 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="5" y="11" width="14" height="9" rx="2.5" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              }
              className="w-full"
            />
          </Field>

          {/* 3 точки-индикатора как в референсе */}
          <div className="flex items-center justify-center gap-1.5 pt-1" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeDot === dot
                    ? 'w-5'
                    : isDark
                      ? 'w-1.5 bg-white/30'
                      : 'w-1.5 bg-neutral-900/20'
                }`}
                style={activeDot === dot ? { background: accent } : undefined}
              />
            ))}
          </div>

          {/* Круглая кнопка входа со стрелкой → как в референсе */}
          <div ref={submitBtnRef} className="flex justify-center pt-1.5">
            <GlassButton
              type="submit"
              size="xl"
              material="tinted"
              disabled={phase !== 'idle'}
              aria-label={mode === 'signin' ? 'Войти' : 'Создать аккаунт'}
              className={`w-16 !px-0 ${
                isDark ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'
              }`}
            >
              {phase === 'verifying' ? (
                <span
                  className={`size-5 animate-spin rounded-full border-2 ${
                    isDark
                      ? 'border-neutral-950/25 border-t-neutral-950'
                      : 'border-white/25 border-t-white'
                  }`}
                />
              ) : phase === 'granted' ? (
                <svg
                  className="size-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <HugeiconsIcon icon={ArrowRight02Icon} />
              )}
            </GlassButton>
          </div>
        </form>
      </GlassCard>
    </div>
  )
}
