# 桌面运镜 · Desktop Camera

给软件演示和编程录屏加上跟随操作的镜头。双击前推近图标，窗口打开时迅速拉开，改完代码横移到预览，最后稳稳留在成品上。

这是从《Codex 启动动画》创作短片中提取的 Codex Skill。原片在 1920 × 1080 的电脑桌面上取景，输出 1080 × 1920、60 fps 的竖屏视频。应用窗口保持原来的横向比例。

## 安装

把整个仓库克隆到个人技能目录，文件夹名保留为 `desktop-camera`。如果已经安装过，先检查原目录，保留自己的修改。

**Windows PowerShell**

```powershell
$root = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $HOME '.codex' }
git clone https://github.com/xiaoyuan041013-collab/desktop-camera.git (Join-Path $root 'skills/desktop-camera')
```

**macOS 或 Linux**

```sh
git clone https://github.com/xiaoyuan041013-collab/desktop-camera.git "${CODEX_HOME:-$HOME/.codex}/skills/desktop-camera"
```

在 Codex 中新开对话，附上录屏或打开工程，输入 `$desktop-camera` 调用。如果列表里暂时看不到，重新启动 Codex。

## 试一次

> 用 $desktop-camera 把这段编程录屏剪成竖屏短片。双击时拉开到整个窗口，输入代码时保持当前行清晰，运行后移到右侧预览。结尾留够时间看完整效果。保留桌面比例和原声。

已知操作时间时可以写得更具体。

> 用 $desktop-camera 给这段 8 秒演示运镜。1.10 秒和 1.26 秒双击图标，2 秒开始展示结果，之后保持窗口完整入镜。

## 在自己的渲染器中使用

[镜头模块](scripts/camera.mjs) 不依赖第三方包。内置轨迹包含原片的 39 个关键帧。换一段录屏时，需要根据新素材的点击时间、窗口坐标和反馈位置重新排镜头。模块负责取景与渲染，录屏、事件标注和视频编码由调用方完成。

在仓库根目录运行以下命令，可以用 Node.js 查看第 0.9 秒的镜头参数。

```sh
node --input-type=module -e "import { makeTrack } from './scripts/camera.mjs'; console.log(makeTrack()(0.9))"
```

每个关键帧依次填写时间（秒）、焦点 X、焦点 Y、可见桌面宽度、偏航角、俯仰角、横滚角和边缘虚化强度。坐标原点在桌面左上角，可见宽度越小，取景越近。

在浏览器中，准备一张绘有桌面首帧的源画布 `stage` 和一张独立的输出画布 `out`。输出画布需要支持 WebGL 2。下面的示例使用原始轨迹。

```js
import { createCamera, diaryCues } from './scripts/camera.mjs'

const fps = 60
const camera = createCamera(out, stage, {
  cues: diaryCues,
  size: [1920, 1080],
  fps
})

for (let frame = 0; frame < 30 * fps; frame++) {
  const t = frame / fps
  await drawDesktop(stage, t)
  camera.draw(t)
  await encodeFrame(out, frame)
}
camera.dispose()
```

`drawDesktop` 和 `encodeFrame` 由你的工程提供。详细的推拉节奏、取景公式和自定义轨迹示例见 [SKILL.md](SKILL.md)。仓库仅包含技能、镜头模块和说明，不包含原片或桌面素材。
