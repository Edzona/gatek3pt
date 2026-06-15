#!/bin/bash
echo "Installing Finds dependencies..."

cd backend
npm install express mongoose dotenv cors axios jsonwebtoken bcrypt googleapis
echo "✅ Backend dependencies installed"

cd ../frontend
npm install react react-dom axios react-router-dom @react-google-maps/api
npm install --save-dev tailwindcss
echo "✅ Frontend dependencies installed"

echo "All dependencies installed successfully."
