import { brazilHolidaysBetween, type HolidayCategory } from 'api/holidays'
import { expandSeries, isOccurrence, type RecurrenceRule } from 'api/calendar-recurrence'
import { foldForSearch, searchTerms } from 'api/calendar-shared'
import { ALL_PERMISSIONS } from 'api/spaces-shared'
import {
  movedStart,
  occurrenceKey,
  planScope,
  remainingRule,
  seriesDto,
  seriesInputOf,
  truncatedRule,
  type SeriesScope,
} from './api/calendar/series'

// O servidor do Müller Calendar, em memória: as mesmas rotas e formatos, com a
// semana de uma empresa de software fictícia. Recarregar a página recomeça.

type Person = { id: string; name: string; email: string }
type Row = {
  id: string
  calendarId: string
  title: string
  description: string | null
  links: string[]
  allDay: boolean
  startsAt: Date
  endsAt: Date
  timeZone: string | null
  recurrence: RecurrenceRule | null
  exdates: number[]
  /** ocorrência alterada: de qual série e de qual data original */
  master: { id: string; occurrence: Date } | null
  author: Person
  deleted: boolean
}
type Entry = {
  id: string
  eventId: string
  action: 'created' | 'updated' | 'deleted' | 'restored'
  at: string
  actor: { id: string; name: string; image: null }
  scope: SeriesScope | null
  occurrence: { start: string; allDay: boolean } | null
  changes: object[]
}
type Body = {
  calendarId: string
  title: string
  description?: string
  links?: string[]
  allDay: boolean
  start: string
  end: string
  timeZone?: string
  recurrence?: RecurrenceRule | null
  scope?: SeriesScope
  occurrence?: string
}

const DAY = 86_400_000
const SPACE = 'vetor'
const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone
const person = (id: string, name: string): Person => ({ id, name, email: `${id}@vetor.example` })
const ME = person('guilherme', 'Guilherme Müller')
const MARINA = person('marina', 'Marina Lopes')
const RAFAEL = person('rafael', 'Rafael Dias')
const CARLA = person('carla', 'Carla Nunes')

let sequence = 0
const nextId = (prefix: string) => `${prefix}-${(sequence += 1)}`

const calendars = [
  { id: 'geral', name: 'Geral', color: 'blue' },
  { id: 'projetos', name: 'Projetos', color: 'rose' },
  { id: 'entregas', name: 'Entregas', color: 'amber' },
  { id: 'clientes', name: 'Clientes', color: 'teal' },
  { id: 'equipe', name: 'Equipe', color: 'lilac' },
  { id: 'feriados', name: 'Feriados no Brasil', color: 'green', kind: 'holidays' },
  { id: 'pessoal', name: 'Pessoal', color: 'stone', visibility: 'private' },
].map((calendar) => ({
  visibility: 'space',
  kind: 'standard',
  ...calendar,
  isMine: calendar.id === 'pessoal' || calendar.id === 'geral',
  hidden: false,
  canEdit: calendar.id !== 'feriados',
  canDelete: calendar.id !== 'feriados',
  access: calendar.id === 'feriados' ? 'read' : 'write',
}))

let holidays: { enabled: boolean; categories: HolidayCategory[] } = {
  enabled: true,
  categories: ['national'] as HolidayCategory[],
}
let palette = 'soft'
const rows: Row[] = []
const history: Entry[] = []

// ---------------------------------------------------------------------------
// A semana de exemplo, sempre a semana atual
// ---------------------------------------------------------------------------

function thisMonday() {
  const today = new Date()
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + 1)
}
let monday = thisMonday()
const at = (day: number, hour: number) =>
  new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + day,
    Math.floor(hour),
    Math.round((hour % 1) * 60),
  )
const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

