'use client';

import { NODE_COLORS, EDGE_STYLES } from '@/lib/utils/graph-utils';
import styles from '@/styles/graph.module.css';

export default function GraphLegend() {
  return (
    <div className={styles.legend}>
      <div className={styles.legendTitle}>Legend</div>
      
      <div className={styles.legendItems}>
        {/* Node Types */}
        <div style={{ marginBottom: '8px', fontSize: '11px', fontWeight: 600, color: 'var(--cds-text-secondary)' }}>
          NODE TYPES
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={styles.legendColor} 
            style={{ backgroundColor: NODE_COLORS.Program }}
          />
          <span>Program (COBOL)</span>
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={styles.legendColor} 
            style={{ backgroundColor: NODE_COLORS.Copybook }}
          />
          <span>Copybook</span>
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={styles.legendColor} 
            style={{ backgroundColor: NODE_COLORS.JCL }}
          />
          <span>JCL Job</span>
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={styles.legendColor} 
            style={{ backgroundColor: NODE_COLORS.DataFile }}
          />
          <span>Data File</span>
        </div>

        {/* Relationship Types */}
        <div style={{ marginTop: '16px', marginBottom: '8px', fontSize: '11px', fontWeight: 600, color: 'var(--cds-text-secondary)' }}>
          RELATIONSHIPS
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={styles.legendLine}
            style={{ backgroundColor: EDGE_STYLES.CALLS.color }}
          />
          <span>CALLS</span>
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={`${styles.legendLine} ${styles.legendLineDashed}`}
            style={{ 
              background: `repeating-linear-gradient(to right, ${EDGE_STYLES.INCLUDES.color} 0, ${EDGE_STYLES.INCLUDES.color} 4px, transparent 4px, transparent 8px)`
            }}
          />
          <span>INCLUDES</span>
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={`${styles.legendLine} ${styles.legendLineDotted}`}
            style={{ 
              background: `repeating-linear-gradient(to right, ${EDGE_STYLES.EXECUTES.color} 0, ${EDGE_STYLES.EXECUTES.color} 2px, transparent 2px, transparent 4px)`
            }}
          />
          <span>EXECUTES</span>
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={styles.legendLine}
            style={{ backgroundColor: EDGE_STYLES.READS.color }}
          />
          <span>READS</span>
        </div>
        
        <div className={styles.legendItem}>
          <div 
            className={styles.legendLine}
            style={{ backgroundColor: EDGE_STYLES.WRITES.color }}
          />
          <span>WRITES</span>
        </div>
      </div>
    </div>
  );
}

// Made with Bob
