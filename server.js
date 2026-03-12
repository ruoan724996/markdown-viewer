const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// GitHub 配置
const GITHUB_CONFIG = {
    owner: process.env.GITHUB_OWNER || 'ruoan724996',
    repo: process.env.GITHUB_REPO || 'openclaw-workspace',
    branch: process.env.GITHUB_BRANCH || 'main',
    token: process.env.GITHUB_TOKEN || ''  // 公开仓库可选
};

console.log('📂 GitHub 配置:', {
    owner: GITHUB_CONFIG.owner,
    repo: GITHUB_CONFIG.repo,
    branch: GITHUB_CONFIG.branch
});

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 获取目录内容
app.get('/api/list', async (req, res) => {
    const relativePath = req.query.path || '';
    
    try {
        // 构建 GitHub API URL
        let apiUrl = `https://api.github.com/repos/${GITHUB_CONFIG.owner}/${GITHUB_CONFIG.repo}/contents/${relativePath}`;
        if (GITHUB_CONFIG.branch) {
            apiUrl += `?ref=${GITHUB_CONFIG.branch}`;
        }
        
        const headers = {
            'User-Agent': 'Markdown-Viewer'
        };
        
        if (GITHUB_CONFIG.token) {
            headers['Authorization'] = `token ${GITHUB_CONFIG.token}`;
        }
        
        const response = await fetch(apiUrl, { headers });
        
        if (!response.ok) {
            if (response.status === 404) {
                return res.status(404).json({ error: '目录不存在' });
            }
            throw new Error(`GitHub API 错误：${response.status}`);
        }
        
        const data = await response.json();
        
        // 分离文件夹和文件
        const folders = [];
        const files = [];
        
        if (Array.isArray(data)) {
            data.forEach(item => {
                // 跳过隐藏文件和 node_modules
                if (item.name.startsWith('.') || item.name === 'node_modules') {
                    return;
                }
                
                if (item.type === 'dir') {
                    folders.push({
                        name: item.name,
                        path: item.path,
                        type: 'folder'
                    });
                } else if (item.type === 'file' && item.name.endsWith('.md')) {
                    files.push({
                        name: item.name,
                        path: item.path,
                        type: 'file',
                        size: item.size,
                        modified: item.sha  // 使用 SHA 作为版本标识
                    });
                }
            });
        }
        
        // 排序
        folders.sort((a, b) => a.name.localeCompare(b.name));
        files.sort((a, b) => a.name.localeCompare(b.name));
        
        res.json({
            currentPath: relativePath,
            folders,
            files
        });
    } catch (error) {
        console.error('获取目录失败:', error);
        res.status(500).json({ error: '获取目录失败：' + error.message });
    }
});

// 获取 Markdown 文件内容
app.get('/api/file', async (req, res) => {
    const filePath = req.query.path;
    
    if (!filePath) {
        return res.status(400).json({ error: '请提供文件路径' });
    }
    
    try {
        // 构建 GitHub API URL
        let apiUrl = `https://api.github.com/repos/${GITHUB_CONFIG.owner}/${GITHUB_CONFIG.repo}/contents/${filePath}`;
        if (GITHUB_CONFIG.branch) {
            apiUrl += `?ref=${GITHUB_CONFIG.branch}`;
        }
        
        const headers = {
            'User-Agent': 'Markdown-Viewer',
            'Accept': 'application/vnd.github.v3.raw'  // 获取原始内容
        };
        
        if (GITHUB_CONFIG.token) {
            headers['Authorization'] = `token ${GITHUB_CONFIG.token}`;
        }
        
        const response = await fetch(apiUrl, { headers });
        
        if (!response.ok) {
            if (response.status === 404) {
                return res.status(404).json({ error: '文件不存在' });
            }
            throw new Error(`GitHub API 错误：${response.status}`);
        }
        
        const content = await response.text();
        
        res.json({
            name: path.basename(filePath),
            path: filePath,
            content,
            size: content.length,
            modified: new Date().toISOString()
        });
    } catch (error) {
        console.error('获取文件失败:', error);
        res.status(500).json({ error: '获取文件失败：' + error.message });
    }
});

// 下载 Markdown 文件
app.get('/api/download/:path(*)', async (req, res) => {
    const filePath = req.params.path;
    
    try {
        // 构建 GitHub API URL
        let apiUrl = `https://api.github.com/repos/${GITHUB_CONFIG.owner}/${GITHUB_CONFIG.repo}/contents/${filePath}`;
        if (GITHUB_CONFIG.branch) {
            apiUrl += `?ref=${GITHUB_CONFIG.branch}`;
        }
        
        const headers = {
            'User-Agent': 'Markdown-Viewer',
            'Accept': 'application/vnd.github.v3.raw'
        };
        
        if (GITHUB_CONFIG.token) {
            headers['Authorization'] = `token ${GITHUB_CONFIG.token}`;
        }
        
        const response = await fetch(apiUrl, { headers });
        
        if (!response.ok) {
            throw new Error(`GitHub API 错误：${response.status}`);
        }
        
        const content = await response.text();
        const fileName = path.basename(filePath);
        
        res.setHeader('Content-Type', 'text/markdown');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.send(content);
    } catch (error) {
        console.error('下载失败:', error);
        res.status(500).send('下载失败：' + error.message);
    }
});

// 健康检查
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        github: {
            owner: GITHUB_CONFIG.owner,
            repo: GITHUB_CONFIG.repo,
            branch: GITHUB_CONFIG.branch
        }
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════╗
║   📖 Markdown 文件浏览器（GitHub 版）                   ║
║   服务器已启动                                          ║
║   本地访问：http://localhost:${PORT}                     ║
║   GitHub: ${GITHUB_CONFIG.owner}/${GITHUB_CONFIG.repo}@${GITHUB_CONFIG.branch}
╚════════════════════════════════════════════════════════╝
    `);
});