function seed(
  calendarId: string,
  title: string,
  day: number,
  start: number,
  hours: number,
  author: Person,
  more: { description?: string; links?: string[]; weekly?: number } = {},
) {
  // séries começam algumas semanas antes, para o mês e as semanas vizinhas
  const first = more.weekly ? day - 28 : day
  const row: Row = {
    id: nextId('event'),
    calendarId,
    title,
    description: more.description ?? null,
    links: more.links ?? [],
    allDay: false,
    startsAt: at(first, start),
    endsAt: at(first, start + hours),
    timeZone: more.weekly ? ZONE : null,
    recurrence: more.weekly
      ? {
          freq: 'weekly',
          interval: more.weekly,
          byWeekday: [at(first, start).getDay() as 0],
          ends: { kind: 'never' },
        }
      : null,
    exdates: [],
    master: null,
    author,
    deleted: false,
  }
  rows.push(row)
  log(row.id, 'created', author, [], null, null, at(day - 4, 15.4))
  return row
}

function seedDay(calendarId: string, title: string, day: number, author: Person) {
  const start = new Date(`${dayKey(at(day, 0))}T00:00:00Z`)
  rows.push({
    id: nextId('event'),
    calendarId,
    title,
    description: null,
    links: [],
    allDay: true,
    startsAt: start,
    endsAt: new Date(start.getTime() + DAY),
    timeZone: null,
    recurrence: null,
    exdates: [],
    master: null,
    author,
    deleted: false,
  })
}

const MEET = 'https://meet.google.com/abc-defg-hij'

/** Volta tudo ao começo, com os mesmos identificadores. */
export function reset() {
  monday = thisMonday() // a aba pode ter ficado aberta de uma semana para a outra
  rows.length = 0
  history.length = 0
  sequence = 0
  seed('equipe', 'Planejamento semanal', 0, 9, 1, ME, { weekly: 1, links: [MEET] })
  seed('projetos', 'Revisão de design', 0, 14, 1.5, MARINA, {
    description: 'Telas de cadastro e cobrança do app Aurora.',
    links: [MEET],
  })
  seed('clientes', 'Reunião com Grupo Vértice', 1, 10, 1, RAFAEL, { links: [MEET] })
  seed('geral', 'Almoço com a equipe', 1, 12, 1, CARLA, { weekly: 1 })
  const tests = seed('projetos', 'Testes com usuários', 1, 15, 2, MARINA)
  seed('clientes', 'Demo: Padaria Sol', 2, 9.5, 1, ME)
  seed('projetos', 'Protótipo do app', 2, 11, 1.5, MARINA)
  seed('entregas', 'Deploy em produção', 2, 16, 1, RAFAEL, {
    description: 'Versão 2.0. Conferir as migrações antes de publicar.',
  })
  seed('equipe', 'Oficina de TypeScript', 3, 8.5, 1.5, CARLA, { weekly: 2 })
  seed('projetos', 'Arquitetura da API', 3, 10.5, 1.5, RAFAEL)
  seed('clientes', 'Kickoff: Lumen Tech', 3, 14, 1, ME, { links: [MEET] })
  seed('geral', 'Conversa individual', 4, 9, 0.5, ME, { weekly: 1 })
  seed('projetos', 'Demo da sprint', 4, 14.5, 1.5, MARINA, { weekly: 2 })
  seed('pessoal', 'Academia', 2, 18.5, 1, ME, { weekly: 1 })
  seedDay('entregas', 'Entrega: app Aurora', 1, RAFAEL)
  seedDay('entregas', 'Entrega: versão 2.0', 3, MARINA)
  seed('clientes', 'Proposta: Casa Verde', 7, 10, 1, ME)
  seed('projetos', 'Pesquisa com clientes', 8, 14, 2, MARINA)
  seed('clientes', 'Retorno: Grupo Vértice', 9, 11, 1, RAFAEL)
  seed('projetos', 'Acessibilidade', 10, 15, 1.5, CARLA)
  seed('clientes', 'Orçamento: Café Aurora', -6, 10, 1, ME)
  seed('projetos', 'Entrevistas', -5, 14, 2, MARINA)
  seed('entregas', 'Correções da 1.9', -4, 16, 1, RAFAEL)

  log(
    tests.id,
    'updated',
    MARINA,
    [
      {
        field: 'time',
        from: { allDay: false, start: at(1, 16).toISOString(), end: at(1, 18).toISOString() },
        to: { allDay: false, start: at(1, 15).toISOString(), end: at(1, 17).toISOString() },
      },
    ],
    null,
    null,
    at(-1, 11.2),
  )
}
reset()

