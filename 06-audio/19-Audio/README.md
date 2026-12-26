# 19 · 音效

全部音效由代码合成，没有录音文件。

- `src/audio.js`：入口。`play(类型, 事件)` 触发音效，含限频、声像和危险时的压低。
- `src/foley.js`：短促接触声（锁扣、棘轮、金属撞击、水、闸门、汽笛）。
- `src/dsp.js`：采样级工具；`src/device.js`：音效与音乐共用的音频设备。

检查：`tests/mix.cjs`（时序与静音）、`tests/mix_render.py`（真实战斗回调）、`tests/levels.py`（响度、峰值、直流、接缝）。响度测试只量数字，不能代替试听。
