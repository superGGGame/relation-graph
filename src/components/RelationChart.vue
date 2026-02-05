<template>
  <div class="chart-container" ref="containerRef">
    <VueFlow
      v-model="elements"
      :default-viewport="{ zoom: 0.8 }"
      :min-zoom="0.2"
      :max-zoom="4"
      @node-click="onNodeClick"
      @pane-click="onPaneClick"
      @node-drag="onNodeDrag"
      @node-drag-stop="onNodeDragStop"
      @edge-update="onEdgeUpdate"
      @connect="onConnect"
      @edges-change="onEdgesChange"
      :delete-key-code="'Delete'"
      :class="{ 'dark': isDark }"
    >
      <Background :pattern-color="isDark ? '#333' : '#ccc'" :gap="24" />
      <Controls />
      
      <!-- Custom Node Slot -->
      <template #node-m3-node="{ data, selected }">
        <div 
          class="m3-node m3-state-layer m3-ripple" 
          :class="{ 'is-selected': selected, 'is-inactive': data.inactive }"
          :style="{ '--node-color': data.color }"
        >
          <div class="node-content m3-elevation-2">
            <template v-if="data.isImage">
              <img :src="data.imgUrl" class="node-image" />
            </template>
            <template v-else>
              <span class="node-icon">{{ data.label.charAt(0) }}</span>
            </template>
          </div>
          <div class="node-label m3-elevation-1">{{ data.label }}</div>
          <div class="node-halo"></div>
          
          <!-- Flexible handles for edges: each side supports both source and target -->
          <Handle type="target" :position="Position.Top" id="target-top" class="m3-handle handle-top" />
          <Handle type="source" :position="Position.Top" id="source-top" class="m3-handle handle-top" />
          
          <Handle type="target" :position="Position.Bottom" id="target-bottom" class="m3-handle handle-bottom" />
          <Handle type="source" :position="Position.Bottom" id="source-bottom" class="m3-handle handle-bottom" />
          
          <Handle type="target" :position="Position.Left" id="target-left" class="m3-handle handle-left" />
          <Handle type="source" :position="Position.Left" id="source-left" class="m3-handle handle-left" />
          
          <Handle type="target" :position="Position.Right" id="target-right" class="m3-handle handle-right" />
          <Handle type="source" :position="Position.Right" id="source-right" class="m3-handle handle-right" />
        </div>
      </template>

      <!-- Custom Edge Slot if needed, but default edge is usually fine for now -->
    </VueFlow>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch, onUnmounted, nextTick } from 'vue'
import { VueFlow, useVueFlow, Handle, Position } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import * as d3Force from 'd3-force'

// Import Vue Flow styles
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/controls/dist/style.css'

