import { Textarea } from '@mantine/core';
import { useState } from 'react';

/** Motif d'un échec de livraison, transmis au parent à chaque frappe. */
export function FailureReason({
  onChange,
}: {
  onChange: (value: string) => void;
}) {
  const [value, setValue] = useState('');
  return (
    <Textarea
      label="Motif"
      placeholder="Client absent, adresse introuvable..."
      autosize
      minRows={2}
      maxLength={500}
      value={value}
      onChange={(event) => {
        setValue(event.currentTarget.value);
        onChange(event.currentTarget.value);
      }}
      data-autofocus
    />
  );
}
