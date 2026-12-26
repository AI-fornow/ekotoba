# 插画来源与许可

`assets/img/*.svg` 全部来自 **OpenMoji**。

- 项目：<https://openmoji.org/>
- 仓库：<https://github.com/hfg-gmuend/openmoji>
- 版本：15.1.0
- 许可：**CC BY-SA 4.0**（<https://creativecommons.org/licenses/by-sa/4.0/>）
- 版权：© OpenMoji project / HfG Schwäbisch Gmünd（德国施瓦本格明德设计学院）

## 文件名规则

文件名就是 OpenMoji 的 Unicode 十六进制编码，例如：

| 文件 | 含义 |
|---|---|
| `1F431.svg` | 猫（CAT FACE） |
| `26F0.svg` | 山（MOUNTAIN） |
| `1F468-200D-1F3EB.svg` | 组合表情（ZWJ 序列用 `-` 连接） |

编码清单见 `tools/openmoji.json`（OpenMoji 官方元数据，含英文注释和标签）。

## 怎么补图

在词库的 `img` 字段里写 `assets/img/<编码>.svg`，然后运行：

```bash
node tools/fetch-images.mjs          # 只下缺的
node tools/fetch-images.mjs --force  # 全部重下
```

## 署名要求

CC BY-SA 4.0 要求：

1. **署名**：保留上面这段版权说明
2. **相同方式共享**：如果你修改或改编了这些插画并对外分发，改动后的部分也要用 CC BY-SA 4.0

只在自己电脑上用，不构成「分发」，不受上述限制。
