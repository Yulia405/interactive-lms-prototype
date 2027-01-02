'use strict';
 const agentList=['Codex','Claude Code','OpenCode'];
 const docs=['https://developers.openai.com/codex/mcp/','https://code.claude.com/docs/en/mcp','https://opencode.ai/docs/mcp-servers/'];
 const files=['~/.codex/config.toml','.mcp.json','opencode.jsonc'];
 const configs=[
 '[mcp_servers.skillaz]\nurl = "https://lms.example.invalid/api/mcp"\nbearer_token_env_var = "SKILLAZ_TOKEN"',
 '{\n  "mcpServers": {\n    "skillaz": {\n      "type": "http",\n      "url": "https://lms.example.invalid/api/mcp",\n      "headers": {"Authorization": "Bearer '+ '$' +'{SKILLAZ_TOKEN}"}\n    }\n  }\n}',
 '{\n  "mcp": {\n    "servers": {\n      "skillaz": {\n        "type": "remote", "oauth": false,\n        "url": "https://lms.example.invalid/api/mcp",\n        "headers": {"Authorization": "Bearer {env:SKILLAZ_TOKEN}"}\n      }\n    }\n  }\n}',
 ];
 const how=[
  'Откройте ~/.codex/config.toml и добавьте секцию [mcp_servers.skillaz]. После перезапуска проверьте список командой codex mcp list.',
  'Добавьте skillaz в mcpServers файла .mcp.json в корне проекта. Подтвердите сервер при запуске Claude Code и проверьте его через /mcp.',
  'В OpenCode v2 добавьте skillaz в раздел mcp.servers файла opencode.jsonc. Проверьте список через opencode mcp list.',
 ];
