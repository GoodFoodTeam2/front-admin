import {
  Alert,
  Button,
  Code,
  FileInput,
  Group,
  List,
  Modal,
  ScrollArea,
  Stack,
  Text,
} from '@mantine/core';
import { IconAlertTriangle, IconFileTypeCsv } from '@tabler/icons-react';
import { useState } from 'react';
import { errorMessage } from '../api/errors';
import { notifySuccess } from '../lib/notify';
import { useImportSuppliers } from './api';
import { importLineErrors } from './stock';

const TEMPLATE = 'name;contactName;email;phone;notes';
const MAX_BYTES = 1024 * 1024;

type ImportSuppliersModalProps = {
  restaurantId: string;
  opened: boolean;
  onClose: () => void;
};

/** Import CSV : tout ou rien, les erreurs du service sont listées par ligne. */
export function ImportSuppliersModal({
  restaurantId,
  opened,
  onClose,
}: ImportSuppliersModalProps) {
  const importCsv = useImportSuppliers(restaurantId);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const close = () => {
    setFile(null);
    setFileError(null);
    importCsv.reset();
    onClose();
  };

  const choose = (value: File | null) => {
    importCsv.reset();
    setFile(value);
    setFileError(
      value && value.size > MAX_BYTES ? 'Fichier de plus de 1 Mo' : null,
    );
  };

  const submit = () => {
    if (!file) {
      setFileError('Choisissez un fichier CSV');
      return;
    }
    importCsv.mutate(file, {
      onSuccess: ({ created }) => {
        notifySuccess(
          `${created} fournisseur${created > 1 ? 's' : ''} importé${created > 1 ? 's' : ''}.`,
        );
        close();
      },
    });
  };

  const lineErrors = importLineErrors(importCsv.error);

  return (
    <Modal
      opened={opened}
      onClose={close}
      title="Importer des fournisseurs"
      size="lg"
      centered
    >
      <Stack>
        <Text size="sm">
          Fichier CSV en UTF-8, séparateur « ; », avec la ligne d’en-tête :
        </Text>
        <Code block>{TEMPLATE}</Code>
        <Text size="sm" c="dimmed">
          Seul le nom est obligatoire. À la moindre erreur, aucun fournisseur
          n’est créé.
        </Text>
        <FileInput
          label="Fichier"
          placeholder="fournisseurs.csv"
          accept=".csv,text/csv"
          clearable
          leftSection={<IconFileTypeCsv size={18} />}
          value={file}
          onChange={choose}
          error={fileError}
        />
        {importCsv.error && (
          <Alert
            color="red"
            icon={<IconAlertTriangle size={18} />}
            title={errorMessage(importCsv.error)}
          >
            {lineErrors.length > 0 && (
              <ScrollArea.Autosize mah={180}>
                <List size="sm" spacing={2}>
                  {lineErrors.map(({ line, errors }) => (
                    <List.Item key={line}>
                      Ligne {line} : {errors.join(', ')}
                    </List.Item>
                  ))}
                </List>
              </ScrollArea.Autosize>
            )}
          </Alert>
        )}
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={close}>
            Annuler
          </Button>
          <Button
            onClick={submit}
            loading={importCsv.isPending}
            disabled={Boolean(fileError) && file !== null}
          >
            Importer
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
