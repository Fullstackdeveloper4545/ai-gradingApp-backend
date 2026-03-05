# Backend Setup (Node.js + MongoDB)

## 1. Install dependencies
```bash
cd backend
npm install
```

## 2. Configure environment
```bash
copy .env.example .env
```

## 3. Start server
```bash
npm run dev
```

## 4. Auth APIs
- `POST /api/auth/register`
- `GET /api/auth/verify-email?email=&token=`
- `POST /api/auth/login`
- `POST /api/auth/admin/login`
- `POST /api/auth/magic-link/request`
- `GET /api/auth/magic-link/verify?email=&token=`
- `POST /api/auth/forgot-password`
- `POST /api/auth/forgot-password/verify-otp`
- `POST /api/auth/forgot-password/reset`
- `POST /api/auth/change-password`

## 5. Existing APIs
- `GET /api/health`
- `GET /api/students`
- `GET /api/students/:id`
- `POST /api/students`
- `PUT /api/students/:id`
- `DELETE /api/students/:id`

## Notes
- Email verification and magic-link endpoints redirect to `FRONTEND_HOME_URL`.
- For Android emulator, frontend usually calls backend using `http://10.0.2.2:5000`.
