export type AuthUser = {
  id: number;
  email: string;
  displayName: string | null;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
