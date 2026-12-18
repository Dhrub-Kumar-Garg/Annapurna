import { type FormEvent, useState } from 'react'
import { Megaphone, Phone, Send, User } from 'lucide-react'
import type { AuthSession, UserRole } from '../auth/credentials'
import { STRINGS } from '../i18n/strings'
import type { Lang } from '../types/api'

export interface CommunityPost {
  id: string
  authorNameEn: string
  authorNameHi: string
  role: UserRole
  mobile: string
  message: string
  createdAtIso: string
}

export interface CommunityTabProps {
  session: AuthSession
  lang: Lang
}

const COMMUNITY_POSTS_KEY = 'annapurna_community_posts'

const SEED_POSTS: CommunityPost[] = [
  {
    id: 'seed-1',
    authorNameEn: 'Rajesh (Coordinator)',
    authorNameHi: 'राजेश (समन्वयक)',
    role: 'coordinator',
    mobile: '9829044110',
    message:
      '3-phase feeder electricity for Kumher Cluster will stay steady from 2:00 PM to 6:00 PM today. Low-lying basin plots please finish light irrigation before 5:35 PM sunset.',
    createdAtIso: '2026-12-17T13:30:00+05:30',
  },
  {
    id: 'seed-2',
    authorNameEn: 'Ramesh Chaudhary',
    authorNameHi: 'रमेश चौधरी',
    role: 'farmer',
    mobile: '9414277812',
    message:
      'Noticeable chill in the central mustard basin near East bund. Keeping water channels clear for the 5:15 PM Pump-1 turn.',
    createdAtIso: '2026-12-17T14:45:00+05:30',
  },
  {
    id: 'seed-3',
    authorNameEn: 'Savita Devi',
    authorNameHi: 'सविता देवी',
    role: 'farmer',
    mobile: '9784512390',
    message:
      'Sharing extra 0.1% sulphur spray guidance leaflets at the main borewell shed for anyone needing them before dusk.',
    createdAtIso: '2026-12-17T15:15:00+05:30',
  },
]

function loadPosts(): CommunityPost[] {
  if (typeof window === 'undefined') return SEED_POSTS
  try {
    const raw = window.localStorage.getItem(COMMUNITY_POSTS_KEY)
    if (!raw) return SEED_POSTS
    const parsed = JSON.parse(raw) as CommunityPost[]
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_POSTS
  } catch {
    return SEED_POSTS
  }
}

function savePosts(posts: CommunityPost[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(COMMUNITY_POSTS_KEY, JSON.stringify(posts))
  } catch {
    // Ignore storage quota errors
  }
}

