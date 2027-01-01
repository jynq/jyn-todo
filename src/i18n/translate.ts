import { create } from 'zustand'

import { readStorage, writeStorage } from '../store/browser-storage'
import { en } from './locales/en'
import { pl, type Translation } from './locales/pl'

/** A new language needs a file in locales and one entry here. */
export const languages = {
  pl: { name: 'Polski', translation: pl },
  en: { name: 'English', translation: en },
} satisfies Record<string, { name: string; translation: Translation }>

export type Language = keyof typeof languages
export type TranslationKey = keyof Translation

const storageKey = 'jyn-todo-language'
const isLanguage = (value: string | null | undefined): value is Language => Boolean(value && Object.hasOwn(languages, value))

function findLanguage(): Language {
  const saved = readStorage(storageKey)
  if (isLanguage(saved)) return saved
  return navigator.languages.map((language) => language.slice(0, 2)).find(isLanguage) ?? 'pl'
}

export const useLanguage = create<{ language: Language }>(() => ({ language: findLanguage() }))

export function chooseLanguage(language: Language) {
  writeStorage(storageKey, language)
  useLanguage.setState({ language })
}

const applyLanguage = (language: Language) => {
  document.documentElement.lang = language
}
applyLanguage(useLanguage.getState().language)
useLanguage.subscribe(({ language }) => applyLanguage(language))

export type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string

const createTranslate =
  (language: Language): Translate =>
  (key, values = {}) =>
    languages[language].translation[key].replace(/\{(\w+)\}/g, (_, name) => String(values[name]))

const translators = Object.fromEntries(
  Object.keys(languages).map((language) => [language, createTranslate(language as Language)]),
) as Record<Language, Translate>

export const useTranslate = () => translators[useLanguage((state) => state.language)]
