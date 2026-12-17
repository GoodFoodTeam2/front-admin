// Généré par npm run api:types depuis http://catalogue:3000/docs-json. Ne pas modifier à la main.

export interface paths {
    "/v1/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * État du service
         * @description 200 si le service et sa base répondent, 503 sinon.
         */
        get: operations["HealthController_check_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/cities": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Villes avec leur pays, triées par nom */
        get: operations["CitiesController_findAll_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/cuisine-types": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Types de cuisine, triés par nom */
        get: operations["CuisineTypesController_findAll_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/restaurants": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Restaurants actifs
         * @description Liste paginée (`page`, `limit`, 20 par page par défaut, 100 au plus), triée par nom. Avec `latitude` et `longitude`, triée par distance croissante et chaque restaurant porte `distanceKm`. Recherche facultative sur le nom du restaurant ou celui de ses produits (ex. « spaghetti »), sans tenir compte des accents ni de la casse, tolérante aux fautes de frappe à partir de 4 caractères.
         */
        get: operations["RestaurantsController_findAll_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/restaurants/{idOrSlug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Fiche d'un restaurant */
        get: operations["RestaurantsController_findOne_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Restaurants gérés par l'utilisateur
         * @description Tous les restaurants pour un administrateur, le sien pour un franchisé. Paginé (`page`, `limit`, 20 par page par défaut, 100 au plus), trié par nom.
         */
        get: operations["BackOfficeRestaurantsController_findManaged_v1"];
        put?: never;
        /**
         * Créer un restaurant
         * @description Réservé aux administrateurs. Sans slug, il est déduit du nom. Les types de cuisine et les horaires hebdomadaires sont facultatifs.
         */
        post: operations["BackOfficeRestaurantsController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Fiche d'un restaurant géré, active ou non
         * @description Fiche publique complétée du propriétaire, du statut et des identifiants (ville, types de cuisine) à renvoyer à la modification.
         */
        get: operations["BackOfficeRestaurantsController_findOne_v1"];
        put?: never;
        post?: never;
        /**
         * Supprimer un restaurant
         * @description Réservé aux administrateurs. Suppression définitive du restaurant et de tout ce qui lui appartient : horaires, carte (catégories, produits, options), fournisseurs et ingrédients. Pour le retirer de l’application sans rien perdre, passer `isActive` à false.
         */
        delete: operations["BackOfficeRestaurantsController_remove_v1"];
        options?: never;
        head?: never;
        /**
         * Modifier un restaurant
         * @description Administrateur, ou franchisé propriétaire du restaurant. Seuls les champs envoyés changent ; null efface un champ facultatif. `cuisineTypeIds` et `openingHours` remplacent la liste complète. Seul un administrateur peut modifier `slug`, `ownerUserId` et `isActive`.
         */
        patch: operations["BackOfficeRestaurantsController_update_v1"];
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Catégories d'un restaurant, actives ou non */
        get: operations["BackOfficeCategoriesController_findAll_v1"];
        put?: never;
        /** Créer une catégorie */
        post: operations["BackOfficeCategoriesController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/categories/{categoryId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Supprimer une catégorie vide */
        delete: operations["BackOfficeCategoriesController_remove_v1"];
        options?: never;
        head?: never;
        /** Modifier, activer ou désactiver une catégorie */
        patch: operations["BackOfficeCategoriesController_update_v1"];
        trace?: never;
    };
    "/v1/restaurants/{idOrSlug}/products": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Produits d'un restaurant
         * @description Liste non triée, chaque produit avec sa catégorie. Recherche facultative sur le nom, sans tenir compte des accents ni de la casse, tolérante aux fautes de frappe à partir de 4 caractères.
         */
        get: operations["ProductsController_findForRestaurant_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/restaurants/{idOrSlug}/products/{productId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Fiche détaillée d'un produit
         * @description Champs de la liste, plus les groupes d’options nécessaires au formulaire de choix.
         */
        get: operations["ProductsController_findOne_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/products": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Produits d'un restaurant, y compris des catégories désactivées */
        get: operations["BackOfficeProductsController_findAll_v1"];
        put?: never;
        /** Créer un produit */
        post: operations["BackOfficeProductsController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/products/{productId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Fiche détaillée d'un produit */
        get: operations["BackOfficeProductsController_findOne_v1"];
        put?: never;
        post?: never;
        /** Supprimer définitivement un produit et ses options */
        delete: operations["BackOfficeProductsController_remove_v1"];
        options?: never;
        head?: never;
        /**
         * Modifier, déplacer ou désactiver un produit
         * @description Désactiver un produit : isAvailable à false (il reste visible, en rupture). La liste allergens remplace la précédente.
         */
        patch: operations["BackOfficeProductsController_update_v1"];
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/products/{productId}/options": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Créer une option avec ses choix */
        post: operations["BackOfficeProductOptionsController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/products/{productId}/options/{optionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Remplacer une option et ses choix
         * @description Choix avec id : mis à jour (id conservé). Choix sans id : créé. Choix existant absent de la liste : supprimé.
         */
        put: operations["BackOfficeProductOptionsController_replace_v1"];
        post?: never;
        /** Supprimer une option et tous ses choix */
        delete: operations["BackOfficeProductOptionsController_remove_v1"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/suppliers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Fournisseurs d'un restaurant, triés par nom */
        get: operations["BackOfficeSuppliersController_findAll_v1"];
        put?: never;
        /** Créer un fournisseur */
        post: operations["BackOfficeSuppliersController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/suppliers/import": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Importer des fournisseurs depuis un fichier CSV
         * @description Création uniquement. Fichier UTF-8, séparateur « ; », en-tête name;contactName;email;phone;notes (seul name est obligatoire). À la moindre erreur, aucun fournisseur n’est créé et la réponse liste les erreurs par numéro de ligne.
         */
        post: operations["BackOfficeSuppliersController_importCsv_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/suppliers/{supplierId}/products": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Plats approvisionnés par un fournisseur, triés par nom
         * @description Plats qui utilisent au moins un ingrédient de ce fournisseur.
         */
        get: operations["BackOfficeSuppliersController_findProducts_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/suppliers/{supplierId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Supprimer un fournisseur sans ingrédient */
        delete: operations["BackOfficeSuppliersController_remove_v1"];
        options?: never;
        head?: never;
        /** Modifier un fournisseur */
        patch: operations["BackOfficeSuppliersController_update_v1"];
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/products/{productId}/suppliers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Fournisseurs d'un plat, triés par nom
         * @description Déduits des ingrédients du plat : pour les changer, modifier ses ingrédients.
         */
        get: operations["BackOfficeProductSuppliersController_findAll_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/suppliers/{supplierId}/ingredients": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Ingrédients d'un fournisseur avec leur stock, triés par nom */
        get: operations["BackOfficeSupplierIngredientsController_findAll_v1"];
        put?: never;
        /**
         * Ajouter un ingrédient et son stock
         * @description Stock en pièces : une pièce permet de faire un plat. En dessous de 5, stockStatus vaut low ; à 0, out_of_stock.
         */
        post: operations["BackOfficeSupplierIngredientsController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/suppliers/{supplierId}/ingredients/{ingredientId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Supprimer un ingrédient utilisé par aucun plat */
        delete: operations["BackOfficeSupplierIngredientsController_remove_v1"];
        options?: never;
        head?: never;
        /** Modifier un ingrédient ou son stock */
        patch: operations["BackOfficeSupplierIngredientsController_update_v1"];
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/ingredients": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Ingrédients du restaurant avec leur stock et leur fournisseur
         * @description Triés par nom. Avec lowStock=true, seuls les ingrédients en stock bas (moins de 5 pièces) ou en rupture, du stock le plus faible au plus élevé : à utiliser pour les alertes de réapprovisionnement.
         */
        get: operations["BackOfficeRestaurantIngredientsController_findAll_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/products/{productId}/ingredients": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Ingrédients d'un plat avec leur stock et leur fournisseur
         * @description Triés par nom. Le stock se modifie depuis le fournisseur.
         */
        get: operations["BackOfficeProductIngredientsController_findAll_v1"];
        /**
         * Remplacer les ingrédients d'un plat
         * @description La liste ingredientIds remplace la précédente ; une liste vide retire tous les ingrédients. Les ingrédients eux-mêmes ne sont pas modifiés.
         */
        put: operations["BackOfficeProductIngredientsController_replace_v1"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        CityCountryResponseDto: {
            isoCode: string;
            name: string;
            currencyCode: string;
        };
        CityResponseDto: {
            id: string;
            name: string;
            timezone: string;
            country: components["schemas"]["CityCountryResponseDto"];
        };
        CuisineTypeListItemResponseDto: {
            id: string;
            slug: string;
            name: string;
        };
        AddressResponseDto: {
            line1: string;
            line2: string | null;
            postalCode: string;
            city: string;
            countryIsoCode: string;
            country: string;
            latitude: number;
            longitude: number;
        };
        CuisineTypeResponseDto: {
            slug: string;
            name: string;
        };
        RestaurantSummaryResponseDto: {
            id: string;
            slug: string;
            name: string;
            description: string | null;
            address: components["schemas"]["AddressResponseDto"];
            logoUrl: string | null;
            coverImageUrl: string | null;
            priceRange: number;
            deliveryFeeCents: number;
            minimumOrderCents: number;
            preparationMinutes: number;
            cuisineTypes: components["schemas"]["CuisineTypeResponseDto"][];
            distanceKm: number | null;
        };
        RestaurantPageResponseDto: {
            items: components["schemas"]["RestaurantSummaryResponseDto"][];
            total: number;
            page: number;
            limit: number;
        };
        OpeningHourResponseDto: {
            dayOfWeek: number;
            opensAt: string;
            closesAt: string;
        };
        RestaurantResponseDto: {
            id: string;
            slug: string;
            name: string;
            description: string | null;
            phone: string | null;
            email: string | null;
            address: components["schemas"]["AddressResponseDto"];
            timezone: string;
            currencyCode: string;
            logoUrl: string | null;
            coverImageUrl: string | null;
            priceRange: number;
            deliveryFeeCents: number;
            minimumOrderCents: number;
            preparationMinutes: number;
            cuisineTypes: components["schemas"]["CuisineTypeResponseDto"][];
            openingHours: components["schemas"]["OpeningHourResponseDto"][];
        };
        ManagedRestaurantResponseDto: {
            id: string;
            slug: string;
            name: string;
            city: string;
            isActive: boolean;
        };
        ManagedRestaurantPageResponseDto: {
            items: components["schemas"]["ManagedRestaurantResponseDto"][];
            total: number;
            page: number;
            limit: number;
        };
        OpeningHourInputDto: {
            dayOfWeek: number;
            opensAt: string;
            closesAt: string;
        };
        CreateRestaurantDto: {
            name: string;
            slug?: string;
            /** Format: uuid */
            cityId: string;
            /** Format: uuid */
            ownerUserId?: string | null;
            description?: string | null;
            phone?: string | null;
            email?: string | null;
            addressLine1: string;
            addressLine2?: string | null;
            postalCode: string;
            latitude: number;
            longitude: number;
            logoUrl?: string | null;
            coverImageUrl?: string | null;
            priceRange: number;
            deliveryFeeCents?: number;
            minimumOrderCents?: number;
            preparationMinutes?: number;
            isActive?: boolean;
            cuisineTypeIds?: string[];
            openingHours?: components["schemas"]["OpeningHourInputDto"][];
        };
        ManagedRestaurantDetailResponseDto: {
            id: string;
            slug: string;
            name: string;
            description: string | null;
            phone: string | null;
            email: string | null;
            address: components["schemas"]["AddressResponseDto"];
            timezone: string;
            currencyCode: string;
            logoUrl: string | null;
            coverImageUrl: string | null;
            priceRange: number;
            deliveryFeeCents: number;
            minimumOrderCents: number;
            preparationMinutes: number;
            cuisineTypes: components["schemas"]["CuisineTypeResponseDto"][];
            openingHours: components["schemas"]["OpeningHourResponseDto"][];
            cityId: string;
            ownerUserId: string | null;
            isActive: boolean;
            cuisineTypeIds: string[];
        };
        UpdateRestaurantDto: {
            name?: string;
            slug?: string;
            /** Format: uuid */
            cityId?: string;
            /** Format: uuid */
            ownerUserId?: string | null;
            description?: string | null;
            phone?: string | null;
            email?: string | null;
            addressLine1?: string;
            addressLine2?: string | null;
            postalCode?: string;
            latitude?: number;
            longitude?: number;
            logoUrl?: string | null;
            coverImageUrl?: string | null;
            priceRange?: number;
            deliveryFeeCents?: number;
            minimumOrderCents?: number;
            preparationMinutes?: number;
            isActive?: boolean;
            cuisineTypeIds?: string[];
            openingHours?: components["schemas"]["OpeningHourInputDto"][];
        };
        CategoryResponseDto: {
            id: string;
            name: string;
            description: string | null;
            isActive: boolean;
        };
        CreateCategoryDto: {
            name: string;
            description?: string | null;
            isActive?: boolean;
        };
        UpdateCategoryDto: {
            name?: string;
            description?: string | null;
            isActive?: boolean;
        };
        ProductCategoryResponseDto: {
            id: string;
            name: string;
        };
        AllergenResponseDto: {
            code: string;
            name: string;
        };
        ProductSummaryResponseDto: {
            id: string;
            name: string;
            description: string | null;
            priceCents: number;
            imageUrl: string | null;
            isVegetarian: boolean;
            isAvailable: boolean;
            category: components["schemas"]["ProductCategoryResponseDto"];
            allergens: components["schemas"]["AllergenResponseDto"][];
            hasOptions: boolean;
        };
        OptionChoiceResponseDto: {
            id: string;
            label: string;
            priceDeltaCents: number;
            isAvailable: boolean;
        };
        ProductOptionResponseDto: {
            id: string;
            label: string;
            description: string | null;
            minSelections: number;
            maxSelections: number;
            choices: components["schemas"]["OptionChoiceResponseDto"][];
        };
        ProductDetailResponseDto: {
            id: string;
            name: string;
            description: string | null;
            priceCents: number;
            imageUrl: string | null;
            isVegetarian: boolean;
            isAvailable: boolean;
            category: components["schemas"]["ProductCategoryResponseDto"];
            allergens: components["schemas"]["AllergenResponseDto"][];
            hasOptions: boolean;
            options: components["schemas"]["ProductOptionResponseDto"][];
        };
        CreateProductDto: {
            /** Format: uuid */
            categoryId: string;
            name: string;
            description?: string | null;
            priceCents: number;
            /** Format: uri */
            imageUrl?: string | null;
            isVegetarian?: boolean;
            isAvailable?: boolean;
            allergens?: ("gluten" | "crustaceans" | "eggs" | "fish" | "peanuts" | "soybeans" | "milk" | "nuts" | "celery" | "mustard" | "sesame" | "sulphites" | "lupin" | "molluscs")[];
        };
        UpdateProductDto: {
            /** Format: uuid */
            categoryId?: string;
            name?: string;
            description?: string | null;
            priceCents?: number;
            /** Format: uri */
            imageUrl?: string | null;
            isVegetarian?: boolean;
            isAvailable?: boolean;
            allergens?: ("gluten" | "crustaceans" | "eggs" | "fish" | "peanuts" | "soybeans" | "milk" | "nuts" | "celery" | "mustard" | "sesame" | "sulphites" | "lupin" | "molluscs")[];
        };
        WriteOptionChoiceDto: {
            /** Format: uuid */
            id?: string;
            label: string;
            priceDeltaCents?: number;
            isAvailable?: boolean;
        };
        WriteOptionDto: {
            label: string;
            description?: string | null;
            minSelections: number;
            maxSelections: number;
            choices: components["schemas"]["WriteOptionChoiceDto"][];
        };
        SupplierResponseDto: {
            id: string;
            name: string;
            contactName: string | null;
            email: string | null;
            phone: string | null;
            notes: string | null;
        };
        CreateSupplierDto: {
            name: string;
            contactName?: string | null;
            /** Format: email */
            email?: string | null;
            phone?: string | null;
            notes?: string | null;
        };
        ImportSuppliersResponseDto: {
            created: number;
        };
        SupplierProductResponseDto: {
            id: string;
            name: string;
            isAvailable: boolean;
            category: components["schemas"]["ProductCategoryResponseDto"];
        };
        UpdateSupplierDto: {
            name?: string;
            contactName?: string | null;
            /** Format: email */
            email?: string | null;
            phone?: string | null;
            notes?: string | null;
        };
        IngredientResponseDto: {
            id: string;
            name: string;
            stockQuantity: number;
            /** @enum {string} */
            stockStatus: "ok" | "low" | "out_of_stock";
        };
        CreateIngredientDto: {
            name: string;
            stockQuantity: number;
        };
        UpdateIngredientDto: {
            name?: string;
            stockQuantity?: number;
        };
        IngredientSupplierResponseDto: {
            id: string;
            name: string;
        };
        RestaurantIngredientResponseDto: {
            id: string;
            name: string;
            stockQuantity: number;
            /** @enum {string} */
            stockStatus: "ok" | "low" | "out_of_stock";
            supplier: components["schemas"]["IngredientSupplierResponseDto"];
        };
        SetProductIngredientsDto: {
            ingredientIds: string[];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    HealthController_check_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description `{"status":"up","database":"up"}` */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Base de données injoignable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    CitiesController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CityResponseDto"][];
                };
            };
        };
    };
    CuisineTypesController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CuisineTypeListItemResponseDto"][];
                };
            };
        };
    };
    RestaurantsController_findAll_v1: {
        parameters: {
            query?: {
                search?: string;
                latitude?: number;
                longitude?: number;
                page?: number;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RestaurantPageResponseDto"];
                };
            };
            /** @description Paramètre invalide ou inconnu */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    RestaurantsController_findOne_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant (UUID) ou slug du restaurant */
                idOrSlug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RestaurantResponseDto"];
                };
            };
            /** @description Restaurant inconnu ou inactif */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeRestaurantsController_findManaged_v1: {
        parameters: {
            query?: {
                page?: number;
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManagedRestaurantPageResponseDto"];
                };
            };
            /** @description Paramètre invalide ou inconnu */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeRestaurantsController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateRestaurantDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManagedRestaurantDetailResponseDto"];
                };
            };
            /** @description Données invalides, ville ou type de cuisine inconnu */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Slug déjà utilisé */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeRestaurantsController_findOne_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManagedRestaurantDetailResponseDto"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Restaurant inconnu */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeRestaurantsController_remove_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Restaurant inconnu */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeRestaurantsController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateRestaurantDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManagedRestaurantDetailResponseDto"];
                };
            };
            /** @description Données invalides, ville ou type de cuisine inconnu */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Restaurant d'un autre franchisé, ou champ réservé aux administrateurs */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Restaurant inconnu */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Slug déjà utilisé */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeCategoriesController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CategoryResponseDto"][];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeCategoriesController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateCategoryDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CategoryResponseDto"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Nom déjà utilisé dans ce restaurant */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeCategoriesController_remove_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                categoryId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Catégorie absente de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description La catégorie contient encore des produits */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeCategoriesController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                categoryId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateCategoryDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CategoryResponseDto"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Catégorie absente de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Nom déjà utilisé dans ce restaurant */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    ProductsController_findForRestaurant_v1: {
        parameters: {
            query?: {
                search?: string;
            };
            header?: never;
            path: {
                /** @description Identifiant (UUID) ou slug du restaurant */
                idOrSlug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductSummaryResponseDto"][];
                };
            };
            /** @description Paramètre invalide ou inconnu */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Restaurant inconnu ou inactif */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    ProductsController_findOne_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant (UUID) ou slug du restaurant */
                idOrSlug: string;
                productId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductDetailResponseDto"];
                };
            };
            /** @description Identifiant de produit qui n'est pas un UUID */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Restaurant inconnu ou inactif, produit inexistant, d’un autre restaurant ou dans une catégorie désactivée */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductsController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductSummaryResponseDto"][];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductsController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateProductDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductDetailResponseDto"];
                };
            };
            /** @description Corps invalide ou catégorie inconnue pour ce restaurant */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Nom déjà utilisé dans la catégorie */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductsController_findOne_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductDetailResponseDto"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Produit absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductsController_remove_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Produit absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductsController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateProductDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductDetailResponseDto"];
                };
            };
            /** @description Corps invalide ou catégorie inconnue pour ce restaurant */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Produit absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Nom déjà utilisé dans la catégorie */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductOptionsController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WriteOptionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductOptionResponseDto"];
                };
            };
            /** @description Corps invalide : aucun choix, minSelections > maxSelections ou > nombre de choix */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Produit absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductOptionsController_replace_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
                optionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WriteOptionDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProductOptionResponseDto"];
                };
            };
            /** @description Corps invalide, règles de sélection non respectées ou id de choix inconnu */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Option absente de ce produit */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductOptionsController_remove_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
                optionId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Option absente de ce produit */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSuppliersController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupplierResponseDto"][];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSuppliersController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateSupplierDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupplierResponseDto"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Nom déjà utilisé dans ce restaurant */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSuppliersController_importCsv_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                };
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ImportSuppliersResponseDto"];
                };
            };
            /** @description Fichier absent, illisible, ou lignes invalides (nom déjà existant ou en double, format incorrect) */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Fichier de plus de 1 Mo */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSuppliersController_findProducts_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                supplierId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupplierProductResponseDto"][];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Fournisseur absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSuppliersController_remove_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                supplierId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Fournisseur absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Le fournisseur a encore des ingrédients */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSuppliersController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                supplierId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateSupplierDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupplierResponseDto"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Fournisseur absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Nom déjà utilisé dans ce restaurant */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductSuppliersController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupplierResponseDto"][];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Produit absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSupplierIngredientsController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                supplierId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IngredientResponseDto"][];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Fournisseur absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSupplierIngredientsController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                supplierId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateIngredientDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IngredientResponseDto"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Fournisseur absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Nom déjà utilisé chez ce fournisseur */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSupplierIngredientsController_remove_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                supplierId: string;
                ingredientId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Fournisseur absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description L'ingrédient est encore utilisé par des plats */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeSupplierIngredientsController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                supplierId: string;
                ingredientId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateIngredientDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IngredientResponseDto"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Fournisseur absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Nom déjà utilisé chez ce fournisseur */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeRestaurantIngredientsController_findAll_v1: {
        parameters: {
            query?: {
                lowStock?: boolean;
            };
            header?: never;
            path: {
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RestaurantIngredientResponseDto"][];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductIngredientsController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RestaurantIngredientResponseDto"][];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Produit absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeProductIngredientsController_replace_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                productId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SetProductIngredientsDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RestaurantIngredientResponseDto"][];
                };
            };
            /** @description Corps invalide ou ingrédient inconnu pour ce restaurant */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle non autorisé ou restaurant d'un autre franchisé */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Produit absent de ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
}
