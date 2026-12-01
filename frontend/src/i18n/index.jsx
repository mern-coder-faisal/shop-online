import { createContext, useContext, useState, useCallback } from 'react'
import en from './en'
import bn from './bn'

const dicts = { en, bn }
const LangContext = createContext(null)

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState('en')

  const setLang = useCallback((l) => {
    setLangState('en')
    localStorage.setItem('lang', 'en')
    document.documentElement.lang = 'en'
  }, [])

  const t = useCallback((key, vars) => {
    const dict = dicts[lang] || en
    // Dictionaries use flat dotted keys ('nav.home') — check flat first, then nested fallback
    let str = dict[key]
    if (str === undefined) str = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), dict)
    if (str === undefined) str = en[key]
    if (str === undefined) str = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), en)
    if (typeof str !== 'string') return key
    if (vars) Object.entries(vars).forEach(([k, v]) => { str = str.replaceAll(`{{${k}}}`, v) })
    return str
  }, [lang])

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)
