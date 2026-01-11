# Backend API - Silsilah Keluarga

## Setup

1. Install dependencies:

```bash
cd backend
npm install
```

2. Setup database:

```bash
# Import database schema
mysql -u root -p < ../database/mysql_schema.sql
```

3. Configure environment:

```bash
cp .env.example .env
# Edit .env dengan konfigurasi database Anda
```

4. Start server:

```bash
# Development
npm run dev

# Production
npm start
```

Server akan berjalan di `http://localhost:5000`

## API Endpoints

### Authentication

- POST `/api/auth/register` - Register user baru
- POST `/api/auth/login` - Login user
- GET `/api/auth/me` - Get current user

### Family Lists

- GET `/api/family-lists` - Get all family lists
- POST `/api/family-lists` - Create family list
- GET `/api/family-lists/:id/members` - Get members by family list
- DELETE `/api/family-lists/:id` - Delete family list

### Members

- GET `/api/members?family_list_id=xxx` - Get members (filter by family_list_id)
- POST `/api/members` - Create member
- PUT `/api/members/:id` - Update member
- DELETE `/api/members/:id` - Delete member

### Relationships

- GET `/api/relationships` - Get all relationship types
