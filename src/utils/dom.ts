// Trouve un élément de index.html par son id.
export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Élément introuvable : ${id}`);
  return element as T;
}
