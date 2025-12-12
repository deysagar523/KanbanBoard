# cURL Examples - Advanced Kanban API

This file contains ready-to-use cURL commands for testing all API endpoints.

## Variables Setup

First, set these variables in your terminal:

```bash
# Base URL
BASE_URL="http://localhost:3000"

# Will be populated after login
ACCESS_TOKEN=""
REFRESH_TOKEN=""

# Will be populated after creating resources
BOARD_ID=""
COLUMN_ID=""
QUEUE_ID=""
```

## Health Check

```bash
curl -X GET $BASE_URL/health
```

## Authentication

### 1. Login (Admin)

```bash
curl -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@kanban.com",
    "password": "admin123"
  }'
```

**Save the tokens from response:**

```bash
ACCESS_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
REFRESH_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 2. Login (Member)

```bash
curl -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "member@kanban.com",
    "password": "member123"
  }'
```

### 3. Refresh Token

```bash
curl -X POST $BASE_URL/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{
    \"refreshToken\": \"$REFRESH_TOKEN\"
  }"
```

## Boards

### 4. Create Board

```bash
curl -X POST $BASE_URL/boards \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Q1 Product Roadmap"
  }'
```

**Save the board ID from response:**

```bash
BOARD_ID="uuid-from-response"
```

### 5. List All Boards

```bash
curl -X GET $BASE_URL/boards \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### 6. Get Board by ID

```bash
curl -X GET $BASE_URL/boards/$BOARD_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### 7. Update Board

```bash
curl -X PATCH $BASE_URL/boards/$BOARD_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Q1 Product Roadmap (Updated)"
  }'
```

### 8. Delete Board (Soft Delete)

```bash
curl -X DELETE $BASE_URL/boards/$BOARD_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

## Columns

### 9. Create Column

```bash
curl -X POST $BASE_URL/boards/$BOARD_ID/columns \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "To Do",
    "position": 0
  }'
```

**Save the column ID:**

```bash
COLUMN_ID="uuid-from-response"
```

### 10. Create Multiple Columns

```bash
# In Progress
curl -X POST $BASE_URL/boards/$BOARD_ID/columns \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "In Progress",
    "position": 1
  }'

# Done
curl -X POST $BASE_URL/boards/$BOARD_ID/columns \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Done",
    "position": 2
  }'
```

### 11. Update Column

```bash
curl -X PATCH $BASE_URL/columns/$COLUMN_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Backlog",
    "position": 0
  }'
```

### 12. Delete Column (Soft Delete)

```bash
curl -X DELETE $BASE_URL/columns/$COLUMN_ID \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

## Cards (Public Endpoint)

### 13. Create Card (No Auth Required)

```bash
curl -X POST $BASE_URL/cards \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"Implement user authentication\",
    \"description\": \"Add JWT-based authentication system\",
    \"columnId\": \"$COLUMN_ID\",
    \"ttl\": 60000
  }"
```

**Save the queue ID from response:**

```bash
QUEUE_ID="queue-uuid-from-response"
```

### 14. Create Card with Idempotency Key

```bash
curl -X POST $BASE_URL/cards \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: unique-key-12345" \
  -d "{
    \"title\": \"Design database schema\",
    \"description\": \"Create ERD and define relationships\",
    \"columnId\": \"$COLUMN_ID\",
    \"ttl\": 45000
  }"
```

### 15. Retry Same Request (Returns Cached Response)

```bash
# Same idempotency key returns the same response within 24h
curl -X POST $BASE_URL/cards \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: unique-key-12345" \
  -d "{
    \"title\": \"Design database schema\",
    \"description\": \"Create ERD and define relationships\",
    \"columnId\": \"$COLUMN_ID\",
    \"ttl\": 45000
  }"
```

### 16. Create Card with Custom TTL

```bash
# Short TTL (10 seconds)
curl -X POST $BASE_URL/cards \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"Quick task\",
    \"columnId\": \"$COLUMN_ID\",
    \"ttl\": 10000
  }"

# Long TTL (5 minutes)
curl -X POST $BASE_URL/cards \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"Complex analysis task\",
    \"columnId\": \"$COLUMN_ID\",
    \"ttl\": 300000
  }"
```

## Queue Status

### 17. Get Queue Status

```bash
curl -X GET $BASE_URL/queues/$QUEUE_ID/status \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### 18. Poll Queue Status (Watch Progress)

```bash
# Run this in a loop to watch progress
while true; do
  echo "$(date '+%H:%M:%S') - Status:"
  curl -s $BASE_URL/queues/$QUEUE_ID/status \
    -H "Authorization: Bearer $ACCESS_TOKEN" | jq '.phase, .percent, .etaSeconds'
  echo ""
  sleep 2
done
```

## Advanced Examples

### 19. Complete Workflow

