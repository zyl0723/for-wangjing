# 王婧的圣诞夜 · 2026

一份写给 **王婧** 的圣诞小礼物。纯静态网页，无框架、无外部 CDN、无追踪脚本；首次打开后所有字体和插画都已加载，微信、Safari、Chrome 手机浏览器都可以直接打开。

- **在线网址**：<https://zyl0723.github.io/for-wangjing/>
- **直接打开最后一幕**：<https://zyl0723.github.io/for-wangjing/#/tree>
- **分幕直达**：
  - 封面：<https://zyl0723.github.io/for-wangjing/>
  - 初雪：<https://zyl0723.github.io/for-wangjing/#/snow>
  - 来信：<https://zyl0723.github.io/for-wangjing/#/letter>
  - 圣诞树：<https://zyl0723.github.io/for-wangjing/#/tree>

## 四幕互动

1. **封面 · 王婧的圣诞夜**  
   礼盒躺在金色的光里，点一下拆开礼物。
2. **初雪 · 把冬天摇一摇**  
   点一下雪景球，雪会落下来；连续摇三次，收下三句悄悄话，然后才出现“去读一封信”。
3. **来信 · 见字如面**  
   轻点信封上的火漆印，信封打开，信纸展开，再出现“去看你的圣诞树”。
4. **圣诞树 · 点亮这个夜晚**  
   点树顶星星或“点亮圣诞树”，彩灯、挂球和 6 只奶娃依次出现；奶娃按经典的 1-2-3 三排对称排列，每一只都可以点击，会轻轻摇一摇并说出自己的祝福。最后是写给王婧的“圣诞快乐”。

右上角的 **音乐** 按钮是可选开关：打开后会播放一段用 Web Audio 合成的八音盒版《Jingle Bells》，不依赖任何音频文件。灯光点亮时，如果音乐没开，按钮会轻轻发光提醒。

## 奶娃抠图

`assets/img/naowa.png` 是从提供的三格参考图中抠出的透明 PNG（318 × 624），不是直接裁切：

- 取中间奶油色纯背景版本，颜色空间距离得到初始轮廓；
- 保留最大连通主体、填掉内部空洞；
- 在 2–3 像素边缘带内，用邻近确定前景色做局部去混合，恢复边缘 alpha；
- 去奶油色边缘污染后再裁切，放在深绿、酒红、白色背景上检查过边缘。

页面里所有奶娃挂件都复用这一张透明图，通过左右成对镜像和轻微的摇摆动画，统一挂在三排对称的位置上。

## 文件结构

```text
.
├─ index.html                 # 四幕内容、信封/雪景球/圣诞树插画
├─ css/style.css              # 全部样式与动效
├─ js/main.js                 # 路由、雪、音乐盒、交互
├─ assets/
│  ├─ fonts/                  # 四个 woff2 子集字体 + OFL 授权文本
│  └─ img/
│     ├─ naowa.png            # 奶娃透明抠图
│     ├─ tree.svg             # 圣诞树插画
│     ├─ forest.svg           # 背景森林
│     ├─ og-cover.png         # 分享封面（1200×630）
│     ├─ favicon-32.png
│     ├─ favicon-64.png
│     └─ apple-touch-icon.png
├─ .nojekyll
└─ README.md
```

## 想自己改文案

- **名字、信、树上的祝福**：在 `index.html` 里搜索“王婧”“亲爱的王婧”“data-wish”。
- **雪景球的三句悄悄话**：`js/main.js` 里的 `SNOW_MESSAGES`。
- **颜色和字号**：`css/style.css` 顶部的 `:root` CSS 变量。
- **落款**：`index.html` 中信纸末尾的“一个永远站在你这边的朋友”。
- **奶娃图片**：直接替换 `assets/img/naowa.png` 即可，建议保持透明背景和竖向比例。

> 中文字体 `LXGW WenKai` 是霞鹜文楷的**子集**（只包含页面当前用到的汉字，以减小体积）。改文案后若遇到某个新字显示成系统楷体/宋体，属于字体子集未覆盖，功能不受影响；想保持完全一致，可用完整版字体和 `fonttools` 重新生成子集字体。

## 本地预览

直接双击 `index.html` 可以查看核心内容；想测试完整的 URL 路由，建议在目录里起一个本地静态服务器：

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

然后访问 `http://127.0.0.1:8765/`。

## 发布

站点放在仓库根目录，`main` 分支的根目录就是 GitHub Pages 的发布源。修改后：

```powershell
git add .
git commit -m "update Christmas card for Wang Jing"
git push
```

页面带有 `noindex, nofollow`，不会被搜索引擎收录；如果希望它公开可搜索，删掉 `index.html` 里的 robots 那一行即可。

## 字体授权

- 霞鹜文楷 LXGW WenKai：SIL Open Font License 1.1，见 `assets/fonts/OFL-LXGWWenKai.txt`
- Cormorant Garamond：SIL Open Font License 1.1，见 `assets/fonts/OFL-CormorantGaramond.txt`
- 曲调《Jingle Bells》为公有领域作品，页面里的编曲由 Web Audio 即时合成。
- 奶娃图片来自你提供的参考图；其余圣诞树插画、雪景球、礼盒、信封与代码均在仓库内手工实现。

---

愿你被爱，也自由。Merry Christmas, Jing. ✦