let templates = [
  {
    id: 'modelo-demo',
    name: 'Demo para cliente',
    title: 'Demo: {Cliente}',
    description: 'Mostrar: {Funcionalidade}',
    calendarId: 'clientes' as string | null,
    useCount: 8,
    lastUsedAt: at(-3, 9).toISOString() as string | null,
    updatedAt: at(-30, 9).toISOString(),
  },
  {
    id: 'modelo-entrega',
    name: 'Entrega',
    title: 'Entrega: {Projeto}',
    description: '',
    calendarId: 'entregas',
    useCount: 5,
    lastUsedAt: at(-5, 9).toISOString(),
    updatedAt: at(-30, 9).toISOString(),
  },
]

// ---------------------------------------------------------------------------
// Formatos
// ---------------------------------------------------------------------------

function log(
  eventId: string,
  action: Entry['action'],
  actor: Person,
  changes: object[],
  scope: SeriesScope | null = null,
  occurrence: Entry['occurrence'] = null,
  when = new Date(),
) {
  history.push({
    id: nextId('activity'),
    eventId,
    action,
    at: when.toISOString(),
    actor: { id: actor.id, name: actor.name, image: null },
    scope,
    occurrence,
    changes,
  })
}

const utcDay = (date: Date) => date.toISOString().slice(0, 10)
const times = (allDay: boolean, start: Date, end: Date) =>
  allDay
    ? { allDay, start: utcDay(start), end: utcDay(new Date(end.getTime() - 1)) }
    : { allDay, start: start.toISOString(), end: end.toISOString() }

function wire(row: Row, start = row.startsAt, end = row.endsAt) {
  const master = row.master ? rows.find((r) => r.id === row.master?.id) : row
  const occurrence = row.master?.occurrence ?? start
  const rule = master?.recurrence
  return {
    id: rule ? occurrenceKey(master.id, occurrence) : row.id,
    eventId: rule ? master.id : row.id,
    calendarId: row.calendarId,
    title: row.title,
    description: row.description,
    links: row.links,
    ...times(row.allDay, start, end),
    createdBy: { id: row.author.id, name: row.author.name },
    canEdit: true,
    canDelete: true,
    series: rule
      ? seriesDto({ ...master, recurrence: rule }, occurrence, row.master !== null)
      : null,
  }
}
type Wire = ReturnType<typeof wire>

const holidayWire = (h: { id: string; date: string; name: string; description: string }): Wire => ({
  id: `feriado-${h.id}`,
  eventId: `feriado-${h.id}`,
  calendarId: 'feriados',
  title: h.name,
  description: h.description,
  links: [],
  allDay: true,
  start: h.date,
  end: h.date,
  createdBy: null as unknown as { id: string; name: string },
  canEdit: false,
  canDelete: false,
  series: null,
})

function between(from: Date, to: Date): Wire[] {
  const out: Wire[] = []
  for (const row of rows) {
    if (row.deleted) continue
    if (!row.recurrence) {
      if (row.startsAt < to && row.endsAt > from) out.push(wire(row))
      continue
    }
    const changed = rows.flatMap((r) =>
      r.master?.id === row.id ? [r.master.occurrence.getTime()] : [],
    )
    const series = seriesInputOf({ ...row, recurrence: row.recurrence })
    const exclude = new Set([...row.exdates, ...changed])
    for (const o of expandSeries(series, { from, to }, { exclude })) {
      out.push(wire(row, o.start, o.end))
    }
  }
  if (holidays.enabled) {
    out.push(
      ...brazilHolidaysBetween(dayKey(from), dayKey(to), holidays.categories).map(holidayWire),
    )
  }
  const known = new Set(listCalendars().map((c) => c.id))
  return out.filter((e) => known.has(e.calendarId))
}

