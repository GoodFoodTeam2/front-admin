import { zodResolver } from '@hookform/resolvers/zod';
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Divider,
  Drawer,
  Group,
  NumberInput,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from '@mantine/core';
import { modals } from '@mantine/modals';
import { IconEdit, IconPlus, IconTrash } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { QueryState } from '../components/QueryState';
import { formatCents } from '../lib/format';
import { notifyError, notifySuccess } from '../lib/notify';
import {
  useDeleteOption,
  useProduct,
  useSaveOption,
  type ProductOption,
  type ProductSummary,
} from './api';
import {
  describeSelection,
  numberInputValue,
  optionFormValues,
  optionSchema,
  toOptionInput,
  type OptionForm,
} from './forms';

type OptionEditorProps = {
  restaurantId: string;
  productId: string;
  option?: ProductOption;
  onDone: () => void;
};

function OptionEditor({
  restaurantId,
  productId,
  option,
  onDone,
}: OptionEditorProps) {
  const save = useSaveOption(restaurantId, productId);
  const form = useForm<
    OptionForm,
    unknown,
    ReturnType<typeof optionSchema.parse>
  >({
    resolver: zodResolver(optionSchema),
    defaultValues: optionFormValues(option),
  });
  const choices = useFieldArray({ control: form.control, name: 'choices' });
  const errors = form.formState.errors;

  useEffect(() => form.reset(optionFormValues(option)), [option, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: option?.id, input: toOptionInput(values) });
      notifySuccess(option ? 'Option modifiée.' : 'Option ajoutée.');
      onDone();
    } catch (error) {
      notifyError(error);
    }
  });

  const numberField = (
    name: 'minSelections' | 'maxSelections',
    label: string,
  ) => (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <NumberInput
          label={label}
          min={0}
          allowDecimal={false}
          value={field.value}
          onChange={(value) => field.onChange(numberInputValue(value))}
          error={errors[name]?.message}
        />
      )}
    />
  );

  return (
    <Card withBorder shadow="none" radius="md">
      <form onSubmit={onSubmit} noValidate>
        <Stack gap="sm">
          <Text fw={700}>
            {option ? `Modifier « ${option.label} »` : 'Nouvelle option'}
          </Text>
          <TextInput
            label="Libellé"
            placeholder="Cuisson, Taille, Accompagnement..."
            withAsterisk
            error={errors.label?.message}
            {...form.register('label')}
          />
          <Textarea
            label="Description"
            autosize
            {...form.register('description')}
          />
          <Group grow>
            {numberField('minSelections', 'Choix minimum')}
            {numberField('maxSelections', 'Choix maximum')}
          </Group>
          <Divider label="Choix" labelPosition="left" />
          {choices.fields.map((choice, index) => (
            <Group key={choice.id} align="flex-start" wrap="nowrap" gap="xs">
              <TextInput
                aria-label={`Choix ${index + 1}`}
                placeholder="Libellé"
                style={{ flex: 1 }}
                error={errors.choices?.[index]?.label?.message}
                {...form.register(`choices.${index}.label`)}
              />
              <Controller
                control={form.control}
                name={`choices.${index}.priceDelta`}
                render={({ field }) => (
                  <NumberInput
                    aria-label={`Supplément du choix ${index + 1}`}
                    w={120}
                    prefix="+ "
                    suffix=" €"
                    decimalScale={2}
                    decimalSeparator=","
                    min={0}
                    value={field.value}
                    onChange={(value) =>
                      field.onChange(numberInputValue(value))
                    }
                    error={errors.choices?.[index]?.priceDelta?.message}
                  />
                )}
              />
              <Tooltip label="Disponible">
                <Switch
                  mt={8}
                  aria-label={`Choix ${index + 1} disponible`}
                  {...form.register(`choices.${index}.isAvailable`)}
                />
              </Tooltip>
              <ActionIcon
                mt={4}
                variant="subtle"
                color="red"
                aria-label={`Retirer le choix ${index + 1}`}
                disabled={choices.fields.length === 1}
                onClick={() => choices.remove(index)}
              >
                <IconTrash size={18} />
              </ActionIcon>
            </Group>
          ))}
          {errors.choices?.root?.message && (
            <Text c="red" size="sm">
              {errors.choices.root.message}
            </Text>
          )}
          <Group justify="space-between">
            <Button
              variant="subtle"
              leftSection={<IconPlus size={16} />}
              onClick={() =>
                choices.append({ label: '', priceDelta: 0, isAvailable: true })
              }
            >
              Ajouter un choix
            </Button>
            <Group gap="xs">
              <Button variant="default" onClick={onDone}>
                Annuler
              </Button>
              <Button type="submit" loading={form.formState.isSubmitting}>
                Enregistrer l’option
              </Button>
            </Group>
          </Group>
        </Stack>
      </form>
    </Card>
  );
}

