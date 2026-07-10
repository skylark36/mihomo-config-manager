#!/bin/bash
set -e

echo "=== 1. Creating General Settings Fragment ==="
curl -s -X POST http://localhost:8788/api/fragments \
  -H "Authorization: Bearer testtoken" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "my-general",
    "name": "General Base DNS Settings",
    "type": "general",
    "content": "port: 7890\nsocks-port: 7891\nmode: rule\ndns:\n  enable: true\n  nameserver:\n    - 1.1.1.1"
  }'
echo -e "\nFragment 'my-general' created successfully."

echo -e "\n=== 2. Creating Proxies Fragment ==="
curl -s -X POST http://localhost:8788/api/fragments \
  -H "Authorization: Bearer testtoken" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "my-proxies",
    "name": "Node List and Selection Group",
    "type": "proxy",
    "content": "proxies:\n  - name: Node-A\n    type: ss\n    server: a.server.com\n    port: 443\n    cipher: aes-128-gcm\n    password: pass\n  - name: Node-B\n    type: ss\n    server: b.server.com\n    port: 443\n    cipher: aes-128-gcm\n    password: pass\nproxy-groups:\n  - name: Proxy\n    type: select\n    proxies:\n      - Node-A\n      - Node-B"
  }'
echo -e "\nFragment 'my-proxies' created successfully."

echo -e "\n=== 3. Creating Rules Fragment ==="
curl -s -X POST http://localhost:8788/api/fragments \
  -H "Authorization: Bearer testtoken" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "my-rules",
    "name": "Standard Routing Rules",
    "type": "rule",
    "content": "rules:\n  - DOMAIN-SUFFIX,google.com,Proxy\n  - MATCH,DIRECT"
  }'
echo -e "\nFragment 'my-rules' created successfully."

echo -e "\n=== 4. Creating Profile Composition ==="
curl -s -X POST http://localhost:8788/api/profiles \
  -H "Authorization: Bearer testtoken" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "my-profile",
    "name": "Full Home Config",
    "generalFragmentId": "my-general",
    "proxyFragmentId": "my-proxies",
    "ruleFragmentId": "my-rules",
    "token": "test-profile-token"
  }'
echo -e "\nProfile 'my-profile' created successfully."

echo -e "\n=== 5. Pulling Merged Mihomo Configuration Subscription ==="
echo "Requesting subscription YAML..."
curl -s http://localhost:8788/sub/test-profile-token > merged_output.yaml

echo -e "\n=== 6. Merged Output Content ==="
cat merged_output.yaml
echo -e "\n================================="
