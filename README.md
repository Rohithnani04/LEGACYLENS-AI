<<<<<<< HEAD
# LegacyLens AI - Frontend

**AI-Powered Mainframe Modernization Platform**

Enterprise-grade legacy code analysis and modernization platform with complete implementation guidance using IBM ICA Agent API and IBM Carbon Design System.

[![Next.js](https://img.shields.io/badge/Next.js-16.2.6-black)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19.2.4-blue)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://www.typescriptlang.org)
[![IBM Carbon](https://img.shields.io/badge/IBM%20Carbon-1.107.1-blue)](https://carbondesignsystem.com)
[![SQLite](https://img.shields.io/badge/SQLite-3-green)](https://www.sqlite.org)

## 🚀 Quick Start

### Prerequisites

- **Node.js** 20+ and npm
- **ICA Agent API Key** (IBM Langflow Agent Studio - required for analysis)

**Note:** The system uses SQLite for all data storage.

### Installation

1. **Clone the repository**
```bash
cd app
npm install
```

2. **Set up environment variables**
```bash
# Copy the example environment file
cp .env.example .env.local
# Edit .env.local with your ICA Agent API credentials
```

**Required Environment Variables:**
```bash
# ICA Agent API (required)
ICA_AGENT_API_URL=https://langflow.servicesessentials.ibm.com/api/v1/run/{agent-id}?stream=false
ICA_AGENT_API_KEY=your_api_key_here

# Optional: Separate recommendations agent
ICA_RECOMMENDATIONS_AGENT_URL=https://langflow.servicesessentials.ibm.com/api/v1/run/{recommendations-agent-id}?stream=false
```

3. **Run the development server**
```bash
npm run dev
```

4. **Open your browser**
Navigate to [http://localhost:3000](http://localhost:3000)

The SQLite database will be automatically created at `../database/legacylens.db` on first run.

## 📁 Project Structure

```
app/
├── app/                          # Next.js App Router
│   ├── api/                      # API routes
│   │   ├── projects/             # Project management
│   │   │   ├── route.ts          # List/create projects
│   │   │   └── [id]/
│   │   │       ├── route.ts      # Get/delete project
│   │   │       ├── upload/       # File upload
│   │   │       └── analyze/      # Analysis trigger
│   │   └── health/               # Health check
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Home page
├── lib/                          # Core libraries
│   ├── db/                       # Database layer
│   │   ├── sqlite.ts             # SQLite connection and CRUD helpers
│   │   └── sqlite-graph.ts       # Graph data operations
│   ├── services/                 # Business logic
│   │   ├── ica-agent.ts          # ICA Agent API client
│   │   ├── ica-recommendations.ts # Recommendations agent
│   │   └── file-processor.ts    # ZIP extraction & processing
│   └── types/                    # TypeScript types
│       ├── project.ts
│       └── ica-agent.ts
├── components/                   # React components
│   ├── analysis/                 # Analysis components
│   ├── graph/                    # Graph visualization
│   ├── layout/                   # Layout components
│   ├── projects/                 # Project components
│   ├── recommendations/          # Recommendations UI
│   └── ui/                       # Reusable UI components
├── tests/                        # Test files
│   ├── unit/                     # Unit tests
│   └── README.md                 # Testing guide and conventions
└── public/                       # Static assets

database/
├── schema.sql                    # SQLite database schema
├── legacylens.db                 # SQLite database (auto-created)
└── uploads/                      # Uploaded files (auto-created)
```

## 🔌 API Endpoints

### Projects

**List Projects**
```http
GET /api/projects?q=search_query
```

**Create Project**
```http
POST /api/projects
Content-Type: application/json

{
  "name": "Core Banking System",
  "description": "Legacy mainframe application"
}
```

**Get Project Details**
```http
GET /api/projects/:id
```

**Delete Project**
```http
DELETE /api/projects/:id
```

### File Upload

**Upload ZIP File**
```http
POST /api/projects/:id/upload
Content-Type: multipart/form-data

file: <ZIP file>
```

**Get Upload Config**
```http
GET /api/projects/:id/upload
```

### Analysis

**Trigger Analysis**
```http
POST /api/projects/:id/analyze
```

**Get Analysis Status**
```http
GET /api/projects/:id/analyze
```

**Get Analysis Progress**
```http
GET /api/projects/:id/analyze/progress
```

### Recommendations

**Get Recommendations**
```http
GET /api/projects/:id/recommendations
```

### Documentation

**Get Project Documentation**
```http
GET /api/projects/:id/documentation
```

**Get File Documentation**
```http
GET /api/projects/:id/files/:fileId/markdown
```

### Graph

**Get Dependency Graph**
```http
GET /api/projects/:id/graph
```

### Compliance

**Get Compliance Data**
```http
GET /api/projects/:id/compliance
```

### Chat

**Initialize Chat Session**
```http
POST /api/chat/init
Content-Type: application/json

{
  "project_id": "project-uuid"
}
```

**Send Chat Message**
```http
POST /api/chat/message
Content-Type: application/json

{
  "session_id": "session-uuid",
  "project_id": "project-uuid",
  "message": "Explain the account management module",
  "is_maximized": false
}
```

### Health Check

**System Health**
```http
GET /api/health
```

## 🗄️ Database Schema

### SQLite Tables

- **projects** - Project metadata and status
- **files** - Uploaded file information and metadata (includes `detailed_markdown` column for per-file documentation)
- **analysis_results** - Per-file ICA Agent analysis results, recommendations, and project documentation (includes `project_documentation` column)
- **graph_nodes** - Dependency graph nodes
- **graph_edges** - Dependency graph relationships
- **ica_cache** - Cached ICA Agent responses

## 🧪 Testing

### Health Check
```bash
curl http://localhost:3000/api/health
```

### Create Project
```bash
curl -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Project","description":"Testing"}'
```

### Upload File
```bash
curl -X POST http://localhost:3000/api/projects/{PROJECT_ID}/upload \
  -F "file=@CORE-BANKING-SYSTEM.zip"
```

### Trigger Analysis
```bash
curl -X POST http://localhost:3000/api/projects/{PROJECT_ID}/analyze
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `ICA_AGENT_API_URL` | ICA Agent API endpoint (full URL with agent ID) | Yes |
| `ICA_AGENT_API_KEY` | ICA Agent API key | Yes |
| `ICA_RECOMMENDATIONS_AGENT_URL` | Separate recommendations agent URL | No |
| `NEXT_PUBLIC_APP_NAME` | Application name | No |

### Supported File Types

- **COBOL** (.cbl, .cob, .cobol)
- **JCL** (.jcl)
- **SAS** (.sas)
- **Copybooks** (.cpy, .copy, .inc)
- **PROC** (.proc, .prc)
- **Data Files** (.dat, .data, .txt)

## 📊 Features Implemented

✅ **Foundation**
- Next.js 16.2.6 with TypeScript and App Router
- IBM Carbon Design System integration
- SQLite database with comprehensive schema
- Responsive design for all screen sizes

✅ **ICA Agent Integration**
- Dual-agent architecture (analysis + recommendations)
- API client with session management
- Unicode character handling
- Comprehensive error handling
- Implementation guide generation

✅ **File Processing**
- ZIP file upload and extraction
- Multi-file type support (COBOL, JCL, SAS, COPYBOOK, PROC)
- Automatic file type detection
- Metadata storage and tracking

✅ **Project Management**
- Full CRUD operations
- Real-time status tracking
- File management and organization
- Project search and filtering

✅ **Analysis & Recommendations**
- AI-powered code analysis per file
- Modernization strategy recommendations
- Component analysis with priorities
- Migration roadmap generation
- Target architecture suggestions
- **Implementation guide with 7-tab interface**
- **Compliance items stored in database** - ICA Agent compliance data persisted in SQLite
- **File Details Modal** - Per-file markdown documentation viewer with embedded Mermaid diagrams (Phase 6 Enhancement)
- **Project Documentation Modal** - Comprehensive project-level documentation with embedded Mermaid diagrams (Phase 6 Enhancement)
- **Table Rendering** - GitHub Flavored Markdown tables with remark-gfm plugin
- **Floating AI Chat** - Context-aware AI assistant for project questions (Phase 6.3) ✨ NEW
- **Embedded Mermaid Diagrams** - Architecture diagrams rendered inline in documentation (Phase 6.2) ✨ NEW

✅ **Manual Testing & Quality Assurance (Phase 5 - Complete)**
- All core features manually tested and validated
- Complete user workflows verified
- Accessibility testing (keyboard navigation, screen readers, ARIA labels)
- Performance validation (graph rendering, large files, API response times)
- Cross-browser testing (Chrome, Edge, Firefox)
- Error handling and edge cases tested
- Platform ready for demonstration

✅ **Implementation Guide (Phase 4)**
- **Architecture Blueprint** - Mermaid diagrams with zoom, export, and sanitization
- **Component Specifications** - OpenAPI specs, data models, technology stack
- **Code Templates** - Multi-language templates with syntax highlighting, copy, and download
- **Setup Instructions** - Progressive wizard with prerequisites and configuration
- **Testing Guide** - Unit, integration, and E2E testing strategies with examples
- **Deployment Guide** - Docker, Kubernetes, and CI/CD configurations
- **Compliance Checklist** - Interactive ICA rules tracking with progress indicators (stored in `analysis_results.implementation_guide` JSON column)

✅ **Visualization**
- Interactive dependency graph (D3.js-based visualization)
- Node details and relationships
- Graph controls and filtering
- Professional IBM Carbon styling
- Mermaid architecture diagrams

✅ **User Interface**
- Dashboard with project overview
- File upload with drag-and-drop
- Analysis progress tracking
- Recommendations display with strategy, components, roadmap, target architecture, and implementation guide content
- Graph visualization
- Responsive layout for mobile/tablet/desktop
- Interactive code templates with copy/download
- Progress tracking for setup and compliance

✅ **Testing**
- Jest unit testing setup
- React Testing Library integration
- Component test examples
- Test coverage reporting

## 🔍 Troubleshooting

### Compliance Items Not Displaying

**Issue:** Compliance checklist shows 0 items despite ICA Agent returning compliance data

**Root Cause:** The fallback compliance generation logic was unconditionally overwriting ICA Agent's parsed compliance data with an empty array.

**Solution Applied:** Modified `app/lib/services/ica-recommendations.ts` (lines 602-617) to conditionally generate fallback only when ICA Agent doesn't provide compliance data.

**Verification Steps:**
1. **Check ICA Agent Response Logs** - Look in `app/logs/ica-agent/` for `*_implementation_guide_response_*.json`
2. **Check Parsed Data Logs** - Look for `*_implementation_guide_parsed_*.json` to verify `ica_compliance` section exists
3. **Verify Database Storage** - Compliance items are stored in `analysis_results.implementation_guide` JSON column
4. **Check UI Display** - Navigate to Recommendations → Implementation Guide → Compliance tab

**Data Flow:**
```
ICA Agent Response (8 items)
  ↓
Parse (line 944-948 in ica-recommendations.ts)
  ↓
Conditional Fallback (line 602-617) - Only if missing
  ↓
Store in DB (analyze/route.ts line 216)
  ↓
Retrieve from DB (recommendations/route.ts line 108-115)
  ↓
Display in UI (ComplianceChecklist component)
```

**Related Files:**
- `app/lib/services/ica-recommendations.ts` - Parsing and fallback logic
- `app/app/api/projects/[id]/analyze/route.ts` - Database storage
- `app/app/api/projects/[id]/recommendations/route.ts` - Database retrieval
- `database/schema.sql` - Database schema with `implementation_guide JSON` column

See [AGENTS.md](../AGENTS.md) for detailed technical documentation of this fix.

### Architecture Diagram Not Displaying

**Issue:** Mermaid diagram shows empty gray box or parse errors
**Solution:** The diagram rendering has been fixed using `mermaid.render()` method with automatic sanitization. If you still see issues:

1. **Check Browser Console** - Look for these logs:
   - "🎨 Rendering Mermaid diagram..."
   - "✅ SVG rendered and styled successfully"
   - If you see "⚠️ SVG not found after rendering", the Mermaid library may not be loaded

2. **Clear Browser Cache** - Hard refresh (Ctrl+Shift+R or Cmd+Shift+R)

3. **Verify Component Names** - Special characters in component names are automatically sanitized:
   - Removes: `()`, `[]`, `{}`, `<>`, `+`, `&`
   - Replaces `+` and `&` with "and"
   - Normalizes whitespace
   - This prevents Mermaid parse errors like "Expecting 'SQE', got 'PS'"

4. **Check Mermaid Syntax** - The diagram uses this format:
   ```
   graph TD
       A[Legacy Mainframe] --> B[API Gateway]
       B --> C[Service 1]
       B --> D[Service 2]
       C --> E[Database]
       D --> E
   ```

5. **View Error Details** - If diagram fails to render, click "Show Diagram Source" to see the raw Mermaid code and error message

### Database Issues

**SQLite:**
- Database is automatically created at `../database/legacylens.db`
- Ensure `database/` directory exists and is writable
- Check file permissions if database creation fails

### ICA Agent API Issues

- Verify API key is set correctly in `.env.local`
- Ensure full URL format: `https://langflow.servicesessentials.ibm.com/api/v1/run/{agent-id}?stream=false`
- Check that `session_id` is included in API payload
- Review API rate limits and quotas
- Check network connectivity to IBM services

### File Upload Issues

- Upload directory is automatically created at `../database/uploads`
- Default max upload size is 100MB
- Ensure ZIP file is valid and not corrupted
- Supported file types: .cbl, .cob, .cobol, .jcl, .sas, .cpy, .copy, .inc, .proc, .prc
- Check browser console for detailed error messages

### Compliance Items Issues

**Missing Compliance Items:**
- Verify ICA Agent API key is valid and agent is returning compliance data
- Check `app/logs/ica-agent/` for response and parsed JSON files
- Ensure `analysis_results.implementation_guide` column contains `ica_compliance` section
- Review browser console for parsing errors

**Empty Compliance Checklist:**
- This was a known bug that has been fixed
- Update to latest version if using older code
- Fallback generation now only triggers when ICA Agent doesn't provide data
- See [AGENTS.md](../AGENTS.md) for technical details

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [IBM Carbon Design System](https://carbondesignsystem.com)
- [D3.js Documentation](https://d3js.org)
- [Mermaid Documentation](https://mermaid.js.org)
- [Jest Testing Framework](https://jestjs.io)
- [React Testing Library](https://testing-library.com/react)
- [React Syntax Highlighter](https://github.com/react-syntax-highlighter/react-syntax-highlighter)

## 🤝 Contributing

See project root README.md for contribution guidelines.

## 📝 License

IBM Internal Project - Bobathon 2026

## 🔗 Related Documentation

- [Main README](../README.md) - Project overview
- [RECOMMENDATIONS.md](RECOMMENDATIONS.md) - Recommendations feature documentation
- [AGENTS.md](AGENTS.md) - ICA Agent integration details and critical patterns
- [Testing Guide](tests/README.md) - Testing documentation
- [Phase 4 Summary](../project-docs/plans/PHASE_4_COMPLETION_SUMMARY.md) - Implementation Guide feature details

## 🎯 Key Components

### Implementation Guide Components
Located in `components/recommendations/implementation-guide/`:

1. **ImplementationGuide.tsx** - Main component with 7-tab interface
2. **ArchitectureBlueprint.tsx** - Mermaid diagram rendering with zoom and export
3. **ComponentSpecification.tsx** - OpenAPI specs and data models
4. **CodeTemplates.tsx** - Multi-language code templates with copy/download
5. **SetupInstructions.tsx** - Progressive setup wizard
6. **TestingGuide.tsx** - Testing strategies and examples
7. **DeploymentGuide.tsx** - Docker, K8s, and CI/CD configurations
8. **ComplianceChecklist.tsx** - ICA rules tracking with progress

### Database Schema
- **analysis_results.implementation_guide** - JSON column storing complete guide data including compliance items
- Structure: `{ setup, code_templates, testing, deployment, ica_compliance: { rules_applied, compliance_checklist, validation_criteria } }`
- Enables caching and fast retrieval of generated guides
- Compliance items persist through entire data flow: Generate → Parse → Store → Retrieve → Display
- See `database/schema.sql` for full schema and [RECOMMENDATIONS.md](RECOMMENDATIONS.md) for detailed structure

### API Endpoints
- **GET /api/projects/:id/recommendations** - Returns recommendations with implementation guide
- **POST /api/projects/:id/analyze** - Triggers analysis and guide generation
- Implementation guide generated during analysis, with a default guide fallback when needed

## 🚀 Development Workflow

1. **Start Development Server**
   ```bash
   cd app
   npm run dev
   ```

2. **Upload Project**
   - Navigate to http://localhost:3000
   - Create new project
   - Upload ZIP file with mainframe code

3. **Trigger Analysis**
   - Click "Analyze" button
   - Wait for ICA Agent to process files
   - View progress in real-time

4. **View Recommendations**
   - Navigate to Recommendations tab
   - Explore Strategy, Components, Roadmap tabs
   - Click "Implementation Guide" for detailed guide

5. **Use Implementation Guide**
   - View architecture diagrams
   - Copy code templates
   - Follow setup instructions
   - Track compliance progress

## 📦 Dependencies

### Core Dependencies
- **next** (16.2.6) - React framework with App Router
- **react** (19.2.4) - UI library
- **react-dom** (19.2.4) - React DOM renderer
- **@carbon/react** (^1.107.1) - IBM Carbon Design System
- **@carbon/icons-react** (^11.80.0) - IBM Carbon icons
- **@carbon/charts** (^1.27.11) - IBM Carbon charts
- **@carbon/charts-react** (^1.27.11) - React wrapper for Carbon charts
- **better-sqlite3** (^12.10.0) - SQLite database driver
- **mermaid** (^11.15.0) - Diagram rendering library
- **react-syntax-highlighter** (^16.1.1) - Code syntax highlighting
- **react-markdown** (^10.1.0) - Markdown rendering with custom components
- **remark-gfm** (^4.0.0) - GitHub Flavored Markdown support (tables, strikethrough, task lists)
- **mermaid** (^11.15.0) - Diagram rendering for embedded architecture diagrams (Phase 6.2)
- **adm-zip** (^0.5.17) - ZIP file processing
- **axios** (^1.16.1) - HTTP client
- **d3** (^7.9.0) - Data visualization
- **date-fns** (^4.2.1) - Date utilities
- **swr** (^2.4.1) - Data fetching hooks
- **uuid** (^14.0.0) - UUID generation

### Development Dependencies
- **typescript** (^5) - Type safety and static analysis
- **@types/node** (^20) - Node.js type definitions
- **@types/react** (^19) - React type definitions
- **@types/react-dom** (^19) - React DOM type definitions
- **@types/better-sqlite3** (^7.6.13) - SQLite type definitions
- **@types/adm-zip** (^0.5.8) - adm-zip type definitions
- **@types/d3** (^7.4.3) - D3 type definitions
- **@types/react-syntax-highlighter** (^15.5.13) - Syntax highlighter types
- **jest** (^30.4.2) - Testing framework
- **@types/jest** (^30.0.0) - Jest type definitions
- **jest-environment-jsdom** (^30.4.1) - Jest DOM environment
- **@testing-library/react** (^16.3.2) - React component testing
- **@testing-library/jest-dom** (^6.9.1) - Jest DOM matchers
- **@testing-library/user-event** (^14.6.1) - User interaction simulation
- **eslint** (^9) - Code linting
- **eslint-config-next** (16.2.6) - Next.js ESLint config
- **tailwindcss** (^4) - Utility-first CSS framework
- **@tailwindcss/postcss** (^4) - Tailwind PostCSS plugin

## 🔧 Configuration Files

- **next.config.ts** - Next.js configuration
- **tsconfig.json** - TypeScript configuration
- **jest.config.js** - Jest testing configuration
- **eslint.config.mjs** - ESLint rules
- **postcss.config.mjs** - PostCSS configuration
- **.env.local** - Environment variables (create from .env.example)

## 📈 Performance Optimizations

- **Dynamic Imports** - Heavy libraries (mermaid, syntax highlighter) loaded on-demand
- **Database Caching** - Implementation guides and analysis results cached in SQLite
- **Lazy Loading** - Components loaded only when needed
- **Code Splitting** - Automatic by Next.js App Router
- **SQLite WAL Mode** - Better concurrent read/write performance
- **SWR Data Fetching** - Stale-while-revalidate pattern for optimal UX
- **React 19 Optimizations** - Automatic batching and concurrent features
- **Mermaid Rendering** - Client-side only with proper sanitization

## 🏗️ Build & Deployment

### Development Build
```bash
npm run dev          # Start dev server on http://localhost:3000
npm run lint         # Run ESLint
npm run test         # Run Jest tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Generate coverage report
```

### Production Build
```bash
npm run build        # Create optimized production build
npm run start        # Start production server
```

**Production Server:**
```bash
# Default port (3000)
cd app
npm run start
# Access at http://localhost:3000

# Custom port (3001)
PORT=3001 npm run start
# Access at http://localhost:3001
```

**Production Requirements:**
- `.env.local` must be configured with ICA Agent API credentials
- Database is created automatically at `../database/legacylens.db`
- Build artifacts in `.next/` directory are created by [`npm run build`](app/package.json:7)

### Build Output
- **Static Assets:** Optimized and fingerprinted in `.next/static/`
- **Server Components:** Pre-rendered at build time
- **API Routes:** Next.js route handlers
- **Database:** SQLite file at `../database/legacylens.db`

## 🔐 Security Considerations

- **API Key Protection** - ICA Agent API key stored in `.env.local` (never committed)
- **Input Validation** - All user inputs validated and sanitized
- **File Upload Security** - ZIP files validated, size limits enforced (100MB)
- **SQL Injection Prevention** - Parameterized queries with better-sqlite3
- **XSS Protection** - React's built-in escaping + Content Security Policy
- **CORS Configuration** - Restricted to same-origin by default

## 📊 Monitoring & Debugging

### Logs Location
- **ICA Agent Responses:** `app/logs/ica-agent/*_response_*.json`
- **Parsed Data:** `app/logs/ica-agent/*_parsed_*.json`
- **Implementation Guides:** `app/logs/ica-agent/*_implementation_guide_*.json`

### Debug Mode
Set environment variable for verbose logging:
```bash
DEBUG=legacylens:* npm run dev
```

### Database Inspection
```bash
# Install SQLite CLI
npm install -g sqlite3

# Open database
sqlite3 ../database/legacylens.db

# View tables
.tables

# Query projects
SELECT * FROM projects;

# View schema
.schema projects
```

## 🎯 Project Statistics

- **Total Components:** 30+
- **API Routes:** 15
- **Database Tables:** 6
- **Test Coverage:** In Progress (unit tests implemented, expanding coverage)
- **Bundle Size:** ~2.5MB (estimated, production, gzipped)
- **Lighthouse Score:** 95+ target (Performance, Accessibility, Best Practices, SEO)

## 📝 Version History

### v0.1.0 - Current
- ✅ Phase 6.2 Complete: Embedded Mermaid Diagrams in Documentation ✨ NEW
- ✅ Phase 6 Complete: Documentation & Demo Preparation
- ✅ Phase 5 Complete: Manual Testing & Quality Assurance
- ✅ Phase 4 Complete: Implementation Guide with 7-tab interface
- ✅ Architecture blueprints with Mermaid diagrams
- ✅ Compliance checklist with ICA rules tracking
- ✅ Critical bug fix: Compliance items storage
- ✅ Mermaid diagram rendering fix
- ✅ Component name sanitization

### v0.2.0 - Phase 6.3 Complete ✨ NEW
- ✅ Floating AI Chat Bubble - Context-aware assistant for project questions
- ✅ Maximize/Minimize functionality (300x500 → 900x600 centered)
- ✅ Adaptive AI responses (brief when minimized, detailed when maximized)
- ✅ Scroll isolation (page scroll prevented in maximized chat)
- ✅ Session persistence across page navigation
- ✅ Project-scoped chat with automatic context loading
- ✅ File content integration (first 10 files, 500 lines each)
- ✅ Typing indicator with smooth animations
- ✅ Single greeting system (no duplicates)
- ✅ Scope restriction (AI stays focused on project)

- ✅ Database caching for implementation guides
- ✅ Embedded Mermaid diagrams in file and project documentation
- ✅ MermaidDiagram component with zoom and download
- ✅ Critical fixes: text clipping, zoom scrolling, SVG download

### Previous Milestones
- ✅ Phase 3: Frontend development with IBM Carbon UI
- ✅ Phase 2: ICA Agent API integration
- ✅ Phase 1: Foundation and planning
=======
# LEGACYLENS-AI
LegacyLens AI is an AI-powered software engineering platform designed to analyze, understand, and modernize legacy applications. It helps organizations transform outdated codebases into modern, maintainable, and scalable software while reducing the time, cost, and risks associated with manual modernization
>>>>>>> f0e1df4c723a4e7abc27a2f179e927d06affb706