const props = defineProps({
  data: {
    type: Object,
    required: true
  },
  isDark: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['node-click', 'canvas-click', 'node-position-change', 'edge-update', 'edge-connect', 'edges-delete'])

const containerRef = ref(null)
const elements = ref([])
const { onConnect: onConnectEvent, addEdges, nodes, edges, findNode, setNodes, setEdges, fitView, setCenter, updateEdge } = useVueFlow()

const onNodeDrag = ({ node }) => {
  emit('node-position-change', {
    id: node.id,
    position: node.position
  })
}

const onNodeDragStop = ({ node }) => {
  emit('node-position-change', {
    id: node.id,
    position: node.position
  })
}

const onEdgeUpdate = ({ edge, connection }) => {
  updateEdge(edge, connection)
  emit('edge-update', { edge, connection })
}

const onConnect = (connection) => {
  emit('edge-connect', connection)
}

const onEdgesChange = (changes) => {
  const deletedEdges = changes
    .filter(c => c.type === 'remove')
    .map(c => {
      const edge = elements.value.find(el => el.id === c.id)
      return edge
    })
    .filter(Boolean)

  if (deletedEdges.length > 0) {
    emit('edges-delete', deletedEdges)
  }
}

// Material 3 Color Palette
const colorPalette = [
  '#6750A4', // Primary
  '#006E1C', // Success/Green
  '#7C4DFF', // Secondary
  '#B3261E', // Error/Red
  '#006494', // Blue
  '#984061', // Pink
  '#645E00', // Yellow/Olive
  '#68548E', // Tertiary
  '#4A6267'  // Neutral-Variant
]

const transformData = () => {
  if (!props.data || !props.data.nodes) return []

  const flowNodes = props.data.nodes.map(node => {
    const categoryIndex = node.category || 0
    const color = colorPalette[categoryIndex % colorPalette.length]
    const isImage = node.symbol && node.symbol.startsWith('image://')
    const imgUrl = isImage ? node.symbol.substring(8) : ''

    return {
      id: String(node.id),
      type: 'm3-node',
      position: node.position || { x: Math.random() * 400, y: Math.random() * 400 },
      data: {
        label: node.name,
        category: node.category,
        color: color,
        isImage,
        imgUrl,
        inactive: false,
        ...node
      }
    }
  })

  const flowEdges = props.data.links.map((link, index) => {
    return {
      id: `edge-${link.source}-${link.target}-${index}`,
      source: String(link.source),
      target: String(link.target),
      sourceHandle: link.sourceHandle,
      targetHandle: link.targetHandle,
      label: link.value,
      updatable: true,
      data: {
        inactive: false
      },
      labelStyle: { fill: props.isDark ? '#CAC4D0' : '#49454F', fontSize: 10 },
      style: { stroke: props.isDark ? '#49454F' : '#CAC4D0', strokeWidth: 1.5 },
      animated: false
    }
  })

  return [...flowNodes, ...flowEdges]
}

const runLayout = () => {
  if (!props.data || !props.data.nodes) return

  // Check if all nodes have positions
  const allHavePositions = props.data.nodes.every(n => n.position && typeof n.position.x === 'number')
  
  if (allHavePositions) {
    elements.value = transformData()
    return
  }

  const width = containerRef.value?.clientWidth || 800
  const height = containerRef.value?.clientHeight || 600

  const d3Nodes = props.data.nodes.map(n => ({ id: String(n.id) }))
  const d3Links = props.data.links.map(l => ({ 
    source: String(l.source), 
    target: String(l.target) 
  }))

  const simulation = d3Force.forceSimulation(d3Nodes)
    .force('link', d3Force.forceLink(d3Links).id(d => d.id).distance(150))
    .force('charge', d3Force.forceManyBody().strength(-300))
    .force('center', d3Force.forceCenter(width / 2, height / 2))
    .force('collision', d3Force.forceCollide().radius(60))

  // Run simulation for a few ticks to get stable positions
  for (let i = 0; i < 300; i++) simulation.tick()

  // Update elements with new positions
  const newElements = transformData()
  newElements.forEach(el => {
    if (el.type === 'm3-node') {
      const d3Node = d3Nodes.find(n => n.id === el.id)
      if (d3Node) {
        el.position = { x: d3Node.x, y: d3Node.y }
      }
    }
  })

  elements.value = newElements
  
  nextTick(() => {
    fitView({ padding: 0.2 })
  })
}

const onNodeClick = ({ node }) => {
  const emitData = {
    id: node.id,
    ...node.data
  }
  emit('node-click', emitData)
  highlightNode(node.id)
}

const onPaneClick = () => {
  resetHighlight()
  emit('canvas-click')
}

const resetHighlight = () => {
  elements.value = elements.value.map(el => {
    return {
      ...el,
      data: { ...el.data, inactive: false },
      style: { ...el.style, opacity: 1 }
    }
  })
}

const highlightNode = (nodeId) => {
  const sNodeId = String(nodeId)
  const connectedNodeIds = new Set([sNodeId])
  
  // Find connected nodes via edges
  props.data.links.forEach(link => {
    if (String(link.source) === sNodeId) connectedNodeIds.add(String(link.target))
    if (String(link.target) === sNodeId) connectedNodeIds.add(String(link.source))
  })

  elements.value = elements.value.map(el => {
    const isNode = !el.source
    if (isNode) {
      const isActive = connectedNodeIds.has(el.id)
      return {
        ...el,
        data: { ...el.data, inactive: !isActive },
        style: { ...el.style, opacity: isActive ? 1 : 0.3 }
      }
    } else {
      const isRelated = String(el.source) === sNodeId || String(el.target) === sNodeId
      return {
        ...el,
        data: { ...el.data, inactive: !isRelated },
        style: { ...el.style, opacity: isRelated ? 1 : 0.1 }
      }
    }
  })

  // Center the highlighted node
  const node = findNode(sNodeId)
  if (node && node.position) {
    // 增加缩放效果，确保定位更清晰
    setCenter(node.position.x + 32, node.position.y + 32, { duration: 800 })
    // 如果当前缩放比例太小，自动放大
    const { getViewport, setViewport } = useVueFlow()
    const viewport = getViewport()
    if (viewport.zoom < 0.8) {
      setViewport({ x: viewport.x, y: viewport.y, zoom: 1.0 }, { duration: 800 })
    }
  }
}

const highlightCategory = (categoryIndex) => {
  if (categoryIndex === -1) {
    resetHighlight()
    return
  }

  elements.value = elements.value.map(el => {
    const isNode = !el.source
    if (isNode) {
      const isActive = el.data.category === categoryIndex
      return {
        ...el,
        data: { ...el.data, inactive: !isActive },
        style: { ...el.style, opacity: isActive ? 1 : 0.3 }
      }
    } else {
      return {
        ...el,
        data: { ...el.data, inactive: true },
        style: { ...el.style, opacity: 0.1 }
      }
    }
  })
}

defineExpose({
  highlightNode,
  highlightCategory
})

watch(() => props.data, () => {
  runLayout()
}, { deep: true })

watch(() => props.isDark, () => {
  // Update styles for dark mode
  elements.value = elements.value.map(el => {
    if (el.source) { // is edge
      return {
        ...el,
        labelStyle: { ...el.labelStyle, fill: props.isDark ? '#CAC4D0' : '#49454F' },
        style: { ...el.style, stroke: props.isDark ? '#49454F' : '#CAC4D0' }
      }
    }
    return el
  })
})

onMounted(() => {
  runLayout()
  window.addEventListener('resize', runLayout)
})

onUnmounted(() => {
  window.removeEventListener('resize', runLayout)
})
</script>

<style scoped>
.chart-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
  background-color: var(--m3-surface);
  transition: background-color 0.3s ease;
}

