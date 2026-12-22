# 浪尖飞行社 · WINGTIDE

**[直接开始游戏](https://herz1.github.io/wingtide/)** · 无需登录，浏览器打开即可游玩。建议使用支持 WebGL 2 的 Chrome 或 Edge。

![风车群岛的白隼号](docs/scene/hero.webp)

从风车群岛冲进赤霞峡谷，在极光冰湾和月港霓虹挑战夜赛。四条航线均有镜像布局，每条都有三条近路。可以参加六艇竞速、巡回杯赛、挑战自己的计时影子艇，或在同一台设备上双人分屏。

## 操作

赛艇自动前进。主菜单的设置和操作指南中都有「按键与手感」。键盘和标准手柄可以分别配置，两套触屏布局可按横竖屏独立调整。

| 动作 | 1P | 2P |
| --- | --- | --- |
| 左右转向 | A / D | ← / → |
| 漂移 | 左 Shift | 逗号 |
| 短跳 | X | 句号 |
| 跃浪、空中翻滚 | W | ↑ |
| 刹车 | S | ↓ |
| 推进 | 空格 | 回车 |
| 使用道具 | E | 右 Shift |

转向时按住漂移，蓄力变黄或变橙后松开。松开前短按反方向可触发反打喷射，交替切弯可以连漂。蓄黄后按短跳，落水时自动喷射。触屏可按住漂移键左右滑动。

Esc 暂停。计时赛关闭道具，记录按航线、天气和方向分开保存。成绩和键位保存在当前浏览器。按 T 切换夏日海岸与赤潮警报。赤潮主题为非官方致敬，使用原创赛艇与机甲。

## 开发

使用 Node.js 22 或更高版本。运行 `npm ci` 安装依赖，`npm test` 检查漂移、短跳、按键映射、航线、模拟和音频加载。运行 `npm run build` 从 `src/` 重新生成 `docs/index.html`，无需保留旧网页。字体仍内嵌在网页中，游戏按 `src/media.json` 清单从 `docs/media/` 按需加载音频。可用 `python -m http.server 8080 -d docs` 在本地预览。

## 素材

音楽：魔王魂　[使用规则](https://maou.audio/rule/) · [Handler](https://maou.audio/bgm_cyber02/) · [Speed King](https://maou.audio/bgm_neorock78/) · [Desert journey](https://maou.audio/bgm_neorock79/) · [レーススタート！](https://maou.audio/bgm_cyber01/) · [Hallucination](https://maou.audio/bgm_neorock80/)。音乐仅作为游戏的一部分使用，请勿作为独立素材再分发。

海浪为 transitking 的 [Water Waves](https://opengameart.org/content/water-waves)（CC0）。天空使用 [Poly Haven](https://polyhaven.com/license) 的 Kloofendal 48d Partly Cloudy、Kloppenheim 03、Overcast Soil、Qwantani Dusk 2、Qwantani Night 实拍全景。三维渲染使用 Three.js，队徽与道具采用 Tabler Icons，字体为 Noto Sans SC 和 Barlow Condensed。详见[第三方许可](THIRD_PARTY_NOTICES.md)。
