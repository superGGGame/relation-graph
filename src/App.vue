<template>
  <el-container class="layout-container">
    <!-- Graph Details Drawer (Top Sheet) -->
    <Transition name="m3-modal-fade">
      <div class="m3-modal-overlay" v-if="showDetailsDrawer" @click="showDetailsDrawer = false"></div>
    </Transition>
    <Transition name="m3-top-sheet">
      <div class="m3-top-sheet m3-elevation-3" v-if="showDetailsDrawer">
        <div class="drawer-header">
          <div class="m3-title-large">图谱详情</div>
          <button class="icon-button m3-ripple" @click="showDetailsDrawer = false">
            <el-icon><Minus /></el-icon>
          </button>
        </div>
        <div class="drawer-content custom-scrollbar">
          <div class="graph-details-card m3-surface-variant">
            <div class="details-icon">
              <el-icon :size="48" color="var(--m3-primary)"><component :is="currentGraphIcon" /></el-icon>
            </div>
            <div class="details-text">
              <h2 class="m3-headline-small">{{ currentGraphName }}</h2>
              <p class="m3-body-large">{{ currentGraphDesc }}</p>
            </div>
          </div>
          
          <div class="details-stats">
            <div class="stat-item">
              <span class="m3-label-medium">节点数量</span>
              <span class="m3-display-small">{{ graphData.nodes.length }}</span>
            </div>
            <div class="stat-item">
              <span class="m3-label-medium">关系数量</span>
              <span class="m3-display-small">{{ graphData.links.length }}</span>
            </div>
            <div class="stat-item">
              <span class="m3-label-medium">分类数量</span>
              <span class="m3-display-small">{{ graphData.categories.length }}</span>
            </div>
          </div>

                    <!-- Delete Graph Action -->
          <div class="graph-actions-section" style="margin-top: 16px; padding: 0 16px;">
            <el-button 
              type="danger" 
              class="m3-button-filled danger" 
              style="width: 100%;" 
              :icon="Delete"
              @click="handleDeleteGraph"
            >
              删除当前图谱
            </el-button>
            <p class="m3-body-small" style="color: var(--m3-error); margin-top: 8px; text-align: center;">
              * 注意：此操作不可逆，将永久删除该图谱文件
            </p>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Graph Selection Drawer (Top Sheet) -->
    <Transition name="m3-modal-fade">
      <div class="m3-modal-overlay" v-if="showGraphDrawer" @click="showGraphDrawer = false"></div>
    </Transition>
    <Transition name="m3-top-sheet">
      <div class="m3-top-sheet m3-elevation-3" v-if="showGraphDrawer">
        <div class="drawer-header">
          <div class="m3-title-large">选择图谱</div>
          <button class="icon-button m3-ripple" @click="showGraphDrawer = false">
            <el-icon><Minus /></el-icon>
          </button>
        </div>
        <div class="drawer-content custom-scrollbar">
          <div class="graph-options-grid">
            <div 
              v-for="graph in graphList" 
              :key="graph.id"
              class="graph-option-card m3-state-layer m3-ripple"
              :class="{ active: currentGraphId === graph.id }"
              @click="switchGraph(graph.id)"
            >
              <div class="graph-icon-box">
                <el-icon :size="28"><component :is="graph.icon" /></el-icon>
              </div>
              <div class="graph-info">
                <div class="graph-name m3-title-medium">{{ graph.name }}</div>
                <div class="graph-desc m3-body-small">{{ graph.desc }}</div>
              </div>
              <div class="active-indicator" v-if="currentGraphId === graph.id">
                <el-icon><Check /></el-icon>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Material 3 Top App Bar -->
    <el-header class="m3-top-app-bar">
      <div class="logo">
        <div class="icon-container m3-ripple" @click="showDetailsDrawer = true" title="查看图谱详情">
          <el-icon><Share /></el-icon>
        </div>
        <span class="m3-title-large">{{ currentGraphName }}</span>
      </div>
      <div class="controls">
        <button class="m3-icon-button-filled m3-ripple" @click="showGraphDrawer = true" title="切换图谱">
          <el-icon><Menu /></el-icon>
        </button>
        <div class="theme-switch-container m3-ripple" @click="isDark = !isDark; toggleTheme(isDark)">
          <el-icon :size="24">
            <Moon v-if="!isDark" />
            <Sunny v-else />
          </el-icon>
        </div>
        <el-button class="m3-button-tonal" @click="showCreateDialog = true" :icon="Plus">创建</el-button>
        <!-- <el-button class="m3-button-tonal" @click="exportData" :icon="Download">导出</el-button>
        <el-button class="m3-button-tonal" @click="importData" :icon="Upload">导入</el-button>
        <input type="file" ref="fileInput" style="display: none" accept=".txt" @change="handleFileChange" /> -->
      </div>
    </el-header>

    <!-- Create Graph Dialog -->
    <el-dialog
      v-model="showCreateDialog"
      title="创建新关系图"
      width="400px"
      class="m3-dialog"
      :show-close="false"
    >
      <div class="m3-text-field">
        <label class="m3-label-small">图谱名称</label>
        <input v-model="createForm.name" placeholder="输入图谱名称" />
      </div>
      <div class="m3-text-field" style="margin-top: 16px;">
        <label class="m3-label-small">图谱简介</label>
        <textarea v-model="createForm.desc" rows="3" placeholder="输入图谱简介"></textarea>
      </div>
      <div class="m3-select-field" style="margin-top: 16px;">
        <label class="m3-label-small">选择图标</label>
        <div class="icon-selector-grid">
          <div 
            v-for="icon in availableIcons" 
            :key="icon.name"
            class="icon-option m3-ripple"
            :class="{ active: createForm.iconName === icon.name }"
            @click="createForm.iconName = icon.name"
          >
            <el-icon :size="24"><component :is="icon.comp" /></el-icon>
          </div>
        </div>
      </div>
      <template #footer>
        <div class="m3-dialog-actions">
          <el-button class="m3-button-text" @click="showCreateDialog = false">取消</el-button>
          <el-button class="m3-button-filled" @click="handleCreateGraph">创建</el-button>
        </div>
      </template>
    </el-dialog>
    
    <el-container class="content-container">
      <!-- Main Content Area (Background Canvas) -->
      <main class="main-content">
        <div class="graph-viewport">
          <RelationChart 
          ref="graphRef"
          v-if="graphData"
          :data="graphData" 
          :is-dark="isDark"
          @node-click="handleGraphNodeClick"
          @node-position-change="handleNodePositionChange"
          @edge-update="handleEdgeUpdate"
          @edge-connect="handleEdgeConnect"
          @edges-delete="handleEdgesDelete"
        />
        </div>

        <!-- Material 3 Floating Action Button -->
        <Transition name="m3-fab-fade">
          <button 
            class="m3-fab m3-elevation-3 m3-ripple" 
            @click="openAddPanel"
            v-if="!showRightPanel && !showDetailPanel"
          >
            <el-icon :size="24"><Plus /></el-icon>
            <span class="fab-label">添加节点</span>
          </button>
        </Transition>
      </main>

      <!-- Material 3 Navigation Rail / Sidebar (Overlay) -->
      <Transition name="m3-drawer-slide">
        <aside class="m3-navigation-drawer m3-elevation-3" v-if="showNavDrawer">
          <div class="drawer-header">
            <div class="m3-search-bar m3-elevation-1 m3-state-layer">
              <el-icon><Search /></el-icon>
              <input v-model="searchText" placeholder="搜索节点或关系..." @input="handleSearch" />
            </div>
            <button class="icon-button m3-ripple close-drawer-btn" @click="showNavDrawer = false">
              <el-icon><ArrowLeft /></el-icon>
            </button>
          </div>

          <div class="drawer-content custom-scrollbar">
          <div class="section-container">
            <div class="section-label m3-label-large">图谱层级</div>
            
            <div class="m3-nav-item m3-state-layer m3-ripple" :class="{ active: currentCategory === -1 }" @click="handleCategorySelect(-1)">
              <div class="nav-icon"><el-icon><Menu /></el-icon></div>
              <span class="nav-label">全部节点</span>
            </div>

            <div v-for="cat in categoriesWithNodes" :key="cat.index" class="category-group">
              <div 
                class="m3-nav-item category-header m3-state-layer m3-ripple"
                :class="{ active: currentCategory === cat.index }"
                @click="handleCategorySelect(cat.index)"
              >
                <div class="nav-icon">
                  <span class="category-dot" :style="getCategoryStyle(cat.index)"></span>
                </div>
                <span class="nav-label m3-label-large">{{ cat.name }}</span>
                <span class="count-badge m3-elevation-1">{{ cat.nodes.length }}</span>
              </div>
              
              <div class="node-sub-list" v-if="currentCategory === cat.index || currentCategory === -1">
                <div 
                  v-for="node in cat.nodes" 
                  :key="node.id" 
                  class="m3-nav-item node-item m3-state-layer m3-ripple"
                  @click.stop="handleNodeSelect(node.id)"
                >
                  <div class="nav-icon small"></div>
                  <span class="nav-label m3-body-medium">{{ node.name }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
      </Transition>

      <!-- Left FAB to open drawer -->
      <Transition name="m3-fab-fade">
        <button 
          class="m3-fab-small m3-elevation-2 m3-ripple open-drawer-fab" 
          @click="showNavDrawer = true"
          v-if="!showNavDrawer"
        >
          <el-icon :size="20"><ArrowRight /></el-icon>
        </button>
      </Transition>

      <!-- Material 3 Side Sheets / Panels (Overlay) -->
      <Transition name="m3-sheet">
        <div class="m3-side-sheet m3-elevation-3" v-if="showDetailPanel && viewingNode">
          <div class="sheet-header">
            <button class="icon-button m3-ripple" @click="handleDetailClose"><el-icon><Minus /></el-icon></button>
            <div style="flex: 1;"></div>
            <button class="icon-button m3-ripple" @click="handleDetailEdit"><el-icon><Edit /></el-icon></button>
          </div>
          
          <div class="sheet-content custom-scrollbar">
            <div class="node-profile">
              <div class="m3-avatar-large" v-if="viewingNode.symbol && viewingNode.symbol.startsWith('image://')">
                 <img :src="viewingNode.symbol.substring(8)" />
              </div>
              <div class="m3-avatar-large placeholder" v-else :style="getCategoryStyle(viewingNode.category)">
                {{ viewingNode.name.charAt(0) }}
              </div>
              <h2 class="m3-headline-medium">{{ viewingNode.name }}</h2>
              <span class="m3-badge">{{ graphData.categories[viewingNode.category]?.name }}</span>
            </div>

            <div class="info-card m3-surface-variant">
              <div class="m3-label-medium">简介</div>
              <p class="m3-body-large">{{ viewingNode.desc || '暂无简介' }}</p>
            </div>

            <div class="relations-section">
              <div class="m3-label-large">关系网络</div>
              <div class="relation-list">
                <div v-for="(link, idx) in viewingNodeRelations" :key="idx" class="relation-chip m3-elevation-1">
                  <template v-if="link.type === 'source'">
                    <span class="rel-target">{{ link.sourceName }}</span>
                    <span class="rel-type">{{ link.relation }}</span>
                    <span class="rel-target">{{ link.targetName }}</span>
                  </template>
                  <template v-else>
                    <span class="rel-target">{{ link.targetName }}</span>
                    <span class="rel-type">被 {{ link.relation }}</span>
                    <span class="rel-target">{{ link.sourceName }}</span>
                  </template>
                </div>
                <div v-if="viewingNodeRelations.length === 0" class="no-data m3-body-medium">暂无社交关系</div>
              </div>
            </div>
          </div>
        </div>
      </Transition>

      <Transition name="m3-sheet">
        <div class="m3-side-sheet m3-elevation-3" v-if="showRightPanel">
          <div class="sheet-header">
            <button class="icon-button m3-ripple" @click="showRightPanel = false"><el-icon><Minus /></el-icon></button>
            <h3 class="m3-title-medium">{{ panelMode === 'add' ? '添加节点' : '编辑节点' }}</h3>
          </div>
          
          <div class="sheet-content custom-scrollbar">
            <div class="m3-text-field">
              <label class="m3-label-small">姓名</label>
              <input v-model="nodeForm.name" placeholder="输入姓名" />
            </div>

            <div class="m3-text-field">
              <label class="m3-label-small">简介</label>
              <textarea v-model="nodeForm.desc" rows="3" placeholder="描述..."></textarea>
            </div>
            
            <div class="m3-select-field">
              <label class="m3-label-small">所属分类</label>
              <div class="select-with-action">
                <select v-model="nodeForm.category">
                  <option v-for="(cat, index) in graphData.categories" :key="index" :value="index">
                    {{ cat.name }}
                  </option>
                </select>
                <button class="icon-button small m3-ripple" @click="addCategory"><el-icon><Plus /></el-icon></button>
              </div>
            </div>
            
            <div class="avatar-upload-section">
              <label class="m3-label-small">头像设置</label>
              <div class="m3-avatar-uploader m3-ripple" @click="$refs.avatarInput.click()">
                <img v-if="nodeForm.avatar" :src="nodeForm.avatar" />
                <el-icon v-else :size="32"><Plus /></el-icon>
                <input type="file" ref="avatarInput" style="display: none" @change="handleAvatarChangeFile" accept="image/*" />
              </div>
            </div>

            <div class="divider"></div>
            
            <div class="relations-edit">
              <div class="edit-header">
                <span class="m3-label-large">关联关系</span>
                <button class="m3-button-text" @click="addRelationItem">
                  <el-icon><Plus /></el-icon> 添加
                </button>
              </div>

              <div v-for="(rel, idx) in nodeForm.relations" :key="idx" class="relation-edit-item m3-surface-variant">
                <select v-model="rel.targetId">
                  <option v-for="node in graphData.nodes" :key="node.id" :value="node.id">
                    {{ node.name }}
                  </option>
                </select>
                <div class="row">
                  <input v-model="rel.value" placeholder="关系名称" />
                  <button class="icon-button error small m3-ripple" @click="removeRelationItem(idx)"><el-icon><Minus /></el-icon></button>
                </div>
              </div>
            </div>

            <div class="sheet-actions">
              <el-button class="m3-button-filled" @click="addNode">{{ panelMode === 'add' ? '创建' : '更新' }}</el-button>
              <el-button v-if="panelMode === 'edit'" class="m3-button-text error" @click="deleteNode">删除</el-button>
            </div>
          </div>
        </div>
      </Transition>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, markRaw } from 'vue'
