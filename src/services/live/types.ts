export interface Session { signIn(): Promise<void>; signOut(): Promise<void>; token(): Promise<string | null>; /** Removes the login itself, after the account is deleted. */ forget(): Promise<void> }
