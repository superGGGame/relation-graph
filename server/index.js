const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const fs = require('fs-extra');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// 日志中间件
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const DATA_DIR = path.join(__dirname, 'data');
fs.ensureDirSync(DATA_DIR);

// 缓存对象，存储当前打开的图谱数据
// key: graphId, value: { data: object, lastSaved: number }
const graphCache = new Map();

// 定时保存缓存到文件
setInterval(() => {
  for (const [graphId, cache] of graphCache.entries()) {
    const filePath = path.join(DATA_DIR, `${graphId}.json`);
    fs.writeJsonSync(filePath, cache.data);
    console.log(`Auto-saved graph: ${graphId}`);
  }
}, 30000); // 每30秒保存一次

// 获取所有图谱列表
app.get('/api/graphs', async (req, res) => {
  try {
    const files = await fs.readdir(DATA_DIR);
    const graphs = await Promise.all(
      files
        .filter(f => f.endsWith('.json'))
        .map(async f => {
          const content = await fs.readJson(path.join(DATA_DIR, f));
          return {
            id: content.id,
            name: content.name,
            desc: content.desc,
            icon: content.iconName || 'Connection',
            // 不返回完整数据以节省带宽
          };
        })
    );
    res.json(graphs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to list graphs' });
  }
});

// 获取单个图谱详情
app.get('/api/graphs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    if (graphCache.has(id)) {
      return res.json(graphCache.get(id).data);
    }
    const filePath = path.join(DATA_DIR, `${id}.json`);
    if (await fs.pathExists(filePath)) {
      const data = await fs.readJson(filePath);
      graphCache.set(id, { data, lastSaved: Date.now() });
      res.json(data);
    } else {
      res.status(404).json({ error: 'Graph not found' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Failed to load graph' });
  }
});

// 创建新图谱
app.post('/api/graphs', async (req, res) => {
  const { name, desc, iconName } = req.body;
  const id = `graph_${Date.now()}`;
  const newGraph = {
    id,
    name,
    desc,
    iconName,
    data: {
      nodes: [],
      links: [],
      categories: [{ name: '默认分类' }]
    }
  };

  try {
    const filePath = path.join(DATA_DIR, `${id}.json`);
    await fs.writeJson(filePath, newGraph);
    graphCache.set(id, { data: newGraph, lastSaved: Date.now() });
    res.json(newGraph);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create graph' });
  }
});

// 删除图谱
app.delete('/api/graphs/:id', async (req, res) => {
  const { id } = req.params;
  console.log(`Attempting to delete graph with ID: ${id}`);
  try {
    const filePath = path.join(DATA_DIR, `${id}.json`);
    console.log(`Checking file path: ${filePath}`);
    
    // 删除文件
    if (await fs.pathExists(filePath)) {
      await fs.remove(filePath);
      console.log(`File ${filePath} deleted successfully`);
    } else {
      console.warn(`File ${filePath} NOT FOUND`);
      return res.status(404).json({ error: `Graph file ${id}.json not found at ${filePath}` });
    }
    
    // 清除缓存
    if (graphCache.has(id)) {
      graphCache.delete(id);
    }
    
    // 通知所有正在编辑该图谱的客户端关闭连接
    wss.clients.forEach(client => {
      if (client.graphId === id && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ type: 'GRAPH_DELETED', data: { id } }));
        client.close();
      }
    });

    res.json({ success: true, message: `Graph ${id} deleted` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete graph' });
  }
});

// WebSocket 处理
wss.on('connection', (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const graphId = url.searchParams.get('graphId');

  if (!graphId) {
    ws.close();
    return;
  }

  console.log(`Client connected to graph: ${graphId}`);

  ws.on('message', (message) => {
    try {
      const payload = JSON.parse(message);
      const { type, data } = payload;

      // 更新缓存
      if (graphCache.has(graphId)) {
        const cache = graphCache.get(graphId);
        if (type === 'UPDATE_GRAPH_DATA') {
          cache.data.data = data;
          cache.lastSaved = Date.now();
        }

        // 广播给同一图谱的其他客户端
        wss.clients.forEach(client => {
          if (client !== ws && client.readyState === WebSocket.OPEN && client.graphId === graphId) {
            client.send(JSON.stringify(payload));
          }
        });
      }
    } catch (err) {
      console.error('WS Message Error:', err);
    }
  });

  // 将 graphId 挂载到 ws 实例上方便广播
  ws.graphId = graphId;

  ws.on('close', () => {
    console.log(`Client disconnected from graph: ${graphId}`);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