type ProductOptionsDrawerProps = {
  restaurantId: string;
  product: ProductSummary | null;
  onClose: () => void;
};

/** Options d'un produit (cuisson, taille...) et leurs choix avec supplément. */
export function ProductOptionsDrawer({
  restaurantId,
  product,
  onClose,
}: ProductOptionsDrawerProps) {
  const detail = useProduct(restaurantId, product?.id ?? null);
  const remove = useDeleteOption(restaurantId, product?.id ?? '');
  const [editing, setEditing] = useState<ProductOption | 'new' | null>(null);

  useEffect(() => setEditing(null), [product]);

  const confirmDelete = (option: ProductOption) =>
    modals.openConfirmModal({
      title: 'Supprimer l’option',
      children: (
        <Text size="sm">
          Supprimer « {option.label} » et ses {option.choices.length} choix ?
        </Text>
      ),
      labels: { confirm: 'Supprimer', cancel: 'Annuler' },
      confirmProps: { color: 'red' },
      onConfirm: () =>
        remove.mutate(option.id, {
          onSuccess: () => notifySuccess('Option supprimée.'),
          onError: (error) => notifyError(error),
        }),
    });

  const options = detail.data?.options ?? [];

  return (
    <Drawer
      opened={product !== null}
      onClose={onClose}
      position="right"
      size="lg"
      title={product ? `Options de « ${product.name} »` : ''}
    >
      <QueryState
        isLoading={detail.isLoading}
        error={detail.error}
        onRetry={() => void detail.refetch()}
      >
        <Stack>
          {options.length === 0 && editing === null && (
            <Text c="dimmed">
              Aucune option : le produit se commande tel quel.
            </Text>
          )}
          {options.map((option) =>
            editing !== 'new' && editing?.id === option.id ? (
              <OptionEditor
                key={option.id}
                restaurantId={restaurantId}
                productId={product!.id}
                option={option}
                onDone={() => setEditing(null)}
              />
            ) : (
              <Card key={option.id} withBorder shadow="none" radius="md">
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <Stack gap={4}>
                    <Group gap="xs">
                      <Text fw={700}>{option.label}</Text>
                      <Badge
                        color={option.minSelections > 0 ? 'goodfood' : 'gray'}
                      >
                        {describeSelection(option)}
                      </Badge>
                    </Group>
                    <Group gap={6}>
                      {option.choices.map((choice) => (
                        <Badge
                          key={choice.id}
                          variant="outline"
                          color={choice.isAvailable ? 'night' : 'gray'}
                          style={{
                            textDecoration: choice.isAvailable
                              ? undefined
                              : 'line-through',
                          }}
                        >
                          {choice.label}
                          {choice.priceDeltaCents > 0 &&
                            ` +${formatCents(choice.priceDeltaCents)}`}
                        </Badge>
                      ))}
                    </Group>
                  </Stack>
                  <Group gap={4} wrap="nowrap">
                    <ActionIcon
                      variant="subtle"
                      aria-label={`Modifier l’option ${option.label}`}
                      onClick={() => setEditing(option)}
                    >
                      <IconEdit size={18} />
                    </ActionIcon>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      aria-label={`Supprimer l’option ${option.label}`}
                      onClick={() => confirmDelete(option)}
                    >
                      <IconTrash size={18} />
                    </ActionIcon>
                  </Group>
                </Group>
              </Card>
            ),
          )}
          {editing === 'new' && product ? (
            <OptionEditor
              restaurantId={restaurantId}
              productId={product.id}
              onDone={() => setEditing(null)}
            />
          ) : (
            <Button
              variant="light"
              leftSection={<IconPlus size={16} />}
              onClick={() => setEditing('new')}
            >
              Ajouter une option
            </Button>
          )}
        </Stack>
      </QueryState>
    </Drawer>
  );
}
