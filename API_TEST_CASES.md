# Kanban API - Complete Test Cases (cURL)

Base URL: `http://localhost:3000`

## Test Credentials

- **Admin**: `admin@kanban.com` / `admin123`
- **Member**: `member@kanban.com` / `member123`

---

## 1. AUTHENTICATION API

### 1.1 POST /auth/login - Positive Cases

#### ✅ Test 1: Login as Admin (Success)

```bash
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@kanban.com\",\"password\":\"admin123\"}"
```

**Expected Response (200):**

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid-here",
    "email": "admin@kanban.com",
    "name": "Admin User",
    "role": "Admin"
  }
}
```

---

#### ✅ Test 2: Login as Member (Success)

```bash
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"member@kanban.com\",\"password\":\"member123\"}"
```

**Expected Response (200):** Same as Test 1 with role "Member"

---

### 1.2 POST /auth/login - Negative Cases

#### ❌ Test 3: Invalid Email

```bash
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"wrong@email.com\",\"password\":\"admin123\"}"
```

**Expected Response (401):**

```json
{
  "error": "Unauthorized",
  "message": "Invalid email or password"
}
```

---

#### ❌ Test 4: Wrong Password

```bash
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@kanban.com\",\"password\":\"wrongpass\"}"
```

**Expected Response (401):**

```json
{
  "error": "Unauthorized",
  "message": "Invalid email or password"
}
```

---

#### ❌ Test 5: Missing Email Field

```bash
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"password\":\"admin123\"}"
```

**Expected Response (422):**

```json
{
  "error": "ValidationError",
  "details": [
    {
      "code": "invalid_type",
      "expected": "string",
      "received": "undefined",
      "path": ["email"],
      "message": "Required"
    }
  ]
}
```

---

#### ❌ Test 6: Empty Request Body

```bash
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{}"
```

**Expected Response (422):** Validation error for both email and password

---

#### ❌ Test 7: Rate Limit Test (More than 5 attempts in 15 minutes)

```bash
# Run this command 6 times quickly
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"test@test.com\",\"password\":\"test\"}"
```

**Expected Response on 6th attempt (429):**

```json
{
  "error": "Too Many Requests",
  "message": "Too many login attempts. Please try again later."
}
```

---

## 2. TOKEN REFRESH API

### 2.1 POST /auth/refresh - Positive Cases

#### ✅ Test 8: Refresh Access Token (Success)

```bash
# First login to get refreshToken
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@kanban.com\",\"password\":\"admin123\"}"

# Then use the refreshToken from response
curl -X POST http://localhost:3000/auth/refresh ^
  -H "Content-Type: application/json" ^
  -d "{\"refreshToken\":\"PASTE_REFRESH_TOKEN_HERE\"}"
```

**Expected Response (200):**

```json
{
  "accessToken": "new-access-token-here",
  "refreshToken": "new-refresh-token-here"
}
```

---

### 2.2 POST /auth/refresh - Negative Cases

#### ❌ Test 9: Invalid Refresh Token

```bash
curl -X POST http://localhost:3000/auth/refresh ^
  -H "Content-Type: application/json" ^
  -d "{\"refreshToken\":\"invalid.token.here\"}"
```

**Expected Response (401):**

```json
{
  "error": "Unauthorized",
  "message": "Invalid refresh token"
}
```

---

#### ❌ Test 10: Missing Refresh Token

```bash
curl -X POST http://localhost:3000/auth/refresh ^
  -H "Content-Type: application/json" ^
  -d "{}"
```

**Expected Response (422):** Validation error

---

## 3. BOARDS API

### 3.1 POST /boards - Create Board

#### ✅ Test 11: Create Board as Admin (Success)

```bash
curl -X POST http://localhost:3000/boards ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Q1 2025 Sprint\",\"description\":\"First quarter planning board\"}"
```

**Expected Response (201):**

```json
{
  "id": "board-uuid-here",
  "name": "Q1 2025 Sprint",
  "description": "First quarter planning board",
  "createdAt": "2025-12-12T10:00:00.000Z",
  "updatedAt": "2025-12-12T10:00:00.000Z",
  "deletedAt": null
}
```

---

#### ✅ Test 12: Create Board with Minimum Data

```bash
curl -X POST http://localhost:3000/boards ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Marketing Campaign\"}"
```

**Expected Response (201):** Board created without description

---

#### ❌ Test 13: Create Board as Member (Forbidden)

```bash
# First login as member
curl -X POST http://localhost:3000/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"member@kanban.com\",\"password\":\"member123\"}"

