export const IF_HARD = 'Ако ти е трудно, натисни „Помогни ми“.'
export const wants = (apples: number): string => `Искам ябълки. Точно ${apples}!`
export const TOO_FEW = 'Малко са! Искам още.'
export const TOO_MANY = 'Много са! Махни няколко.'
export const TASTY = 'Много вкусно!'
export const FLYING = 'Ракетата лети напред!'
export const LANDED = 'Кацнахме на Луната!'
export const askFriend = (number: number, whole: 5 | 10): string => `Кой е ${whole === 5 ? 'малкият' : 'големият'} приятел на ${number}?`
export const OTHER_BALLOON = 'Опитай с друг балон.'

export const DONE = 'Готово! Сега натисни „Провери“.'
export const AGAIN = 'Да започнем отначало.'
export const WRONG_BEAD = 'Опа, друго топче беше. Натисни „Помогни ми“ и ще ти покажа.'

export const newFriend = (name: string): string => `Дойде нов приятел! Казва се ${name}.`
export const hello = (name: string): string => `Здравей! Аз съм ${name}.`
export const ALL_FRIENDS = 'Браво! Всички приятели вече са тук.'