const listCalendars = () => calendars.filter((c) => c.id !== 'feriados' || holidays.enabled)

// ---------------------------------------------------------------------------
// Escritas
// ---------------------------------------------------------------------------

class Failure extends Error {
  status: number
  code: string
  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
  }
}

function fieldsOf(body: Body) {
  const startsAt = body.allDay ? new Date(`${body.start}T00:00:00Z`) : new Date(body.start)
  const endsAt = body.allDay
    ? new Date(new Date(`${body.end}T00:00:00Z`).getTime() + DAY)
    : new Date(body.end)
  return {
    calendarId: body.calendarId,
    title: body.title.trim(),
    description: body.description?.trim() || null,
    links: body.links ?? [],
    allDay: body.allDay,
    startsAt,
    endsAt,
  }
}

function changesOf(before: Row, after: Row) {
  const calendar = (id: string) => {
    const found = calendars.find((c) => c.id === id)
    return found ? { id, name: found.name, color: found.color } : null
  }
  const changes: object[] = []
  if (before.title !== after.title)
    changes.push({ field: 'title', from: before.title, to: after.title })
  if (before.description !== after.description) changes.push({ field: 'description' })
  if (before.calendarId !== after.calendarId) {
    changes.push({
      field: 'calendar',
      from: calendar(before.calendarId),
      to: calendar(after.calendarId),
    })
  }
  const from = times(before.allDay, before.startsAt, before.endsAt)
  const to = times(after.allDay, after.startsAt, after.endsAt)
  if (JSON.stringify(from) !== JSON.stringify(to)) changes.push({ field: 'time', from, to })
  if (JSON.stringify(before.recurrence) !== JSON.stringify(after.recurrence)) {
    changes.push({
      field: 'recurrence',
      from: before.recurrence,
      to: after.recurrence,
      fromAnchor: from.start,
      toAnchor: to.start,
    })
  }
  const added = after.links.filter((l) => !before.links.includes(l))
  const removed = before.links.filter((l) => !after.links.includes(l))
  if (added.length || removed.length) changes.push({ field: 'links', added, removed })
  return changes
}

const find = (id: string) => {
  const row = rows.find((r) => r.id === id && !r.deleted)
  if (!row) throw new Failure(404, 'NOT_FOUND')
  return row
}

/** A ocorrência pedida, conferida contra a série. */
function occurrenceOf(row: Row, value: string | undefined) {
  if (!row.recurrence || !value) return null
  const occurrence = new Date(value)
  const series = seriesInputOf({ ...row, recurrence: row.recurrence })
  if (!isOccurrence(series, occurrence)) throw new Failure(409, 'INVALID_OCCURRENCE')
  return { occurrence, series, isFirst: occurrence.getTime() === row.startsAt.getTime() }
}

const target = (row: Row, occurrence: Date) => ({
  start: row.allDay ? utcDay(occurrence) : occurrence.toISOString(),
  allDay: row.allDay,
})

function createEvent(body: Body) {
  const recurrence = body.recurrence ?? null
  const row: Row = {
    id: nextId('event'),
    ...fieldsOf(body),
    timeZone: recurrence && !body.allDay ? (body.timeZone ?? ZONE) : null,
    recurrence,
    exdates: [],
    master: null,
    author: ME,
    deleted: false,
  }
  rows.push(row)
  log(row.id, 'created', ME, [])
  return wire(row)
}

