# Smart Hospital Management System 🏥🤖

A full-stack, AI-powered web application for hospital appointment booking and patient triage. The system features role-based dashboards (Patient, Doctor, Admin) and a novel "Smart Queue" that automatically prioritizes patients based on an AI-generated symptom severity score using the Gemini API.

## Features ✨

### 🧑‍⚕️ Patient Portal
- **Appointment Booking**: Select doctors, dates, and available time slots.
- **AI Triage**: Patients enter their symptoms and receive an instant severity score (0–100) and priority level (High, Medium, Low) powered by Gemini AI.
- **Queue Status**: Live queue position tracking.

### 👨‍⚕️ Doctor Dashboard
- **Smart Queue**: Patients are sorted by AI severity score first, then FIFO within a 20-point band. (e.g., A critical score of 88 will automatically jump ahead of a non-urgent score of 22).
- **Patient Management**: View medical history, past appointments, and triage results.
- **Prescriptions**: Add diagnostic notes and medications, marking appointments as completed.

### ⚙️ Admin Panel
- **Analytics & Reports**: Visual charts showing appointment completion rates, cancellation stats, and AI priority distributions.
- **User Management**: View all users, activate/deactivate accounts, and manage doctor availability.
- **System KPIs**: Real-time overview of total patients, queued patients, and average severity metrics.

## Tech Stack 🛠️

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Lucide Icons, Axios.
- **Backend**: Node.js, Express.js.
- **Database**: SQLite (`better-sqlite3`).
- **Authentication**: JWT (JSON Web Tokens) with `bcryptjs`.
- **AI Integration**: Google Gemini 1.5 Flash API (with a robust local keyword-based fallback if the API is unreachable).

## Getting Started 🚀

### Prerequisites
- Node.js (v18 or higher)
- npm

### 1. Clone the repository
```bash
git clone https://github.com/rajeshmundhe999/smart-hospital-management-system.git
cd smart-hospital-management-system
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file in the `backend` directory:
```env
PORT=5000
JWT_SECRET=your_super_secret_jwt_key
GEMINI_API_KEY=your_gemini_api_key_here
```
Run the backend server (this will automatically initialize and seed the SQLite database):
```bash
node src/index.js
```

### 3. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install
npm run dev
```

### 4. Access the App
Open your browser and navigate to `http://localhost:5173`. 
The system comes pre-seeded with the following demo accounts (passwords are already filled in on the login screen):
- **Admin**: admin@hospital.com / admin123
- **Doctor**: dr.smith@hospital.com / doctor123
- **Patient**: alice@example.com / patient123

## Architecture & Algorithm 🧠

The **Smart Queue Algorithm** uses the symptom severity score assigned by the AI Service. When a patient joins the waitlist, the system retrieves their most recent AI score. 
The sorting logic prioritizes urgency:
1. **Primary Sort**: Severity Score (Descending).
2. **Tie-Breaker (Banding)**: If two patients have scores within 20 points of each other (e.g., 85 and 92), they are considered in the same "urgency band." Within this band, the algorithm falls back to First-In-First-Out (FIFO) based on arrival time.

## License 📄
This project is open-source and available for educational and demonstration purposes.
