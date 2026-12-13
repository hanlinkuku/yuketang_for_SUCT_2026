# 续听 · 长江雨课堂学习空间

按左侧目录顺序连续播放未完成的视频，跳过已完成项、讨论和考试。面板显示播放进度和下一节标题，支持静音、折叠和 1～2 倍速。

[安装脚本 v2.0.0](https://raw.githubusercontent.com/hanlinkuku/yuketang_for_SUCT_2026/main/%E9%95%BF%E6%B1%9F%E9%9B%A8%E8%AF%BE%E5%A0%82%E5%88%B7%E8%AF%BEfor_SCUT.user.js) · [安装 Tampermonkey](https://www.tampermonkey.net/)

## 使用

1. 安装 Tampermonkey，点击上方「安装脚本」并确认。已安装旧版或其他连播脚本时，请先停用它们。
2. 进入长江雨课堂「学习空间」，打开一节视频，展开左侧目录并清空搜索框。
3. 点击右下角「开始」。默认静音、1 倍速，从当前视频向后播放。若当前视频已完成，会直接跳到下一条未完成的视频。

请用面板上的「暂停」中断连播。直接暂停播放器可能触发自动恢复。到达目录末尾后脚本会停止，刷新页面后需重新开始。

## 适配范围

适用于新版学习空间的 `/ai-workspace/lms-graph/…/video/…` 页面。旧版 studentLog 和 pro/lms 页面请使用 [原版脚本](https://github.com/hanlinkuku/yuketang_for_SUCT_2026/tree/98138674e58fb99b4877329643a529e959214545)。

## 测试

在仓库根目录运行 `node flow.test.cjs`，模拟检查跳过已完成和锁定条目、过滤非视频内容、切课、暂停恢复及目录结束。

2026-12-13 在 Edge 上实测了 v1.1.0 的同章连播。v2.0.0 重写了面板和播放控制逻辑，目前通过了本地模拟测试。

## 来源

本项目基于 RHzzz 的 [yuketang_for_SUCT](https://github.com/RHzzz666/yuketang_for_SUCT)，功能设计参考了风之子的《雨课堂刷课助手》v3.0.2（GPL3）。
