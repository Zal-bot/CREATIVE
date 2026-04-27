---
inclusion: manual
---
# Frontend Guidelines Document

## Component Architecture
### Structure
```
/src
  /components
    /common
    /layout
    /features
  /hooks
  /contexts
  /pages
  /services
  /utils
```

### Component Guidelines
- Single responsibility principle
- Proper prop typing
- Error boundary implementation
- Loading state handling

## State Management
- Local state with useState
- Complex state with useReducer
- Global state with Context
- Data fetching patterns

## Styling Guidelines
### Tailwind Usage
- Utility-first approach
- Custom component classes
- Responsive design
- Theme configuration

### Design System
- Color palette
- Typography
- Spacing
- Component variants

## Form Handling
- Validation strategy
- Error display
- Loading states
- Success feedback

## Performance Guidelines
- Code splitting
- Lazy loading
- Bundle optimization
- Image optimization

## Testing Strategy
- Unit testing components
- Integration testing
- E2E testing
- Test coverage goals

## Accessibility
- ARIA labels
- Keyboard navigation
- Color contrast
- Screen reader support

## Error Handling
- User feedback
- Error boundaries
- Fallback UI
- Recovery options
