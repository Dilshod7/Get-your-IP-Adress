import {
  pgTable,
  text,
  timestamp,
  boolean,
  serial,
  integer,
  jsonb,
  numeric,
  doublePrecision,
  date,
  primaryKey,
  customType,
  unique,
} from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('pending'),
  status: text('status').notNull().default('active'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const applications = pgTable('applications', {
  id: serial('id').primaryKey(),
  type: text('type').notNull(),
  fullName: text('full_name').notNull(),
  companyName: text('company_name'),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  country: text('country'),
  city: text('city'),
  message: text('message'),
  details: jsonb('details').$type<Record<string, string>>().notNull().default({}),
  status: text('status').notNull().default('pending'),
  reviewedBy: text('reviewed_by'),
  reviewNote: text('review_note'),
  userId: text('user_id'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const profiles = pgTable('profiles', {
  userId: text('user_id').primaryKey(),
  phone: text('phone'),
  country: text('country'),
  city: text('city'),
  position: text('position'),
  department: text('department'),
  salary: numeric('salary', { precision: 12, scale: 2 }),
  companyName: text('company_name'),
  licenseNo: text('license_no'),
  telegramChatId: text('telegram_chat_id').unique(),
  telegramLinkCode: text('telegram_link_code').unique(),
  notes: text('notes'),
  hiredAt: timestamp('hired_at'),
  archivedAt: timestamp('archived_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export type Camera = { name: string; url: string }

export const trucks = pgTable('trucks', {
  id: serial('id').primaryKey(),
  plate: text('plate').notNull().unique(),
  model: text('model'),
  trailerType: text('trailer_type'),
  capacityT: numeric('capacity_t', { precision: 8, scale: 2 }),
  driverUserId: text('driver_user_id'),
  status: text('status').notNull().default('idle'),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  heading: doublePrecision('heading'),
  speedKmh: doublePrecision('speed_kmh'),
  fuelPct: doublePrecision('fuel_pct'),
  originName: text('origin_name'),
  destName: text('dest_name'),
  destLat: doublePrecision('dest_lat'),
  destLng: doublePrecision('dest_lng'),
  cameras: jsonb('cameras').$type<Camera[]>().notNull().default([]),
  trackerToken: text('tracker_token').unique(),
  archivedAt: timestamp('archived_at'),
  positionAt: timestamp('position_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const loads = pgTable('loads', {
  id: serial('id').primaryKey(),
  companyUserId: text('company_user_id'),
  title: text('title').notNull(),
  cargoType: text('cargo_type'),
  weightT: numeric('weight_t', { precision: 8, scale: 2 }),
  volumeM3: numeric('volume_m3', { precision: 8, scale: 2 }),
  origin: text('origin').notNull(),
  originLat: doublePrecision('origin_lat'),
  originLng: doublePrecision('origin_lng'),
  destination: text('destination').notNull(),
  destLat: doublePrecision('dest_lat'),
  destLng: doublePrecision('dest_lng'),
  pickupDate: date('pickup_date'),
  price: numeric('price', { precision: 12, scale: 2 }),
  currency: text('currency').notNull().default('USD'),
  contactPhone: text('contact_phone'),
  notes: text('notes'),
  status: text('status').notNull().default('open'),
  truckId: integer('truck_id'),
  driverUserId: text('driver_user_id'),
  assignedBy: text('assigned_by'),
  telegramMessageId: text('telegram_message_id'),
  deliveredAt: timestamp('delivered_at'),
  archivedAt: timestamp('archived_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return 'bytea'
  },
})

export const driverDocuments = pgTable(
  'driver_documents',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    filename: text('filename').notNull(),
    contentType: text('content_type').notNull(),
    size: integer('size').notNull(),
    data: bytea('data').notNull(),
    expiresAt: date('expires_at'),
    status: text('status').notNull().default('pending'),
    reviewNote: text('review_note'),
    reviewedBy: text('reviewed_by'),
    reviewedAt: timestamp('reviewed_at'),
    uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
  },
  (t) => [unique('driver_documents_user_id_kind_key').on(t.userId, t.kind)],
)

export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  kind: text('kind').notNull(),
  category: text('category').notNull(),
  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('USD'),
  description: text('description'),
  driverUserId: text('driver_user_id'),
  loadId: integer('load_id'),
  createdBy: text('created_by'),
  source: text('source').notNull().default('panel'),
  occurredAt: timestamp('occurred_at').notNull().defaultNow(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const workshops = pgTable('workshops', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  kind: text('kind').notNull().default('repair'),
  country: text('country'),
  city: text('city'),
  address: text('address'),
  phone: text('phone'),
  services: text('services'),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  open24h: boolean('open_24h').notNull().default(false),
  rating: numeric('rating', { precision: 2, scale: 1 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const supportTickets = pgTable('support_tickets', {
  id: serial('id').primaryKey(),
  driverUserId: text('driver_user_id'),
  truckId: integer('truck_id'),
  kind: text('kind').notNull().default('help'),
  message: text('message').notNull(),
  lat: doublePrecision('lat'),
  lng: doublePrecision('lng'),
  status: text('status').notNull().default('open'),
  assignedTo: text('assigned_to'),
  resolution: text('resolution'),
  source: text('source').notNull().default('telegram'),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const activityLog = pgTable('activity_log', {
  id: serial('id').primaryKey(),
  actorId: text('actor_id'),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  entityId: text('entity_id'),
  meta: jsonb('meta').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

export const translations = pgTable(
  'translations',
  {
    lang: text('lang').notNull(),
    version: text('version').notNull(),
    dict: jsonb('dict').$type<Record<string, string>>().notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.lang, t.version] })],
)

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value'),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})
