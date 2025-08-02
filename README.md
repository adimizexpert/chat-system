# Client-Worker Chat System

A complete full-stack web application for client-worker chat system with admin management, built with React, Node.js, MongoDB, and Socket.io.

## Features

### 🎯 Core Features
- **Real-time messaging** between assigned worker-client pairs
- **Admin dashboard** for user and assignment management
- **File sharing** (images, videos, documents, voice messages)
- **Online/offline status** indicators
- **Typing indicators** for real-time feedback
- **Message delivery status** (sent/delivered/read)
- **Secure authentication** with JWT tokens

### 👥 User Management
- **Admin role**: Full system control and monitoring
- **Worker role**: Chat only with assigned clients
- **Client role**: Chat only with assigned worker
- **Auto-generated credentials** for new users
- **User blocking/unblocking** functionality
- **Role-based access control**

### 💬 Chat Features
- **Text messages** with rich formatting
- **Image upload** with preview and compression
- **Video upload** with size limits
- **Voice message** recording and playback
- **File sharing** with download capabilities
- **Message search** functionality
- **Conversation history** with timestamps

### 🔧 Admin Features
- **User management** (create, edit, delete, block)
- **Assignment management** (assign workers to clients)
- **System statistics** and monitoring
- **Real-time conversation monitoring**
- **Bulk operations** support

## Tech Stack

### Frontend
- **React.js** - UI framework
- **Tailwind CSS** - Styling
- **Socket.io Client** - Real-time communication
- **React Hook Form** - Form handling
- **React Icons** - Icon library
- **Date-fns** - Date formatting
- **React Dropzone** - File upload
- **React Hot Toast** - Notifications

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Socket.io** - Real-time communication
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Bcrypt** - Password hashing
- **Cloudinary** - File storage
- **Multer** - File upload handling

### Deployment
- **Frontend**: Vercel/Netlify
- **Backend**: Railway/Render
- **Database**: MongoDB Atlas
- **File Storage**: Cloudinary

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or Atlas)
- Cloudinary account
- Git

## Installation

### 1. Clone the repository
```bash
git clone <repository-url>
cd client-worker-chat-system
```

### 2. Install dependencies
```bash
# Install root dependencies
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 3. Environment Setup

#### Server Environment (.env)
Create a `.env` file in the `server` directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/chat-system

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# CORS Configuration
CLIENT_URL=http://localhost:3000

# File Upload Limits
MAX_FILE_SIZE=10485760
MAX_IMAGE_SIZE=5242880
MAX_VIDEO_SIZE=52428800
```

#### Client Environment (.env)
Create a `.env` file in the `client` directory:

```env
REACT_APP_SERVER_URL=http://localhost:5000
```

### 4. Database Setup

#### Option 1: Local MongoDB
1. Install MongoDB locally
2. Start MongoDB service
3. The application will create the database automatically

#### Option 2: MongoDB Atlas
1. Create a MongoDB Atlas account
2. Create a new cluster
3. Get your connection string
4. Update `MONGODB_URI` in server `.env`

### 5. Cloudinary Setup
1. Create a Cloudinary account
2. Get your cloud name, API key, and API secret
3. Update the Cloudinary configuration in server `.env`

## Running the Application

### Development Mode

#### Start both server and client
```bash
# From root directory
npm run dev
```

#### Start server only
```bash
cd server
npm run dev
```

#### Start client only
```bash
cd client
npm start
```

### Production Mode

#### Build client
```bash
cd client
npm run build
```

#### Start server
```bash
cd server
npm start
```

## Initial Setup

### 1. Create Admin User
The system needs an initial admin user. You can create one by:

1. Starting the server
2. Using MongoDB Compass or mongo shell to insert an admin user:

```javascript
// Connect to your MongoDB database
use chat-system

// Insert admin user
db.users.insertOne({
  role: "admin",
  customName: "System Administrator",
  loginId: "ADMIN001",
  password: "$2a$12$your-hashed-password", // Use bcrypt to hash "admin123"
  isBlocked: false,
  isOnline: false,
  createdAt: new Date(),
  updatedAt: new Date()
})
```

Or use the provided script:

```bash
cd server
node scripts/create-admin.js
```

### 2. Default Admin Credentials
- **Login ID**: ADMIN001
- **Password**: admin123

**⚠️ Important**: Change these credentials after first login!

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Refresh token

### Admin Management
- `GET /api/admin/users` - Get all users
- `POST /api/admin/users` - Create user
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/assignments` - Get assignments
- `POST /api/admin/assignments` - Create assignment
- `PUT /api/admin/assignments/:id` - Update assignment
- `DELETE /api/admin/assignments/:id` - Delete assignment
- `GET /api/admin/stats` - Get system statistics

### Chat
- `GET /api/chat/conversations` - Get conversations
- `GET /api/chat/messages/:conversationId` - Get messages
- `POST /api/chat/messages` - Send message
- `PUT /api/chat/messages/read` - Mark as read
- `DELETE /api/chat/messages/:id` - Delete message
- `GET /api/chat/search` - Search messages

### File Upload
- `POST /api/upload/image` - Upload image
- `POST /api/upload/video` - Upload video
- `POST /api/upload/voice` - Upload voice message
- `POST /api/upload/file` - Upload file
- `DELETE /api/upload/file/:publicId` - Delete file

## Socket.io Events

### Client to Server
- `send_message` - Send a message
- `typing_start` - Start typing indicator
- `typing_stop` - Stop typing indicator
- `mark_read` - Mark messages as read
- `update_status` - Update online status

### Server to Client
- `new_message` - New message received
- `message_sent` - Message sent confirmation
- `user_typing` - User typing indicator
- `user_stopped_typing` - User stopped typing
- `messages_read` - Messages read confirmation
- `user_status_changed` - User online/offline status
- `admin_new_message` - Admin notification for new messages

## Deployment

### Frontend Deployment (Vercel)

1. **Connect to Vercel**
   ```bash
   npm install -g vercel
   vercel login
   ```

2. **Deploy**
   ```bash
   cd client
   vercel
   ```

3. **Environment Variables**
   - Add `REACT_APP_SERVER_URL` in Vercel dashboard

### Backend Deployment (Railway)

1. **Connect to Railway**
   ```bash
   npm install -g @railway/cli
   railway login
   ```

2. **Deploy**
   ```bash
   cd server
   railway init
   railway up
   ```

3. **Environment Variables**
   - Add all server environment variables in Railway dashboard

### Database Deployment (MongoDB Atlas)

1. Create MongoDB Atlas account
2. Create new cluster
3. Get connection string
4. Update `MONGODB_URI` in deployment environment

### File Storage (Cloudinary)

1. Create Cloudinary account
2. Get credentials
3. Update Cloudinary environment variables

## Security Features

- **JWT Authentication** with token expiration
- **Password hashing** with bcrypt
- **Input validation** and sanitization
- **Rate limiting** on API endpoints
- **CORS configuration** for cross-origin requests
- **File type validation** for uploads
- **Role-based access control**
- **User blocking** functionality

## File Upload Limits

- **Images**: 5MB max
- **Videos**: 50MB max
- **Voice messages**: 10MB max
- **Files**: 10MB max

## Browser Support

- Chrome (recommended)
- Firefox
- Safari
- Edge

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions:
- Create an issue in the repository
- Contact the development team

## Changelog

### v1.0.0
- Initial release
- Complete chat system with admin management
- Real-time messaging with Socket.io
- File upload support
- Voice message recording
- User management system
- Assignment management
- System statistics and monitoring 