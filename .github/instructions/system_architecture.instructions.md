---
description: Describe when these instructions should be loaded by the agent based on task context
# applyTo: 'Describe when these instructions should be loaded by the agent based on task context' # when provided, instructions will automatically be added to the request context when the pattern matches an attached file
---

<!-- Tip: Use /create-instructions in chat to generate content with agent assistance -->

Provide project context and coding guidelines that AI should follow when generating code, answering questions, or reviewing changes.

[ Frontend: Next.js / React ] 
            │
            │  1. REST API / JSON (Auth, CRUD, Tạo lịch trình)
            ▼
[ Web Backend: Node.js (NestJS / Express) ] <───> [ Database: PostgreSQL / MongoDB ]
            │                                                      ▲
            │  2. POST /api/v1/ai/generate                         │
            │     (Gửi yêu cầu & sở thích của User)               │
            ▼                                                      │
[ AI Service: Python (FastAPI) ]                                   │
            │                                                      │
            ├───> [ CrewAI / LangGraph ]                           │
            │           ├── Agent Địa điểm                         │
            │           ├── Agent Lịch trình                       │
            │           └── Agent Ngân sách                        │
            │                                                      │
            └───> 3. Trả về JSON Lịch trình đã tối ưu ─────────────┘