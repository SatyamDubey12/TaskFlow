TaskFlow – Technical Decisions

&#x20;1. Project Overview



TaskFlow is a collaborative task management application. It helps teams manage workspaces, projects, boards, lists, cards and team activities.



The project uses a frontend-backend architecture with a database and real-time communication.

&#x20;2. Technology Selection



| Technology | Purpose |

|---|---|

| React.js | Frontend user interface |

| TypeScript | Type safety |

| Vite | Frontend development server |

| Tailwind CSS | UI styling |

| Node.js | Backend runtime |

| Express.js | REST API |

| Prisma ORM | Database operations |

| SQLite | Local database |

| Socket.IO | Real-time communication |

| IndexedDB | Offline operation queue |

&#x20;3. Frontend Architecture



React and TypeScript are used to create reusable components and application pages.



Vite provides the frontend development environment. Tailwind CSS is used for consistent styling.



\## 4. Backend Architecture



The backend uses Node.js, Express.js and TypeScript.



The backend is responsible for:

\- Authentication

\- Workspace management

\- Role-based authorization

\- Task and card operations

\- Database communication

\- Offline synchronization

\- Real-time events

&#x20;5. Database Decision



Prisma ORM is used to communicate with the database.



SQLite is currently used for local development. A production database configuration will be required before public deployment.

&#x20;6. Role-Based Access Control



TaskFlow follows four roles:



| Role | Permissions |

|---|---|

| OWNER | Company-wide oversight and ownership transfer |

| ADMIN | Project, member and workflow management |

| MEMBER | Work on assigned tasks |

| VIEWER | Read-only access |



Important rules:

\- Company creator receives ADMIN, not OWNER.

\- Invite-link users receive VIEWER.

\- ADMIN can manually add registered users as MEMBER.

\- OWNER assignment is possible only through a secure ownership-transfer process.

\- A company has at most one OWNER.

\- Multiple ADMIN users are allowed.

\- OWNER and ADMIN may also be assigned to projects and tasks.



Permissions must be checked on the backend.



&#x20;7. Real-Time Communication



Socket.IO is used for real-time communication between connected clients and the server.



The goal is to distribute board updates and keep connected users synchronized.



The database remains the authoritative source of saved data.



&#x20;8. Offline Synchronization



IndexedDB is used to maintain pending operations in the browser.



When the internet connection returns, the application attempts to send pending operations to the backend.



The synchronization system should:

\- Validate each operation.

\- Check user permissions.

\- Prevent duplicate processing.

\- Detect version conflicts.

\- Inform users about failed or conflicting changes.



Temporary IDs and multiple offline edits require further verification.



\## 9. Security Decisions



\- Use server-side authorization.

\- Protect workspace data from unauthorized access.

\- Validate incoming requests.

\- Use HttpOnly cookies for browser authentication.

\- Recheck permissions during synchronization.

\- Keep passwords and secrets out of source control.



\## 10. Testing Strategy



The project requires testing for:

\- Role-based permissions.

\- Concurrent card editing.

\- Concurrent card movement.

\- Offline synchronization.

\- 50 concurrent users changing the same board.



Testing results should be added only after actual execution.



11\. Future Improvements



\- Complete conflict-resolution handling.

\- Improve offline synchronization.

\- Add comprehensive automated tests.

\- Configure production database.

\- Deploy the application publicly.

\- Improve mobile responsiveness.



12\. Conclusion



These technical decisions provide the foundation for developing TaskFlow as a collaborative task management application. The implementation will be improved through development, testing and verification.

