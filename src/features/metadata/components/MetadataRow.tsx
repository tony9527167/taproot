import type { ComponentChildren } from 'preact';
import { SettingsRow } from '../../../components/settings/SettingsRow';

interface MetadataRowProps {
  leadingContent?: ComponentChildren;
  value?: ComponentChildren;
  title: ComponentChildren;
  description?: ComponentChildren;
  onClick: () => void;
  'data-rate-code'?: string;
  'aria-haspopup'?: 'dialog';
}

export function MetadataRow({ title, description, onClick, ...attributes }: MetadataRowProps) {
  return (
    <li>
      <SettingsRow {...attributes} label={title} description={description} onClick={onClick} />
    </li>
  );
}