import { Share, Search, Plus, Menu, Moon, Sunny, Minus, Edit, Delete, Download, Upload, ArrowDown, Connection, Cpu, Reading, Check, ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import RelationChart from './components/RelationChart.vue'

const showNavDrawer = ref(true)
const showGraphDrawer = ref(false)
const showDetailsDrawer = ref(false)
const showCreateDialog = ref(false)
const currentGraphId = ref('')
const graphList = reactive([])
const ws = ref(null)

const availableIcons = [
  { name: 'Connection', comp: markRaw(Connection) },
  { name: 'Cpu', comp: markRaw(Cpu) },
  { name: 'Reading', comp: markRaw(Reading) },
  { name: 'Share', comp: markRaw(Share) },
  { name: 'Menu', comp: markRaw(Menu) }
]

const fetchGraphs = async () => {
  try {
    const res = await fetch('/api/graphs')
    const data = await res.json()
    graphList.splice(0, graphList.length, ...data.map(g => ({
      ...g,
      icon: availableIcons.find(i => i.name === g.icon)?.comp || markRaw(Connection)
    })))
    if (graphList.length > 0 && !currentGraphId.value) {
      switchGraph(graphList[0].id)
    }
  } catch (err) {
    ElMessage.error('获取图谱列表失败')
  }
}

const initWebSocket = (graphId) => {
  if (ws.value) ws.value.close()
  
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  ws.value = new WebSocket(`${protocol}//${location.host}/ws?graphId=${graphId}`)
  
  ws.value.onmessage = (event) => {
    const { type, data } = JSON.parse(event.data)
    if (type === 'UPDATE_GRAPH_DATA') {
      // 深度更新 graphData 而不丢失响应性
      graphData.nodes = data.nodes
      graphData.links = data.links
      graphData.categories = data.categories
    } else if (type === 'GRAPH_DELETED') {
      ElMessageBox.alert('当前图谱已被删除', '提示', {
        confirmButtonText: '确定',
        callback: () => {
          location.reload() // 刷新页面以回到初始状态
        }
      })
    }
  }
}

const syncGraphData = () => {
  if (ws.value && ws.value.readyState === WebSocket.OPEN) {
    ws.value.send(JSON.stringify({
      type: 'UPDATE_GRAPH_DATA',
      data: {
        nodes: graphData.nodes,
        links: graphData.links,
        categories: graphData.categories
      }
    }))
  }
}

const createForm = reactive({
  name: '',
  desc: '',
  iconName: 'Connection'
})

const currentGraphName = computed(() => {
  return graphList.find(g => g.id === currentGraphId.value)?.name || '关系智能工作台'
})

const currentGraphDesc = computed(() => {
  return graphList.find(g => g.id === currentGraphId.value)?.desc || '暂无简介'
})

const currentGraphIcon = computed(() => {
  return graphList.find(g => g.id === currentGraphId.value)?.icon || Connection
})

const handleCreateGraph = async () => {
  if (!createForm.name) {
    ElMessage.warning('请输入图谱名称')
    return
  }

  try {
    const res = await fetch('/api/graphs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(createForm)
    })
    const newGraph = await res.json()
    
    await fetchGraphs()
    showCreateDialog.value = false
    
    // Reset form
    createForm.name = ''
    createForm.desc = ''
    createForm.iconName = 'Connection'
    
    ElMessage.success('图谱创建成功')
    switchGraph(newGraph.id)
  } catch (err) {
    ElMessage.error('创建图谱失败')
  }
}

