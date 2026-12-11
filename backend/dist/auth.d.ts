import { type Request, type Response, type NextFunction } from 'express';
declare const router: import("express-serve-static-core").Router;
export type AuthUser = {
    id: string;
    name: string;
    email: string;
};
export interface AuthRequest extends Request {
    user?: AuthUser;
}
export declare function createToken(user: AuthUser): string;
export declare function auth(req: Request, res: Response, next: NextFunction): void;
export default router;
