
import { createClient, FunctionsHttpError } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const backend = url && key ? createClient<WorkshopDatabase>(url, key) : null
export const turnstileKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || ''
export const backendUnavailable = 'Supabase ist für diese Umgebung noch nicht konfiguriert.'
export const requiredMissionCount = 7
export const optionalMissionCount = 5

export type AuthState = 'loading' | 'guest' | 'signed-in'
export type SessionStatus = 'lobby' | 'running' | 'paused' | 'expired' | 'ended'
export type MissionStatus = 'completed' | 'available' | 'locked' | 'disabled'
export type Workshop = { id: string; name: string; status: SessionStatus; phase: number; durationSeconds: number; remainingSeconds: number }
export type StudentSession = Workshop & { teamName: string }
export type AdminSession = Workshop & { joinCode: string }
export type Totals = { completed: number; score: number; hints: number; wrong: number }
export type Hint = { level: number; body: string; cost: number }
export type Mission = {
  id: number; slug: string; title: string; summary: string; difficulty: string; minutes: number; objective: string
  status: MissionStatus; points: number; openedAt: string | null; completedAt: string | null; explanation: string | null
  attempts: number; hints: Hint[]; bonus: number; hasBonus: boolean; optional_after?: number | null
}
export type StudentBoard = {
  session: Workshop
  team: { name: string; mode: 'solo' | 'pair'; members: string[]; invite: string | null; elapsed: number | null; completedAt: string | null }
  totals: Totals
  scoring: { base: number; hintless: number; bonus: number; hint_costs: number[] }
  missions: Mission[]
  optionalMissions?: Mission[]
  activity: { id: number; event: string; mission_id: number | null; created_at: string }[]
}
export type AdminTeam = {
  id: string; name: string; members: string[] | null; mode: 'solo' | 'pair'; elapsed: number | null
  completedAt: string | null; totals: Totals; lastActivity: string | null
  progress: { id: number; status: MissionStatus; hints: number }[]
}
export type AdminBoard = {
  session: AdminSession
  missions: { id: number; title: string; enabled: boolean }[]
  teams: AdminTeam[]
}
export type Attempt = {
  id: number; mission_id: number; correct: boolean; kind: 'answer' | 'bonus'
  evidence: Answer; created_at: string; display_name: string | null
}
export type Grade = { correct: boolean; fields: string[]; details?: string[] }
export type Answer = Record<string, string | string[]>
export type AdminActionInput = {
  action: 'start' | 'pause' | 'resume' | 'end' | 'phase' | 'time' | 'reset' |
    'enable' | 'disable' | 'unlock' | 'complete' | 'grant_hint' | 'reset_team'
  tid?: string
  mid?: number
  amount?: number
}
export type JoinInput = {
  code: string
  participant: string
  team_name: string
  participation: 'solo' | 'pair'
  invitation?: string
}
export type CreateWorkshopInput = { label: string; minutes: number }

type WorkshopTarget = { wid: string }
type MissionTarget = WorkshopTarget & { mid: number }
type WorkshopFunctions = {
  workshop_role: { Args: never; Returns: boolean }
  student_sessions: { Args: never; Returns: StudentSession[] }
  join_workshop: { Args: JoinInput; Returns: string }
  student_board: { Args: WorkshopTarget; Returns: StudentBoard }
  open_mission: { Args: MissionTarget; Returns: null }
  use_hint: { Args: MissionTarget; Returns: number }
  submit_answer: { Args: MissionTarget & { answer: Answer; bonus?: boolean }; Returns: Grade }
  create_workshop: { Args: CreateWorkshopInput; Returns: string }
  admin_sessions: { Args: never; Returns: AdminSession[] }
  admin_board: { Args: WorkshopTarget; Returns: AdminBoard }
  admin_attempts: { Args: WorkshopTarget & { tid: string; before_id?: number | null }; Returns: Attempt[] }
  admin_action: { Args: WorkshopTarget & AdminActionInput; Returns: null }
}
type WorkshopDatabase = {
  public: { Tables: Record<never, never>; Views: Record<never, never>; Functions: WorkshopFunctions }
}

export const phases = ['Theoretische Einführung', 'Installation und Funktionstest', 'Escape-Room-Einführung',
  'Missionen 1–3', 'Pause', 'Missionen 4–6', 'Final Mission', 'Auflösung und Lessons Learned']
export const statusLabels: Record<SessionStatus, string> = {
  lobby: 'Lobby', running: 'Aktiv', paused: 'Pausiert', expired: 'Zeit abgelaufen', ended: 'Beendet',
}
export const missionLabels: Record<MissionStatus, string> = {
  completed: 'Abgeschlossen', available: 'Verfügbar', locked: 'Gesperrt', disabled: 'Deaktiviert',
}

export function client() {
  if (!backend) throw new Error(backendUnavailable)
  return backend
}

export async function rpc<Name extends keyof WorkshopFunctions>(
  name: Name,
  ...[params]: WorkshopFunctions[Name]['Args'] extends never ? [] : [WorkshopFunctions[Name]['Args']]
): Promise<WorkshopFunctions[Name]['Returns']> {
  const { data, error } = await client().rpc(name, params)
  if (error) {
    if (error.code === '42501' || error.code === 'P0001') throw new Error(error.message)
    console.error('Workshop-Anfrage fehlgeschlagen', name, error.code)
    throw new Error('Der Workshop-Server konnte die Anfrage gerade nicht verarbeiten.')
  }
  // PostgREST cannot infer the shape of the JSON returned by the workshop migrations.
  return data as WorkshopFunctions[Name]['Returns']
}

export async function submitPipeline(wid: string, workflow: string): Promise<Grade> {
  const { data, error } = await client().functions.invoke<Grade>('grade-pipeline', { body: { wid, workflow } })
  if (error instanceof FunctionsHttpError) {
    const body: unknown = await error.context.json().catch(() => null)
    if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') {
      throw new Error(body.error)
    }
  }
  if (error || !data) throw new Error('Der Workflow konnte gerade nicht geprüft werden.')
  return data
}

export function displayError(error: unknown) {
  return error instanceof Error ? error.message : 'Die Anfrage ist fehlgeschlagen.'
}

export function isWorkshopId(id: string) {
  return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
}

export function clock(seconds: number) {
  const minutes = Math.floor(Math.max(0, seconds) / 60)
  return [minutes, Math.max(0, seconds) % 60].map((part) => String(part).padStart(2, '0')).join(':')
}

export function elapsed(from: string, to: string | number) {
  return Math.max(0, Math.floor(((typeof to === 'string' ? Date.parse(to) : to) - Date.parse(from)) / 1000))
}

export function dateTime(value: string | null) {
  if (!value) return '–'
  return new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(value))
}

