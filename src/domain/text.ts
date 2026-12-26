/** Minuscules sans accents ni symboles : « ☀ Houe Paradise ☀ » devient « houe paradise ». */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function itemId(material: string, name: string): string {
  return `${material.toLowerCase()}--${normalize(name).replaceAll(' ', '-')}`;
}
