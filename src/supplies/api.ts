import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/http';
import type { CatalogueSchemas } from '../api/types';

export type Supplier = CatalogueSchemas['SupplierResponseDto'];
export type SupplierInput = CatalogueSchemas['CreateSupplierDto'];
export type SupplierProduct = CatalogueSchemas['SupplierProductResponseDto'];
export type Ingredient = CatalogueSchemas['IngredientResponseDto'];
export type IngredientInput = CatalogueSchemas['CreateIngredientDto'];
export type RestaurantIngredient =
  CatalogueSchemas['RestaurantIngredientResponseDto'];
export type StockStatus = Ingredient['stockStatus'];
export type ImportResult = CatalogueSchemas['ImportSuppliersResponseDto'];

const base = (restaurantId: string) =>
  `/catalogue/v1/back-office/restaurants/${restaurantId}`;

export const suppliesKeys = {
  all: (restaurantId: string) => ['supplies', restaurantId] as const,
  suppliers: (restaurantId: string) =>
    [...suppliesKeys.all(restaurantId), 'suppliers'] as const,
  supplierIngredients: (restaurantId: string, supplierId: string) =>
    [
      ...suppliesKeys.suppliers(restaurantId),
      supplierId,
      'ingredients',
    ] as const,
  supplierProducts: (restaurantId: string, supplierId: string) =>
    [...suppliesKeys.suppliers(restaurantId), supplierId, 'products'] as const,
  ingredients: (restaurantId: string) =>
    [...suppliesKeys.all(restaurantId), 'ingredients'] as const,
};

/** Un stock se surveille : les listes se rafraîchissent toutes les minutes. */
const LIVE = { staleTime: 30_000, refetchInterval: 60_000 } as const;

export function useSuppliers(restaurantId: string) {
  return useQuery({
    queryKey: suppliesKeys.suppliers(restaurantId),
    queryFn: ({ signal }) =>
      api.get<Supplier[]>(`${base(restaurantId)}/suppliers`, undefined, signal),
  });
}

/** Ingrédients de tout le restaurant, avec leur fournisseur et leur état de stock. */
export function useRestaurantIngredients(restaurantId: string) {
  return useQuery({
    queryKey: suppliesKeys.ingredients(restaurantId),
    queryFn: ({ signal }) =>
      api.get<RestaurantIngredient[]>(
        `${base(restaurantId)}/ingredients`,
        undefined,
        signal,
      ),
    ...LIVE,
  });
}

export function useSupplierIngredients(
  restaurantId: string,
  supplierId: string | null,
) {
  return useQuery({
    queryKey: suppliesKeys.supplierIngredients(restaurantId, supplierId ?? ''),
    queryFn: ({ signal }) =>
      api.get<Ingredient[]>(
        `${base(restaurantId)}/suppliers/${supplierId}/ingredients`,
        undefined,
        signal,
      ),
    enabled: Boolean(supplierId),
    ...LIVE,
  });
}

export function useSupplierProducts(
  restaurantId: string,
  supplierId: string | null,
) {
  return useQuery({
    queryKey: suppliesKeys.supplierProducts(restaurantId, supplierId ?? ''),
    queryFn: ({ signal }) =>
      api.get<SupplierProduct[]>(
        `${base(restaurantId)}/suppliers/${supplierId}/products`,
        undefined,
        signal,
      ),
    enabled: Boolean(supplierId),
  });
}

/** Toute écriture rafraîchit fournisseurs et stocks du restaurant. */
function useSuppliesMutation<TVariables, TResult>(
  restaurantId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: suppliesKeys.all(restaurantId),
      }),
  });
}

export function useSaveSupplier(restaurantId: string) {
  return useSuppliesMutation(
    restaurantId,
    ({ id, input }: { id?: string; input: SupplierInput }) =>
      id
        ? api.patch<Supplier>(`${base(restaurantId)}/suppliers/${id}`, input)
        : api.post<Supplier>(`${base(restaurantId)}/suppliers`, input),
  );
}

export function useDeleteSupplier(restaurantId: string) {
  return useSuppliesMutation(restaurantId, (id: string) =>
    api.delete(`${base(restaurantId)}/suppliers/${id}`),
  );
}

export function useImportSuppliers(restaurantId: string) {
  return useSuppliesMutation(restaurantId, (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<ImportResult>(
      `${base(restaurantId)}/suppliers/import`,
      form,
    );
  });
}

export function useSaveIngredient(restaurantId: string) {
  return useSuppliesMutation(
    restaurantId,
    ({
      supplierId,
      id,
      input,
    }: {
      supplierId: string;
      id?: string;
      input: Partial<IngredientInput>;
    }) =>
      id
        ? api.patch<Ingredient>(
            `${base(restaurantId)}/suppliers/${supplierId}/ingredients/${id}`,
            input,
          )
        : api.post<Ingredient>(
            `${base(restaurantId)}/suppliers/${supplierId}/ingredients`,
            input,
          ),
  );
}

export function useDeleteIngredient(restaurantId: string) {
  return useSuppliesMutation(
    restaurantId,
    ({ supplierId, id }: { supplierId: string; id: string }) =>
      api.delete(
        `${base(restaurantId)}/suppliers/${supplierId}/ingredients/${id}`,
      ),
  );
}