/* Custom Node Styles */
.m3-node {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  transition: all 400ms cubic-bezier(0.2, 0, 0, 1);
  cursor: pointer;
}

.m3-node:hover {
  transform: scale(1.05);
  z-index: 10;
}

.m3-node.is-inactive {
  opacity: 0.3;
  filter: grayscale(0.5);
  transform: scale(0.9);
}

.node-content {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  z-index: 2;
  background-color: var(--node-color);
  border: 2px solid var(--m3-surface);
  transition: all 200ms cubic-bezier(0.2, 0, 0, 1);
}

.m3-node:hover .node-content {
  box-shadow: var(--m3-elevation-3);
}

.node-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 400ms cubic-bezier(0.2, 0, 0, 1);
}

.m3-node:hover .node-image {
  transform: scale(1.1);
}

.node-icon {
  color: white;
  font-size: 28px;
  font-weight: 500;
}

.node-label {
  position: absolute;
  top: 100%;
  margin-top: 8px;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  font-size: 12px;
  font-weight: 500;
  color: var(--m3-on-surface);
  text-align: center;
  pointer-events: none;
  transition: all 200ms ease;
  z-index: 20;
  text-shadow: 0 1px 2px rgba(0,0,0,0.1);
}

.m3-node:hover .node-label {
  color: var(--m3-primary);
  transform: translateX(-50%) translateY(2px);
}

.dark .node-label {
  color: var(--m3-on-surface);
}

.node-halo {
  position: absolute;
  top: -12px;
  left: -12px;
  right: -12px;
  bottom: -12px;
  border-radius: 50%;
  background-color: var(--node-color);
  opacity: 0;
  transition: all 400ms cubic-bezier(0.2, 0, 0, 1);
  z-index: 1;
}

.node-selection-ring {
  position: absolute;
  top: -4px;
  left: -4px;
  right: -4px;
  bottom: -4px;
  border-radius: 50%;
  border: 2px solid var(--m3-primary);
  opacity: 0;
  transform: scale(0.8);
  transition: all 300ms cubic-bezier(0.2, 0, 0, 1);
  z-index: 3;
}

