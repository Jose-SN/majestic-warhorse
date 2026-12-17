import { ActionReducer, INIT, UPDATE } from '@ngrx/store';
import { SESSION_FEATURE_KEY, SessionState } from './session.state';

/**
 * Bridges the `session` slice with sessionStorage / localStorage:
 *  - hydrates the slice from storage on bootstrap (so the token survives reload),
 *  - mirrors every session change back to storage.
 *
 * The storage keys and serialization match what the app used before the store,
 * so code still reading storage directly keeps seeing current values.
 */

type Backing = 'session' | 'local';
type Kind = 'string' | 'bool' | 'json';

interface FieldMap {
  field: keyof SessionState;
  keys: string[]; // storage key(s); first is canonical for reads
  backing: Backing;
  kind: Kind;
}

const FIELDS: FieldMap[] = [
  { field: 'authToken', keys: ['authToken', 'token'], backing: 'session', kind: 'string' },
  { field: 'isAuthenticated', keys: ['isAuthenticated'], backing: 'session', kind: 'bool' },
  { field: 'authProvider', keys: ['authProvider'], backing: 'session', kind: 'string' },
  { field: 'loginDetails', keys: ['login_details'], backing: 'session', kind: 'json' },
  { field: 'loginType', keys: ['loginType'], backing: 'session', kind: 'string' },
  { field: 'userRoles', keys: ['userRoles'], backing: 'session', kind: 'json' },
  { field: 'userPermissions', keys: ['userPermissions'], backing: 'session', kind: 'json' },
  { field: 'organizationId', keys: ['organization_id'], backing: 'session', kind: 'string' },
  { field: 'organizationName', keys: ['organization_name'], backing: 'session', kind: 'string' },
  { field: 'activeOrganizationName', keys: ['activeOrganizationName'], backing: 'session', kind: 'string' },
  { field: 'contextMode', keys: ['contextMode'], backing: 'session', kind: 'string' },
  { field: 'contextRoleCodes', keys: ['contextRoleCodes'], backing: 'session', kind: 'json' },
  { field: 'needsOrgPicker', keys: ['needsOrgPicker'], backing: 'session', kind: 'bool' },
  { field: 'pendingUserOrganizations', keys: ['pendingUserOrganizations'], backing: 'session', kind: 'json' },
  { field: 'pendingRoleIntent', keys: ['pendingRoleIntent'], backing: 'session', kind: 'string' },
  { field: 'pendingOrganizationId', keys: ['pendingOrganizationId'], backing: 'session', kind: 'string' },
  { field: 'socialProvider', keys: ['socialProvider'], backing: 'session', kind: 'string' },
  { field: 'socialAuthMode', keys: ['socialAuthMode'], backing: 'session', kind: 'string' },
  { field: 'pendingSocialLoginType', keys: ['pendingSocialLoginType'], backing: 'local', kind: 'string' },
  { field: 'pendingSocialAuthMode', keys: ['pendingSocialAuthMode'], backing: 'local', kind: 'string' },
  { field: 'pendingJoinCode', keys: ['pendingJoinCode'], backing: 'local', kind: 'string' },
  { field: 'sidebarCollapsed', keys: ['mw-sidebar-collapsed'], backing: 'local', kind: 'bool' },
];

function store(backing: Backing): Storage | null {
  try {
    return backing === 'local' ? localStorage : sessionStorage;
  } catch {
    return null; // private mode / blocked
  }
}

function readField(map: FieldMap): unknown {
  const s = store(map.backing);
  if (!s) return undefined;
  let raw: string | null = null;
  for (const key of map.keys) {
    raw = s.getItem(key);
    if (raw !== null) break;
  }
  if (raw === null) return undefined;
  switch (map.kind) {
    case 'bool':
      return raw === 'true';
    case 'json':
      try {
        return JSON.parse(raw);
      } catch {
        return undefined;
      }
    default:
      return raw;
  }
}

function writeField(map: FieldMap, value: unknown): void {
  const s = store(map.backing);
  if (!s) return;
  try {
    for (const key of map.keys) {
      const empty =
        value === null ||
        value === undefined ||
        value === '' ||
        value === false ||
        (Array.isArray(value) && value.length === 0);
      if (empty) {
        s.removeItem(key);
        continue;
      }
      if (map.kind === 'bool') {
        s.setItem(key, 'true');
      } else if (map.kind === 'json') {
        s.setItem(key, JSON.stringify(value));
      } else {
        s.setItem(key, String(value));
      }
    }
  } catch {
    // storage full / blocked — keep in-memory state only
  }
}

/** Read the current session values from storage (for bootstrap hydration). */
export function readSessionFromStorage(): Partial<SessionState> {
  const values: Partial<SessionState> = {};
  for (const map of FIELDS) {
    const v = readField(map);
    if (v !== undefined) {
      (values as Record<string, unknown>)[map.field] = v;
    }
  }
  return values;
}

/** Mirror the session slice back to storage. */
function writeSessionToStorage(session: SessionState): void {
  for (const map of FIELDS) {
    writeField(map, session[map.field]);
  }
}

export function sessionPersistenceMetaReducer<S extends { [SESSION_FEATURE_KEY]?: SessionState }>(
  reducer: ActionReducer<S>
): ActionReducer<S> {
  return (state, action) => {
    // On store init/reducer swap, hydrate the session slice from storage.
    if (action.type === INIT || action.type === UPDATE) {
      const next = reducer(state, action);
      const session = next[SESSION_FEATURE_KEY];
      if (!session) return next;
      return { ...next, [SESSION_FEATURE_KEY]: { ...session, ...readSessionFromStorage() } };
    }

    const next = reducer(state, action);
    const prevSession = state?.[SESSION_FEATURE_KEY];
    const nextSession = next[SESSION_FEATURE_KEY];
    if (nextSession && nextSession !== prevSession) {
      writeSessionToStorage(nextSession);
    }
    return next;
  };
}
