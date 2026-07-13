'use client';

import { Button, Checkbox, Search } from '@carbon/react';
import { ZoomIn, ZoomOut, ZoomFit, Download } from '@carbon/icons-react';
import { GraphNode, GraphEdge } from '@/lib/utils/graph-utils';
import styles from '@/styles/graph.module.css';

interface GraphControlsProps {
  nodeTypes: GraphNode['type'][];
  edgeTypes: GraphEdge['type'][];
  selectedNodeTypes: GraphNode['type'][];
  selectedEdgeTypes: GraphEdge['type'][];
  searchQuery: string;
  onNodeTypeChange: (types: GraphNode['type'][]) => void;
  onEdgeTypeChange: (types: GraphEdge['type'][]) => void;
  onSearchChange: (query: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomFit: () => void;
  onExport: () => void;
}

export default function GraphControls({
  nodeTypes,
  edgeTypes,
  selectedNodeTypes,
  selectedEdgeTypes,
  searchQuery,
  onNodeTypeChange,
  onEdgeTypeChange,
  onSearchChange,
  onZoomIn,
  onZoomOut,
  onZoomFit,
  onExport,
}: GraphControlsProps) {
  const handleNodeTypeToggle = (type: GraphNode['type']) => {
    if (selectedNodeTypes.includes(type)) {
      onNodeTypeChange(selectedNodeTypes.filter(t => t !== type));
    } else {
      onNodeTypeChange([...selectedNodeTypes, type]);
    }
  };

  const handleEdgeTypeToggle = (type: GraphEdge['type']) => {
    if (selectedEdgeTypes.includes(type)) {
      onEdgeTypeChange(selectedEdgeTypes.filter(t => t !== type));
    } else {
      onEdgeTypeChange([...selectedEdgeTypes, type]);
    }
  };

  return (
    <div className={styles.controlsPanel}>
      <div className={styles.controlsTitle}>Graph Controls</div>

      {/* Search */}
      <div className={styles.controlGroup}>
        <label className={styles.controlLabel}>Search Nodes</label>
        <Search
          size="sm"
          placeholder="Search by name..."
          labelText=""
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className={styles.searchInput}
        />
      </div>

      {/* Node Type Filters */}
      <div className={styles.controlGroup}>
        <label className={styles.controlLabel}>Node Types</label>
        <div className={styles.filterCheckboxes}>
          {nodeTypes.map(type => (
            <Checkbox
              key={type}
              id={`node-${type}`}
              labelText={type}
              checked={selectedNodeTypes.includes(type)}
              onChange={() => handleNodeTypeToggle(type)}
            />
          ))}
        </div>
      </div>

      {/* Edge Type Filters */}
      <div className={styles.controlGroup}>
        <label className={styles.controlLabel}>Relationship Types</label>
        <div className={styles.filterCheckboxes}>
          {edgeTypes.map(type => (
            <Checkbox
              key={type}
              id={`edge-${type}`}
              labelText={type}
              checked={selectedEdgeTypes.includes(type)}
              onChange={() => handleEdgeTypeToggle(type)}
            />
          ))}
        </div>
      </div>

      {/* Zoom Controls */}
      <div className={styles.controlGroup}>
        <label className={styles.controlLabel}>Zoom</label>
        <div className={styles.zoomButtons}>
          <Button
            kind="ghost"
            size="sm"
            renderIcon={ZoomIn}
            iconDescription="Zoom In"
            hasIconOnly
            onClick={onZoomIn}
          />
          <Button
            kind="ghost"
            size="sm"
            renderIcon={ZoomOut}
            iconDescription="Zoom Out"
            hasIconOnly
            onClick={onZoomOut}
          />
          <Button
            kind="ghost"
            size="sm"
            renderIcon={ZoomFit}
            iconDescription="Fit to Screen"
            hasIconOnly
            onClick={onZoomFit}
          />
        </div>
      </div>

      {/* Export */}
      <div className={styles.controlGroup}>
        <Button
          kind="tertiary"
          size="sm"
          renderIcon={Download}
          onClick={onExport}
        >
          Export SVG
        </Button>
      </div>
    </div>
  );
}

// Made with Bob
