# AetherLab · 以太实验室

一款计划长期开发的物理、化学与能量模拟沙盒游戏。玩家将组合材料、搭建设备并观察规则交互产生的结果。

当前版本 **v1.0.0**，处于 **Phase 10 · Windows 桌面化与正式发布准备验收**。项目已采用 **MIT License**（见 [LICENSE](LICENSE) 与 [第三方许可声明](THIRD_PARTY_NOTICES.md)），内置原创正式图标、独立无地址栏 Windows 桌面应用启动器与便携发布打包脚本。

![AetherLab v1.0.0 3D 开放世界实拍](docs/screenshots/phase-9-openworld-3d.png)

## 桌面窗口与离线启动

- **独立桌面应用窗口（推荐）**：双击 [scripts/launch-desktop.bat](scripts/launch-desktop.bat)，以无地址栏独立桌面窗口运行 AetherLab；双击 [scripts/install-desktop-shortcut.bat](scripts/install-desktop-shortcut.bat) 可在桌面创建带正式图标的快捷方式。
- **直接离线打开**：双击项目根目录的 **AetherLab.html**（约 1.4 MB），无需 Node.js、无需联网，可单独复制到任意目录游玩。
- **生成 Windows 便携发布包**：双击 [scripts/package-release.bat](scripts/package-release.bat) 或运行 `npm.cmd run package:win`，会在 `dist/release/AetherLab-v1.0.0-win-portable/` 生成可直接分发的便携桌面包。

## 探索模式

打开后点顶部「探索模式」。用 `A`、`D` 或方向键移动，靠近地标后按 `E` 交互。触屏可以按住画面下方的方向按钮。完成河谷供水后进铜矿洞穴，采集铜矿和煤，用冶炼出的铜件打开轨道闸门。

按住部件架上的设备拖进画框，自行决定摆放位置。试运行会反馈配置问题，需要帮助时点「提示」。用键盘时，按 Tab 找到部件、空格选中，然后用方向键移动光标、Enter 放置。

在地图上按空格或点上箭头跳跃，可以边移动边跳。探索进度默认自动持久保存，可在顶部「探索地图」左下/底部手动重置。右上角「自由实验室」可以回到自由画布，「科技树」可消耗探索获得的科技点点亮自宅实验蓝图。[探索说明](docs/ADVENTURE.md)

轨道修好后，在闸门旁按 `E` 进入遗迹，完成接线照明、恒温、定量回收和自动供水后，可从走廊尽头的深层通道进入第三章「深层能源室」。顶部「探索地图」支持查看 4 章进度并在已解锁区域间快速跳转，「发现图鉴」内置图鉴、成就与挑战分页。[遗迹接线台实拍](docs/screenshots/phase-8-ruins-circuit.png) · [深层能源室实拍](docs/screenshots/phase-9-core.png)

## 工作台操作

- 默认选中沙子，按住画布左键即可放下沙子，拖动能连续绘制。右键或橡皮擦除，空气也可用于清除。画笔仅填入空格，便于保留画好的墙体。
- 用墙体画一个 U 形容器，再切换到水或沙子往里面倒。画笔、橡皮和检查工具可按 `B`、`E` 和 `I` 切换。
- 搭容器时可以先暂停。悬空的连通固体恢复运行后会整体下落，底边和相连的支撑柱可托住结构。
- 试试燃烧实验。暂停后用木头画一条短线，在木头边缘的空格放火焰，再继续模拟。也可以用半透明玻璃画一个容器，往里面倒水和油观察分层。
- 选加热或冷却（`H` 或 `C`），在画布上方用温度计图标切换热成像。用笔刷改变水或冰的温度，再运行或单步观察相变。鼠标指向任意格点时，检查器会显示实时温度。
- 画一个容器并倒入水，再加入盐。将催化晶体贴在接触区域，可提高溶解几率。画布右上方的**反应观察**会高亮事件地点，并在检查器记录时间步、坐标和温度。
- 盐溶解后，即使静置也会慢慢扩散到相连的水里。按 `S` 使用**搅拌棒**可加快混合，右侧检查器会显示指针下的盐浓度。
- 加热盐水可让它析出盐并冒出蒸汽。顶部书本图标打开**材料与反应百科**，可以分别搜索规则和科学参考。
- 画布上方提供暂停、继续、单步、0.25× 到 4× 的速度和清空按钮。画布获得指针操作后可按空格暂停，暂停期间仍可绘制。
- 材料库支持中英文搜索。检查器分别显示所选材料的默认属性及当前指针格点的实际材料。底栏显示当前步数、粒子数、FPS 与 TPS。
- 可以收起左右面板，再用顶部对应按钮展开。设置里可以切换网格和坐标标尺，支持全屏的浏览器可切换全屏。
- 通过顶部的**新建世界**选择空白世界、沙与水、盐水扩散或热与相变。新建和读取后先暂停，可单步或继续。
- **保存世界**可写入当前浏览器，也可导出可分享的 `.aetherlab.json`。**打开世界**可以读取、导出、删除本地存档或导入文件。相机按钮下载当前画布 PNG。
- 用 `L` 画直线，用 `R` 画矩形轮廓，用 `V` 拖出选区。复制选区后，将指针移到目标格，按 `Ctrl+V`，也可点击粘贴按钮。用 `Ctrl+Z` 撤销，用 `Ctrl+Shift+Z` 重做。
- **实验记录**追踪粒子数、材料平均温度和累计反应数。样本和备注会随场景一起保存。操作细节和格式限制见 [场景存档](docs/SCENES.md)。