# Use member's token
curl -X POST http://localhost:3000/boards ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer MEMBER_ACCESS_TOKEN" ^
  -d "{\"name\":\"Test Board\"}"
```

**Expected Response (403):**

```json
{
  "error": "Forbidden",
  "message": "Insufficient permissions"
}
```

---

#### ❌ Test 14: Create Board Without Token

```bash
curl -X POST http://localhost:3000/boards ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"No Auth Board\"}"
```

**Expected Response (401):**

```json
{
  "error": "Unauthorized",
  "message": "Access token is required"
}
```

---

#### ❌ Test 15: Create Board with Invalid Token

```bash
curl -X POST http://localhost:3000/boards ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer invalid.token.here" ^
  -d "{\"name\":\"Invalid Token\"}"
```

**Expected Response (401):**

```json
{
  "error": "Unauthorized",
  "message": "Invalid access token"
}
```

---

#### ❌ Test 16: Create Board with Missing Name

```bash
curl -X POST http://localhost:3000/boards ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"description\":\"No name provided\"}"
```

**Expected Response (422):** Validation error

---

#### ❌ Test 17: Create Board with Empty Name

```bash
curl -X POST http://localhost:3000/boards ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"\"}"
```

**Expected Response (422):** Validation error (name must be at least 1 character)

---

#### ❌ Test 18: Create Board with Name Too Long (>255 chars)

```bash
curl -X POST http://localhost:3000/boards ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"This is a very long board name that exceeds the maximum allowed length of 255 characters. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.\"}"
```

**Expected Response (422):** Validation error (name too long)

---

### 3.2 GET /boards - List All Boards

#### ✅ Test 19: Get All Boards as Admin (Success)

```bash
curl -X GET http://localhost:3000/boards ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (200):**

```json
[
  {
    "id": "board-uuid-1",
    "name": "Product Development",
    "description": "Main product board",
    "createdAt": "2025-12-12T10:00:00.000Z",
    "updatedAt": "2025-12-12T10:00:00.000Z",
    "deletedAt": null
  },
  {
    "id": "board-uuid-2",
    "name": "Q1 2025 Sprint",
    "description": "First quarter planning board",
    "createdAt": "2025-12-12T10:05:00.000Z",
    "updatedAt": "2025-12-12T10:05:00.000Z",
    "deletedAt": null
  }
]
```

---

#### ✅ Test 20: Get Boards as Member (Success - Read-Only Access)

```bash
# Login as member first, then:
curl -X GET http://localhost:3000/boards ^
  -H "Authorization: Bearer MEMBER_ACCESS_TOKEN"
```

**Expected Response (200):** Same as Test 19

---

#### ❌ Test 21: Get Boards Without Token

```bash
curl -X GET http://localhost:3000/boards
```

**Expected Response (401):** Unauthorized

---

### 3.3 GET /boards/:id - Get Single Board

#### ✅ Test 22: Get Board by ID (Success)

```bash
curl -X GET http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (200):**

```json
{
  "id": "board-uuid-here",
  "name": "Product Development",
  "description": "Main product board",
  "createdAt": "2025-12-12T10:00:00.000Z",
  "updatedAt": "2025-12-12T10:00:00.000Z",
  "deletedAt": null
}
```

---

#### ❌ Test 23: Get Non-Existent Board

```bash
curl -X GET http://localhost:3000/boards/00000000-0000-0000-0000-000000000000 ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (404):**

```json
{
  "error": "Not Found",
  "message": "Board not found"
}
```

---

#### ❌ Test 24: Get Board with Invalid UUID Format

```bash
curl -X GET http://localhost:3000/boards/invalid-id ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (422):** Validation error

---

### 3.4 PATCH /boards/:id - Update Board

#### ✅ Test 25: Update Board Name (Success)

```bash
curl -X PATCH http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Updated Board Name\"}"
```

**Expected Response (200):**

```json
{
  "id": "board-uuid-here",
  "name": "Updated Board Name",
  "description": "Main product board",
  "createdAt": "2025-12-12T10:00:00.000Z",
  "updatedAt": "2025-12-12T10:30:00.000Z",
  "deletedAt": null
}
```

---

#### ✅ Test 26: Update Board Description Only

```bash
curl -X PATCH http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"description\":\"Updated description for the board\"}"
```

**Expected Response (200):** Board with updated description

---

#### ✅ Test 27: Update Both Name and Description

```bash
curl -X PATCH http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"New Name\",\"description\":\"New Description\"}"
```

**Expected Response (200):** Board with both fields updated

---

#### ❌ Test 28: Update Board as Member (Forbidden)

```bash
curl -X PATCH http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer MEMBER_ACCESS_TOKEN" ^
  -d "{\"name\":\"Should Fail\"}"
