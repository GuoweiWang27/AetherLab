# 会话交接

v0.9.0 · Phase 9 2D 俯视角开放世界探索 · `develop`。稳定分支 `main` 对应已验收并标记的 `v0.8.8`。

探索模式已全面升级为 `2400 × 1800` 俯视角连续 2D 开放世界（`src/adventure/OpenWorld.tsx`、`openWorldData.ts`、`openWorldState.ts`、`openWorldRenderer.ts`、`HomeWorkshopDialog.tsx`、`OpenWorldMapDialog.tsx`）：
- **五大无缝生态区**：中央自宅基地、北方星穹观测高地（数学）、东方铜矿与地热谷（物理）、南方盐碱湿地与温室（化学）、西方古代遗迹深谷（自动化）。
- **高自由度探索**：`WASD` / 方向键 8 方向自由漫游、`Shift` 疾跑、战争迷雾、右上角实时小地图、`M` 键全景迷雾地图（支持点击已发现地标快速传送与手动重置）。
- **自由采集 + 自宅建造**：14 处野外自然资源点（6 种材料），21 座无强制先后顺序的野外实验装置（复用全部蒸馏、熔炼、拖拽直流电路、温控、供水、脉冲、数学、化学与配电实验台），修复即获 +1 科技点并点亮周围大片迷雾；回到自宅工坊可用材料 + 科技点亲手在庭院建造 6 座可见设施。

体验入口为项目根目录可直接双击的 `AetherLab.html`。当前 Vitest 96/96、Edge 23/23、Lint、TypeScript 与离线构建全部通过，等待用户验收。[开放世界实拍](screenshots/phase-9-openworld.png)
