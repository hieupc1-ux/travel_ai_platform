---
description: Describe when these instructions should be loaded by the agent based on task context
# applyTo: 'Describe when these instructions should be loaded by the agent based on task context' # when provided, instructions will automatically be added to the request context when the pattern matches an attached file
---

<!-- Tip: Use /create-instructions in chat to generate content with agent assistance -->

my-travel-platform/
│
├── frontend/               # Project React / Next.js
│   ├── package.json
│   └── src/
│
├── backend-api/            # Project Node.js Express/NestJS (chạy port 8080)
│   ├── package.json
│   └── src/
│
├── ai-service/             # Project Python FastAPI + CrewAI (chạy port 8000)
│   ├── requirements.txt
│   └── app/
│
├── .gitignore              # Ignore node_modules, venv chung
└── docker-compose.yml      # File cấu hình kết nối cả 3 service + Database