const handleDeleteGraph = async () => {
  if (!currentGraphId.value) return

  try {
    await ElMessageBox.confirm(
      '确定要删除当前图谱吗？此操作将永久删除文件且不可恢复！',
      '极其重要提示',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'error',
        confirmButtonClass: 'm3-button-filled danger',
        center: true
      }
    )
 
    const res = await fetch(`/api/graphs/${currentGraphId.value}`, {
      method: 'DELETE'
    })

    if (res.ok) {
      ElMessage.success('图谱已成功删除')
      showDetailsDrawer.value = false
      currentGraphId.value = ''
      // 重新获取列表并切换到第一个（如果有的话）
      await fetchGraphs()
      if (graphList.length > 0) {
        switchGraph(graphList[0].id)
      } else {
        // 如果没有图谱了，清空当前显示
        graphData.nodes = []
        graphData.links = []
        graphData.categories = []
      }
    } else {
      throw new Error('删除失败')
    }
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('删除图谱失败')
    }
  }
}

const switchGraph = async (graphId) => {
  try {
    const res = await fetch(`/api/graphs/${graphId}`)
    const fullGraph = await res.json()
    
    currentGraphId.value = graphId
    showGraphDrawer.value = false
    
    // 更新响应式数据
    graphData.nodes = fullGraph.data.nodes || []
    graphData.links = fullGraph.data.links || []
    graphData.categories = fullGraph.data.categories || []
    
    initWebSocket(graphId)
    ElMessage.success(`已切换到：${fullGraph.name}`)
  } catch (err) {
    ElMessage.error('切换图谱失败')
  }
}

