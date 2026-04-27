---
inclusion: manual
---
# Application Flowcharts

## Authentication Flow
```mermaid
graph TD
    A[Start] --> B{User Authenticated?}
    B -->|No| C[Login/Signup Page]
    B -->|Yes| D[Dashboard]
    C --> E[Enter Credentials]
    E --> F{Valid Credentials?}
    F -->|Yes| D
    F -->|No| C
```

## Job Creation Flow
```mermaid
graph TD
    A[Creator Dashboard] --> B[Create Job]
    B --> C[Fill Job Details]
    C --> D{Valid Form?}
    D -->|Yes| E[Submit Job]
    D -->|No| C
    E --> F[Job Posted]
```

## Application Flow
```mermaid
graph TD
    A[Browse Jobs] --> B[View Job Details]
    B --> C[Apply for Job]
    C --> D{Application Valid?}
    D -->|Yes| E[Submit Application]
    D -->|No| C
```

## Payment Flow
```mermaid
graph TD
    A[Review Work] --> B[Initiate Payment]
    B --> C[Razorpay Checkout]
    C --> D{Payment Success?}
    D -->|Yes| E[Update Job Status]
    D -->|No| F[Error Handling]

