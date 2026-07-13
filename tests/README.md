# LegacyLens AI - Testing Guide

Comprehensive testing documentation for the LegacyLens AI frontend application.

## Test Structure

```
tests/
├── unit/              # Unit tests for individual components and services
│   ├── components/    # Component tests
│   └── services/      # Service and parser tests
└── README.md          # Testing guide and conventions
```

## Running Tests

### Run All Tests
```bash
cd app
npm test
```

### Watch Mode (Development)
```bash
npm run test:watch
```

### Coverage Report
```bash
npm run test:coverage
```

### Run Specific Test File
```bash
npm test -- LoadingState.test.tsx
```

### Run Tests Matching Pattern
```bash
npm test -- --testNamePattern="renders correctly"
```

## Writing Tests

### Unit Tests

Unit tests should focus on testing individual components or functions in isolation.

**Example: Component Test**
```typescript
import { render, screen } from '@testing-library/react';
import MyComponent from '@/components/MyComponent';

describe('MyComponent', () => {
  it('renders correctly', () => {
    render(<MyComponent />);
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });
});
```

### Future Test Expansion

The current repository includes unit-oriented coverage and parser/service tests. Integration and end-to-end coverage are documented as future expansion areas rather than implemented directories in the current tree.

## Test Coverage Goals

| Category | Target | Current Status |
|----------|--------|----------------|
| **Overall Coverage** | 80%+ | 🚧 In Progress |
| **Critical Paths** | 90%+ | 🚧 In Progress |
| **Components** | 80%+ | ✅ UI Components Done |
| **API Routes** | 85%+ | 🚧 In Progress |
| **Services** | 90%+ | 🚧 In Progress |
| **Utilities** | 90%+ | 🚧 In Progress |

### Current Test Status

✅ **Implemented:**
- UI component tests (LoadingState, ErrorState)
- Jest configuration
- Testing utilities setup
- Mock patterns established

🚧 **In Progress:**
- API route test expansion
- Service layer tests
- Additional component coverage

📋 **Planned:**
- Graph visualization tests
- ICA Agent integration tests
- File upload workflow tests
- Analysis progress tests

## Best Practices

1. **Test Behavior, Not Implementation**
   - Focus on what the component does, not how it does it
   - Test from the user's perspective

2. **Use Descriptive Test Names**
   - Good: `it('displays error message when API call fails')`
   - Bad: `it('works')`

3. **Arrange-Act-Assert Pattern**
   ```typescript
   it('increments counter on button click', () => {
     // Arrange
     render(<Counter />);
     
     // Act
     fireEvent.click(screen.getByText('Increment'));
     
     // Assert
     expect(screen.getByText('Count: 1')).toBeInTheDocument();
   });
   ```

4. **Mock External Dependencies**
   - Mock API calls
   - Mock browser APIs
   - Mock third-party libraries when needed

5. **Keep Tests Independent**
   - Each test should run independently
   - Don't rely on test execution order
   - Clean up after each test

## Mocking

### Mocking API Calls
```typescript
global.fetch = jest.fn(() =>
  Promise.resolve({
    json: () => Promise.resolve({ success: true }),
  })
) as jest.Mock;
```

### Mocking SWR
```typescript
jest.mock('swr', () => ({
  default: jest.fn(() => ({
    data: mockData,
    error: null,
    isLoading: false,
  })),
}));
```

### Mocking Next.js Router
```typescript
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    pathname: '/',
  }),
}));
```

## Debugging Tests

### Run Single Test File
```bash
npm test -- LoadingState.test.tsx
```

### Run Tests Matching Pattern
```bash
npm test -- --testNamePattern="renders correctly"
```

### Debug in VS Code
Add breakpoints and use the Jest extension for VS Code.

## Testing Strategy

### Unit Tests
Focus on individual components and functions in isolation.

**What to Test:**
- Component rendering
- User interactions
- State management
- Utility functions
- Data transformations

**Example Files:**
- `tests/unit/components/ui/LoadingState.test.tsx`
- `tests/unit/components/ui/ErrorState.test.tsx`