export function CommunityTab({ session, lang }: CommunityTabProps) {
  const t = STRINGS[lang]
  const [posts, setPosts] = useState<CommunityPost[]>(loadPosts)
  const [mobile, setMobile] = useState<string>('')
  const [message, setMessage] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  const cleanDigits = mobile.replace(/\D/g, '').slice(0, 10)
  const isMobileValid = cleanDigits.length === 0 || cleanDigits.length === 10

  const liveMobileError =
    cleanDigits.length > 0 && cleanDigits.length < 10
      ? lang === 'hi'
        ? `पूरे 10 अंक दर्ज करें (${cleanDigits.length}/10)।`
        : `Enter all 10 digits (${cleanDigits.length}/10).`
      : null

  const handleMobileChange = (rawValue: string) => {
    const digitsOnly = rawValue.replace(/\D/g, '').slice(0, 10)
    setMobile(digitsOnly)
    if (error) setError(null)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cleanMessage = message.trim()

    if (!isMobileValid) {
      setError(t.community.mobileRequired)
      return
    }
    if (!cleanMessage) {
      setError(t.community.messageRequired)
      return
    }

    const nextPost: CommunityPost = {
      id: `post-${Date.now()}`,
      authorNameEn: session.displayNameEn,
      authorNameHi: session.displayNameHi,
      role: session.role,
      mobile: cleanDigits,
      message: cleanMessage,
      createdAtIso: new Date().toISOString(),
    }

    const updated = [nextPost, ...posts]
    setPosts(updated)
    savePosts(updated)

    setMessage('')
    setError(null)
  }

  return (
    <div className="w-full min-w-0 space-y-3 @sm:space-y-4">
      {/* Header + Broadcast Composer Card */}
      <section
        aria-label={t.community.title}
        className="w-full min-w-0 rounded-2xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-3.5 shadow-sm @sm:p-5"
      >
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-base font-extrabold text-[#242926] @sm:text-lg">
            <Megaphone className="h-5 w-5 shrink-0 text-[#2A643B]" />
            <span>{t.community.title}</span>
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-[#6E7B73]">
            {t.community.subtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {/* Active Author Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#6E7B73]/25 bg-[#FAF7F0] px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#6E7B73]">
              <User className="h-3.5 w-3.5 text-[#2A643B]" />
              <span>{t.community.postingAsLabel}:</span>
              <span className="font-extrabold text-[#242926]">
                {lang === 'hi' ? session.displayNameHi : session.displayNameEn}
              </span>
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                session.role === 'coordinator'
                  ? 'bg-[#E5F2E8] text-[#2A643B]'
                  : 'bg-[#E8EFF5] text-[#3B5B78]'
              }`}
            >
              {session.role === 'coordinator'
                ? t.community.roleCoordinator
                : t.community.roleFarmer}
            </span>
          </div>

          {/* Inline Mobile Number Row (same-line style like Posting as) + Real-time validation */}
          <div>
            <div
              className={`flex items-center justify-between gap-2 rounded-xl border bg-[#FAF7F0] px-3 py-2 transition ${
                liveMobileError
                  ? 'border-[#C8643B]'
                  : isMobileValid
                    ? 'border-[#3E8E55]'
                    : 'border-[#6E7B73]/30'
              }`}
            >
              <label
                htmlFor="community-mobile-input"
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-[#6E7B73]"
              >
                <Phone className="h-3.5 w-3.5 text-[#3B5B78]" />
                <span>{t.community.mobileLabel}:</span>
              </label>
              <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5">
                <span className="text-xs font-bold text-[#6E7B73]">+91</span>
                <input
                  id="community-mobile-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={cleanDigits}
                  onChange={(e) => handleMobileChange(e.target.value)}
                  placeholder="9829011223"
                  className="w-28 bg-transparent text-right font-mono text-xs font-extrabold text-[#242926] placeholder-[#6E7B73]/55 focus:outline-none @sm:w-32 @sm:text-sm"
                />
              </div>
            </div>
            {liveMobileError && (
              <p
                role="status"
                className="mt-1 px-1 text-[11px] font-bold text-[#9F4420]"
              >
                {liveMobileError}
              </p>
            )}
          </div>

          {/* Broadcast Message Input */}
          <div>
            <label
              htmlFor="community-message-input"
              className="mb-1 block text-xs font-extrabold text-[#242926]"
            >
              {t.community.messageLabel}
            </label>
            <textarea
              id="community-message-input"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t.community.messagePlaceholder}
              className="w-full resize-none rounded-xl border border-[#6E7B73]/35 bg-[#FAF7F0] px-3 py-2.5 text-sm font-medium text-[#242926] placeholder-[#6E7B73]/70 focus:border-[#2A643B] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#C8643B]/60 bg-[#F9EBE4] px-3 py-2 text-xs font-bold text-[#9F4420]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2A643B] px-4 py-3 text-sm font-extrabold text-[#FAF7F0] shadow-xs transition hover:bg-[#3E8E55] active:scale-[0.98] @sm:text-base"
          >
            <Send className="h-4 w-4 shrink-0" />
            <span>{t.community.postBtn}</span>
          </button>
        </form>
      </section>

      {/* Pure Broadcast Feed (Name + Mobile Number at top of each post; NO replies or votes) */}
      <section aria-label={t.community.feedTitle} className="space-y-2.5">
        <h2 className="px-1 text-xs font-extrabold uppercase tracking-wide text-[#6E7B73]">
          {t.community.feedTitle} ({posts.length})
        </h2>

        <div className="space-y-2.5">
          {posts.map((post) => {
            const authorName =
              lang === 'hi' ? post.authorNameHi : post.authorNameEn
            const formattedTime = new Date(post.createdAtIso).toLocaleString(
              lang === 'hi' ? 'hi-IN' : 'en-IN',
              {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              },
            )

            return (
              <article
                key={post.id}
                className="rounded-2xl border border-[#6E7B73]/30 bg-[#FAF7F0] p-3.5 shadow-xs @sm:p-4"
              >
                {/* Post Top Header: Name & Mobile Number */}
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#6E7B73]/20 pb-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-[#242926]">
                      {authorName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        post.role === 'coordinator'
                          ? 'bg-[#E5F2E8] text-[#2A643B]'
                          : 'bg-[#E8EFF5] text-[#3B5B78]'
                      }`}
                    >
                      {post.role === 'coordinator'
                        ? t.community.roleCoordinator
                        : t.community.roleFarmer}
                    </span>
                  </div>

                  {post.mobile && (
                    <a
                      href={`tel:${post.mobile}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3B5B78]/35 bg-[#E8EFF5] px-2 py-0.5 font-mono text-xs font-extrabold text-[#3B5B78] hover:bg-[#3B5B78] hover:text-[#FAF7F0]"
                    >
                      <Phone className="h-3 w-3 shrink-0" />
                      <span>{post.mobile}</span>
                    </a>
                  )}
                </header>

                {/* Post Body */}
                <p className="mt-2.5 whitespace-pre-line text-xs font-medium leading-relaxed text-[#242926] @sm:text-sm">
                  {post.message}
                </p>

                {/* Timestamp */}
                <div className="mt-2 text-[10px] font-semibold text-[#6E7B73]">
                  {formattedTime}
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