function updateEvent(id: string, body: Body) {
  const row = find(id)
  const next = fieldsOf(body)
  const found = occurrenceOf(row, body.occurrence)
  const timeZone = body.recurrence && !body.allDay ? (body.timeZone ?? row.timeZone ?? ZONE) : null

  if (!found) {
    const before = { ...row }
    Object.assign(row, next, { recurrence: body.recurrence ?? null, timeZone })
    log(row.id, 'updated', ME, changesOf(before, row))
    return wire(row)
  }

  const { occurrence, series, isFirst } = found
  const scope = body.scope ?? 'this'
  const override = rows.find(
    (r) => r.master?.id === row.id && r.master.occurrence.getTime() === occurrence.getTime(),
  )
  const before: Row = override
    ? { ...override }
    : {
        ...row,
        startsAt: occurrence,
        endsAt: new Date(occurrence.getTime() + row.endsAt.getTime() - row.startsAt.getTime()),
      }
  const plan = planScope(scope, isFirst)

  if (plan === 'this') {
    const saved: Row = override ?? {
      ...before,
      id: nextId('event'),
      master: { id: row.id, occurrence },
    }
    Object.assign(saved, next, { recurrence: null, timeZone: null })
    if (!override) rows.push(saved)
    const changes = changesOf({ ...before, recurrence: null }, saved)
    log(row.id, 'updated', ME, changes, 'this', target(row, occurrence))
    return wire(saved)
  }

  const recurrence = body.recurrence ?? null
  if (plan === 'all') {
    const moved = movedStart({ master: row, occurrence, next: { ...next, timeZone } })
    const old = { ...row }
    Object.assign(row, next, moved, { recurrence, timeZone })
    dropOverrides(row.id)
    log(row.id, 'updated', ME, changesOf(old, row), 'all', target(row, occurrence))
    return wire(row)
  }

  const split: Row = {
    ...row,
    id: nextId('event'),
    ...next,
    timeZone,
    recurrence:
      recurrence && JSON.stringify(recurrence) === JSON.stringify(row.recurrence)
        ? remainingRule(series, occurrence)
        : recurrence,
    exdates: row.exdates.filter((d) => d >= occurrence.getTime()),
    master: null,
  }
  row.recurrence = truncatedRule(series, occurrence)
  dropOverrides(row.id, occurrence)
  rows.push(split)
  log(split.id, 'updated', ME, changesOf(before, split), 'following', target(row, occurrence))
  return wire(split)
}

function dropOverrides(masterId: string, from?: Date) {
  for (const r of rows) {
    if (r.master?.id === masterId && (!from || r.master.occurrence >= from)) r.deleted = true
  }
}

function deleteEvent(id: string, scope: SeriesScope, value: string | undefined) {
  const row = find(id)
  const found = occurrenceOf(row, value)
  const plan = found ? planScope(scope, found.isFirst) : 'all'
  if (!found || plan === 'all') {
    row.deleted = true
    dropOverrides(row.id)
  } else if (plan === 'this') {
    row.exdates.push(found.occurrence.getTime())
    for (const r of rows) {
      if (r.master?.id === id && r.master.occurrence.getTime() === found.occurrence.getTime())
        r.deleted = true
    }
  } else {
    row.recurrence = truncatedRule(found.series, found.occurrence)
    dropOverrides(row.id, found.occurrence)
  }
  log(id, 'deleted', ME, [], found ? scope : null, found && target(row, found.occurrence))
}

function search(query: string, limit: number) {
  const terms = searchTerms(query)
  const now = Date.now()
  const visible = new Map(
    listCalendars()
      .filter((c) => !c.hidden)
      .map((c) => [c.id, c.name]),
  )
  const seen = new Set<string>()
  const hits = between(new Date(now - 120 * DAY), new Date(now + 370 * DAY))
    .filter((e) => {
      const name = visible.get(e.calendarId)
      if (name === undefined || terms.length === 0) return false
      const text = foldForSearch([e.title, e.description ?? '', ...e.links, name].join('\n'))
      return terms.every((term) => text.includes(term))
    })
    .map((e) => ({ e, start: new Date(e.start).getTime(), end: new Date(e.end).getTime() }))
  const upcoming = hits.filter((h) => h.end >= now).sort((a, b) => a.start - b.start)
  const past = hits.filter((h) => h.end < now).sort((a, b) => b.start - a.start)
  const all = [...upcoming, ...past].filter(({ e }) => !seen.has(e.eventId) && seen.add(e.eventId))
  return { events: all.slice(0, limit).map(({ e }) => e), hasMore: all.length > limit }
}

