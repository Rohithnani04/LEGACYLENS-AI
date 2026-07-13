'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  D3Node,
  D3Link,
  transformGraphData,
  filterGraphData,
  searchNodes,
  getNodeRadius,
  getNodeColor,
  getEdgeStyle,
  exportGraphToSVG,
  downloadGraph,
  GraphNode,
  GraphEdge,
} from '@/lib/utils/graph-utils';
import styles from '@/styles/graph.module.css';

interface DependencyGraphProps {
  nodes: D3Node[];
  links: D3Link[];
  selectedNodeTypes: GraphNode['type'][];
  selectedEdgeTypes: GraphEdge['type'][];
  searchQuery: string;
  onNodeSelect: (node: D3Node | null) => void;
  onZoomChange?: (transform: d3.ZoomTransform) => void;
}

export default function DependencyGraph({
  nodes,
  links,
  selectedNodeTypes,
  selectedEdgeTypes,
  searchQuery,
  onNodeSelect,
  onZoomChange,
}: DependencyGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const simulationRef = useRef<d3.Simulation<D3Node, D3Link> | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Update dimensions on mount and resize
  useEffect(() => {
    const updateDimensions = () => {
      if (svgRef.current) {
        const rect = svgRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: rect.height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Main D3 visualization effect
  useEffect(() => {
    if (!svgRef.current || nodes.length === 0) return;

    const svg = d3.select(svgRef.current);
    const { width, height } = dimensions;

    // Clear previous content
    svg.selectAll('*').remove();

    // Filter data
    const filteredData = filterGraphData(
      { nodes, links },
      selectedNodeTypes,
      selectedEdgeTypes
    );

    // Apply search filter
    const searchedNodes = searchQuery
      ? searchNodes(filteredData.nodes, searchQuery)
      : filteredData.nodes;
    const searchedNodeIds = new Set(searchedNodes.map(n => n.id));
    const searchedLinks = filteredData.links.filter(link => {
      const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
      const targetId = typeof link.target === 'string' ? link.target : link.target.id;
      return searchedNodeIds.has(sourceId) && searchedNodeIds.has(targetId);
    });

    // Create container group for zoom/pan
    const container = svg.append('g').attr('class', 'graph-container');

    // Define arrow markers for directed edges
    const defs = svg.append('defs');
    
    ['READS', 'WRITES', 'EXECUTES', 'CALLS', 'INCLUDES'].forEach(type => {
      const style = getEdgeStyle({ type, source: '', target: '', properties: {} } as D3Link);
      defs.append('marker')
        .attr('id', `arrow-${type}`)
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 20)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', style.color)
        .attr('class', styles.linkArrow);
    });

    // Create force simulation
    const simulation = d3.forceSimulation<D3Node>(searchedNodes)
      .force('link', d3.forceLink<D3Node, D3Link>(searchedLinks)
        .id(d => d.id)
        .distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(30));

    simulationRef.current = simulation;

    // Create links
    const link = container.append('g')
      .selectAll('line')
      .data(searchedLinks)
      .join('line')
      .attr('class', styles.link)
      .attr('stroke', d => getEdgeStyle(d).color)
      .attr('stroke-dasharray', d => getEdgeStyle(d).strokeDasharray)
      .attr('marker-end', d => `url(#arrow-${d.type})`);

    // Create nodes
    const node = container.append('g')
      .selectAll('g')
      .data(searchedNodes)
      .join('g')
      .attr('class', styles.node)
      .call(d3.drag<SVGGElement, D3Node>()
        .on('start', dragStarted)
        .on('drag', dragged)
        .on('end', dragEnded) as any);

    // Add circles to nodes
    node.append('circle')
      .attr('class', styles.nodeCircle)
      .attr('r', d => getNodeRadius(d))
      .attr('fill', d => getNodeColor(d));

    // Add labels to nodes
    node.append('text')
      .attr('class', styles.nodeLabel)
      .attr('dx', 12)
      .attr('dy', 4)
      .text(d => d.label);

    // Node click handler
    node.on('click', (event, d) => {
      event.stopPropagation();
      onNodeSelect(d);
      
      // Highlight selected node and connected nodes
      const connectedNodeIds = new Set<string>();
      searchedLinks.forEach(link => {
        const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
        const targetId = typeof link.target === 'string' ? link.target : link.target.id;
        if (sourceId === d.id) connectedNodeIds.add(targetId);
        if (targetId === d.id) connectedNodeIds.add(sourceId);
      });

      node.classed(styles.nodeSelected, n => n.id === d.id);
      node.classed(styles.nodeHighlighted, n => connectedNodeIds.has(n.id));
      node.classed(styles.nodeDimmed, n => n.id !== d.id && !connectedNodeIds.has(n.id));

      link.classed(styles.linkHighlighted, l => {
        const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
        const targetId = typeof l.target === 'string' ? l.target : l.target.id;
        return sourceId === d.id || targetId === d.id;
      });
      link.classed(styles.linkDimmed, l => {
        const sourceId = typeof l.source === 'string' ? l.source : l.source.id;
        const targetId = typeof l.target === 'string' ? l.target : l.target.id;
        return sourceId !== d.id && targetId !== d.id;
      });
    });

    // Click on background to deselect
    svg.on('click', () => {
      onNodeSelect(null);
      node.classed(styles.nodeSelected, false);
      node.classed(styles.nodeHighlighted, false);
      node.classed(styles.nodeDimmed, false);
      link.classed(styles.linkHighlighted, false);
      link.classed(styles.linkDimmed, false);
    });

    // Update positions on simulation tick
    simulation.on('tick', () => {
      link
        .attr('x1', d => (d.source as D3Node).x!)
        .attr('y1', d => (d.source as D3Node).y!)
        .attr('x2', d => (d.target as D3Node).x!)
        .attr('y2', d => (d.target as D3Node).y!);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    // Zoom behavior
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        container.attr('transform', event.transform);
        if (onZoomChange) {
          onZoomChange(event.transform);
        }
      });

    svg.call(zoom);
    zoomRef.current = zoom;

    // Drag functions
    function dragStarted(event: d3.D3DragEvent<SVGGElement, D3Node, D3Node>) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    }

    function dragged(event: d3.D3DragEvent<SVGGElement, D3Node, D3Node>) {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    }

    function dragEnded(event: d3.D3DragEvent<SVGGElement, D3Node, D3Node>) {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    }

    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [nodes, links, selectedNodeTypes, selectedEdgeTypes, searchQuery, dimensions, onNodeSelect, onZoomChange]);

  return (
    <svg
      ref={svgRef}
      className={styles.graphSvg}
      width="100%"
      height="100%"
    />
  );
}

// Export helper functions for parent component
export function useGraphZoom(svgRef: React.RefObject<SVGSVGElement>) {
  const zoomIn = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current);
      svg.transition().call(
        d3.zoom<SVGSVGElement, unknown>().scaleBy as any,
        1.3
      );
    }
  };

  const zoomOut = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current);
      svg.transition().call(
        d3.zoom<SVGSVGElement, unknown>().scaleBy as any,
        0.7
      );
    }
  };

  const zoomFit = () => {
    if (svgRef.current) {
      const svg = d3.select(svgRef.current);
      svg.transition().call(
        d3.zoom<SVGSVGElement, unknown>().transform as any,
        d3.zoomIdentity
      );
    }
  };

  const exportSVG = () => {
    if (svgRef.current) {
      const svgString = exportGraphToSVG(svgRef.current);
      downloadGraph(svgString, 'dependency-graph.svg', 'image/svg+xml');
    }
  };

  return { zoomIn, zoomOut, zoomFit, exportSVG };
}

// Made with Bob
