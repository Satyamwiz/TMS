# Teacher Management System (MERN Stack)

A comprehensive teacher management tool built with MERN stack featuring role-based authentication, smart timetable generation, and task management.

## Features

- **Role-based Authentication**: HOD and Teacher roles with different permissions
- **Teacher Management**: HOD can add, edit, and remove teachers
- **Task Management**: HOD can assign tasks, teachers can update task status
- **Smart Timetable Generator**: Automatic timetable generation with constraint satisfaction
- **FullCalendar Integration**: Interactive calendar view for timetables
- **Responsive UI**: Built with shadcn/ui components and Tailwind CSS

## Tech Stack

### Backend
- Node.js + Express.js
- PostgreSQL with Prisma ORM
- JWT Authentication (non-expiring tokens)
- CORS enabled
- Input validation with express-validator

### Frontend
- React 18 + Vite
- React Router for navigation
- shadcn/ui components
- Tailwind CSS for styling
- FullCalendar for timetable display
- Axios for API calls

## Project Structure

```
├── backend/
│   ├── models/          # MongoDB models
│   ├── routes/          # API routes
│   ├── middleware/      # Authentication middleware
│   ├── utils/           # Timetable generator
│   └── server.js        # Express server
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── services/    # API services
│   │   └── lib/         # Utilities
│   └── public/          # Static assets
└── README.md
```

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- MongoDB Atlas account (for cloud database)
- Git

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up Prisma:
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. Create `.env` file:
   ```env
   PORT=5000
   DATABASE_URL=your-neon-db-connection-string
   JWT_SECRET=your-super-secret-jwt-key
   CORS_ORIGIN=http://localhost:3000,http://localhost:5173
   ```

5. Start development server:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create `.env` file:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Teachers (HOD only)
- `GET /api/teachers` - Get all teachers
- `POST /api/teachers` - Create new teacher
- `PUT /api/teachers/:id` - Update teacher
- `DELETE /api/teachers/:id` - Delete teacher

### Tasks
- `GET /api/tasks` - Get tasks (HOD: all, Teachers: own)
- `POST /api/tasks` - Create task (HOD only)
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task (HOD only)

### Subjects (HOD only)
- `GET /api/subjects` - Get all subjects
- `POST /api/subjects` - Create subject
- `PUT /api/subjects/:id` - Update subject
- `DELETE /api/subjects/:id` - Delete subject

### Timetable (HOD only)
- `POST /api/timetable/generate` - Generate timetable
- `GET /api/timetable` - Get all timetables
- `GET /api/timetable/latest` - Get latest timetable
- `GET /api/timetable/teacher/:id` - Get teacher's timetable

## Deployment

### Backend (Render)

1. Connect your GitHub repository to Render
2. Create a new Web Service
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Add environment variables in Render dashboard

### Frontend (Vercel)

1. Connect your GitHub repository to Vercel
2. Deploy automatically on push
3. Add environment variables in Vercel dashboard

### Database (Neon DB)

1. Create Neon DB PostgreSQL database
2. Get connection string from Neon dashboard
3. Add to environment variables as DATABASE_URL

## Environment Variables

### Backend (.env)
```env
PORT=5000
NODE_ENV=production
DATABASE_URL=postgresql://username:password@hostname.neon.tech/database?sslmode=require
JWT_SECRET=your-super-secret-jwt-key
CORS_ORIGIN=https://your-frontend-domain.vercel.app
```

### Frontend (.env)
```env
VITE_API_URL=https://your-backend-domain.onrender.com/api
```

## Usage

### For HOD Users:
1. Login with HOD credentials
2. Access HOD Dashboard
3. Manage teachers and subjects
4. Assign tasks to teachers
5. Generate timetables with constraints
6. View all tasks and their status

### For Teacher Users:
1. Login with teacher credentials
2. Access Teacher Dashboard
3. View assigned tasks and update status
4. View personal timetable in calendar format
5. Track task progress and deadlines

## Timetable Generation

The system uses a constraint satisfaction algorithm to generate optimal timetables:

### Constraints Supported:
- Working days (Mon-Fri or Mon-Sat)
- Daily start and end times
- Lecture duration
- Lunch break timing
- Maximum lectures per day per teacher
- Subject weekly requirements
- Teacher availability

### Algorithm Features:
- Backtracking with pruning for efficiency
- Fair distribution of subjects across days
- Conflict prevention (teacher/room clashes)
- Optimal slot assignment

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Test thoroughly
5. Submit pull request

## License

This project is licensed under the MIT License.

## Support

For support, please contact the development team or create an issue in the repository.