## 开发与测试

1. 首次双击 [scripts/setup.bat](scripts/setup.bat)。已有 Node.js 24+ 和 npm 时会直接安装项目依赖。工具缺失时，脚本会下载并校验官方便携版 Node.js 至本项目的 `.tools/`。
2. 双击 [scripts/start-dev.bat](scripts/start-dev.bat)，访问 [http://127.0.0.1:5173](http://127.0.0.1:5173)。页面应显示 AetherLab 工作台和版本号。
3. 双击 [scripts/run-tests.bat](scripts/run-tests.bat)运行单元测试。双击 [scripts/build.bat](scripts/build.bat)生成生产构建和离线 HTML，再双击 [scripts/start-preview.bat](scripts/start-preview.bat)访问 [http://127.0.0.1:4173](http://127.0.0.1:4173)。

首次准备需要网络。重新安装依赖前请关闭正在运行的 AetherLab 开发或预览窗口，避免 Windows 锁住依赖文件。服务仅绑定本机，关闭命令窗口可停止服务。端口占用时脚本会报告错误，请先关闭该端口上的已有服务。PowerShell 若限制运行本地脚本，可通过 [Node.js 官方下载](https://nodejs.org/en/download)获得带 npm 的 Node.js 24，并在新终端中执行下方命令。

## 命令行

需要在当前终端能找到 Node.js 24+ 和 npm。通过脚本准备便携环境后，可在项目根目录的 PowerShell 执行 `$env:Path = "$(Join-Path $PWD '.tools/node');$env:Path"`。

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run check
```

`check` 依次运行 Lint、单元测试和生产构建，构建前会执行 TypeScript 检查。浏览器测试需要先构建应用，并使用已安装的 Edge 或 Playwright Chromium。命令详见 [测试说明](docs/TESTING.md)。

## 项目结构

- `src/app/` 应用入口与工作台状态。
- `src/adventure/` 河谷地图、任务进度、发现图鉴和分离装置。
- `src/engine/` 网格状态、材料规则与固定模拟时钟。参见[物理规则](docs/PHYSICS.md)。
- `src/rendering/` 将世界状态写入 Canvas 2D 的批量渲染。
- `src/storage/` 场景文件编解码、验证和浏览器存档。
- `src/workbench/` 材料目录、工具、视图、设置与画布坐标换算。
- `src/styles/` 当前主题变量与基础样式。
- `tests/` Vitest 单元测试和物理基准，以及 Playwright 浏览器测试。参见[性能记录](docs/PERFORMANCE.md)。
- `scripts/` Windows 环境准备、启动、测试、构建与预览入口。
- `docs/` [产品愿景](docs/PRODUCT_SPEC.md)、[阶段计划](docs/PROJECT_PLAN.md)、[路线图](docs/ROADMAP.md)、[当前状态](docs/PROJECT_STATUS.md)和[技术架构](docs/ARCHITECTURE.md)。

技术栈为 React、TypeScript、Vite、原生 CSS 与 Lucide 图标（ISC）。未来的物理与化学将采用面向游戏的简化模型，并在实现时注明参数和假设。

基础材料、化学模型、燃烧与相变规则见 [材料表](docs/MATERIALS.md)、[盐水实验规则](docs/CHEMISTRY.md)、[反应说明](docs/REACTIONS.md)和 [温度系统](docs/THERMAL.md)。