const searchText = ref('')
const graphData = reactive({ nodes: [], links: [], categories: [] })
const graphRef = ref(null)
const fileInput = ref(null)
const avatarInput = ref(null)

const isDark = ref(false)

const toggleTheme = (val) => {
  const html = document.documentElement
  if (val) {
    html.classList.add('dark')
  } else {
    html.classList.remove('dark')
  }
}

onMounted(() => {
  toggleTheme(isDark.value)
  fetchGraphs()
  
  // Material 3 Ripple Effect Handler
  document.addEventListener('mousedown', (e) => {
    const target = e.target.closest('.m3-ripple')
    if (!target) return

    const rect = target.getBoundingClientRect()
    const size = Math.max(rect.width, rect.height)
    const x = e.clientX - rect.left - size / 2
    const y = e.clientY - rect.top - size / 2

    const ripple = document.createElement('span')
    ripple.className = 'm3-ripple-effect'
    ripple.style.width = ripple.style.height = `${size}px`
    ripple.style.left = `${x}px`
    ripple.style.top = `${y}px`

    target.appendChild(ripple)

    ripple.addEventListener('animationend', () => {
      ripple.remove()
    })
  })
})

const showRightPanel = ref(false)
const showDetailPanel = ref(false)
const panelMode = ref('add') 
const editingNodeId = ref(null)
const viewingNodeId = ref(null)
const currentCategory = ref(-1)

const categoriesWithNodes = computed(() => {
  if (!graphData.categories || !graphData.nodes) return []
  return graphData.categories.map((cat, index) => {
    return {
      name: cat.name,
      index: index,
      nodes: graphData.nodes.filter(node => node.category === index)
    }
  })
})

const viewingNode = computed(() => {
  if (!viewingNodeId.value) return null
  return graphData.nodes.find(n => n.id === viewingNodeId.value)
})

const viewingNodeRelations = computed(() => {
  if (!viewingNodeId.value || !viewingNode.value) return []
  const links = []
  const currentNodeName = viewingNode.value.name
  
  graphData.links.forEach(link => {
    if (link.source === viewingNodeId.value) {
      const targetNode = graphData.nodes.find(n => n.id === link.target)
      if (targetNode) {
        links.push({
          relation: link.value,
          sourceName: currentNodeName,
          targetName: targetNode.name,
          type: 'source'
        })
      }
    }
    if (link.target === viewingNodeId.value) {
      const sourceNode = graphData.nodes.find(n => n.id === link.source)
      if (sourceNode) {
        links.push({
          relation: link.value,
          sourceName: sourceNode.name,
          targetName: currentNodeName,
          type: 'target'
        })
      }
    }
  })
  return links
})

const handleNodeSelect = (nodeId) => {
  if (graphRef.value) {
    graphRef.value.highlightNode(nodeId)
  }
  const node = graphData.nodes.find(n => n.id === nodeId)
  if (node) {
    viewingNodeId.value = node.id
    showDetailPanel.value = true
    showRightPanel.value = false
  }
}

const openEditPanel = (node) => {
  panelMode.value = 'edit'
  editingNodeId.value = node.id
  nodeForm.name = node.name
  nodeForm.category = node.category
  nodeForm.desc = node.desc || ''
  if (node.symbol && node.symbol.startsWith('image://')) {
    nodeForm.avatar = node.symbol.substring(8)
  } else {
    nodeForm.avatar = ''
  }
  
  nodeForm.relations = []
  graphData.links.forEach(link => {
    if (link.source === node.id) {
      nodeForm.relations.push({
        targetId: link.target,
        value: link.value
      })
    }
  })
  
  showRightPanel.value = true
  showDetailPanel.value = false
}

const openAddPanel = () => {
  if (showRightPanel.value && panelMode.value === 'add') {
    showRightPanel.value = false
    return
  }
  panelMode.value = 'add'
  editingNodeId.value = null
  nodeForm.name = ''
  nodeForm.desc = ''
  nodeForm.category = 0
  nodeForm.avatar = ''
  nodeForm.relations = []
  
  showRightPanel.value = true
  showDetailPanel.value = false
}

const colorPalette = ['#6750A4', '#7C4DFF', '#006E1C', '#B3261E', '#0061A4', '#984061', '#625B71', '#7D5260', '#6750A4']

const getCategoryStyle = (index) => {
  const color = colorPalette[index % colorPalette.length]
  return {
    backgroundColor: color,
    color: '#fff'
  }
}