// ---------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------

const space = {
  id: SPACE,
  name: 'Vetor Software',
  slug: 'vetor-software',
  logo: null,
  createdAt: at(-300, 9).toISOString(),
}
const user = {
  ...ME,
  image: null,
  emailVerified: true,
  role: 'user',
  createdAt: space.createdAt,
  updatedAt: space.createdAt,
}

type Request = { method: string; path: string; query: URLSearchParams; body: unknown }

function answer({ method, path, query, body }: Request): unknown {
  const route = `${method} ${path}`
  const input = body as Record<string, never>
  const [, , , resource, id, action] = path.split('/')

  switch (route) {
    case 'GET /api/auth/get-session':
      return {
        user,
        session: {
          id: 'sessao',
          userId: ME.id,
          token: 'demo',
          activeOrganizationId: SPACE,
          expiresAt: new Date(Date.now() + 30 * DAY).toISOString(),
          createdAt: space.createdAt,
          updatedAt: space.createdAt,
        },
      }
    case 'GET /api/auth/organization/list':
      return [space]
    case 'GET /api/account/invitations':
      return { invitations: [] }
    case 'GET /api/spaces/current':
      return {
        space: { ...space, eventPalette: palette, ownerLabel: 'Dono' },
        me: {
          memberId: 'membro-1',
          isOwner: true,
          permissions: ALL_PERMISSIONS,
          calendarAccess: { restricted: false, levels: {} },
        },
      }
    case 'GET /api/spaces/members':
      return {
        ownerLabel: 'Dono',
        calendars: listCalendars().filter((c) => c.visibility === 'space'),
        members: [ME, MARINA, RAFAEL, CARLA].map((p, i) => ({
          id: `membro-${i + 1}`,
          userId: p.id,
          name: p.name,
          email: p.email,
          image: null,
          isOwner: i === 0,
          isMe: i === 0,
          createdAt: space.createdAt,
          access:
            i === 0
              ? null
              : {
                  permissions: ALL_PERMISSIONS,
                  calendarAccess: { restricted: false, levels: {} },
                },
        })),
        invitations: [],
      }
    case 'PUT /api/spaces/appearance':
      palette = input.eventPalette
      return { eventPalette: palette }
    case 'GET /api/spaces/holidays':
      return holidays
    case 'PUT /api/spaces/holidays':
      holidays = body as typeof holidays
      return holidays
    case 'GET /api/spaces/calendars':
      return { calendars: listCalendars() }
    case 'POST /api/spaces/calendars': {
      const calendar = {
        visibility: 'space',
        kind: 'standard',
        ...(body as { id: string; name: string; color: string }),
        id: nextId('calendario'),
        isMine: true,
        hidden: false,
        canEdit: true,
        canDelete: true,
        access: 'write',
      }
      calendars.push(calendar)
      return { calendar }
    }
    case 'PUT /api/spaces/calendars/visibility':
      for (const c of calendars) c.hidden = input.onlyId !== null && c.id !== input.onlyId
      return { ok: true }
    case 'GET /api/spaces/events':
      return { events: between(new Date(query.get('from')!), new Date(query.get('to')!)) }
    case 'GET /api/spaces/events/lookup': {
      const ids = query.getAll('ids').flatMap((v) => v.split(','))
      const near = between(new Date(Date.now() - 200 * DAY), new Date(Date.now() + 200 * DAY))
      return { events: near.filter((e) => ids.includes(e.id)) }
    }
    case 'GET /api/spaces/events/search':
      return search(query.get('q') ?? '', Number(query.get('limit') ?? 50))
    case 'POST /api/spaces/events':
      return { event: createEvent(body as Body) }
    case 'GET /api/spaces/templates':
      return { templates }
    case 'POST /api/spaces/templates': {
      const template = {
        ...(body as (typeof templates)[number]),
        id: nextId('modelo'),
        useCount: 0,
        lastUsedAt: null,
        updatedAt: new Date().toISOString(),
      }
      templates = [...templates, template]
      return { template }
    }
  }

  if (resource === 'calendars' && id) {
    const calendar = calendars.find((c) => c.id === decodeURIComponent(id))
    if (!calendar) throw new Failure(404, 'NOT_FOUND')
    if (action === 'hidden') calendar.hidden = input.hidden
    else if (method === 'PATCH') Object.assign(calendar, input)
    else if (method === 'DELETE') {
      calendars.splice(calendars.indexOf(calendar), 1)
      for (const row of rows) if (row.calendarId === calendar.id) row.deleted = true
    }
    return { ok: true, calendar }
  }
  if (resource === 'events' && id) {
    const event = decodeURIComponent(id)
    if (action === 'activity') {
      return { activity: history.filter((h) => h.eventId === event).reverse() }
    }
    if (action === 'restore') {
      const row = rows.find((r) => r.id === event)
      if (!row) throw new Failure(404, 'NOT_FOUND')
      row.deleted = false
      log(row.id, 'restored', ME, [])
      return { event: wire(row) }
    }
    if (method === 'PUT') return { event: updateEvent(event, body as Body) }
    if (method === 'DELETE') {
      deleteEvent(
        event,
        (query.get('scope') as SeriesScope) ?? 'all',
        query.get('occurrence') ?? undefined,
      )
      return { ok: true }
    }
  }
  if (resource === 'templates' && id) {
    if (method === 'DELETE') templates = templates.filter((x) => x.id !== id)
    else templates = templates.map((x) => (x.id === id ? { ...x, ...input } : x))
    return { template: templates.find((x) => x.id === id), ok: true }
  }
  // passkeys, sessões e o que mais a conta pede: nada a mostrar aqui
  if (path.startsWith('/api/auth/')) return method === 'GET' ? [] : { success: true }
  throw new Failure(404, 'NOT_FOUND')
}

