# Kronos website
FastAPI backend (`app/`) and React frontend (`frontend/`), run with Docker.

# Getting started
1. Clone the repository.
2. Get `config.toml` from the WebCie and put it in the repository root (`config.example.toml` shows the format).
3. Start everything:
   ```sh
   docker compose up --build
   ```

The site runs at http://localhost:8000. Changes to the backend and frontend are picked up automatically; refresh the browser to see them.

Emails the site sends (e.g. "forgot password") end up in Mailpit at http://localhost:8025 with the `[mail]` settings from `config.example.toml`. Without a `[mail]` section they are printed to the backend's log instead.

# Debugging Python in VSCode
Start with `docker compose -f docker-compose.yml -f docker-compose.dev.yml up`. The backend waits until a debugger attaches, using this `.vscode/launch.json` configuration:
```json
{
  "name": "Debug Python",
  "type": "debugpy",
  "request": "attach",
  "connect": { "host": "localhost", "port": 5678 },
  "justMyCode": false,
  "pathMappings": [{ "localRoot": "${workspaceFolder}", "remoteRoot": "/app" }]
}
```

# Debugging React in VSCode
```json
{
  "name": "Debug React",
  "type": "chrome",
  "request": "launch",
  "url": "http://localhost:8000",
  "webRoot": "${workspaceFolder}/frontend",
  "sourceMapPathOverrides": {
    "http://localhost:8000/static/app/*": "${workspaceFolder}/frontend/app/*"
  }
}
```

# Production
Pushes to `development` and `main` are deployed by GitHub Actions. The server has its own compose file, which builds the image from GitHub at the pushed commit; the compose files in this repo are for local development only.
