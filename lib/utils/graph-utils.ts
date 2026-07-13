/**
 * Graph Utilities for Dependency Graph Visualization
 * Provides helper functions for graph data transformation and manipulation
 */

export interface GraphNode {
  id: string;
  label: string;
  type: 'Program' | 'Copybook' | 'JCL' | 'DataFile';
  properties?: Record<string, any>;
  complexity?: number;
  linesOfCode?: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  type: 'CALLS' | 'INCLUDES' | 'EXECUTES' | 'READS' | 'WRITES';
  properties?: Record<string, any>;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  metadata?: {
    nodeCount: number;
    edgeCount: number;
    [key: string]: any;
  };
}

export interface D3Node extends GraphNode {
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface D3Link {
  source: D3Node | string;
  target: D3Node | string;
  type: 'CALLS' | 'INCLUDES' | 'EXECUTES' | 'READS' | 'WRITES';
  properties?: Record<string, any>;
}

/**
 * Node type colors for visualization
 */
export const NODE_COLORS: Record<GraphNode['type'], string> = {
  Program: '#0f62fe',      // IBM Blue 60
  Copybook: '#24a148',     // IBM Green 50
  JCL: '#ff832b',          // IBM Orange 40
  DataFile: '#8a3ffc',     // IBM Purple 50
};

/**
 * Node type icons (Carbon icon names)
 */
export const NODE_ICONS: Record<GraphNode['type'], string> = {
  Program: 'code',
  Copybook: 'document',
  JCL: 'script',
  DataFile: 'data-base',
};

/**
 * Edge type styles
 */
export const EDGE_STYLES: Record<GraphEdge['type'], { strokeDasharray: string; color: string }> = {
  CALLS: { strokeDasharray: '0', color: '#525252' },           // Solid line
  INCLUDES: { strokeDasharray: '5,5', color: '#525252' },      // Dashed line
  EXECUTES: { strokeDasharray: '2,2', color: '#525252' },      // Dotted line
  READS: { strokeDasharray: '0', color: '#0f62fe' },           // Solid blue
  WRITES: { strokeDasharray: '0', color: '#da1e28' },          // Solid red
};

/**
 * Transform API graph data to D3-compatible format
 */
export function transformGraphData(data: GraphData): { nodes: D3Node[]; links: D3Link[] } {
  const nodes: D3Node[] = data.nodes.map(node => ({
    ...node,
    x: undefined,
    y: undefined,
    vx: undefined,
    vy: undefined,
    fx: null,
    fy: null,
  }));

  const links: D3Link[] = data.edges.map(edge => ({
    ...edge,
    source: edge.source,
    target: edge.target,
  }));

  return { nodes, links };
}

/**
 * Filter nodes by type
 */
export function filterNodesByType(
  nodes: D3Node[],
  types: GraphNode['type'][]
): D3Node[] {
  if (types.length === 0) return nodes;
  return nodes.filter(node => types.includes(node.type));
}

/**
 * Filter edges by type
 */
export function filterEdgesByType(
  edges: D3Link[],
  types: GraphEdge['type'][]
): D3Link[] {
  if (types.length === 0) return edges;
  return edges.filter(edge => types.includes(edge.type));
}

/**
 * Filter graph data by node and edge types
 */
export function filterGraphData(
  data: { nodes: D3Node[]; links: D3Link[] },
  nodeTypes: GraphNode['type'][],
  edgeTypes: GraphEdge['type'][]
): { nodes: D3Node[]; links: D3Link[] } {
  const filteredNodes = filterNodesByType(data.nodes, nodeTypes);
  const nodeIds = new Set(filteredNodes.map(n => n.id));
  
  const filteredLinks = filterEdgesByType(data.links, edgeTypes).filter(
    link => {
      // Handle undefined source/target
      if (!link.source || !link.target) return false;
      
      const sourceId = typeof link.source === 'string' ? link.source : link.source?.id;
      const targetId = typeof link.target === 'string' ? link.target : link.target?.id;
      
      // Ensure both IDs exist before checking
      return sourceId && targetId && nodeIds.has(sourceId) && nodeIds.has(targetId);
    }
  );

  return { nodes: filteredNodes, links: filteredLinks };
}

/**
 * Search nodes by label
 */
export function searchNodes(nodes: D3Node[], query: string): D3Node[] {
  if (!query.trim()) return nodes;
  const lowerQuery = query.toLowerCase();
  return nodes.filter(node => 
    node.label.toLowerCase().includes(lowerQuery) ||
    node.id.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Get node radius based on complexity or default
 */
export function getNodeRadius(node: D3Node, minRadius = 8, maxRadius = 20): number {
  if (!node.complexity) return minRadius;
  
  // Scale complexity (0-100) to radius range
  const normalized = Math.min(node.complexity / 100, 1);
  return minRadius + (maxRadius - minRadius) * normalized;
}

/**
 * Get node color based on type
 */
export function getNodeColor(node: D3Node): string {
  return NODE_COLORS[node.type] || '#525252';
}

/**
 * Get edge style based on type
 */
export function getEdgeStyle(edge: D3Link): { strokeDasharray: string; color: string } {
  return EDGE_STYLES[edge.type] || { strokeDasharray: '0', color: '#525252' };
}

/**
 * Calculate graph statistics
 */
export function calculateGraphStats(data: { nodes: D3Node[]; links: D3Link[] }) {
  const nodesByType = data.nodes.reduce((acc, node) => {
    acc[node.type] = (acc[node.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const edgesByType = data.links.reduce((acc, edge) => {
    acc[edge.type] = (acc[edge.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const totalComplexity = data.nodes.reduce((sum, node) => sum + (node.complexity || 0), 0);
  const avgComplexity = data.nodes.length > 0 ? totalComplexity / data.nodes.length : 0;

  return {
    totalNodes: data.nodes.length,
    totalEdges: data.links.length,
    nodesByType,
    edgesByType,
    avgComplexity: Math.round(avgComplexity * 10) / 10,
  };
}

/**
 * Export graph to SVG string
 */
export function exportGraphToSVG(svgElement: SVGSVGElement): string {
  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(svgElement);
  
  // Add XML declaration
  svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
  
  return svgString;
}

/**
 * Download graph as file
 */
export function downloadGraph(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Get connected nodes (neighbors)
 */
export function getConnectedNodes(nodeId: string, links: D3Link[]): Set<string> {
  const connected = new Set<string>();
  
  links.forEach(link => {
    const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
    const targetId = typeof link.target === 'string' ? link.target : link.target.id;
    
    if (sourceId === nodeId) {
      connected.add(targetId);
    } else if (targetId === nodeId) {
      connected.add(sourceId);
    }
  });
  
  return connected;
}

/**
 * Find shortest path between two nodes (BFS)
 */
export function findShortestPath(
  startId: string,
  endId: string,
  links: D3Link[]
): string[] | null {
  if (startId === endId) return [startId];
  
  const adjacency = new Map<string, string[]>();
  links.forEach(link => {
    const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
    const targetId = typeof link.target === 'string' ? link.target : link.target.id;
    
    if (!adjacency.has(sourceId)) adjacency.set(sourceId, []);
    if (!adjacency.has(targetId)) adjacency.set(targetId, []);
    
    adjacency.get(sourceId)!.push(targetId);
    adjacency.get(targetId)!.push(sourceId);
  });
  
  const queue: [string, string[]][] = [[startId, [startId]]];
  const visited = new Set<string>([startId]);
  
  while (queue.length > 0) {
    const [current, path] = queue.shift()!;
    
    if (current === endId) {
      return path;
    }
    
    const neighbors = adjacency.get(current) || [];
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push([neighbor, [...path, neighbor]]);
      }
    }
  }
  
  return null; // No path found
}

// Made with Bob