const handleCategorySelect = (index) => {
  currentCategory.value = index
  if (graphRef.value) {
    graphRef.value.highlightCategory(index)
  }
}

const nodeForm = reactive({
  name: '',
  desc: '',
  category: 0,
  avatar: '',
  relations: []
})

const addRelationItem = () => {
  nodeForm.relations.push({ targetId: '', value: '' })
}

const removeRelationItem = (index) => {
  nodeForm.relations.splice(index, 1)
}

const handleSearch = () => {
  const searchStr = String(searchText.value || '').trim()
  
  if (!searchStr) {
    if (graphRef.value) {
      graphRef.value.highlightCategory(-1) // 重置高亮
    }
    return
  }
  
  const foundNode = graphData.nodes.find(n => 
    n.name && String(n.name).toLowerCase().includes(searchStr.toLowerCase())
  )
  if (foundNode && graphRef.value) {
    graphRef.value.highlightNode(foundNode.id)
    // 同时也更新右侧面板显示该节点信息
    viewingNodeId.value = foundNode.id
    showDetailPanel.value = true
    showRightPanel.value = false
  }
}

const handleAvatarChangeFile = async (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  const formData = new FormData()
  formData.append('image', file)
  
  // 如果当前已有图片，传给后端以便删除旧图
  if (nodeForm.avatar && nodeForm.avatar.startsWith('/uploads/')) {
    formData.append('oldPath', nodeForm.avatar)
  }

  try {
    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    })
    
    if (res.ok) {
      const data = await res.json()
      nodeForm.avatar = data.url
      ElMessage.success('图片上传成功')
    } else {
      throw new Error('上传失败')
    }
  } catch (err) {
    console.error('Upload error:', err)
    ElMessage.error('图片上传失败')
  }
}

const addCategory = () => {
  ElMessageBox.prompt('请输入分类名称', '添加分类', { 
    confirmButtonText: '确定',
    cancelButtonText: '取消',
  })  
    .then(({ value }) => {
      if (value) {
        graphData.categories.push({ name: value })
        nodeForm.category = graphData.categories.length - 1
        ElMessage.success('成功添加分类: ${value}')
        syncGraphData()
      }
    })
    .catch(() => {})
}

const deleteNode = () => {
  if (!editingNodeId.value) return
  
  ElMessageBox.confirm(
    '确定要删除该及其所有关系吗？',
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(() => {
    const nodeIndex = graphData.nodes.findIndex(n => n.id === editingNodeId.value)
    if (nodeIndex !== -1) {
      const node = graphData.nodes[nodeIndex]
      // 如果节点有图片，通知后端删除
      if (node.symbol && node.symbol.startsWith('image:///uploads/')) {
        const imgPath = node.symbol.substring(8)
        fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oldPath: imgPath })
        }).catch(err => console.error('Delete old image error:', err))
      }
      graphData.nodes.splice(nodeIndex, 1)
    }
    const newLinks = graphData.links.filter(link => link.source !== editingNodeId.value && link.target !== editingNodeId.value)
    graphData.links.length = 0
    graphData.links.push(...newLinks)
    ElMessage.success('删除成功')
    syncGraphData()
    showRightPanel.value = false
    if (viewingNodeId.value === editingNodeId.value) {
      viewingNodeId.value = null
      showDetailPanel.value = false
    }
    editingNodeId.value = null
  }).catch(() => {})
}

const addNode = () => {
  if (!nodeForm.name) {
    ElMessage.warning('请输入名称')
    return
  }

  if (panelMode.value === 'add') {
    // Robust unique ID generation
    let newId = '1'
    if (graphData.nodes.length > 0) {
      const numericIds = graphData.nodes
        .map(n => parseInt(n.id))
        .filter(id => !isNaN(id))
      
      if (numericIds.length > 0) {
        newId = (Math.max(...numericIds) + 1).toString()
      } else {
        // Fallback for non-numeric IDs: count + timestamp to ensure uniqueness
        newId = `node-${graphData.nodes.length + 1}-${Date.now()}`
      }
    }
    const newNode = {
      id: newId,
      name: nodeForm.name,
      desc: nodeForm.desc,
      category: nodeForm.category,
    }
    if (nodeForm.avatar) {
      newNode.symbol = 'image://' + nodeForm.avatar
    }
    graphData.nodes.push(newNode)
    if (nodeForm.relations && nodeForm.relations.length > 0) {
      nodeForm.relations.forEach(rel => {
        if (rel.targetId && rel.value) {
           graphData.links.push({
             source: newId,
             target: rel.targetId,
             value: rel.value
           })
        }
      })
    }
    ElMessage.success('添加成功')
    syncGraphData()
  } else {
    const nodeIndex = graphData.nodes.findIndex(n => n.id === editingNodeId.value)
    if (nodeIndex !== -1) {
      const node = graphData.nodes[nodeIndex]
      node.name = nodeForm.name
      node.desc = nodeForm.desc
      node.category = nodeForm.category
      if (nodeForm.avatar) {
        node.symbol = 'image://' + nodeForm.avatar
      } else {
        delete node.symbol
      }
      const linksToKeep = graphData.links.filter(l => l.source !== editingNodeId.value)
      if (nodeForm.relations && nodeForm.relations.length > 0) {
        nodeForm.relations.forEach(rel => {
           if (rel.targetId && rel.value) {
             linksToKeep.push({
               source: editingNodeId.value,
               target: rel.targetId,
               value: rel.value
             })
           }
        })
      }
      graphData.links.length = 0
      graphData.links.push(...linksToKeep)
      ElMessage.success('更新成功')
      syncGraphData()
    }
  }
  showRightPanel.value = false
}

const handleGraphNodeClick = (nodeData) => {
  if (!nodeData || !nodeData.id) return
  
  const node = graphData.nodes.find(n => String(n.id) === String(nodeData.id))
  if (node) {
    viewingNodeId.value = node.id
    showDetailPanel.value = true
    showRightPanel.value = false
  }
}

const handleNodePositionChange = ({ id, position }) => {
  const node = graphData.nodes.find(n => String(n.id) === String(id))
  if (node) {
    node.position = position
    // 使用 throttle 或简单判断减少同步频率（可选，这里先实现立即同步）
    syncGraphData()
  }
}

