import records from '../../scripts/data/institutions.json';
import { decodeInstitution, type Institution } from './institution';

export const institutionCatalog: readonly Institution[] = records.filter((record) => !record.id.startsWith('__COMMENT_')).map(decodeInstitution);
