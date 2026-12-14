import type {
  ProfileData,
  ProfileRecord,
  ShareLink,
  ShareLinkWithStats,
  TemplateKey,
  ViewKey,
} from "@/lib/profile/schema";

export type ProfilePatch = Partial<{
  username: string;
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

/**
 * Storage for profiles and share links. Callers are responsible for
 * authorization: every owner-scoped method takes the owner's id.
 */
export interface Store {
  getProfileByUser(userId: string): Promise<ProfileRecord | null>;
  getProfileByUsername(username: string): Promise<ProfileRecord | null>;
  isUsernameTaken(username: string, exceptUserId?: string): Promise<boolean>;
  createProfile(userId: string, username: string, data: ProfileData): Promise<ProfileRecord>;
  updateProfile(userId: string, patch: ProfilePatch): Promise<ProfileRecord>;
  deleteAccountData(userId: string): Promise<void>;

  listShareLinks(userId: string): Promise<ShareLinkWithStats[]>;
  createShareLink(userId: string, input: NewShareLink): Promise<ShareLink>;
  revokeShareLink(userId: string, linkId: string): Promise<void>;
  /** Undo for revokeShareLink: the same link works again. */
  restoreShareLink(userId: string, linkId: string): Promise<void>;
  getShareLinkByToken(token: string): Promise<ShareLink | null>;
  recordOpen(linkId: string): Promise<void>;
}