### Integration Tests
Verify that multiple components or systems work together.

**What to Test:**
- API endpoint workflows
- Database operations
- File processing pipelines
- ICA Agent integration

**Status:** Planned expansion area. No dedicated [`tests/integration/`](app/tests/integration/) directory exists in the current repository snapshot.

### E2E Tests
Simulate real user workflows with browser automation when introduced.

**What to Test:**
- Complete user journeys
- Project upload and analysis
- Graph visualization interaction
- Recommendations viewing

**Status:** Planned expansion area. No dedicated [`tests/e2e/`](app/tests/e2e/) directory exists in the current repository snapshot.

## Testing Tools

### Jest
- **Purpose**: Unit and integration testing
- **Config**: `jest.config.js`
- **Setup**: `jest.setup.js`

### React Testing Library
- **Purpose**: Component testing
- **Philosophy**: Test behavior, not implementation
- **Utilities**: `render`, `screen`, `fireEvent`, `waitFor`

### Playwright (Planned)
- **Purpose**: Future E2E testing if browser automation is added
- **Features**: Cross-browser testing, screenshots, video recording
- **Config**: `playwright.config.ts` (to be added)

## Mock Data and Fixtures

### ICA Agent Responses
Mock responses stored in `tests/fixtures/ica_responses/`:
- Analysis results
- Recommendations
- Error responses

### Database Fixtures
Test data for SQLite database:
- Sample projects
- Sample files
- Sample analysis results

### Example Mock
```typescript
// Mock ICA Agent response
const mockAnalysisResponse = {
  outputs: [{
    outputs: [{
      results: {
        message: {
          text: "File analysis complete..."
        }
      }
    }]
  }]
};
```

## CI/CD Integration

### Automated Testing
Tests run automatically on:
- Pull requests
- Commits to main branch
- Before deployment
- Scheduled nightly runs

### Test Reports
- Coverage reports generated
- Test results published
- Failed tests highlighted
- Performance metrics tracked

## Best Practices Summary

1. ✅ **Test user behavior, not implementation**
2. ✅ **Use descriptive test names**
3. ✅ **Follow Arrange-Act-Assert pattern**
4. ✅ **Mock external dependencies**
5. ✅ **Keep tests independent**
6. ✅ **Test error states and edge cases**
7. ✅ **Maintain high coverage on critical paths**
8. ✅ **Write tests before fixing bugs**

## Common Testing Patterns

### Testing Async Operations
```typescript
it('loads data successfully', async () => {
  render(<MyComponent />);
  await waitFor(() => {
    expect(screen.getByText('Data loaded')).toBeInTheDocument();
  });
});
```

### Testing User Interactions
```typescript
it('handles button click', () => {
  const handleClick = jest.fn();
  render(<Button onClick={handleClick} />);
  fireEvent.click(screen.getByRole('button'));
  expect(handleClick).toHaveBeenCalledTimes(1);
});
```

### Testing Error States
```typescript
it('displays error message on failure', async () => {
  global.fetch = jest.fn(() => Promise.reject('API Error'));
  render(<MyComponent />);
  await waitFor(() => {
    expect(screen.getByText(/error/i)).toBeInTheDocument();
  });
});
```

## Resources

### Documentation
- [Jest Documentation](https://jestjs.io/)
- [React Testing Library](https://testing-library.com/react)
- [Playwright Documentation](https://playwright.dev/)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

### LegacyLens AI Specific
- [Main README](../../README.md)
- [Frontend README](../README.md)
- [AGENTS.md](../AGENTS.md) - ICA Agent testing considerations

## Contributing to Tests

When adding new features:
1. Write tests first (TDD approach)
2. Ensure tests pass locally
3. Maintain or improve coverage
4. Update this README if adding new patterns
5. Add fixtures for new API responses

## Questions?

For testing questions or issues:
- Check existing test files for examples
- Review this documentation
- Consult the team
- Reference official documentation

---

**Status:** Testing infrastructure complete, expanding coverage
**Next Steps:** Integration tests, E2E tests, increased coverage