const handleEdgeUpdate = ({ edge, connection }) => {
  // Find the original link index in graphData.links
  // The edge.id is formatted as `edge-${link.source}-${link.target}-${index}` in transformData
  const parts = edge.id.split('-')
  const originalSource = parts[1]
  const originalTarget = parts[2]
  const originalIndex = parseInt(parts[3])

  // Update the link in graphData
  // We match by index if possible, or by source/target
  const link = graphData.links[originalIndex]
  if (link && String(link.source) === originalSource && String(link.target) === originalTarget) {
    link.source = connection.source
    link.target = connection.target
    link.sourceHandle = connection.sourceHandle
    link.targetHandle = connection.targetHandle
    syncGraphData()
  } else {
    // Fallback: search for the link
    const foundLink = graphData.links.find(l => 
      String(l.source) === originalSource && String(l.target) === originalTarget
    )
    if (foundLink) {
      foundLink.source = connection.source
      foundLink.target = connection.target
      foundLink.sourceHandle = connection.sourceHandle
      foundLink.targetHandle = connection.targetHandle
      syncGraphData()
    }
  }
}

const handleEdgeConnect = (connection) => {
  // Add new link if it doesn't exist
  const exists = graphData.links.find(l => 
    String(l.source) === String(connection.source) && 
    String(l.target) === String(connection.target) &&
    l.sourceHandle === connection.sourceHandle &&
    l.targetHandle === connection.targetHandle
  )
  
  if (!exists) {
    graphData.links.push({
      source: connection.source,
      target: connection.target,
      sourceHandle: connection.sourceHandle,
      targetHandle: connection.targetHandle,
      value: '新关系'
    })
    syncGraphData()
  }
}

const handleEdgesDelete = (deletedEdges) => {
  deletedEdges.forEach(edge => {
    // Parse edge ID: `edge-${link.source}-${link.target}-${index}`
    const parts = edge.id.split('-')
    const source = parts[1]
    const target = parts[2]
    const index = parseInt(parts[3])

    // Remove from graphData.links
    const link = graphData.links[index]
    if (link && String(link.source) === source && String(link.target) === target) {
      graphData.links.splice(index, 1)
    } else {
      // Fallback: search for exact match
      const foundIndex = graphData.links.findIndex(l => 
        String(l.source) === source && String(l.target) === target
      )
      if (foundIndex !== -1) {
        graphData.links.splice(foundIndex, 1)
      }
    }
  })
  
  syncGraphData()
  ElMessage.success('关系已删除')
}

const handleDetailEdit = () => {
  if (viewingNode.value) {
    openEditPanel(viewingNode.value)
  }
}

const handleDetailClose = () => {
  showDetailPanel.value = false
  viewingNodeId.value = null
}

const exportData = () => {
  try {
    const dataStr = JSON.stringify(graphData, null, 2)
    const blob = new Blob([dataStr], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'relation-data.txt'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

const importData = () => {
  fileInput.value.click()
}

const handleFileChange = (event) => {
  const file = event.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const parsedData = JSON.parse(e.target.result)
      graphData.nodes.splice(0, graphData.nodes.length, ...parsedData.nodes)
      graphData.links.splice(0, graphData.links.length, ...parsedData.links)
      graphData.categories.splice(0, graphData.categories.length, ...parsedData.categories)
      ElMessage.success('导入成功')
    } catch (error) {
      ElMessage.error('导入失败，格式错误')
    }
  }
  reader.readAsText(file)
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: var(--m3-surface);
  position: relative;
}

/* M3 Top App Bar */
.m3-top-app-bar {
  height: 64px !important;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  background-color: var(--m3-surface);
  border-bottom: 1px solid var(--m3-outline-variant);
  z-index: 100;
  transition: var(--m3-transition-standard);
  position: relative;
}

.m3-top-app-bar:hover {
  background-color: var(--m3-surface-container-low);
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
}

.m3-title-button {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px 8px 8px;
  background: transparent;
  border: none;
  border-radius: var(--m3-shape-full);
  cursor: pointer;
  transition: var(--m3-transition-standard);
  color: var(--m3-on-surface);
}

.m3-title-button:hover {
  background-color: var(--m3-surface-container-high);
}

.m3-title-button .dropdown-icon {
  font-size: 16px;
  margin-left: 4px;
  color: var(--m3-on-surface-variant);
}

.m3-icon-button-filled {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--m3-shape-full);
  border: none;
  background-color: var(--m3-primary-container);
  color: var(--m3-on-primary-container);
  cursor: pointer;
  transition: var(--m3-transition-standard);
}

.m3-icon-button-filled:hover {
  background-color: var(--m3-primary-container-hover);
  box-shadow: var(--m3-elevation-1);
}

.icon-container {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--m3-shape-full);
  cursor: pointer;
  color: var(--m3-primary);
  transition: var(--m3-transition-standard);
}

.icon-container:hover {
  background-color: var(--m3-primary-container);
}

.m3-title-large {
  font-size: 22px;
  font-weight: 400;
  color: var(--m3-on-surface);
  letter-spacing: -0.5px;
}

.controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* M3 Components Refinement */
.m3-button-tonal {
  background-color: var(--m3-secondary-container);
  color: var(--m3-on-secondary-container);
  border: none;
  border-radius: var(--m3-shape-full);
  padding: 10px 24px;
  font-weight: 500;
  transition: var(--m3-transition-standard);
  box-shadow: none;
}

.m3-button-tonal:hover {
  box-shadow: var(--m3-elevation-1);
  filter: brightness(0.95);
}

.theme-switch-container {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--m3-shape-full);
  cursor: pointer;
  transition: var(--m3-transition-standard);
}

.theme-switch-container:hover {
  background-color: var(--m3-surface-container-highest);
}

.content-container {
  flex: 1;
  position: relative;
  overflow: hidden;
}

