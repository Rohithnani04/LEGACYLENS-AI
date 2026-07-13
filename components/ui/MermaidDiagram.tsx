'use client';

import { useEffect, useRef, useState } from 'react';

// Zoom configuration constants
const ZOOM_STEP = 0.2;
const MAX_ZOOM = 3;
const MIN_ZOOM = 0.2;
const CONTAINER_PADDING = 80;
const DIAGRAM_PADDING = 40;

// Helper function to calculate SVG bounding box from modified attributes
function calculateSVGBounds(svgElement: SVGElement): { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  
  const shapes = svgElement.querySelectorAll('rect, circle, ellipse, polygon, path, line, polyline');
  shapes.forEach((shape) => {
    if (shape.tagName === 'rect') {
      const x = parseFloat(shape.getAttribute('x') || '0');
      const y = parseFloat(shape.getAttribute('y') || '0');
      const width = parseFloat(shape.getAttribute('width') || '0');
      const height = parseFloat(shape.getAttribute('height') || '0');
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + width);
      maxY = Math.max(maxY, y + height);
    } else if (shape.tagName === 'circle') {
      const cx = parseFloat(shape.getAttribute('cx') || '0');
      const cy = parseFloat(shape.getAttribute('cy') || '0');
      const r = parseFloat(shape.getAttribute('r') || '0');
      minX = Math.min(minX, cx - r);
      minY = Math.min(minY, cy - r);
      maxX = Math.max(maxX, cx + r);
      maxY = Math.max(maxY, cy + r);
    } else if (shape.tagName === 'ellipse') {
      const cx = parseFloat(shape.getAttribute('cx') || '0');
      const cy = parseFloat(shape.getAttribute('cy') || '0');
      const rx = parseFloat(shape.getAttribute('rx') || '0');
      const ry = parseFloat(shape.getAttribute('ry') || '0');
      minX = Math.min(minX, cx - rx);
      minY = Math.min(minY, cy - ry);
      maxX = Math.max(maxX, cx + rx);
      maxY = Math.max(maxY, cy + ry);
    } else {
      try {
        const bbox = (shape as SVGGraphicsElement).getBBox();
        minX = Math.min(minX, bbox.x);
        minY = Math.min(minY, bbox.y);
        maxX = Math.max(maxX, bbox.x + bbox.width);
        maxY = Math.max(maxY, bbox.y + bbox.height);
      } catch (e) {
        // Ignore elements without bounding box
      }
    }
  });
  
  const foreignObjects = svgElement.querySelectorAll('foreignObject');
  foreignObjects.forEach((fo) => {
    const x = parseFloat(fo.getAttribute('x') || '0');
    const y = parseFloat(fo.getAttribute('y') || '0');
    const width = parseFloat(fo.getAttribute('width') || '0');
    const height = parseFloat(fo.getAttribute('height') || '0');
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + width);
    maxY = Math.max(maxY, y + height);
  });
  
  const padding = DIAGRAM_PADDING;
  minX -= padding;
  minY -= padding;
  maxX += padding;
  maxY += padding;
  
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX - minX,
    height: maxY - minY
  };
}

// Helper function to inline computed styles into SVG elements
function inlineComputedStyles(svgClone: SVGElement, originalSvg: SVGElement): void {
  const originalForeignObjects = originalSvg.querySelectorAll('foreignObject');
  const clonedForeignObjects = svgClone.querySelectorAll('foreignObject');
  
  originalForeignObjects.forEach((originalFO, index) => {
    const clonedFO = clonedForeignObjects[index];
    if (!clonedFO) return;
    
    clonedFO.setAttribute('style', 'overflow: visible;');
    
    const originalDiv = originalFO.querySelector('div');
    const clonedDiv = clonedFO.querySelector('div');
    
    if (originalDiv && clonedDiv) {
      const divComputedStyle = window.getComputedStyle(originalDiv);
      clonedDiv.setAttribute('style', `
        text-align: center;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        padding: 12px 20px;
        box-sizing: border-box;
        overflow: visible;
        white-space: nowrap;
        word-wrap: normal;
        max-width: none !important;
        font-family: ${divComputedStyle.fontFamily};
        font-size: ${divComputedStyle.fontSize};
        color: ${divComputedStyle.color};
      `);
      
      const originalSpans = originalDiv.querySelectorAll('span, p');
      const clonedSpans = clonedDiv.querySelectorAll('span, p');
      
      originalSpans.forEach((originalSpan, spanIndex) => {
        const clonedSpan = clonedSpans[spanIndex];
        if (clonedSpan) {
          const spanComputedStyle = window.getComputedStyle(originalSpan);
          clonedSpan.setAttribute('style', `
            white-space: nowrap;
            overflow: visible;
            font-family: ${spanComputedStyle.fontFamily};
            font-size: ${spanComputedStyle.fontSize};
            color: ${spanComputedStyle.color};
          `);
        }
      });
    }
  });
}

