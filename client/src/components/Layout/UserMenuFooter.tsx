import React from 'react';

interface Props {
  appVersion: string;
  dark: boolean;
}

export default function UserMenuFooter({ appVersion, dark }: Props): React.ReactElement {
  return (
    <div className="mt-1 flex items-center justify-center border-t border-edge-secondary px-3 pb-2.5 pt-2">
      <div className="inline-flex items-center gap-[5px] rounded-full bg-surface-tertiary px-2.5 py-1">
        <img src={dark ? '/text-light.svg' : '/text-dark.svg'} alt="TREK" className="h-2.5 opacity-50" />
        <span
          className="font-semibold text-content-faint"
          style={{ fontSize: 'calc(10px * var(--fs-scale-caption, 1))' }}
        >
          v{appVersion}
        </span>
      </div>
    </div>
  );
}