```

**Expected Response (403):** Forbidden

---

#### ❌ Test 29: Update with Empty Name

```bash
curl -X PATCH http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"\"}"
```

**Expected Response (422):** Validation error

---

#### ❌ Test 30: Update Non-Existent Board

```bash
curl -X PATCH http://localhost:3000/boards/00000000-0000-0000-0000-000000000000 ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Won't Work\"}"
```

**Expected Response (404):** Board not found

---

### 3.5 DELETE /boards/:id - Soft Delete Board

#### ✅ Test 31: Delete Board (Soft Delete Success)

```bash
curl -X DELETE http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (204):** No content (empty response, board soft deleted)

---

#### ✅ Test 32: Verify Deleted Board Not in List

```bash
# After deleting, list boards
curl -X GET http://localhost:3000/boards ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (200):** Deleted board should NOT appear in the list

---

#### ❌ Test 33: Delete Board as Member (Forbidden)

```bash
curl -X DELETE http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Authorization: Bearer MEMBER_ACCESS_TOKEN"
```

**Expected Response (403):** Forbidden

---

#### ❌ Test 34: Delete Non-Existent Board

```bash
curl -X DELETE http://localhost:3000/boards/00000000-0000-0000-0000-000000000000 ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (404):** Board not found

---

#### ❌ Test 35: Delete Already Deleted Board

```bash
# Try to delete same board twice
curl -X DELETE http://localhost:3000/boards/BOARD_ID_HERE ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (404):** Board not found (already soft deleted)

---

## 4. COLUMNS API

### 4.1 POST /boards/:boardId/columns - Create Column

#### ✅ Test 36: Create Column "To Do" (Success)

```bash
curl -X POST http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"To Do\",\"position\":1}"
```

**Expected Response (201):**

```json
{
  "id": "column-uuid-here",
  "name": "To Do",
  "position": 1,
  "boardId": "board-uuid-here",
  "createdAt": "2025-12-12T11:00:00.000Z",
  "updatedAt": "2025-12-12T11:00:00.000Z",
  "deletedAt": null
}
```

---

#### ✅ Test 37: Create Multiple Columns

```bash
# Create "In Progress"
curl -X POST http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"In Progress\",\"position\":2}"

# Create "Done"
curl -X POST http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Done\",\"position\":3}"
```

---

#### ❌ Test 38: Create Column as Member (Forbidden)

```bash
curl -X POST http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer MEMBER_ACCESS_TOKEN" ^
  -d "{\"name\":\"Test Column\",\"position\":1}"
```

**Expected Response (403):** Forbidden

---

#### ❌ Test 39: Create Column Without Name

```bash
curl -X POST http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"position\":1}"
```

**Expected Response (422):** Validation error

---

#### ❌ Test 40: Create Column Without Position

```bash
curl -X POST http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"No Position\"}"
```

**Expected Response (422):** Validation error

---

#### ❌ Test 41: Create Column with Negative Position

```bash
curl -X POST http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Bad Position\",\"position\":-1}"
```

**Expected Response (422):** Validation error (position must be >= 0)

---

#### ❌ Test 42: Create Column for Non-Existent Board

```bash
curl -X POST http://localhost:3000/boards/00000000-0000-0000-0000-000000000000/columns ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Will Fail\",\"position\":1}"
```

**Expected Response (404):** Board not found

---

#### ❌ Test 43: Create Column Without Authentication

```bash
curl -X POST http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"No Auth\",\"position\":1}"
```

**Expected Response (401):** Unauthorized

---

### 4.2 GET /boards/:boardId/columns - List Columns

#### ✅ Test 44: Get All Columns for Board (Success)

```bash
curl -X GET http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (200):**

```json
[
  {
    "id": "column-uuid-1",
    "name": "To Do",
    "position": 1,
    "boardId": "board-uuid-here",
    "createdAt": "2025-12-12T11:00:00.000Z",
    "updatedAt": "2025-12-12T11:00:00.000Z",
    "deletedAt": null
  },
  {
    "id": "column-uuid-2",
    "name": "In Progress",
    "position": 2,
    "boardId": "board-uuid-here",
    "createdAt": "2025-12-12T11:01:00.000Z",
    "updatedAt": "2025-12-12T11:01:00.000Z",
    "deletedAt": null
  },
  {
    "id": "column-uuid-3",
    "name": "Done",
    "position": 3,
    "boardId": "board-uuid-here",
    "createdAt": "2025-12-12T11:02:00.000Z",
    "updatedAt": "2025-12-12T11:02:00.000Z",
    "deletedAt": null
  }
]
```

