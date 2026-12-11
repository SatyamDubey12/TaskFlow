
import { Router, type Request, type Response, type NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from './lib/prisma.js'

const router = Router()
const JWT_SECRET = process.env.JWT_SECRET

if (!JWT_SECRET) throw new Error('JWT_SECRET missing in .env')

const COOKIE_NAME = 'taskflow_token'
const isProduction = process.env.NODE_ENV === 'production'

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' as const : 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
}

export type AuthUser = {
  id: string
  name: string
  email: string
}

export interface AuthRequest extends Request {
  user?: AuthUser
}

export function createToken(user: AuthUser): string {
  return jwt.sign(user, JWT_SECRET!, { expiresIn: '7d' })
}

export function auth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const token = req.cookies?.[COOKIE_NAME]

  if (!token) {
    res.status(401).json({ message: 'Login required' })
    return
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET!)

    if (
      typeof decoded === 'string' ||
      typeof decoded.id !== 'string' ||
      typeof decoded.name !== 'string' ||
      typeof decoded.email !== 'string'
    ) {
      res.status(401).json({ message: 'Invalid token' })
      return
    }

    ;(req as AuthRequest).user = {
      id: decoded.id,
      name: decoded.name,
      email: decoded.email,
    }

    next()
  } catch {
    res.status(401).json({ message: 'Invalid or expired session' })
  }
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, inviteCode } = req.body

    if (
      typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !email.includes('@') ||
      typeof password !== 'string' || password.length < 8
    ) {
      return res.status(400).json({ message: 'Invalid details' })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      return res.status(409).json({ message: 'Email already exists' })
    }

    let workspace = null

    if (inviteCode) {
      if (typeof inviteCode !== 'string') {
        return res.status(400).json({ message: 'Invalid invite code' })
      }

      workspace = await prisma.workspace.findUnique({
        where: { inviteCode },
      })

      if (
        !workspace ||
        !workspace.inviteExpiresAt ||
        workspace.inviteExpiresAt <= new Date()
      ) {
        return res.status(400).json({
          message: 'Invite code is invalid or expired',
        })
      }
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const result = await prisma.$transaction(async tx => {
      const user = await tx.user.create({
        data: {
          name: name.trim(),
          email: normalizedEmail,
          passwordHash,
        },
      })

      if (workspace) {
        await tx.workspaceMember.create({
          data: {
            workspaceId: workspace.id,
            userId: user.id,
            role: 'VIEWER',
          },
        })

        return {
          user,
          workspaceId: workspace.id,
          role: 'VIEWER',
        }
      }

      const created = await tx.workspace.create({
        data: {
          name: `${user.name}'s Workspace`,
          ownerId: user.id,
          members: {
            create: {
              userId: user.id,
              role: 'ADMIN',
            },
          },
          boards: {
            create: {
              title: 'My Project Board',
              createdById: user.id,
              lists: {
                create: [
                  { title: 'To Do', position: 0 },
                  { title: 'In Progress', position: 1 },
                  { title: 'Done', position: 2 },
                ],
              },
            },
          },
        },
      })

      return {
        user,
        workspaceId: created.id,
        role: 'ADMIN',
      }
    })

    const safeUser: AuthUser = {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
    }

    res.cookie(COOKIE_NAME, createToken(safeUser), cookieOptions)

    return res.status(201).json({
      success: true,
      user: safeUser,
      workspaceId: result.workspaceId,
      role: result.role,
    })
  } catch (error) {
    console.error('Register error:', error)

    return res.status(500).json({
      message: 'Registration failed',
    })
  }
})

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        message: 'Email and password required',
      })
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    })

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        message: 'Invalid credentials',
      })
    }

    const membership = await prisma.workspaceMember.findFirst({
      where: { userId: user.id },
      orderBy: { joinedAt: 'asc' },
    })

    let role: string | null = null

    if (membership) {
      const workspace = await prisma.workspace.findUnique({
        where: { id: membership.workspaceId },
        select: { ownerId: true },
      })

      role = workspace?.ownerId === user.id
        ? 'ADMIN'
        : membership.role
    }

    const safeUser: AuthUser = {
      id: user.id,
      name: user.name,
      email: user.email,
    }

    res.cookie(COOKIE_NAME, createToken(safeUser), cookieOptions)

    return res.json({
      success: true,
      user: safeUser,
      workspaceId: membership?.workspaceId || null,
      role,
    })
  } catch (error) {
    console.error('Login error:', error)

    return res.status(500).json({
      message: 'Login failed',
    })
  }
})

// Logout
router.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  })

  res.json({
    success: true,
    message: 'Logged out successfully',
  })
})

// Current user
router.get('/me', auth, (req, res) => {
  res.json({
    success: true,
    user: (req as AuthRequest).user,
  })
})

// Change password
router.post('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    const userId = (req as AuthRequest).user?.id

    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 8
    ) {
      return res.status(400).json({
        message: 'Enter valid passwords (minimum 8 characters)',
      })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (
      !user ||
      !(await bcrypt.compare(currentPassword, user.passwordHash))
    ) {
      return res.status(401).json({
        message: 'Current password is incorrect',
      })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(newPassword, 12),
      },
    })

    return res.json({
      success: true,
      message: 'Password changed successfully',
    })
  } catch {
    return res.status(500).json({
      message: 'Password change failed',
    })
  }
})

export default router
