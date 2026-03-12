# 📖 Markdown 文件浏览器

手机端友好的 Markdown 文件浏览工具。

## 功能特点

- ✅ 手机端适配，触摸友好
- ✅ 文件夹导航
- ✅ Markdown 渲染（标题、列表、代码块、表格等）
- ✅ 文件下载
- ✅ 加载状态提示
- ✅ 简洁界面

## 本地开发

```bash
# 安装依赖
npm install

# 启动服务
npm start

# 访问
http://localhost:3000
```

## 部署到 Railway

1. 在 Railway 创建新项目
2. 连接此 GitHub 仓库
3. 配置环境变量（如需要）
4. 自动部署

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `WORKSPACE_ROOT` | Markdown 文件根目录 | `/Users/tianfch/.openclaw/workspace` |
| `PORT` | 服务端口 | `3000` |

## 技术栈

- **前端:** HTML + CSS + JavaScript
- **Markdown 渲染:** marked.js
- **后端:** Node.js + Express
- **部署:** Railway