```bash
# 1. Login
echo "Step 1: Login..."
LOGIN_RESPONSE=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@kanban.com",
    "password": "admin123"
  }')

ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.accessToken')
echo "✅ Logged in"

# 2. Create Board
echo "Step 2: Create board..."
BOARD_RESPONSE=$(curl -s -X POST $BASE_URL/boards \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Sprint Planning"
  }')

BOARD_ID=$(echo $BOARD_RESPONSE | jq -r '.id')
echo "✅ Board created: $BOARD_ID"

# 3. Create Column
echo "Step 3: Create column..."
COLUMN_RESPONSE=$(curl -s -X POST $BASE_URL/boards/$BOARD_ID/columns \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Sprint Backlog",
    "position": 0
  }')

COLUMN_ID=$(echo $COLUMN_RESPONSE | jq -r '.id')
echo "✅ Column created: $COLUMN_ID"

# 4. Create Card
echo "Step 4: Create card..."
CARD_RESPONSE=$(curl -s -X POST $BASE_URL/cards \
  -H "Content-Type: application/json" \
  -d "{
    \"title\": \"Setup CI/CD pipeline\",
    \"description\": \"Configure GitHub Actions\",
    \"columnId\": \"$COLUMN_ID\",
    \"ttl\": 30000
  }")

QUEUE_ID=$(echo $CARD_RESPONSE | jq -r '.queueId')
echo "✅ Card created with queue: $QUEUE_ID"

# 5. Check Status
echo "Step 5: Check queue status..."
curl -s $BASE_URL/queues/$QUEUE_ID/status \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq

echo "✅ Workflow complete!"
```

### 20. Rate Limit Testing

```bash
# Test rate limiting on public endpoint (30 req/min)
for i in {1..35}; do
  echo "Request $i:"
  curl -w "\nHTTP Status: %{http_code}\n" -X POST $BASE_URL/cards \
    -H "Content-Type: application/json" \
    -d "{
      \"title\": \"Test card $i\",
      \"columnId\": \"$COLUMN_ID\"
    }"
  echo "---"
done
```

### 21. RBAC Testing

```bash
# Login as member (read-only)
MEMBER_RESPONSE=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "member@kanban.com",
    "password": "member123"
  }')

MEMBER_TOKEN=$(echo $MEMBER_RESPONSE | jq -r '.accessToken')

# Try to create board (should fail with 403)
curl -X POST $BASE_URL/boards \
  -H "Authorization: Bearer $MEMBER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Should Fail"
  }'

# Can read boards (should succeed)
curl -X GET $BASE_URL/boards \
  -H "Authorization: Bearer $MEMBER_TOKEN"
```

### 22. Error Handling Examples

```bash
# 401 - Invalid token
curl -X GET $BASE_URL/boards \
  -H "Authorization: Bearer invalid-token"

# 404 - Board not found
curl -X GET $BASE_URL/boards/non-existent-id \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# 422 - Validation error
curl -X POST $BASE_URL/boards \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": ""
  }'

# 429 - Rate limit (after 30 requests in 1 minute)
```

### 23. Token Refresh Flow

```bash
# 1. Login and get tokens
LOGIN=$(curl -s -X POST $BASE_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@kanban.com",
    "password": "admin123"
  }')

ACCESS_TOKEN=$(echo $LOGIN | jq -r '.accessToken')
REFRESH_TOKEN=$(echo $LOGIN | jq -r '.refreshToken')

echo "Initial tokens obtained"

# 2. Use access token
curl -s -X GET $BASE_URL/boards \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# 3. Wait for access token to expire (15 minutes) or...
# 4. Refresh to get new tokens
REFRESH=$(curl -s -X POST $BASE_URL/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{
    \"refreshToken\": \"$REFRESH_TOKEN\"
  }")

NEW_ACCESS_TOKEN=$(echo $REFRESH | jq -r '.accessToken')
NEW_REFRESH_TOKEN=$(echo $REFRESH | jq -r '.refreshToken')

echo "Tokens refreshed"

# 5. Old refresh token is now blacklisted (will fail)
curl -X POST $BASE_URL/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{
    \"refreshToken\": \"$REFRESH_TOKEN\"
  }"
```

## Pretty Output with jq

If you have `jq` installed, pipe responses for pretty output:

```bash
curl -s -X GET $BASE_URL/boards \
  -H "Authorization: Bearer $ACCESS_TOKEN" | jq
```

## Debugging

Add verbose output to see headers and details:

```bash
curl -v -X GET $BASE_URL/boards \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

## Windows PowerShell Examples

For Windows PowerShell, use `Invoke-RestMethod`:

```powershell
# Login
$loginBody = @{
    email = "admin@kanban.com"
    password = "admin123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:3000/auth/login" `
    -Method Post `
    -ContentType "application/json" `
    -Body $loginBody

$accessToken = $response.accessToken

# List boards
$headers = @{
    Authorization = "Bearer $accessToken"
}

Invoke-RestMethod -Uri "http://localhost:3000/boards" `
    -Method Get `
    -Headers $headers
```
