import { createContext, useContext, useState, useCallback } from 'react'
import en from './en'
import bn from './bn'

const dicts = { en, bn }
const LangContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('lang') || 'en')

  const setLang = useCallback((l) => {
    setLangState(l)
    localStorage.setItem('lang', l)
    document.documentElement.lang = l === 'bn' ? 'bn' : 'en'
  }, [])

  const t = useCallback((key, vars) => {
    const dict = dicts[lang] || en
    let str = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), dict)
    if (str === undefined) str = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), en)
    if (typeof str !== 'string') return key
    if (vars) Object.entries(vars).forEach(([k, v]) => { str = str.replaceAll(`{{${k}}}`, v) })
    return str
  }, [lang])

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)
