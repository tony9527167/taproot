import type { Asset } from './asset';
import type { UUID } from './customType';
import type { Institution } from './institution';

export interface Account {
  id: UUID;

  // Optional legal name parts (for personal / entity accounts).
  firstName: string;
  middleName: string;
  lastName: string;

  // Required display name (e.g. "Mr. & Mrs. Smith's Wallet", "Taproot LLC").
  displayName: string;

  // Optional type (e.g. "personal", "joint", "legal_entity", "trusts").
  // Empty when not provided.
  type: string;

  assets: Asset[];

  // Institution metadata for this account (for example: id "hsbc", region "HK").
  institution: Institution;
}
