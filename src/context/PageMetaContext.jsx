import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const PageMetaContext = createContext({ crumb: null, setCrumb: () => {} })

export function PageMetaProvider({ children }) {
  const [crumb, setCrumb] = useState(null)
  const value = useMemo(() => ({ crumb, setCrumb }), [crumb])
  return <PageMetaContext.Provider value={value}>{children}</PageMetaContext.Provider>
}

export function usePageMeta() {
  return useContext(PageMetaContext)
}

/** Set a friendly breadcrumb label for the current detail page (clears on unmount). */
export function usePageCrumb(label) {
  const { setCrumb } = usePageMeta()
  useEffect(() => {
    setCrumb(label || null)
    return () => setCrumb(null)
  }, [label, setCrumb])
}
