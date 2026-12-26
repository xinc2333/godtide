# 18 · 音乐

全部配乐在浏览器里现场合成，没有音频文件。

- `src/music.js`：入口。读取跑局状态，决定场景、紧张度、压低和低血滤波；`follow(run)` 每帧调用一次。
- `src/score.js`：步进音序器。提前约 0.24 秒写音符，场景在半小节或小节线上切换。`LEVEL` 是总音量。
- `src/scenes.js`：乐谱。D 弗里几亚，动机为 D A 降B A F 降E D；各场景的速度、鼓型、和声与分层音量都在这里。
- `src/instruments.js`：乐器样本（弦、玻璃、金属、鼓、低音、汽笛、水声）与隧道混响，首次操作后分片生成。

检查：`19-Audio/tests/mix.cjs`、`mix_render.py`、`levels.py`。
