import { useState } from 'react'
import type { RefObject } from 'react'
import { BookOpen, Search, X } from 'lucide-react'
import { MaterialId as M, materials } from '../engine/materials'
import type { MaterialId } from '../engine/materials'
import { reactionCatalog } from '../engine/reactionCatalog'
import type { ReactionId } from '../engine/reactionCatalog'
import { ambientTemperature } from '../engine/thermal'
import { MaterialSwatch } from './MaterialLibrary'
import { filterMaterials } from './materials'

const references: Readonly<Record<MaterialId, string>> = {
  [M.Air]: '真实空气是气体混合物。游戏里的空气格表示未被其他材料占据的空间。',
  [M.Wall]: '隔板和容器可以约束材料运动，墙体在游戏里代表通用的结构材料。',
  [M.Stone]: '岩石由矿物等物质组成，实际成分和性质可相差很大。',
  [M.Sand]: '沙是颗粒集合，流动和堆积会受颗粒形状与摩擦影响。',
  [M.Water]: '水可以冻结、融化、汽化和凝结，相变取决于环境条件。',
  [M.Oil]: '常见油类可与水分层，具体行为因组成而异。',
  [M.Wood]: '木头含多种可燃有机成分，燃烧可留下固体残余。',
  [M.Fire]: '火焰是燃烧现象，可包含发光的高温气体和颗粒。',
  [M.Smoke]: '真实烟雾可含气体、微小固体颗粒及液滴。',
  [M.Ash]: '灰烬是燃烧后留下的固体残余，成分随材料和燃烧条件改变。',
  [M.Glass]: '许多玻璃具有透明性，热传导表现随成分而变。',
  [M.Iron]: '铁是金属元素，可导热。',
  [M.Copper]: '铜是金属元素，常用于需要传导热量的场景。',
  [M.Oxygen]: '氧气可参与氧化和燃烧。',
  [M.Ice]: '冰是水的固态，在常见条件下可以浮在液态水上。',
  [M.Steam]: '水蒸气是气态水。可见的白雾常含凝结的小水滴。',
  [M.Lava]: '熔岩是到达地表的熔融岩石，冷却后可以凝固。',
  [M.Salt]: '食盐的主要成分氯化钠可溶于水，形成含溶解离子的溶液。',
  [M.Saltwater]: '盐水是溶液。水分减少时浓度会上升，盐可能析出。',
  [M.Catalyst]: '催化剂可改变反应速率。游戏中的催化晶体为虚构材料，无对应的真实样品。',
}

const reactionIds = Object.keys(reactionCatalog) as ReactionId[]

export function Encyclopedia({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement | null> }) {
  const [section, setSection] = useState<'material' | 'reaction'>('material')
  const [query, setQuery] = useState('')
  const [chosenMaterial, setChosenMaterial] = useState<MaterialId>(M.Salt)
  const [chosenReaction, setChosenReaction] = useState<ReactionId>('salt-dissolves')

  const filteredMaterials = filterMaterials(query)
  const term = query.trim().toLowerCase()
  const filteredReactions = reactionIds.filter((id) => reactionCatalog[id].name.includes(term) || id.includes(term))
  const material = filteredMaterials.find(({ code }) => code === chosenMaterial) ?? filteredMaterials[0]
  const reactionId = filteredReactions.includes(chosenReaction) ? chosenReaction : filteredReactions[0]
  const reaction = reactionId ? reactionCatalog[reactionId] : undefined

  function openSection(next: typeof section) {
    setSection(next)
    setQuery('')
  }

  return (
    <dialog ref={dialogRef} className="settings-dialog encyclopedia" aria-labelledby="encyclopedia-title">
      <header className="settings-heading">
        <h2 id="encyclopedia-title"><BookOpen /> 材料与反应百科</h2>
        <form method="dialog"><button type="submit" className="icon-button" aria-label="关闭百科"><X /></button></form>
      </header>
      <div className="encyclopedia-controls">
        <div className="encyclopedia-switch" role="group" aria-label="百科分类">
          <button type="button" aria-pressed={section === 'material'} onClick={() => openSection('material')}>材料 <span>{materials.length}</span></button>
          <button type="button" aria-pressed={section === 'reaction'} onClick={() => openSection('reaction')}>反应 <span>{reactionIds.length}</span></button>
        </div>
        <label className="search-field">
          <Search aria-hidden="true" />
          <input type="search" aria-label="搜索百科" placeholder={section === 'material' ? '搜索材料…' : '搜索反应…'} value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>
      {section === 'material' ? (
        <div className="encyclopedia-body">
          <ul className="encyclopedia-list" aria-label="材料条目">
            {filteredMaterials.map((item) => <li key={item.code}><button type="button" aria-pressed={material?.code === item.code} onClick={() => setChosenMaterial(item.code)}><MaterialSwatch material={item} /><span>{item.name}<small>{item.english}</small></span></button></li>)}
          </ul>
          {material ? (
            <article className="encyclopedia-detail">
              <div className="encyclopedia-name"><MaterialSwatch large material={material} /><div><h3>{material.name}</h3><span>{material.english}</span></div></div>
              <dl className="encyclopedia-facts"><div><dt>默认物态</dt><dd>{material.state}</dd></div><div><dt>游戏密度</dt><dd>{material.density}</dd></div><div><dt>初始温度</dt><dd>{material.defaultTemperature ?? ambientTemperature} °C</dd></div></dl>
              <h4>科学参考</h4><p>{references[material.code]}</p>
              <h4>游戏规则</h4><p>{material.description}</p>
            </article>
          ) : <p className="encyclopedia-detail">未找到匹配的材料。</p>}
        </div>
      ) : (
        <div className="encyclopedia-body">
          <ul className="encyclopedia-list" aria-label="反应条目">
            {filteredReactions.map((id) => <li key={id}><button type="button" aria-pressed={reactionId === id} onClick={() => setChosenReaction(id)}>{reactionCatalog[id].name}</button></li>)}
          </ul>
          {reaction ? (
            <article className="encyclopedia-detail">
              <div className="encyclopedia-name"><div><h3>{reaction.name}</h3><span>{reaction.kind === 'solution' ? '溶液过程' : reaction.kind === 'combustion' ? '燃烧' : '物态变化'}</span></div></div>
              <h4>科学参考</h4><p>{reaction.reference}</p>
              <h4>游戏规则</h4><p>{reaction.model}</p>
            </article>
          ) : <p className="encyclopedia-detail">未找到匹配的反应。</p>}
        </div>
      )}
    </dialog>
  )
}
