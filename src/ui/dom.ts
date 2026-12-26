type Child = Node | string | false | undefined
type Props = Record<string, string | boolean | undefined | ((event: Event) => void)>

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  apply(node, props)
  node.append(...children.filter((c): c is Node | string => Boolean(c)))
  return node
}

export function svg(tag: string, props: Props = {}, ...children: Child[]): SVGElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  apply(node, props)
  node.append(...children.filter((c): c is Node | string => Boolean(c)))
  return node
}

function apply(node: Element, props: Props): void {
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === 'function') node.addEventListener(name, value)
    else if (value === true) node.setAttribute(name, '')
    else if (value) node.setAttribute(name, value)
  }
}
