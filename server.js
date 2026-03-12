const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 工作空间根目录
const WORKSPACE_ROOT = process.env.WORKSPACE_ROOT || '/Users/tianfch/.openclaw/workspace';

console.log('📂 工作空间根目录:', WORKSPACE_ROOT);

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 获取目录内容
app.get('/api/list', (req, res) => {
    const relativePath = req.query.path || '';
    const fullPath = path.join(WORKSPACE_ROOT, relativePath);
    
    // 安全检查：防止目录遍历攻击
    if (!fullPath.startsWith(WORKSPACE_ROOT)) {
        return res.status(403).json({ error: '禁止访问此目录' });
    }
    
    if (!fs.existsSync(fullPath)) {
        return res.status(404).json({ error: '目录不存在' });
    }
    
    try {
        const items = fs.readdirSync(fullPath, { withFileTypes: true });
        
        // 分离文件夹和文件
        const folders = [];
        const files = [];
        
        items.forEach(item => {
            // 跳过隐藏文件和 node_modules
            if (item.name.startsWith('.') || item.name === 'node_modules') {
                return;
            }
            
            const itemPath = path.join(relativePath, item.name);
            
            if (item.isDirectory()) {
                folders.push({
                    name: item.name,
                    path: itemPath,
                    type: 'folder'
                });
            } else if (item.isFile() && item.name.endsWith('.md')) {
                const stats = fs.statSync(fullPath + '/' + item.name);
                files.push({
                    name: item.name,
                    path: itemPath,
                    type: 'file',
                    size: stats.size,
                    modified: stats.mtime
                });
            }
        });
        
        // 文件夹按字母排序，文件也按字母排序
        folders.sort((a, b) => a.name.localeCompare(b.name));
        files.sort((a, b) => a.name.localeCompare(b.name));
        
        res.json({
            currentPath: relativePath,
            folders,
            files
        });
    } catch (error) {
        console.error('读取目录失败:', error);
        res.status(500).json({ error: '读取目录失败' });
    }
});

// 获取 Markdown 文件内容
app.get('/api/file', (req, res) => {
    const filePath = req.query.path;
    
    if (!filePath) {
        return res.status(400).json({ error: '请提供文件路径' });
    }
    
    const fullPath = path.join(WORKSPACE_ROOT, filePath);
    
    // 安全检查
    if (!fullPath.startsWith(WORKSPACE_ROOT)) {
        return res.status(403).json({ error: '禁止访问此文件' });
    }
    
    if (!fs.existsSync(fullPath)) {
        return res.status(404).json({ error: '文件不存在' });
    }
    
    try {
        const content = fs.readFileSync(fullPath, 'utf-8');
        const stats = fs.statSync(fullPath);
        
        res.json({
            name: path.basename(filePath),
            path: filePath,
            content,
            size: stats.size,
            modified: stats.mtime
        });
    } catch (error) {
        console.error('读取文件失败:', error);
        res.status(500).json({ error: '读取文件失败' });
    }
});

// 下载 Markdown 文件
app.get('/api/download/:path(*)', (req, res) => {
    const filePath = req.params.path;
    const fullPath = path.join(WORKSPACE_ROOT, filePath);
    
    // 安全检查
    if (!fullPath.startsWith(WORKSPACE_ROOT)) {
        return res.status(403).send('禁止访问此文件');
    }
    
    if (!fs.existsSync(fullPath)) {
        return res.status(404).send('文件不存在');
    }
    
    res.download(fullPath);
});

// 健康检查
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        workspace: WORKSPACE_ROOT
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════╗
║   📖 Markdown 文件浏览器                                ║
║   服务器已启动                                          ║
║   本地访问：http://localhost:${PORT}                     ║
║   工作空间：${WORKSPACE_ROOT}
╚════════════════════════════════════════════════════════╝
    `);
});