/* Navigation Drawer Overlay */
.m3-navigation-drawer {
  position: absolute;
  left: 12px;
  top: 12px;
  bottom: 12px;
  width: 300px;
  background-color: var(--m3-surface-container-low);
  border-radius: 28px;
  display: flex;
  flex-direction: column;
  z-index: 10;
  transition: all 400ms cubic-bezier(0.2, 0, 0, 1);
  box-shadow: var(--m3-elevation-3);
}

.drawer-header {
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.close-drawer-btn {
  flex-shrink: 0;
}

.open-drawer-fab {
  position: absolute;
  left: 16px;
  top: 16px;
  z-index: 5;
}

.m3-fab-small {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background-color: var(--m3-surface-container-high);
  color: var(--m3-primary);
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: var(--m3-transition-standard);
}

.m3-fab-small:hover {
  background-color: var(--m3-surface-container-highest);
  box-shadow: var(--m3-elevation-2);
}

.m3-search-bar {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  height: 56px;
  background-color: var(--m3-surface-container-high);
  border-radius: var(--m3-shape-full);
  color: var(--m3-on-surface-variant);
  transition: all 200ms ease;
}

.m3-search-bar:focus-within {
  background-color: var(--m3-surface-container-highest);
  box-shadow: var(--m3-elevation-2);
}

.m3-search-bar input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  color: var(--m3-on-surface);
  font-size: 16px;
}

.drawer-content {
  flex: 1;
  overflow-y: auto;
  padding: 12px;
}

.section-container {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.section-label {
  padding: 18px 16px 8px;
  color: var(--m3-on-surface-variant);
  letter-spacing: 0.1px;
}

.m3-nav-item {
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 16px;
  margin: 0 12px;
  border-radius: var(--m3-shape-full);
  cursor: pointer;
  gap: 12px;
  transition: all 200ms cubic-bezier(0.2, 0, 0, 1);
  color: var(--m3-on-surface-variant);
}

.nav-icon {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-icon.small {
  width: 8px;
  height: 8px;
  margin-left: 8px;
}

.nav-label {
  flex: 1;
  font-weight: 500;
}

.m3-nav-item:hover {
  background-color: var(--m3-surface-container-highest);
}

.m3-nav-item.active {
  background-color: var(--m3-secondary-container);
  color: var(--m3-on-secondary-container);
}

.m3-nav-item.active .nav-icon {
  color: var(--m3-on-secondary-container);
}

.category-header {
  margin-top: 8px;
}

.category-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.count-badge {
  background-color: var(--m3-surface-container-highest);
  color: var(--m3-on-surface-variant);
  padding: 2px 8px;
  border-radius: var(--m3-shape-full);
  font-size: 12px;
  font-weight: 500;
}

.active .count-badge {
  background-color: var(--m3-on-secondary-container);
  color: var(--m3-secondary-container);
}

.node-sub-list {
  display: flex;
  flex-direction: column;
  margin-top: 4px;
  padding-left: 12px;
}

.node-item {
  height: 48px;
  margin: 2px 12px;
}

/* Main Content Full Screen */
.main-content {
  position: absolute;
  inset: 0;
  padding: 0;
  background-color: var(--m3-surface);
}

.graph-viewport {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: var(--m3-surface-container-lowest);
  transition: all 300ms ease;
}

/* Side Sheets Overlay */
.m3-side-sheet {
  position: absolute;
  right: 12px;
  top: 12px;
  bottom: 12px;
  width: 400px;
  background-color: var(--m3-surface-container-low);
  border-radius: 28px;
  display: flex;
  flex-direction: column;
  z-index: 50;
  box-shadow: var(--m3-elevation-3);
}

/* FAB - Ensure it's above the canvas but below sheets if necessary, or just high enough */
.m3-fab {
  position: absolute;
  right: 24px;
  bottom: 24px;
  height: 56px;
  min-width: 56px;
  padding: 16px;
  border-radius: 16px;
  background-color: var(--m3-primary-container);
  color: var(--m3-on-primary-container);
  border: none;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  z-index: 60;
  transition: all 300ms cubic-bezier(0.2, 0, 0, 1);
}

.sheet-header {
  height: 64px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-button {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--m3-on-surface-variant);
  transition: all 200ms ease;
}

.icon-button:hover {
  background-color: var(--m3-surface-container-highest);
}

.icon-button.error {
  color: var(--m3-error);
}

.icon-button.error:hover {
  background-color: var(--m3-error-container);
}

.sheet-content {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}

.node-profile {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 32px;
}

.m3-avatar-large {
  width: 96px;
  height: 96px;
  border-radius: 28px;
  overflow: hidden;
  margin-bottom: 16px;
  box-shadow: var(--m3-elevation-2);
}

.m3-avatar-large.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40px;
  font-weight: 500;
}

.m3-avatar-large img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info-card {
  padding: 16px;
  border-radius: 16px;
  background-color: var(--m3-surface-container-high);
  margin-bottom: 24px;
}

.relations-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.relation-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.relation-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background-color: var(--m3-secondary-container);
  color: var(--m3-on-secondary-container);
  border-radius: 8px;
  font-size: 14px;
}

.rel-type {
  font-weight: 500;
  opacity: 0.8;
}

/* Graph Details & Create Dialog Styles */
.graph-details-card {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 24px;
  border-radius: 24px;
  background-color: var(--m3-surface-container-high);
  margin-bottom: 24px;
}

.details-icon {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--m3-primary-container);
  border-radius: 20px;
  color: var(--m3-on-primary-container);
}

.details-text {
  flex: 1;
}

.details-text h2 {
  margin: 0 0 8px 0;
  color: var(--m3-on-surface);
}

.details-text p {
  margin: 0;
  color: var(--m3-on-surface-variant);
}

.details-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px;
  background-color: var(--m3-surface-container-low);
  border-radius: 16px;
  text-align: center;
}

.stat-item .m3-label-medium {
  color: var(--m3-on-surface-variant);
  margin-bottom: 4px;
}

.stat-item .m3-display-small {
  color: var(--m3-primary);
  font-weight: 500;
}

/* Icon Selector */
.icon-selector-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 12px;
  margin-top: 8px;
}

