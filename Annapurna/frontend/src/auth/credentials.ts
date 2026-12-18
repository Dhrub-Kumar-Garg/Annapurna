export type UserRole = 'coordinator' | 'farmer'

export interface AuthSession {
  role: UserRole
  username: string
  displayNameEn: string
  displayNameHi: string
  plotId?: string
}

export interface CoordinatorCredential {
  username: string
  password: string
  displayNameEn: string
  displayNameHi: string
}

export interface FarmerCredential {
  plotId: string
  nameEn: string
  nameHi: string
  cropEn: string
  cropHi: string
  username: string
  password: string
}

export const COORDINATOR_CREDENTIAL: CoordinatorCredential = {
  username: 'Rajesh123',
  password: 'admin001',
  displayNameEn: 'Rajesh (Coordinator)',
  displayNameHi: 'राजेश (समन्वयक)',
}

export const FARMER_CREDENTIALS: FarmerCredential[] = [
  {
    plotId: 'plot-1',
    nameEn: 'Ramesh Chaudhary',
    nameHi: 'रमेश चौधरी',
    cropEn: 'Mustard',
    cropHi: 'सरसों',
    username: 'ramesh',
    password: 'kisan123',
  },
  {
    plotId: 'plot-2',
    nameEn: 'Savita Devi',
    nameHi: 'सविता देवी',
    cropEn: 'Potato',
    cropHi: 'आलू',
    username: 'savita',
    password: 'kisan123',
  },
  {
    plotId: 'plot-3',
    nameEn: 'Harish Jat',
    nameHi: 'हरीश जाट',
    cropEn: 'Potato',
    cropHi: 'आलू',
    username: 'harish',
    password: 'kisan123',
  },
  {
    plotId: 'plot-4',
    nameEn: 'Mukesh Sharma',
    nameHi: 'मुकेश शर्मा',
    cropEn: 'Mustard',
    cropHi: 'सरसों',
    username: 'mukesh',
    password: 'kisan123',
  },
  {
    plotId: 'plot-5',
    nameEn: 'Sunita Verma',
    nameHi: 'सुनीता वर्मा',
    cropEn: 'Tomato',
    cropHi: 'टमाटर',
    username: 'sunita',
    password: 'kisan123',
  },
  {
    plotId: 'plot-6',
    nameEn: 'Brijesh Meena',
    nameHi: 'बृजेश मीणा',
    cropEn: 'Gram',
    cropHi: 'चना',
    username: 'brijesh',
    password: 'kisan123',
  },
  {
    plotId: 'plot-7',
    nameEn: 'Devendra Singh',
    nameHi: 'देवेंद्र सिंह',
    cropEn: 'Wheat',
    cropHi: 'गेहूँ',
    username: 'devendra',
    password: 'kisan123',
  },
  {
    plotId: 'plot-8',
    nameEn: 'Kamla Devi',
    nameHi: 'कमला देवी',
    cropEn: 'Wheat',
    cropHi: 'गेहूँ',
    username: 'kamla',
    password: 'kisan123',
  },
]

export const AUTH_SESSION_STORAGE_KEY = 'annapurna_auth_session'

export function authenticateUser(
  role: UserRole,
  rawUsername: string,
  password: string,
): AuthSession | null {
  const username = rawUsername.trim()
  if (!username || !password) return null

  if (role === 'coordinator') {
    if (
      username === COORDINATOR_CREDENTIAL.username &&
      password === COORDINATOR_CREDENTIAL.password
    ) {
      return {
        role: 'coordinator',
        username: COORDINATOR_CREDENTIAL.username,
        displayNameEn: COORDINATOR_CREDENTIAL.displayNameEn,
        displayNameHi: COORDINATOR_CREDENTIAL.displayNameHi,
      }
    }
    return null
  }

  const matchedFarmer = FARMER_CREDENTIALS.find(
    (farmer) =>
      farmer.username.toLowerCase() === username.toLowerCase() &&
      farmer.password === password,
  )
  if (!matchedFarmer) return null

  return {
    role: 'farmer',
    username: matchedFarmer.username,
    displayNameEn: matchedFarmer.nameEn,
    displayNameHi: matchedFarmer.nameHi,
    plotId: matchedFarmer.plotId,
  }
}

export function loadStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthSession
    if (parsed.role !== 'coordinator' && parsed.role !== 'farmer') return null
    if (!parsed.username) return null
    return parsed
  } catch {
    return null
  }
}

export function saveStoredSession(session: AuthSession | null): void {
  if (typeof window === 'undefined') return
  try {
    if (!session) {
      window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
    } else {
      window.sessionStorage.setItem(
        AUTH_SESSION_STORAGE_KEY,
        JSON.stringify(session),
      )
    }
  } catch {
    // Ignore storage quota errors
  }
}