.m3-node.is-selected .node-selection-ring {
  opacity: 1;
  transform: scale(1);
}

.m3-node.is-selected .node-halo {
  opacity: 0.15;
  transform: scale(1.1);
  animation: pulse-halo 3s infinite;
}

/* Handle Styles */
/* 锚点基础样式优化 */
:deep(.vue-flow__handle) {
  width: 8px;
  height: 8px;
  background: var(--m3-primary-container);
  border: 1.5px solid var(--m3-surface);
  min-width: 8px;
  min-height: 8px;
  opacity: 0;
  transition: all 0.2s ease;
  z-index: 10;
  /* 确保 Source 和 Target 完美重合 */
  pointer-events: all;
}

/* 精确对齐四个方向，并微调向内偏移以消除连线缝隙 */
:deep(.vue-flow__handle-top) {
  top: 2px !important;
  left: 50% !important;
  transform: translate(-50%, -50%) !important;
}

:deep(.vue-flow__handle-bottom) {
  bottom: 2px !important;
  left: 50% !important;
  transform: translate(-50%, 50%) !important;
}

:deep(.vue-flow__handle-left) {
  left: 2px !important;
  top: 50% !important;
  transform: translate(-50%, -50%) !important;
}

:deep(.vue-flow__handle-right) {
  right: 2px !important;
  top: 50% !important;
  transform: translate(50%, -50%) !important;
}

.m3-node:hover :deep(.vue-flow__handle) {
  opacity: 1;
}

:deep(.vue-flow__handle:hover) {
  background: var(--m3-primary);
  transform: scale(1.3) translate(var(--tw-translate-x, 0), var(--tw-translate-y, 0)) !important;
  /* 注意：scale 会受 translate 影响，我们需要保持 translate */
}

/* 针对 hover 状态下的位移微调，确保放大时不偏移 */
:deep(.vue-flow__handle-top:hover) { transform: translate(-50%, -50%) scale(1.3) !important; }
:deep(.vue-flow__handle-bottom:hover) { transform: translate(-50%, 50%) scale(1.3) !important; }
:deep(.vue-flow__handle-left:hover) { transform: translate(-50%, -50%) scale(1.3) !important; }
:deep(.vue-flow__handle-right:hover) { transform: translate(50%, -50%) scale(1.3) !important; }

@keyframes pulse-halo {
  0% { transform: scale(1); opacity: 0.15; }
  50% { transform: scale(1.3); opacity: 0.05; }
  100% { transform: scale(1); opacity: 0.15; }
}

.m3-node:hover .node-halo {
  opacity: 0.1;
  transform: scale(1.05);
}

/* Vue Flow Overrides */
:deep(.vue-flow__edge-path) {
  stroke-width: 2;
  transition: all 400ms cubic-bezier(0.2, 0, 0, 1);
}

:deep(.vue-flow__edge.selected .vue-flow__edge-path) {
  stroke: var(--m3-primary) !important;
  stroke-width: 3;
}

:deep(.vue-flow__edge:hover .vue-flow__edge-path) {
  stroke-width: 4;
}

:deep(.vue-flow__edge-textbg) {
  fill: var(--m3-surface-container-high);
  rx: 8;
}

:deep(.vue-flow__edge-text) {
  font-weight: 500;
  transition: all 200ms ease;
}

:deep(.vue-flow__controls) {
  background: var(--m3-surface-container);
  border: none;
  border-radius: 16px;
  box-shadow: var(--m3-elevation-3);
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 12px;
}

:deep(.vue-flow__controls-button) {
  fill: var(--m3-on-surface-variant);
  border: none;
  border-radius: 12px;
  width: 40px;
  height: 40px;
  transition: all 200ms cubic-bezier(0.2, 0, 0, 1);
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.vue-flow__controls-button:hover) {
  background: var(--m3-surface-container-highest);
  fill: var(--m3-primary);
}

:deep(.vue-flow__controls-button svg) {
  width: 20px;
  height: 20px;
}
</style>