.icon-option {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--m3-surface-container-high);
  border-radius: 12px;
  cursor: pointer;
  color: var(--m3-on-surface-variant);
  transition: all 200ms ease;
}

.icon-option:hover {
  background-color: var(--m3-surface-container-highest);
}

.icon-option.active {
  background-color: var(--m3-primary-container);
  color: var(--m3-on-primary-container);
  box-shadow: var(--m3-elevation-1);
}

/* M3 Dialog Styles */
:deep(.m3-dialog) {
  border-radius: 28px !important;
  background-color: var(--m3-surface-container-high) !important;
}

:deep(.m3-dialog .el-dialog__header) {
  padding: 24px 24px 16px !important;
  margin: 0 !important;
}

:deep(.m3-dialog .el-dialog__title) {
  font-size: 24px !important;
  color: var(--m3-on-surface) !important;
}

:deep(.m3-dialog .el-dialog__body) {
  padding: 0 24px 24px !important;
}

:deep(.m3-dialog .el-dialog__footer) {
  padding: 0 24px 24px !important;
}

.m3-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
/* Form Styles */
.m3-text-field, .m3-select-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 20px;
}

.m3-text-field label, .m3-select-field label {
  color: var(--m3-primary);
  margin-left: 4px;
}

.m3-text-field input, .m3-text-field textarea, .m3-select-field select {
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid var(--m3-outline);
  background: var(--m3-surface);
  color: var(--m3-on-surface);
  font-size: 16px;
  transition: all 200ms ease;
}

.m3-text-field input:focus, .m3-text-field textarea:focus, .m3-select-field select:focus {
  border-color: var(--m3-primary);
  border-width: 2px;
  outline: none;
}

.select-with-action {
  display: flex;
  gap: 8px;
}

.select-with-action select {
  flex: 1;
}

.avatar-upload-section {
  margin-bottom: 24px;
}

.m3-avatar-uploader {
  width: 80px;
  height: 80px;
  border-radius: 16px;
  border: 2px dashed var(--m3-outline);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  overflow: hidden;
  margin-top: 8px;
}

.m3-avatar-uploader img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.divider {
  height: 1px;
  background-color: var(--m3-outline-variant);
  margin: 24px 0;
}

.relations-edit {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.edit-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.relation-edit-item {
  padding: 12px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.relation-edit-item .row {
  display: flex;
  gap: 8px;
}

.sheet-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 32px;
}

/* Button Overrides */
.m3-button-filled {
  height: 48px;
  border-radius: var(--m3-shape-full) !important;
  background-color: var(--m3-primary) !important;
  color: var(--m3-on-primary) !important;
  border: none !important;
  font-weight: 500 !important;
}

.m3-button-text {
  height: 40px;
  border-radius: var(--m3-shape-full) !important;
  color: var(--m3-primary) !important;
  border: none !important;
  background: transparent !important;
}

.m3-button-text.error {
  color: var(--m3-error) !important;
}

/* Transitions */
.m3-sheet-enter-active,
.m3-sheet-leave-active {
  transition: transform 300ms cubic-bezier(0.2, 0, 0, 1);
}

.m3-sheet-enter-from,
.m3-sheet-leave-to {
  transform: translateX(100%);
}

/* Modal Drawer Styles */
.m3-modal-overlay {
  position: fixed;
  inset: 0;
  background-color: rgba(0, 0, 0, 0.4);
  z-index: 1000;
}

.m3-top-sheet {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  max-height: 80vh;
  background-color: var(--m3-surface-container-low);
  z-index: 1001;
  display: flex;
  flex-direction: column;
  border-radius: 0 0 28px 28px;
  padding: 12px 24px 32px;
}

.graph-options-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
  padding: 8px 0;
}

.graph-option-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px;
  border-radius: 24px;
  cursor: pointer;
  transition: var(--m3-transition-standard);
  position: relative;
  background-color: var(--m3-surface-container-high);
}

.graph-option-card:hover {
  background-color: var(--m3-surface-container-highest);
  transform: translateY(-2px);
  box-shadow: var(--m3-elevation-2);
}

.graph-option-card.active {
  background-color: var(--m3-primary-container);
  color: var(--m3-on-primary-container);
  box-shadow: var(--m3-elevation-1);
}

.graph-icon-box {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background-color: var(--m3-surface-container-highest);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--m3-primary);
  transition: var(--m3-transition-standard);
}

.active .graph-icon-box {
  background-color: var(--m3-primary);
  color: var(--m3-on-primary);
}

.graph-info {
  flex: 1;
}

.graph-name {
  font-weight: 600;
  margin-bottom: 4px;
}

.graph-desc {
  opacity: 0.7;
  line-height: 1.4;
}

.active-indicator {
  color: var(--m3-primary);
  font-size: 20px;
}

/* Modal Transitions */
.m3-modal-fade-enter-active,
.m3-modal-fade-leave-active {
  transition: opacity 300ms ease;
}

.m3-modal-fade-enter-from,
.m3-modal-fade-leave-to {
  opacity: 0;
}

.m3-top-sheet-enter-active,
.m3-top-sheet-leave-active {
  transition: transform 500ms cubic-bezier(0.2, 0, 0, 1), opacity 400ms ease;
}

.m3-top-sheet-enter-from,
.m3-top-sheet-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}

.m3-drawer-slide-enter-active,
.m3-drawer-slide-leave-active {
  transition: all 400ms cubic-bezier(0.2, 0, 0, 1);
}

.m3-drawer-slide-enter-from,
.m3-drawer-slide-leave-to {
  transform: translateX(-110%);
  opacity: 0;
}

.m3-fab-fade-enter-active,
.m3-fab-fade-leave-active {
  transition: opacity 300ms cubic-bezier(0.2, 0, 0, 1), transform 300ms cubic-bezier(0.2, 0, 0, 1);
}

.m3-fab-fade-enter-from,
.m3-fab-fade-leave-to {
  opacity: 0;
  transform: scale(0.8) translateY(20px);
}

/* Custom Scrollbar */
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: var(--m3-outline-variant);
  border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: var(--m3-outline);
}
</style>
