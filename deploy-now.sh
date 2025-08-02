#!/bin/bash

echo "🚀 DEPLOYING YOUR CHAT SYSTEM NOW!"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}📋 Step 1: Preparing your application...${NC}"

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: Not in the project root directory${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Project structure verified${NC}"

# Install dependencies
echo -e "${BLUE}📦 Installing dependencies...${NC}"
npm run install-all

echo -e "${GREEN}✅ Dependencies installed${NC}"

# Create environment files
echo -e "${BLUE}📝 Creating environment files...${NC}"

if [ ! -f "server/.env" ]; then
    cp server/env.example server/.env
    echo -e "${YELLOW}⚠️  Server .env created - you'll need to edit it with your credentials${NC}"
fi

if [ ! -f "client/.env" ]; then
    echo "REACT_APP_SERVER_URL=http://localhost:5000" > client/.env
    echo -e "${YELLOW}⚠️  Client .env created${NC}"
fi

echo -e "${GREEN}✅ Environment files created${NC}"

echo ""
echo -e "${BLUE}🎯 MANUAL STEPS REQUIRED:${NC}"
echo ""
echo -e "${YELLOW}1. Create GitHub Repository:${NC}"
echo "   - Go to https://github.com/new"
echo "   - Repository name: chat-system"
echo "   - Make it PUBLIC"
echo "   - Don't initialize with README"
echo "   - Click 'Create repository'"
echo ""
echo -e "${YELLOW}2. Push Your Code:${NC}"
echo "   git push -u origin master"
echo ""
echo -e "${YELLOW}3. Deploy on Render.com:${NC}"
echo "   - Go to https://render.com"
echo "   - Sign up with GitHub"
echo "   - Click 'New +' → 'Web Service'"
echo "   - Connect your GitHub repository"
echo ""
echo -e "${YELLOW}4. Deploy Backend:${NC}"
echo "   - Name: chat-system-backend"
echo "   - Root Directory: server"
echo "   - Build Command: npm install"
echo "   - Start Command: npm start"
echo ""
echo -e "${YELLOW}5. Deploy Frontend:${NC}"
echo "   - Name: chat-system-frontend"
echo "   - Root Directory: client"
echo "   - Build Command: npm install && npm run build"
echo "   - Start Command: npm start"
echo ""
echo -e "${YELLOW}6. Set up Environment Variables in Render:${NC}"
echo "   Backend Variables:"
echo "   - PORT=10000"
echo "   - MONGODB_URI=your_mongodb_atlas_url"
echo "   - JWT_SECRET=your_secret_key"
echo "   - CLOUDINARY_CLOUD_NAME=your_cloudinary_name"
echo "   - CLOUDINARY_API_KEY=your_cloudinary_key"
echo "   - CLOUDINARY_API_SECRET=your_cloudinary_secret"
echo "   - CLIENT_URL=https://your-frontend-url.onrender.com"
echo ""
echo "   Frontend Variables:"
echo "   - REACT_APP_SERVER_URL=https://your-backend-url.onrender.com"
echo ""
echo -e "${YELLOW}7. Set up Free Services:${NC}"
echo "   - MongoDB Atlas: https://www.mongodb.com/atlas"
echo "   - Cloudinary: https://cloudinary.com"
echo ""
echo -e "${GREEN}🎉 Your app will be live at:${NC}"
echo "   Frontend: https://chat-system-frontend.onrender.com"
echo "   Backend: https://chat-system-backend.onrender.com"
echo ""
echo -e "${GREEN}👤 Default Admin Login:${NC}"
echo "   Login ID: ADMIN001"
echo "   Password: admin123"
echo ""
echo -e "${RED}⚠️  IMPORTANT: Change password after first login!${NC}" 