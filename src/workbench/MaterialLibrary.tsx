import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ChevronDown, Check, Layers3, PanelLeftClose, Search, X } from 'lucide-react'
import { categories, filterMaterials } from './materials'
import type { Material, MaterialCategory } from './materials'

export function MaterialSwatch({ material, large = false }: { material: Material; large?: boolean }) {
  const style = { '--material-color': material.color } as CSSProperties
  return (
    <span
      aria-hidden="true"
      className={`material-swatch swatch-${material.id}${large ? ' material-swatch-large' : ''}`}
      style={style}
    >
      <span />
    </span>
  )
}

interface MaterialLibraryProps {
  material: Material
  onSelect: (material: Material) => void
  onClose: () => void
}

export function MaterialLibrary({ material, onSelect, onClose }: MaterialLibraryProps) {
  const [query, setQuery] = useState('')
  const [closed, setClosed] = useState<ReadonlySet<MaterialCategory>>(() => new Set())
  const results = filterMaterials(query)
  const searching = query.trim().length > 0

  function toggleCategory(id: MaterialCategory) {
    setClosed((previous) => {
      const next = new Set(previous)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  return (
    <aside className="panel material-panel" aria-labelledby="materials-title" id="materials-panel">
      <div className="panel-heading">
        <h2 id="materials-title"><Layers3 /> 材料库</h2>
        <button type="button" className="icon-button panel-action" aria-label="收起材料库" title="收起材料库" onClick={onClose}>
          <PanelLeftClose />
        </button>
      </div>
      <div className="material-content">
        <div className="search-field">
          <Search aria-hidden="true" />
          <input type="search" aria-label="搜索材料" placeholder="搜索材料…" value={query} onChange={(event) => setQuery(event.target.value)} />
          {query && (
            <button type="button" className="icon-button" aria-label="清空搜索" onClick={() => setQuery('')}><X /></button>
          )}
        </div>

        <div className="material-groups">
          {results.length === 0 && <p className="empty-search" role="status">未找到匹配的材料。</p>}
          {categories.map(({ id, name, english }) => {
            const members = results.filter((item) => item.category === id)
            if (members.length === 0) return null
            const expanded = searching || !closed.has(id)
            return (
              <section className="material-group" key={id}>
                <button
                  type="button"
                  className="category-button"
                  aria-expanded={expanded}
                  aria-controls={`material-group-${id}`}
                  disabled={searching}
                  onClick={() => toggleCategory(id)}
                >
                  <ChevronDown className={expanded ? '' : 'collapsed-chevron'} />
                  <span>{name}</span><span className="category-english">{english}</span>
                </button>
                <ul id={`material-group-${id}`} hidden={!expanded}>
                  {members.map((item) => {
                    const selected = material.id === item.id
                    return (
                      <li key={item.id}>
                        <button type="button" title={item.description} className="material-row" aria-pressed={selected} onClick={() => onSelect(item)}>
                          <MaterialSwatch material={item} />
                          <span className="material-row-name"><strong>{item.name}</strong><small lang="en">{item.english}</small></span>
                          {selected && <Check className="material-check" aria-hidden="true" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      </div>
    </aside>
  )
}
