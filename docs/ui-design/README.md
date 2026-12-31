# 设计文档维护

本目录是交接文档源，不参与游戏、喵仓网页或 APK 构建。

## 文件

- page-notes.txt：279 页逐项人工设计决策，包含布局类型、首层主次、按需内容和重点验收。
- project-profiles.json：18 个项目的视觉方向、场景空间、核心状态和接手注意。
- REFERENCE_REVIEW.md：实际查看的截图及其采用边界。
- layouts.py：文档线框区域语法；页面的玩法和返回契约不在这里实现。
- browser.template.html：离线方案浏览器模板，内嵌数据，无远程字体和运行依赖。
- build_handoff.py：生成逐页数据、本地文档、SVG 线框、总索引和可交接文档包。

## 重新生成

先核对 ui-flow-plan.json 中的工程真实路径。生成器将写入当前已明确列出的 18 个项目的 docs 目录，保留旧文档在各自 docs/archive 中；不会修改业务代码。

在 /Users/linhongyi/Developer/moe-market 运行：

~~~sh
PYTHONDONTWRITEBYTECODE=1 python3 docs/ui-design/build_handoff.py
~~~

结构化数据中 flow、display、actions、gesture、back 保留既有功能语义；design 字段是本版新增布局与验收。修改功能流程时同步调整这些字段，修改表现时更新本目录对应决策，再生成。

首次生成会归档前版文档，后续生成不覆盖已有历史归档。不能把新增目标设计写成实现完成；实际实现状态应由实现者依据证据逐页另行记录。

## 生成输出

- docs/UI_DESIGN_HANDOFF.md：人工维护的总交接说明。
- docs/PRODUCT_PAGE_FLOWS.md、docs/ui-flow-plan.json、docs/ui-flow-plan.html。
- 每个工程 docs/PAGE_FLOW_PLAN.md、docs/ui-design/wireframes/*.svg。
- 每个工程 docs/UI_IMPLEMENTATION_TRACKER.md：首次创建，已有内容不覆盖，供实现者记录现状、负责人和验收证据。
- artifacts/ui-design-handoff-20261231/documentation-manifest.json。
- artifacts/ui-design-handoff-20261231/ui-design-handoff.zip。

文档包保留 Developer 下的相对项目目录结构，跨项目文档链接随目录结构可用；业务源码不在文档包内。

## 检查范围

检查页号覆盖、JSON 与内嵌数据一致、SVG 区域与文件、工程路径与文档链接、方案浏览器筛选与定位、横竖视口无文档阅读器溢出。无名杀文档不运行格式检查。文档检查通过不等于游戏实现、真机触控、安全区或发布验收通过。
