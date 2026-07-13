'use client';

import { Close } from '@carbon/icons-react';
import { Tag } from '@carbon/react';
import { D3Node, D3Link, getConnectedNodes } from '@/lib/utils/graph-utils';
import styles from '@/styles/graph.module.css';

interface NodeDetailsProps {
  node: D3Node;
  links: D3Link[];
  onClose: () => void;
}

export default function NodeDetails({ node, links, onClose }: NodeDetailsProps) {
  const connectedNodeIds = getConnectedNodes(node.id, links);
  
  // Get incoming and outgoing connections
  const incomingConnections = links.filter(link => {
    const targetId = typeof link.target === 'string' ? link.target : link.target.id;
    return targetId === node.id;
  });
  
  const outgoingConnections = links.filter(link => {
    const sourceId = typeof link.source === 'string' ? link.source : link.source.id;
    return sourceId === node.id;
  });

  return (
    <div className={styles.detailsPanel}>
      <div className={styles.detailsHeader}>
        <div className={styles.detailsTitle}>{node.label}</div>
        <div className={styles.detailsClose} onClick={onClose}>
          <Close size={20} />
        </div>
      </div>

      {/* Node Type */}
      <div className={styles.detailsSection}>
        <div className={styles.detailsSectionTitle}>Type</div>
        <Tag type="blue">{node.type}</Tag>
      </div>

      {/* Properties */}
      <div className={styles.detailsSection}>
        <div className={styles.detailsSectionTitle}>Properties</div>
        
        <div className={styles.detailsProperty}>
          <span className={styles.detailsPropertyLabel}>ID</span>
          <span className={styles.detailsPropertyValue}>{node.id}</span>
        </div>
        
        {node.complexity !== undefined && (
          <div className={styles.detailsProperty}>
            <span className={styles.detailsPropertyLabel}>Complexity</span>
            <span className={styles.detailsPropertyValue}>
              {node.complexity}
            </span>
          </div>
        )}
        
        {node.linesOfCode !== undefined && node.linesOfCode !== null && (
          <div className={styles.detailsProperty}>
            <span className={styles.detailsPropertyLabel}>Lines of Code</span>
            <span className={styles.detailsPropertyValue}>
              {node.linesOfCode.toLocaleString()}
            </span>
          </div>
        )}
        
        {node.properties && Object.keys(node.properties).length > 0 && (
          <>
            {Object.entries(node.properties).map(([key, value]) => (
              <div key={key} className={styles.detailsProperty}>
                <span className={styles.detailsPropertyLabel}>
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </span>
                <span className={styles.detailsPropertyValue}>
                  {String(value)}
                </span>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Connections */}
      <div className={styles.detailsSection}>
        <div className={styles.detailsSectionTitle}>
          Connections ({connectedNodeIds.size})
        </div>
        
        {incomingConnections.length > 0 && (
          <>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--cds-text-secondary)', marginTop: '8px', marginBottom: '4px' }}>
              INCOMING ({incomingConnections.length})
            </div>
            <div className={styles.connectionsList}>
              {incomingConnections.map((link, idx) => {
                const sourceNode = typeof link.source === 'string' 
                  ? { id: link.source, label: link.source } 
                  : link.source;
                return (
                  <div key={idx} className={styles.connectionItem}>
                    <span className={styles.connectionType}>{link.type}</span>
                    <span>{sourceNode.label}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
        
        {outgoingConnections.length > 0 && (
          <>
            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--cds-text-secondary)', marginTop: '12px', marginBottom: '4px' }}>
              OUTGOING ({outgoingConnections.length})
            </div>
            <div className={styles.connectionsList}>
              {outgoingConnections.map((link, idx) => {
                const targetNode = typeof link.target === 'string' 
                  ? { id: link.target, label: link.target } 
                  : link.target;
                return (
                  <div key={idx} className={styles.connectionItem}>
                    <span className={styles.connectionType}>{link.type}</span>
                    <span>{targetNode.label}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
        
        {connectedNodeIds.size === 0 && (
          <div style={{ fontSize: '12px', color: 'var(--cds-text-secondary)', fontStyle: 'italic' }}>
            No connections
          </div>
        )}
      </div>
    </div>
  );
}

// Made with Bob