// `Response.json` só existe a partir do Safari 17
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const network = window.fetch.bind(window)
window.fetch = async (input, init) => {
  const request = new Request(input instanceof URL ? input.href : input, init)
  const url = new URL(request.url)
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) {
    return network(input, init)
  }
  const text = await request.text()
  request.signal.throwIfAborted()
  try {
    const result = answer({
      method: request.method,
      path: url.pathname.replace(/\/$/, ''),
      query: url.searchParams,
      body: text ? JSON.parse(text) : {},
    })
    // em texto, como a rede faria: a tela nunca segura os dados do servidor
    return json(result)
  } catch (error) {
    if (!(error instanceof Failure)) throw error
    return json({ code: error.code, message: error.code }, error.status)
  }
}

// o canal de tempo real fica aberto e quieto
class QuietStream extends EventTarget {
  private pulse = setInterval(() => this.dispatchEvent(new MessageEvent('ping')), 15_000)
  constructor() {
    super()
    setTimeout(() => this.dispatchEvent(new MessageEvent('ready')))
  }
  close() {
    clearInterval(this.pulse)
  }
}
window.EventSource = QuietStream as unknown as typeof EventSource

// a oferta de criar uma passkey não faz sentido numa demonstração
try {
  localStorage.setItem(`muller-calendar:passkey-nudge-dismissed:${ME.id}`, '1')
} catch {
  // sem storage, a oferta também não aparece
}