---

#### ✅ Test 45: Get Columns as Member (Success - Read Access)

```bash
curl -X GET http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Authorization: Bearer MEMBER_ACCESS_TOKEN"
```

**Expected Response (200):** Same as Test 44

---

#### ❌ Test 46: Get Columns for Non-Existent Board

```bash
curl -X GET http://localhost:3000/boards/00000000-0000-0000-0000-000000000000/columns ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (404):** Board not found

---

### 4.3 PATCH /columns/:id - Update Column

#### ✅ Test 47: Update Column Name (Success)

```bash
curl -X PATCH http://localhost:3000/columns/COLUMN_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Backlog\"}"
```

**Expected Response (200):**

```json
{
  "id": "column-uuid-here",
  "name": "Backlog",
  "position": 1,
  "boardId": "board-uuid-here",
  "createdAt": "2025-12-12T11:00:00.000Z",
  "updatedAt": "2025-12-12T11:30:00.000Z",
  "deletedAt": null
}
```

---

#### ✅ Test 48: Update Column Position

```bash
curl -X PATCH http://localhost:3000/columns/COLUMN_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"position\":5}"
```

**Expected Response (200):** Column with updated position

---

#### ✅ Test 49: Update Both Name and Position

```bash
curl -X PATCH http://localhost:3000/columns/COLUMN_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Testing\",\"position\":0}"
```

**Expected Response (200):** Column with both fields updated

---

#### ❌ Test 50: Update Column as Member (Forbidden)

```bash
curl -X PATCH http://localhost:3000/columns/COLUMN_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer MEMBER_ACCESS_TOKEN" ^
  -d "{\"name\":\"Should Fail\"}"
```

**Expected Response (403):** Forbidden

---

#### ❌ Test 51: Update with Empty Name

```bash
curl -X PATCH http://localhost:3000/columns/COLUMN_ID_HERE ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"\"}"
```

**Expected Response (422):** Validation error

---

#### ❌ Test 52: Update Non-Existent Column

```bash
curl -X PATCH http://localhost:3000/columns/00000000-0000-0000-0000-000000000000 ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" ^
  -d "{\"name\":\"Won't Work\"}"
```

**Expected Response (404):** Column not found

---

### 4.4 DELETE /columns/:id - Soft Delete Column

#### ✅ Test 53: Delete Column (Soft Delete Success)

```bash
curl -X DELETE http://localhost:3000/columns/COLUMN_ID_HERE ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (204):** No content

---

#### ✅ Test 54: Verify Deleted Column Not in List

```bash
curl -X GET http://localhost:3000/boards/BOARD_ID_HERE/columns ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (200):** Deleted column should NOT appear

---

#### ❌ Test 55: Delete Column as Member (Forbidden)

```bash
curl -X DELETE http://localhost:3000/columns/COLUMN_ID_HERE ^
  -H "Authorization: Bearer MEMBER_ACCESS_TOKEN"
```

**Expected Response (403):** Forbidden

---

#### ❌ Test 56: Delete Non-Existent Column

```bash
curl -X DELETE http://localhost:3000/columns/00000000-0000-0000-0000-000000000000 ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (404):** Column not found

---

## 5. CARDS API (PUBLIC)

### 5.1 POST /cards - Create Card (Public Endpoint)

#### ✅ Test 57: Create Card Without Idempotency Key (Success)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Fix login bug\",\"description\":\"Users can't login with special characters\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":60000}"
```

**Expected Response (201):**

```json
{
  "cardId": "card-uuid-here",
  "queueId": "queue-card-uuid-here",
  "queueStatus": "queued",
  "ttl": 60000,
  "card": {
    "id": "card-uuid-here",
    "title": "Fix login bug",
    "description": "Users can't login with special characters",
    "columnId": "column-uuid-here",
    "createdAt": "2025-12-12T12:00:00.000Z",
    "updatedAt": "2025-12-12T12:00:00.000Z"
  }
}
```

---

#### ✅ Test 58: Create Card With Idempotency Key (Success)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -H "Idempotency-Key: test-key-12345" ^
  -d "{\"title\":\"Deploy to production\",\"description\":\"Release v2.0\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":120000}"
```

