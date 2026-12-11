TaskFlow – Real-Time Collaborative Task Management
TaskFlow is a full-stack task management application designed to help teams organize projects, manage tasks, collaborate, and track work through a shared workspace.

 Technology Stack
Frontend
 React.js
 TypeScript
 Vite
 Tailwind CSS
 Socket.IO Client

Backend
Node.js
 Express.js
 TypeScript
Prisma ORM
SQLite (local development)
 Socket.IO



Offline Support
 IndexedDB
 Custom offline operation queue
Synchronization when the connection is restored

 Main Features

 User registration and login
 Workspace and board management
Task and card management
 Task assignment and role-based access
Real-time communication using Socket.IO
 Offline operation queue using IndexedDB
 Synchronization of pending operations
 Activity tracking and notifications

Note: Feature completeness and behavior must be verified in the running application.

User Roles

 Role -- Responsibility |

 OWNER - Company-wide oversight and ownership transfer 
 ADMIN -Manage projects, members, assignments and workflow 
MEMBER - Work on assigned projects and tasks 
VIEWER -Read-only access 


 Role Rules



The company creator receives ADMIN, not OWNER.

 Users joining through an invitation link receive VIEWER.

#### \- ADMIN can manually add registered users as MEMBER.

#### \- OWNER can only be assigned through a secure ownership-transfer process.

#### \- Each company can have at most one OWNER.

#### \- Multiple ADMIN users are allowed.

#### \- OWNER and ADMIN can also be assigned to projects and tasks.

Project Structure



TaskFlow/
 ├── backend/
├── frontend/


 ├── README.md

 ├── DECISIONS.md

 └── AI

