# dsh-nailong-fly（奶龙快飞）

> 一个 DeepSeek Harness (dsh) Web 客户端小游戏插件 —— **仅供娱乐，搞抽象，图一乐**。

![奶龙快飞游戏截图](assets/screenshot.png)

## 这是什么

奶龙快飞是塞在 dsh 输入框上方的一个小游戏：一只胖乎乎的奶龙在管道之间穿梭，旁边还有一条和「目标」栏同排的进度条。

⚠️ **本项目纯属娱乐 / 整活**：它不承载任何严肃功能，就是为了让你在等 agent 回复的时候能点开玩两下、放松一下。请勿过度解读，别指望它能提高生产力。

## 功能

- 🐉 **奶龙快飞**：Flappy Bird 玩法，小鸟换成了奶龙贴图。
- 📊 **段位进度条**：得分从「梁子」一路冲向「梁圣」（梁子 → 梁者 → 梁士 → 梁师 → 梁王 → 梁圣），进度条同步反映最佳分进度。
- ▶ **带播放键**：agent 回复期间进度条出现，点 ▶ 展开游戏；游戏收回后进度条依然保留。
- 💾 **最佳分持久化**：最佳分存于 localStorage，重开不丢。

## 安装

### 方式一：固定版本（推荐）

```bash
dsh plugin --profile web add https://github.com/cds007/dsh-nailong-fly/archive/refs/tags/v1.0.0.tar.gz
```

### 方式二：跟踪默认分支（不固定版本）

```bash
dsh plugin --profile web add github:cds007/dsh-nailong-fly
```

装完后 DSH 会自动把插件加进 profile 的 `dsh.profile.bundles`（无需手动改配置），**重启 `dsh web` 并强刷浏览器（Ctrl+F5）** 生效。

## 玩法

- 点击 / 空格 / ↑：奶龙振翅起飞。
- 穿过管道 +1 分；撞柱或撞地结束（碰到天花板不会死，只会停住）。
- 结束面板显示得分、段位、最佳，可「再来一局」。

## 结构

| 文件 | 作用 |
|---|---|
| `cordis.patch.yml` | 挂载插件行（loader insert） |
| `lib/index.js` | 服务端半边（无操作，保证 loader 可应用） |
| `lib/client.js` | 客户端 bundle：奶龙贴图 + 游戏逻辑 + 进度条 |
| `assets/screenshot.png` | README 截图 |

## 版权声明

奶龙（NaiLong）是版权方持有的授权 IP。本项目为**粉丝向的娱乐 / 恶搞用途**，贴图仅用于个人玩耍，**请勿商用**。如版权方要求删除，会立即配合下架。

## License

[MIT](LICENSE)