**Expected Response (201):** Card created

---

#### ✅ Test 59: Retry With Same Idempotency Key (Returns Cached Response)

```bash
# Use EXACT SAME idempotency key from Test 58
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -H "Idempotency-Key: test-key-12345" ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"DIFFERENT TITLE\",\"description\":\"Different data\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":60000}"
```

**Expected Response (200):** Same response as Test 58 (cached, NOT creating duplicate)

---

#### ✅ Test 60: Create Card Without Description (Optional Field)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Quick task\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":30000}"
```

**Expected Response (201):** Card created without description

---

#### ✅ Test 61: Create Card with Minimum TTL (1 second)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Fast task\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":1000}"
```

**Expected Response (201):** Card created with 1000ms TTL

---

#### ✅ Test 62: Create Card with Maximum TTL (5 minutes)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Long task\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":300000}"
```

**Expected Response (201):** Card created with 300000ms TTL

---

#### ❌ Test 63: Create Card Without Title

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"description\":\"No title\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":60000}"
```

**Expected Response (422):** Validation error (title required)

---

#### ❌ Test 64: Create Card With Empty Title

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":60000}"
```

**Expected Response (422):** Validation error (title must be at least 1 character)

---

#### ❌ Test 65: Create Card Without columnId

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Test Card\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":60000}"
```

**Expected Response (422):** Validation error (columnId required)

---

#### ❌ Test 66: Create Card Without TTL

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"No TTL\",\"columnId\":\"COLUMN_ID_HERE\"}"
```

**Expected Response (422):** Validation error (ttl required)

---

#### ❌ Test 67: Create Card with Invalid columnId (Not UUID)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Invalid column\",\"columnId\":\"not-a-uuid\",\"ttl\":60000}"
```

**Expected Response (422):** Validation error (invalid UUID format)

---

#### ❌ Test 68: Create Card with Non-Existent columnId

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Bad column\",\"columnId\":\"00000000-0000-0000-0000-000000000000\",\"ttl\":60000}"
```

**Expected Response (404):**

```json
{
  "error": "Not Found",
  "message": "Column not found"
}
```

---

#### ❌ Test 69: Create Card with TTL Below Minimum (<1000ms)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Too fast\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":500}"
```

**Expected Response (422):** Validation error (ttl must be at least 1000)

---

#### ❌ Test 70: Create Card with TTL Above Maximum (>300000ms)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Too slow\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":400000}"
```

**Expected Response (422):** Validation error (ttl must be at most 300000)

---

#### ❌ Test 71: Create Card with Non-Integer TTL

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Float TTL\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":60000.5}"
```

**Expected Response (422):** Validation error (ttl must be integer)

---

#### ❌ Test 72: Create Card with Title Too Long (>255 chars)

```bash
curl -X POST http://localhost:3000/cards ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"This is an extremely long title that exceeds the maximum allowed length of 255 characters for card titles in the Kanban board system. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":60000}"
```

**Expected Response (422):** Validation error (title too long)

---

#### ❌ Test 73: Rate Limit Test (More than 30 requests per minute)

```bash
# Run this loop to exceed rate limit
for /L %i in (1,1,35) do (
  curl -X POST http://localhost:3000/cards -H "Content-Type: application/json" -d "{\"title\":\"Test %i\",\"columnId\":\"COLUMN_ID_HERE\",\"ttl\":60000}"
)
```

**Expected Response on 31st request (429):**

```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Please try again later."
}
```

---

## 6. QUEUE STATUS API (PROTECTED)

### 6.1 GET /queues/:queueId/status - Check Queue Status

#### ✅ Test 74: Get Queue Status Immediately After Creation (Success)

```bash
curl -X GET http://localhost:3000/queues/QUEUE_ID_HERE/status ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (200):**

```json
{
  "queueId": "queue-card-uuid-here",
  "state": "QUEUED",
  "phase": "starting",
  "percentComplete": 0,
  "estimatedCompletion": "2025-12-12T12:01:00.000Z",
  "createdAt": "2025-12-12T12:00:00.000Z",
  "startedAt": null,
  "completedAt": null
}
```

---

#### ✅ Test 75: Poll Queue Status Multiple Times

```bash
# Poll every 5 seconds to see progress (if worker was running)
curl -X GET http://localhost:3000/queues/QUEUE_ID_HERE/status ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"

# Wait 5 seconds, then poll again
timeout /t 5
curl -X GET http://localhost:3000/queues/QUEUE_ID_HERE/status ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (200):**

