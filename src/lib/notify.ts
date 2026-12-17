import { notifications } from '@mantine/notifications';
import { errorMessage } from '../api/errors';

export function notifySuccess(message: string) {
  notifications.show({ color: 'teal', title: 'Enregistré', message });
}

export function notifyError(error: unknown, title = 'Action impossible') {
  notifications.show({
    color: 'red',
    title,
    message: errorMessage(error),
    autoClose: 8000,
  });
}