// Helper function to create and download SVG blob
function createDownloadBlob(svgString: string): void {
  const blob = new Blob([svgString], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `diagram-${Date.now()}.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface MermaidDiagramProps {
  children: string;
  className?: string;
  initialZoom?: number; // Optional initial zoom level (default: fit to screen)
  showControls?: boolean; // Whether to show zoom controls (default: true)
  onZoomChange?: (zoom: number, baseZoom: number) => void; // Callback for external control
  onDownload?: () => void; // Callback for external download button
}

export default function MermaidDiagram({
  children,
  className = '',
  initialZoom,
  showControls = true,
  onZoomChange,
  onDownload
}: MermaidDiagramProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [baseZoom, setBaseZoom] = useState(1); // The fit-to-screen zoom level (treated as 100%)
  const [svgContent, setSvgContent] = useState<string>('');
  const [initialZoomCalculated, setInitialZoomCalculated] = useState(false);

  useEffect(() => {
    // Reset initial zoom calculation when diagram content changes
    setInitialZoomCalculated(false);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('[MermaidDiagram] useEffect triggered');
      console.log('[MermaidDiagram] ref.current:', !!ref.current);
      console.log('[MermaidDiagram] children:', children ? children.substring(0, 100) : 'null');
    }
    
    if (!children) {
      if (process.env.NODE_ENV === 'development') {
        console.log('[MermaidDiagram] Early return - no children');
      }
      return;
    }

    let isMounted = true;
    let retryTimeout: NodeJS.Timeout | null = null;

    const renderDiagram = async () => {
      // Wait for ref to be available
      if (!ref.current) {
        if (process.env.NODE_ENV === 'development') {
          console.log('[MermaidDiagram] Ref not ready, retrying in 50ms...');
        }
        retryTimeout = setTimeout(renderDiagram, 50);
        return;
      }
      
      if (!isMounted) return;
      
      try {
        setIsRendering(true);
        setError(null);

        // Dynamic import of mermaid (like ArchitectureBlueprint)
        const mermaid = (await import('mermaid')).default;
        
        // Initialize mermaid with the same config as ArchitectureBlueprint
        mermaid.initialize({
          startOnLoad: false,
          theme: 'default',
          securityLevel: 'loose',
          fontFamily: 'IBM Plex Sans, sans-serif',
          flowchart: {
            htmlLabels: true,  // CRITICAL: Allows multi-line labels
            curve: 'basis',
            nodeSpacing: 50,
            rankSpacing: 50,
            padding: 20,
            useMaxWidth: false  // Allow diagram to be wider than container
          },
          themeVariables: {
            primaryColor: '#e0e5ff',
            primaryTextColor: '#161616',
            primaryBorderColor: '#0f62fe',
            lineColor: '#8d8d8d',
            secondaryColor: '#f4f4f4',
            tertiaryColor: '#ffffff',
            fontSize: '14px',
            fontFamily: 'IBM Plex Sans, sans-serif',
            // FIX: Increase node width to prevent text clipping
            nodeWidth: 300,  // Increased from default ~150px
            nodeHeight: 60
          },
        });

        // Sanitize the diagram to fix common syntax issues
        let sanitizedDiagram = children.trim();
        
        // Fix: Clean up node labels in a single pass
        sanitizedDiagram = sanitizedDiagram.replace(/\[([^\]]*)\]/g, (match, content) => {
          // Remove problematic characters:
          // 1. Remove parentheses
          // 2. Remove backslashes (including \n, \t, etc.)
          // 3. Keep only safe characters: alphanumeric, spaces, hyphens, colons, commas, periods
          let cleaned = content
            .replace(/[()]/g, '')                           // Remove parentheses
            .replace(/\\[ntr]/g, ' ')                       // Replace \n, \t, \r with space
            .replace(/\\/g, '')                             // Remove remaining backslashes
            .replace(/[^a-zA-Z0-9\s\-:.,]/g, '')           // Remove other special chars
            .replace(/\s+/g, ' ')                           // Normalize multiple spaces
            .trim();                                        // Trim whitespace
          
          return `[${cleaned}]`;
        });
        
        if (process.env.NODE_ENV === 'development') {
          console.log('[MermaidDiagram] Attempting to render diagram');
          console.log('[MermaidDiagram] Diagram content length:', sanitizedDiagram.length);
          console.log('[MermaidDiagram] First 200 chars:', sanitizedDiagram.substring(0, 200));
        }
        
        // Generate unique ID
        const id = `mermaid-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Render the diagram
        const { svg } = await mermaid.render(id, sanitizedDiagram);
        
        if (process.env.NODE_ENV === 'development') {
          console.log('[MermaidDiagram] Rendering successful');
        }
        
        if (ref.current && isMounted) {
          // Find or create container div - MUST match class name in zoom effect
          let container = ref.current.querySelector('.mermaid-diagram-container') as HTMLDivElement;
          if (!container) {
            container = document.createElement('div');
            container.className = 'mermaid-diagram-container';
            ref.current.appendChild(container);
          }
          
          // Set SVG content
          container.innerHTML = svg;
          setSvgContent(svg);
          
          // Apply styling
          const svgElement = container.querySelector('svg');
          if (svgElement) {
            // Store original viewBox if not already stored
            if (!svgElement.dataset.originalViewBox && svgElement.getAttribute('viewBox')) {
              svgElement.dataset.originalViewBox = svgElement.getAttribute('viewBox') || '';
            }

            // Get the natural size of the SVG using intrinsic dimensions first.
            // Relying on getBoundingClientRect() too early can return 0x0 and collapse the diagram.
            const viewBox = svgElement.viewBox?.baseVal;
            let svgWidth = viewBox?.width || 0;
            let svgHeight = viewBox?.height || 0;

            if (!svgWidth || !svgHeight) {
              svgWidth = parseFloat(svgElement.getAttribute('width') || '0');
              svgHeight = parseFloat(svgElement.getAttribute('height') || '0');
            }

            if (!svgWidth || !svgHeight) {
              const rect = svgElement.getBoundingClientRect();
              svgWidth = rect.width;
              svgHeight = rect.height;
            }

            if (!svgWidth || !svgHeight) {
              svgWidth = 1;
              svgHeight = 1;
            }
            
            // Store original dimensions for zoom calculations
            container.dataset.originalWidth = svgWidth.toString();
            container.dataset.originalHeight = svgHeight.toString();
            
            // Calculate initial zoom to fit screen width (only once, on first render)
            if (!initialZoomCalculated) {
              const parentContainer = ref.current;
              if (parentContainer) {
                let calculatedZoom: number;
                
                if (initialZoom !== undefined) {
                  // Use provided initial zoom
                  calculatedZoom = initialZoom;
                } else {
                  // Auto-calculate zoom to fit width
                  const parentWidth = parentContainer.clientWidth;
                  const availableWidth = parentWidth - CONTAINER_PADDING;
                  
                  // Guard against division by zero
                  if (svgWidth <= 0) {
                    calculatedZoom = 1;
                  } else {
                    // Calculate zoom to fit width (allow zooming out for large diagrams)
                    calculatedZoom = availableWidth / svgWidth;
                    // Cap at reasonable bounds
                    calculatedZoom = Math.max(MIN_ZOOM, Math.min(1, calculatedZoom));
                  }
                }
                
                // Set this as the base zoom (100% reference point)
                setBaseZoom(calculatedZoom);
                setZoom(calculatedZoom);
                
                setInitialZoomCalculated(true);
              }
            }
            
            // Apply current zoom styling (always, regardless of initial calculation)
            container.style.transform = `scale(${zoom})`;
            container.style.transformOrigin = 'top left';
            
            // Set container width to match SVG dimensions for proper layout
            container.style.width = `${svgWidth}px`;
            container.style.minWidth = `${svgWidth}px`;
            
            // Add margin to expand parent container
            const marginRight = svgWidth * (zoom - 1);
            const marginBottom = svgHeight * (zoom - 1);
            container.style.marginRight = `${marginRight}px`;
            container.style.marginBottom = `${marginBottom}px`;
            container.style.marginLeft = '0px';
            
            // SVG styling
            svgElement.style.width = '100%';
            svgElement.style.height = 'auto';
            svgElement.style.display = 'block';
          }
        }
        
        setIsRendering(false);
        
      } catch (err: any) {
        console.error('[MermaidDiagram] Rendering error:', err);
        console.error('[MermaidDiagram] Error details:', {
          message: err.message,
          stack: err.stack,
          diagramLength: children.length
        });
        setError(err.message || 'Failed to render diagram');
        setIsRendering(false);
      }
    };

    // Add delay to ensure DOM is ready
    const timer = setTimeout(renderDiagram, 100);
    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (retryTimeout) {
        clearTimeout(retryTimeout);
      }
    };
  }, [children]); // Only re-run when children changes, not when initialZoomCalculated changes

  // Update zoom when it changes
  useEffect(() => {
    if (!ref.current || !initialZoomCalculated) return;
    
    const container = ref.current.querySelector('.mermaid-diagram-container') as HTMLDivElement;
    if (!container) return;
    
    const svgElement = container.querySelector('svg');
    if (!svgElement) return;
        
        {
          // Store the original dimensions if not already stored
          let originalWidth: number;
          let originalHeight: number;
          
          if (!container.dataset.originalWidth) {
            const rect = svgElement.getBoundingClientRect();
            originalWidth = rect.width;
            originalHeight = rect.height;
            container.dataset.originalWidth = originalWidth.toString();
            container.dataset.originalHeight = originalHeight.toString();
          } else {
            originalWidth = parseFloat(container.dataset.originalWidth || '0');
            originalHeight = parseFloat(container.dataset.originalHeight || '0');
          }
          
          // Apply transform to inner container
          container.style.transform = `scale(${zoom})`;
          container.style.transformOrigin = 'top left';
          
          // CRITICAL: Set explicit width/height on container to make parent aware of scaled size
          // The transform doesn't affect layout, so we need to manually set dimensions
          container.style.width = `${originalWidth}px`;
          container.style.height = `${originalHeight}px`;
          
          // Add margin to compensate for the scale transform
          // This pushes the boundaries out so the parent container expands
          const marginRight = originalWidth * (zoom - 1);
          const marginBottom = originalHeight * (zoom - 1);
          container.style.marginRight = `${marginRight}px`;
          container.style.marginBottom = `${marginBottom}px`;
          container.style.marginLeft = '0px';
        }
  }, [zoom, initialZoomCalculated]);

  const handleDownloadSVG = () => {
    if (!ref.current) return;
    
    const container = ref.current.querySelector('.mermaid-diagram-container');
    const svgElement = container?.querySelector('svg');
    if (!svgElement) return;
    
    // Calculate bounding box from modified attributes
    const bounds = calculateSVGBounds(svgElement);
    
    // Validate that we found valid shapes
    if (bounds.minX === Infinity || bounds.maxX === -Infinity) {
      console.error('[MermaidDiagram] No valid shapes found in SVG for download');
      return;
    }
    
    // Clone the SVG to avoid modifying the displayed version
    const svgClone = svgElement.cloneNode(true) as SVGElement;
    
    // Remove transform and inline styles
    svgClone.style.transform = '';
    if (svgClone.style.width) svgClone.style.width = '';
    if (svgClone.style.height) svgClone.style.height = '';
    if (svgClone.style.display) svgClone.style.display = '';
    
    // Update viewBox and dimensions
    svgClone.setAttribute('viewBox', `${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`);
    svgClone.setAttribute('width', bounds.width.toString());
    svgClone.setAttribute('height', bounds.height.toString());
    
    // Inline computed styles for proper rendering when downloaded
    inlineComputedStyles(svgClone, svgElement);
    
    // Serialize and download
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgClone);
    createDownloadBlob(svgString);
  };

  const handleZoomIn = () => {
    const newZoom = Math.min(zoom + ZOOM_STEP * baseZoom, MAX_ZOOM);
    setZoom(newZoom);
    onZoomChange?.(newZoom, baseZoom);
  };
  
  const handleZoomOut = () => {
    const newZoom = Math.max(zoom - ZOOM_STEP * baseZoom, MIN_ZOOM);
    setZoom(newZoom);
    onZoomChange?.(newZoom, baseZoom);
  };
  
  const handleZoomReset = () => {
    setZoom(baseZoom);
    onZoomChange?.(baseZoom, baseZoom);
  };
  
  const handleDownload = () => {
    if (onDownload) {
      onDownload();
    } else {
      handleDownloadSVG();
    }
  };

  return (
    <div className={`mermaid-diagram-wrapper ${className}`}>
      {showControls && !isRendering && !error && (
        <div className="mermaid-zoom-controls">
          <button
            onClick={handleZoomOut}
            className="mermaid-zoom-btn"
            title="Zoom Out"
            disabled={zoom <= MIN_ZOOM}
          >
            <span>−</span>
          </button>
          <button
            onClick={handleZoomReset}
            className="mermaid-zoom-btn mermaid-zoom-display"
            title="Reset Zoom"
          >
            <span>{Math.round((zoom / baseZoom) * 100)}%</span>
          </button>
          <button
            onClick={handleZoomIn}
            className="mermaid-zoom-btn"
            title="Zoom In"
            disabled={zoom >= MAX_ZOOM}
          >
            <span>+</span>
          </button>
          <button
            onClick={handleDownload}
            className="mermaid-download-btn"
            title="Download as SVG"
          >
            <span>⬇</span>
            <span>Download SVG</span>
          </button>
        </div>
      )}
      <div ref={ref} className="mermaid-diagram">
        {isRendering && !error && (
          <div className="mermaid-loading">
            <p>Rendering diagram...</p>
          </div>
        )}
        {error && (
          <div className="mermaid-error">
            <p><strong>Failed to render diagram:</strong> {error}</p>
            <details>
              <summary>View diagram source</summary>
              <pre><code>{children}</code></pre>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}

// Made with Bob