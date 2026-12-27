export type Extra = 'bow' | 'hat' | 'crown' | 'glasses' | 'flower' | 'antennas' | 'cap' | 'ears' | 'leaf' | 'star' | 'headphones' | 'curl'
export interface Friend { readonly name: string; readonly light: string; readonly dark: string; readonly extra: Extra }

/** They come one after each finished game. */
export const FRIENDS: readonly Friend[] = [
  { name: 'Лимонка', light: '#ffd93b', dark: '#eba900', extra: 'bow' },
  { name: 'Боровинка', light: '#5b7cf0', dark: '#3a57c4', extra: 'glasses' },
  { name: 'Морковчо', light: '#ff9440', dark: '#e06d12', extra: 'leaf' },
  { name: 'Ягодка', light: '#ff7fae', dark: '#e0528a', extra: 'flower' },
  { name: 'Мента', light: '#7be0a4', dark: '#3db574', extra: 'cap' },
  { name: 'Сливка', light: '#a978e8', dark: '#7d4cc0', extra: 'ears' },
  { name: 'Звездичка', light: '#ffe58a', dark: '#f0bf3a', extra: 'star' },
  { name: 'Щурчо', light: '#a9d640', dark: '#7fae1c', extra: 'antennas' },
  { name: 'Черешка', light: '#d63a63', dark: '#a31f45', extra: 'curl' },
  { name: 'Облачко', light: '#ffffff', dark: '#d3e2f2', extra: 'headphones' },
  { name: 'Шоколадчо', light: '#a86a45', dark: '#7d4828', extra: 'hat' },
  { name: 'Искрица', light: '#ff6b57', dark: '#d9412e', extra: 'crown' },
]
