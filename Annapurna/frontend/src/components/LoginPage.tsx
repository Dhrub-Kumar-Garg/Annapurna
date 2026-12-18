import { type FormEvent, useState } from 'react'
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Monitor,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react'
import {
  type AuthSession,
  COORDINATOR_CREDENTIAL,
  FARMER_CREDENTIALS,
  type UserRole,
  authenticateUser,
} from '../auth/credentials'
import type { Lang } from '../types/api'

export interface LoginPageProps {
  lang: Lang
  onToggleLanguage: () => void
  onLoginSuccess: (session: AuthSession) => void
}

export function LoginPage({
  lang,
  onToggleLanguage,
  onLoginSuccess,
}: LoginPageProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('coordinator')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const handleRoleSwitch = (role: UserRole) => {
    setSelectedRole(role)
    setUsername('')
    setPassword('')
    setError(null)
  }

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev))
      }, 1800)
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const session = authenticateUser(selectedRole, username, password)
    if (!session) {
      setError(
        lang === 'hi'
          ? 'गलत यूज़रनेम या पासवर्ड। दाईं ओर दिए गए क्रेडेंशियल से कॉपी करें।'
          : 'Invalid username or password. Use the pre-set credentials on the right card.',
      )
      return
    }
    setError(null)
    onLoginSuccess(session)
  }

  return (
    <div className="min-h-screen bg-[#FAF7F0] px-4 py-6 text-[#242926] sm:px-6">
      {/* Top Middle Float Bar (Coordinator | Farmer) + Language Switcher */}
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <div className="hidden w-24 sm:block" />

        <div
          role="tablist"
          aria-label="Select Login Role"
          className="mx-auto inline-flex items-center gap-1 rounded-full border border-[#6E7B73]/30 bg-[#F2ECE1] p-1.5 shadow-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedRole === 'coordinator'}
            onClick={() => handleRoleSwitch('coordinator')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
              selectedRole === 'coordinator'
                ? 'bg-[#2A643B] text-[#FAF7F0] shadow-xs'
                : 'text-[#6E7B73] hover:text-[#242926]'
            }`}
          >
            <Monitor className="h-4 w-4 shrink-0" />
            <span>{lang === 'hi' ? 'समन्वयक (Coordinator)' : 'Coordinator'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selectedRole === 'farmer'}
            onClick={() => handleRoleSwitch('farmer')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
              selectedRole === 'farmer'
                ? 'bg-[#3B5B78] text-[#FAF7F0] shadow-xs'
                : 'text-[#6E7B73] hover:text-[#242926]'
            }`}
          >
            <Smartphone className="h-4 w-4 shrink-0" />
            <span>{lang === 'hi' ? 'किसान (Farmer)' : 'Farmer'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label="Toggle language"
          className="inline-flex items-center gap-1 rounded-xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-1 text-xs font-bold"
        >
          <span
            className={`rounded-lg px-2.5 py-1 transition ${
              lang === 'en' ? 'bg-[#3E8E55] text-[#FAF7F0]' : 'text-[#6E7B73]'
            }`}
          >
            EN
          </span>
          <span
            className={`rounded-lg px-2.5 py-1 transition ${
              lang === 'hi' ? 'bg-[#3E8E55] text-[#FAF7F0]' : 'text-[#6E7B73]'
            }`}
          >
            हिंदी
          </span>
        </button>
      </div>

      {/* Main Two-Column Auth Grid: Left = Login Card, Right = Copyable Pre-set Credentials */}
      <div className="mx-auto mt-8 grid max-w-5xl grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Login Card */}
        <section
          aria-label="Sign in card"
          className="rounded-3xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-6 shadow-md lg:col-span-5"
        >
          <div className="flex items-center gap-3.5">
            <img
              src="/logo.png"
              alt="Annapurna"
              className="h-14 w-auto shrink-0 object-contain"
            />
            <div>
              <h1 className="text-xl font-black tracking-tight text-[#242926]">
                Annapurna — अन्नपूर्णा
              </h1>
              <p className="text-xs font-semibold text-[#6E7B73]">
                {selectedRole === 'coordinator'
                  ? lang === 'hi'
                    ? 'गाँव समन्वयक पोर्टल'
                    : 'Village Coordinator Portal'
                  : lang === 'hi'
                    ? 'किसान मोबाइल पोर्टल'
                    : 'Farmer Mobile Portal'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#6E7B73]"
              >
                {lang === 'hi' ? 'यूज़रनेम' : 'Username'}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E7B73]" />
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={
                    selectedRole === 'coordinator' ? 'Rajesh123' : 'ramesh'
                  }
                  className="w-full rounded-xl border border-[#6E7B73]/35 bg-[#FAF7F0] py-3 pr-3.5 pl-10 text-sm font-semibold text-[#242926] placeholder-[#6E7B73]/60 focus:border-[#2A643B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[#6E7B73]"
              >
                {lang === 'hi' ? 'पासवर्ड' : 'Password'}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6E7B73]" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#6E7B73]/35 bg-[#FAF7F0] py-3 pr-11 pl-10 text-sm font-semibold text-[#242926] placeholder-[#6E7B73]/60 focus:border-[#2A643B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6E7B73] hover:text-[#242926]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#C8643B]/60 bg-[#F9EBE4] px-3.5 py-2.5 text-xs font-bold text-[#9F4420]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-extrabold text-[#FAF7F0] shadow-sm transition active:scale-[0.98] ${
                selectedRole === 'coordinator'
                  ? 'bg-[#2A643B] hover:bg-[#3E8E55]'
                  : 'bg-[#3B5B78] hover:bg-[#2E4860]'
              }`}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              <span>
                {selectedRole === 'coordinator'
                  ? lang === 'hi'
                    ? 'समन्वयक डैशबोर्ड खोलें'
                    : 'Sign In as Coordinator'
                  : lang === 'hi'
                    ? 'किसान ऐप खोलें'
                    : 'Sign In as Farmer'}
              </span>
            </button>
          </form>
        </section>

        {/* Right: Copyable Pre-Set Credentials Card */}
        <section
          aria-label="Pre-set demo credentials"
          className="rounded-3xl border border-[#6E7B73]/30 bg-[#F2ECE1] p-6 shadow-md lg:col-span-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#6E7B73]/25 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className={`h-5 w-5 shrink-0 ${
                  selectedRole === 'coordinator'
                    ? 'text-[#2A643B]'
                    : 'text-[#3B5B78]'
                }`}
              />
              <h2 className="text-sm font-extrabold text-[#242926] sm:text-base">
                {selectedRole === 'coordinator'
                  ? lang === 'hi'
                    ? 'समन्वयक लॉगिन विवरण (कॉपी करें)'
                    : 'Coordinator Credentials'
                  : lang === 'hi'
                    ? 'किसान लॉगिन विवरण (यूज़रनेम व पासवर्ड कॉपी करें)'
                    : 'Farmer Credentials (8 Village Plots)'}
              </h2>
            </div>

            <span className="rounded-full border border-[#6E7B73]/30 bg-[#FAF7F0] px-2.5 py-0.5 text-[11px] font-bold text-[#6E7B73]">
              {selectedRole === 'coordinator' ? '1 Account' : '8 Farmers'}
            </span>
          </div>

          {selectedRole === 'coordinator' ? (
            <div className="mt-4 space-y-3">
              <p className="text-xs leading-relaxed text-[#6E7B73]">
                {lang === 'hi'
                  ? 'केवल गाँव समन्वयक डैशबोर्ड (नक्शा, बोरवेल कतार, एजेंट लॉग और PMFBY) के लिए:'
                  : 'Grants access exclusively to the Coordinator Dashboard (village frost map, borewell queue, Strands agent trace & PMFBY packet).'}
              </p>

              <div className="space-y-2.5 rounded-2xl border border-[#6E7B73]/25 bg-[#FAF7F0] p-4">
                {/* Copyable Coordinator Username */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#6E7B73]">
                      Username
                    </div>
                    <div className="font-mono text-sm font-extrabold text-[#242926]">
                      {COORDINATOR_CREDENTIAL.username}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy('coord-user', COORDINATOR_CREDENTIAL.username)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3E8E55]/45 bg-[#E5F2E8] px-3 py-1.5 text-xs font-extrabold text-[#2A643B] transition hover:bg-[#3E8E55] hover:text-[#FAF7F0]"
                  >
                    {copiedKey === 'coord-user' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="border-t border-[#6E7B73]/20" />

                {/* Copyable Coordinator Password */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#6E7B73]">
                      Password
                    </div>
                    <div className="font-mono text-sm font-extrabold text-[#242926]">
                      {COORDINATOR_CREDENTIAL.password}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy('coord-pass', COORDINATOR_CREDENTIAL.password)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3E8E55]/45 bg-[#E5F2E8] px-3 py-1.5 text-xs font-extrabold text-[#2A643B] transition hover:bg-[#3E8E55] hover:text-[#FAF7F0]"
                  >
                    {copiedKey === 'coord-pass' ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              <p className="text-xs leading-relaxed text-[#6E7B73]">
                {lang === 'hi'
                  ? 'प्रत्येक किसान केवल अपने खेत की 360px फोन स्क्रीन देख सकता है। यूज़रनेम और पासवर्ड कॉपी करें:'
                  : 'Each farmer accesses only the Farmer Phone interface for their plot. Only username and password are copyable:'}
              </p>

              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {FARMER_CREDENTIALS.map((farmer) => {
                  const uKey = `u-${farmer.plotId}`
                  const pKey = `p-${farmer.plotId}`
                  return (
                    <div
                      key={farmer.plotId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#6E7B73]/25 bg-[#FAF7F0] px-3.5 py-2.5"
                    >
                      {/* Non-copyable Farmer Name & Crop */}
                      <div className="min-w-[140px] select-none">
                        <div className="text-xs font-extrabold text-[#242926]">
                          {lang === 'hi' ? farmer.nameHi : farmer.nameEn}
                        </div>
                        <div className="text-[11px] font-semibold text-[#6E7B73]">
                          {lang === 'hi' ? farmer.cropHi : farmer.cropEn} •{' '}
                          {farmer.plotId}
                        </div>
                      </div>

                      {/* Copyable Username & Password */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy(uKey, farmer.username)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#3B5B78]/35 bg-[#E8EFF5] px-2.5 py-1 text-xs font-bold text-[#242926] transition hover:border-[#3B5B78]"
                        >
                          <span className="text-[10px] font-semibold text-[#6E7B73]">
                            User:
                          </span>
                          <span className="font-mono font-extrabold text-[#3B5B78]">
                            {farmer.username}
                          </span>
                          {copiedKey === uKey ? (
                            <Check className="h-3 w-3 text-[#2A643B]" />
                          ) : (
                            <Copy className="h-3 w-3 text-[#3B5B78]" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopy(pKey, farmer.password)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#6E7B73]/30 bg-[#F2ECE1] px-2.5 py-1 text-xs font-bold text-[#242926] transition hover:border-[#3E8E55]"
                        >
                          <span className="text-[10px] font-semibold text-[#6E7B73]">
                            Pass:
                          </span>
                          <span className="font-mono font-extrabold text-[#242926]">
                            {farmer.password}
                          </span>
                          {copiedKey === pKey ? (
                            <Check className="h-3 w-3 text-[#2A643B]" />
                          ) : (
                            <Copy className="h-3 w-3 text-[#6E7B73]" />
                          )}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
