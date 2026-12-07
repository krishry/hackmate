# HackMate 🚀
### Find Your Team. Build Something Extraordinary.

HackMate is a student collaboration platform designed to help students discover teammates, connect with like-minded innovators, and collaborate on hackathons, competitions, and technical projects.

Finding the right teammates can be challenging. HackMate simplifies the process by bringing student discovery, team formation, and collaboration opportunities together in one platform.

---

## ✨ Features

### 👤 Student Authentication
- Student registration and login.
- Secure password hashing and verification.
- JWT-based authentication with HTTP-only session cookies.
- Persistent login sessions and logout functionality.

### 🔍 Student Discovery
- Explore student profiles.
- Discover potential teammates.
- Find students with shared technical interests and skills.

### 👥 Team Management
- Create and explore teams.
- View team information and member details.
- Discover collaboration opportunities.

### 🏆 Competition Discovery
- Browse hackathons and technical competitions.
- Explore competition information.
- Find opportunities to participate and collaborate.

### 🤝 Collaboration
- Invitation and join-request workflows.
- Team-building and teammate discovery interfaces.

### 🎨 Modern User Interface
- Responsive application layout.
- Intuitive navigation and interactive components.
- Consistent design system and reusable UI components.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Backend | Next.js API Routes |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT, JOSE, bcryptjs |
| Deployment | Vercel |
| Version Control | Git, GitHub |

---

## 🏗️ Architecture

HackMate follows a full-stack Next.js architecture.

```text
                 HACKMATE
                     |
          +----------+----------+
          |                     |
       Frontend              Backend
          |                     |
     Next.js / React       API Routes
          |                     |
          |              Authentication
          |                     |
          |              Mongoose Models
          |                     |
          |                MongoDB Atlas
          |                     |
          +----------+----------+
                     |
                  Vercel
                 Deployment
```

The authentication workflow uses MongoDB-backed student records and secure server-managed sessions. Other application workflows are being progressively integrated with the backend.

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js 20.9 or later
- npm
- MongoDB Atlas account

### 1. Clone the repository

```bash
git clone https://github.com/krishry/hackmate.git
cd hackmate
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the root directory.

```env
MONGODB_URI=your_mongodb_connection_string
AUTH_SECRET=your_secure_random_secret
```

Generate a secure authentication secret using:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🌐 Live Deployment

HackMate is deployed using Vercel.

**Live Application:** [https://hackmate-qn8frh3fu-kitties2.vercel.app](https://hackmate-qn8frh3fu-kitties2.vercel.app)

---

## 🔐 Security

- Passwords are hashed before storage.
- Authentication sessions use HTTP-only cookies.
- Authentication tokens are signed using a server-side secret.
- Database credentials and secrets are maintained through environment variables.
- Sensitive environment files are excluded from version control.

---

## 🚀 Future Enhancements

- Complete database integration across all application workflows.
- Real-time team collaboration and notifications.
- Advanced teammate matching based on skills and interests.
- Improved competition discovery and filtering.
- Enhanced team invitation and membership management.
- Additional security and scalability improvements.

---

## 👨‍💻 Contributors

**Team HackMate**

Developed as a student-focused collaboration platform to simplify team formation and encourage participation in hackathons, competitions, and technical projects.

---

*HackMate — Connecting Ideas, Skills, and People.*
