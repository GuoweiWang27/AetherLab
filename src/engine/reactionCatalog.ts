export const reactionCatalog = {
  'salt-dissolves': { name: '盐的溶解', kind: 'solution', reference: '盐溶于水是形成溶液的物理过程。搅拌有助于混合并促进溶解。', model: '盐接触水或未饱和的盐水时，可转入液体。相邻水格会逐步交换溶解盐。升温、搅拌或邻近催化晶体会提高溶解几率。' },
  'brine-crystallizes': { name: '盐水蒸发结晶', kind: 'solution', reference: '水分蒸发可使溶液浓缩并析出盐。', model: '盐水达到 112 °C 且上方有空格时，可析出盐并在上方生成一格蒸汽。' },
  'wood-ignites': { name: '木头点燃', kind: 'combustion', reference: '燃烧是放热的氧化过程。', model: '木头遇火可点燃，燃尽留下灰烬。邻近氧气可促进点燃。' },
  'oil-ignites': { name: '油点燃', kind: 'combustion', reference: '可燃液体的实际燃烧取决于许多条件。', model: '油遇火可点燃，最终转成烟雾。' },
  'oxygen-feeds-fire': { name: '燃烧消耗氧气', kind: 'combustion', reference: '氧气可以参与氧化反应。', model: '燃烧时，邻接的显式氧气格有一定几率被消耗。' },
  'water-douses-fire': { name: '接触灭火', kind: 'combustion', reference: '灭火方式取决于燃料和环境。', model: '在本模拟中，水接触火焰或燃烧格时优先执行灭火。' },
  'water-freezes': { name: '水冻结', kind: 'phase', reference: '冻结是从液态转变为固态。', model: '水降至 −2 °C 或以下时变成冰。' },
  'ice-melts': { name: '冰融化', kind: 'phase', reference: '融化是从固态转变为液态。', model: '冰升至 2 °C 或以上时变成水。' },
  'water-vaporizes': { name: '水汽化', kind: 'phase', reference: '汽化是从液态转变为气态。', model: '水升至 102 °C 或以上时变成蒸汽。' },
  'steam-condenses': { name: '蒸汽凝结', kind: 'phase', reference: '凝结是从气态转变为液态。', model: '蒸汽降至 94 °C 或以下时变成水。' },
  'lava-solidifies': { name: '熔岩凝固', kind: 'phase', reference: '熔融岩石冷却后可形成固体岩石。', model: '熔岩降至 690 °C 或以下时变成石头。' },
} as const

export type ReactionId = keyof typeof reactionCatalog

export const reactionCodes = { solution: 1, combustion: 2, phase: 3, catalyst: 4, stirring: 5 } as const

export const reactionLegend = [
  { code: reactionCodes.solution, name: '溶解与结晶', color: '#cf9aff' },
  { code: reactionCodes.catalyst, name: '催化加速', color: '#78f1c8' },
  { code: reactionCodes.stirring, name: '搅拌加速', color: '#5fd8ff' },
  { code: reactionCodes.combustion, name: '燃烧与灭火', color: '#ffae63' },
  { code: reactionCodes.phase, name: '相变', color: '#82baff' },
] as const
