import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/http';
import type { CatalogueSchemas } from '../api/types';
import { suppliesKeys } from '../supplies/api';

export type Category = CatalogueSchemas['CategoryResponseDto'];
export type CategoryInput = CatalogueSchemas['CreateCategoryDto'];
export type ProductSummary = CatalogueSchemas['ProductSummaryResponseDto'];
export type ProductDetail = CatalogueSchemas['ProductDetailResponseDto'];
export type ProductInput = CatalogueSchemas['CreateProductDto'];
export type ProductOption = CatalogueSchemas['ProductOptionResponseDto'];
export type OptionInput = CatalogueSchemas['WriteOptionDto'];
/** Ingrédient d'un plat, avec son stock et son fournisseur. */
export type ProductIngredient =
  CatalogueSchemas['RestaurantIngredientResponseDto'];
export type AllergenCode = NonNullable<ProductInput['allergens']>[number];

const base = (restaurantId: string) =>
  `/catalogue/v1/back-office/restaurants/${restaurantId}`;

export const catalogueKeys = {
  all: (restaurantId: string) => ['catalogue', restaurantId] as const,
  categories: (restaurantId: string) =>
    [...catalogueKeys.all(restaurantId), 'categories'] as const,
  products: (restaurantId: string) =>
    [...catalogueKeys.all(restaurantId), 'products'] as const,
  product: (restaurantId: string, productId: string) =>
    [...catalogueKeys.products(restaurantId), productId] as const,
  productIngredients: (restaurantId: string, productId: string) =>
    [...catalogueKeys.product(restaurantId, productId), 'ingredients'] as const,
};

export function useCategories(restaurantId: string) {
  return useQuery({
    queryKey: catalogueKeys.categories(restaurantId),
    queryFn: ({ signal }) =>
      api.get<Category[]>(
        `${base(restaurantId)}/categories`,
        undefined,
        signal,
      ),
  });
}

export function useProducts(restaurantId: string) {
  return useQuery({
    queryKey: catalogueKeys.products(restaurantId),
    queryFn: ({ signal }) =>
      api.get<ProductSummary[]>(
        `${base(restaurantId)}/products`,
        undefined,
        signal,
      ),
  });
}

export function useProduct(restaurantId: string, productId: string | null) {
  return useQuery({
    queryKey: catalogueKeys.product(restaurantId, productId ?? ''),
    queryFn: ({ signal }) =>
      api.get<ProductDetail>(
        `${base(restaurantId)}/products/${productId}`,
        undefined,
        signal,
      ),
    enabled: Boolean(productId),
  });
}

/** Composition d'un plat : ingrédients choisis chez les fournisseurs du restaurant. */
export function useProductIngredients(
  restaurantId: string,
  productId: string | null,
) {
  return useQuery({
    queryKey: catalogueKeys.productIngredients(restaurantId, productId ?? ''),
    queryFn: ({ signal }) =>
      api.get<ProductIngredient[]>(
        `${base(restaurantId)}/products/${productId}/ingredients`,
        undefined,
        signal,
      ),
    enabled: Boolean(productId),
  });
}

/** Toute écriture rafraîchit la carte du restaurant (catégories, produits, détail). */
function useCatalogueMutation<TVariables, TResult>(
  restaurantId: string,
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: catalogueKeys.all(restaurantId),
      }),
  });
}

export function useSaveCategory(restaurantId: string) {
  return useCatalogueMutation(
    restaurantId,
    ({ id, input }: { id?: string; input: CategoryInput }) =>
      id
        ? api.patch<Category>(`${base(restaurantId)}/categories/${id}`, input)
        : api.post<Category>(`${base(restaurantId)}/categories`, input),
  );
}

export function useDeleteCategory(restaurantId: string) {
  return useCatalogueMutation(restaurantId, (id: string) =>
    api.delete(`${base(restaurantId)}/categories/${id}`),
  );
}

export function useSaveProduct(restaurantId: string) {
  return useCatalogueMutation(
    restaurantId,
    ({ id, input }: { id?: string; input: Partial<ProductInput> }) =>
      id
        ? api.patch<ProductDetail>(
            `${base(restaurantId)}/products/${id}`,
            input,
          )
        : api.post<ProductDetail>(`${base(restaurantId)}/products`, input),
  );
}

export function useDeleteProduct(restaurantId: string) {
  return useCatalogueMutation(restaurantId, (id: string) =>
    api.delete(`${base(restaurantId)}/products/${id}`),
  );
}

export function useSaveOption(restaurantId: string, productId: string) {
  return useCatalogueMutation(
    restaurantId,
    ({ id, input }: { id?: string; input: OptionInput }) =>
      id
        ? api.put<ProductOption>(
            `${base(restaurantId)}/products/${productId}/options/${id}`,
            input,
          )
        : api.post<ProductOption>(
            `${base(restaurantId)}/products/${productId}/options`,
            input,
          ),
  );
}

export function useDeleteOption(restaurantId: string, productId: string) {
  return useCatalogueMutation(restaurantId, (id: string) =>
    api.delete(`${base(restaurantId)}/products/${productId}/options/${id}`),
  );
}

/**
 * Remplace la liste des ingrédients d'un plat. Rafraîchit aussi les fournisseurs, dont la
 * fiche indique les plats qui utilisent leurs ingrédients.
 */
export function useSetProductIngredients(restaurantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      productId,
      ingredientIds,
    }: {
      productId: string;
      ingredientIds: string[];
    }) =>
      api.put<ProductIngredient[]>(
        `${base(restaurantId)}/products/${productId}/ingredients`,
        { ingredientIds },
      ),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: catalogueKeys.all(restaurantId),
        }),
        queryClient.invalidateQueries({
          queryKey: suppliesKeys.all(restaurantId),
        }),
      ]),
  });
}
