import type {
  ProfileData,
  ProfileRecord,
  ShareLink,
  ShareLinkWithStats,
  TemplateKey,
  ViewKey,
} from "@/lib/profile/schema";

export type ProfilePatch = Partial<{
  data: ProfileData;
  template: TemplateKey;
  defaultView: ViewKey;
  published: boolean;
}>;

export type NewShareLink = {
  label: string;
  view: ViewKey;
  showConfidential: boolean;
  expiresAt: string | null;
};

/** The username belongs to another account, now or formerly. Thrown by writes, which check again. */
export class UsernameTakenError extends Error {
  constructor(username: string) {
    super(`${username} is taken.`);
    this.name = "UsernameTakenError";
  }
}

/**
 * Storage for profiles and share links. Callers are responsible for
 * authorization: every owner-scoped method takes the owner's id.
 */
export interface Store {
  getProfileByUser(userId: string): Promise<ProfileRecord | null>;
  getProfileByUsername(username: string): Promise<ProfileRecord | null>;
  /** Taken by another account's current address or by one of its former addresses. */
  isUsernameTaken(username: string, exceptUserId?: string): Promise<boolean>;
  /** Throws UsernameTakenError when the name is taken. */
  createProfile(userId: string, username: string, data: ProfileData): Promise<ProfileRecord>;
  /**
   * Moves the profile to a new address and keeps the old one as a former address that forwards
   * and that nobody else can take. Moving back to one of your own former addresses frees it.
   * Throws UsernameTakenError when the name is taken.
   */
  changeUsername(userId: string, username: string): Promise<ProfileRecord>;
  /** The current address for a former one, or null when it is not a former address or the account is gone. */
  resolveFormerUsername(username: string): Promise<string | null>;
  updateProfile(userId: string, patch: ProfilePatch): Promise<ProfileRecord>;
  deleteAccountData(userId: string): Promise<void>;

  listShareLinks(userId: string): Promise<ShareLinkWithStats[]>;
  createShareLink(userId: string, input: NewShareLink): Promise<ShareLink>;
  revokeShareLink(userId: string, linkId: string): Promise<void>;
  /** Undo for revokeShareLink: the same link works again. */
  restoreShareLink(userId: string, linkId: string): Promise<void>;
  getShareLinkByToken(token: string): Promise<ShareLink | null>;
  recordOpen(linkId: string): Promise<void>;

  /** Logs a PDF import attempt. Logged before the paid API call, so failed attempts count too. */
  recordImport(userId: string): Promise<void>;
  /** How many imports this account started since the given time. The log outlives the account. */
  countImportsSince(userId: string, since: Date): Promise<number>;
}
