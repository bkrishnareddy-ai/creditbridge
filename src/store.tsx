import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { emptyWorkspace, migrateFinancialConnection, migrateSettledDemoRecords, type Workspace } from './domain'

const key = 'creditbridge-journey-v2'
type Store = { version: 2; workspace: Workspace; active: boolean }
const initial = (): Store => ({ version: 2, workspace: emptyWorkspace(), active: false })

function read(): Store {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null') as Store | null
    if (value?.version === 2 && typeof value.active === 'boolean' && Array.isArray(value.workspace?.accounts)
      && Array.isArray(value.workspace?.shares) && Array.isArray(value.workspace?.activity)) {
      return { ...value, workspace: migrateSettledDemoRecords(migrateFinancialConnection(value.workspace)) }
    }
  } catch {
    // A new local journey remains available if this browser cannot read the old state.
  }
  return initial()
}

type WorkspaceContext = {
  workspace: Workspace; active: boolean; storageError: boolean
  resume: () => void; signOut: () => void
  register: (workspace: Workspace) => void
  update: (change: (workspace: Workspace) => Workspace, requireStorage?: boolean) => boolean
  reset: () => void
}
const Context = createContext<WorkspaceContext | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(read)
  const latest = useRef(state)
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return
      const next = read()
      latest.current = next
      setState(next)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function commit(next: Store, requireStorage = false) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setStorageError(false)
    } catch {
      setStorageError(true)
      if (requireStorage) return false
    }
    latest.current = next
    setState(next)
    return true
  }

  return <Context.Provider value={{
    ...state, storageError,
    resume: () => { if (latest.current.workspace.profile) commit({ ...latest.current, active: true }) },
    signOut: () => commit({ ...latest.current, active: false }),
    register: workspace => commit({ version: 2, workspace, active: true }),
    update: (change, requireStorage) => {
      const current = latest.current
      if (!current.active) return false
      const workspace = change(current.workspace)
      return workspace !== current.workspace && commit({ ...current, workspace }, requireStorage)
    },
    reset: () => commit(initial()),
  }}>{children}</Context.Provider>
}

export function useWorkspace() {
  const context = useContext(Context)
  if (!context) throw new Error('WorkspaceProvider is required')
  return context
}