- Without Redis: Always shows "QUEUED" state
- With Redis: Shows "PROCESSING", "COMPLETED", or "FAILED"

---

#### ❌ Test 76: Get Queue Status Without Authentication

```bash
curl -X GET http://localhost:3000/queues/QUEUE_ID_HERE/status
```

**Expected Response (401):**

```json
{
  "error": "Unauthorized",
  "message": "Access token is required"
}
```

---

#### ❌ Test 77: Get Queue Status with Invalid Token

```bash
curl -X GET http://localhost:3000/queues/QUEUE_ID_HERE/status ^
  -H "Authorization: Bearer invalid.token.here"
```

**Expected Response (401):** Invalid access token

---

#### ❌ Test 78: Get Status for Non-Existent Queue

```bash
curl -X GET http://localhost:3000/queues/queue-00000000-0000-0000-0000-000000000000/status ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (404):**

```json
{
  "error": "Not Found",
  "message": "Task not found"
}
```

---

#### ❌ Test 79: Get Status with Invalid Queue ID Format

```bash
curl -X GET http://localhost:3000/queues/invalid-queue-id/status ^
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Expected Response (404):** Task not found

---

## 7. HEALTH CHECK & DOCUMENTATION

### 7.1 GET /health - Health Check (Public)

#### ✅ Test 80: Health Check (Success)

```bash
curl -X GET http://localhost:3000/health
```

**Expected Response (200):**

```json
{
  "status": "ok",
  "timestamp": "2025-12-12T12:00:00.000Z"
}
```

---

### 7.2 GET /docs - Swagger Documentation

#### ✅ Test 81: Access API Documentation

```bash
# Open in browser
start http://localhost:3000/docs
```

**Expected:** Swagger UI page with all API endpoints documented

---

## SUMMARY OF ALL TEST CASES

| Category           | Positive Tests | Negative Tests | Total  |
| ------------------ | -------------- | -------------- | ------ |
| **Authentication** | 2              | 6              | 8      |
| **Token Refresh**  | 1              | 2              | 3      |
| **Boards**         | 8              | 14             | 22     |
| **Columns**        | 9              | 10             | 19     |
| **Cards (Public)** | 6              | 11             | 17     |
| **Queue Status**   | 2              | 4              | 6      |
| **Health/Docs**    | 2              | 0              | 2      |
| **TOTAL**          | **30**         | **47**         | **77** |

---

## TESTING WORKFLOW

### Step 1: Login and Get Token

```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@kanban.com\",\"password\":\"admin123\"}"
```

**Copy the `accessToken` from response!**

### Step 2: Create a Board

```bash
curl -X POST http://localhost:3000/boards -H "Content-Type: application/json" -H "Authorization: Bearer YOUR_TOKEN" -d "{\"name\":\"Test Board\"}"
```

**Copy the `id` from response as BOARD_ID!**

### Step 3: Create Columns

```bash
curl -X POST http://localhost:3000/boards/BOARD_ID/columns -H "Content-Type: application/json" -H "Authorization: Bearer YOUR_TOKEN" -d "{\"name\":\"To Do\",\"position\":1}"
```

**Copy the `id` from response as COLUMN_ID!**

### Step 4: Create Cards (Public)

```bash
curl -X POST http://localhost:3000/cards -H "Content-Type: application/json" -d "{\"title\":\"Test Card\",\"columnId\":\"COLUMN_ID\",\"ttl\":60000}"
```

**Copy the `queueId` from response!**

### Step 5: Check Queue Status

```bash
curl -X GET http://localhost:3000/queues/QUEUE_ID/status -H "Authorization: Bearer YOUR_TOKEN"
```

---

## NOTES

1. **Replace placeholders** before running:

   - `YOUR_ACCESS_TOKEN` → Token from login
   - `BOARD_ID_HERE` → Board ID from create board
   - `COLUMN_ID_HERE` → Column ID from create column
   - `QUEUE_ID_HERE` → Queue ID from create card

2. **Windows cURL**: Use `^` for line continuation (shown in examples)

3. **PowerShell Alternative**: Replace `curl` with `Invoke-RestMethod` if needed

4. **Rate Limiting**: Wait between test runs to avoid rate limits

5. **Redis Disabled**: Background job features won't work without Redis/Docker

   - Cards will stay in "QUEUED" state
   - Token blacklisting won't work
   - All other features work normally

6. **View Data**: Open Prisma Studio to see database contents
   ```bash
   npx prisma studio
   ```
   Then open http://localhost:5555
