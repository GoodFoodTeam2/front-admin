// Généré par npm run api:types depuis http://order:3000/docs-json. Ne pas modifier à la main.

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
    "/v1/cart": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Panier du client connecté
         * @description Le panier est conservé entre deux connexions. Panier vide si le client n’a jamais rien ajouté.
         */
        get: operations["CartsController_getCart_v1"];
        put?: never;
        post?: never;
        /** Vider le panier */
        delete: operations["CartsController_clear_v1"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/cart/items": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Ajouter un article
         * @description Prix et disponibilité sont lus dans le Catalogue. Un même produit avec les mêmes choix est cumulé sur une seule ligne.
         */
        post: operations["CartsController_addItem_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/cart/items/{itemId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Supprimer un article */
        delete: operations["CartsController_removeItem_v1"];
        options?: never;
        head?: never;
        /** Modifier la quantité d’un article */
        patch: operations["CartsController_updateItem_v1"];
        trace?: never;
    };
    "/v1/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Historique des commandes du client
         * @description Commandes du client connecté uniquement, des plus récentes aux plus anciennes, paginées (`page`, `limit`) et filtrables par statut.
         */
        get: operations["OrdersController_list_v1"];
        put?: never;
        /**
         * Valider le panier et créer la commande
         * @description Prix et disponibilité revérifiés dans le Catalogue, promotions appliquées, total calculé côté serveur. La commande est créée au statut `created` (en attente de paiement), le panier est vidé et `order.created` est publié sur l’Event Bus.
         */
        post: operations["OrdersController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/orders/{orderId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Détail d’une commande du client */
        get: operations["OrdersController_findOne_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/orders/{orderId}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Annuler sa commande
         * @description Possible uniquement tant que la commande n’est pas payée.
         */
        post: operations["OrdersController_cancel_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/orders/{orderId}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Changer le statut d’une commande
         * @description Statuts possibles : `preparing`, `completed`, `cancelled`, selon le cycle de vie (created → paid → preparing → completed ; annulation avant la fin). `paid` est réservé au paiement ; une commande payée s’annule par le remboursement.
         */
        patch: operations["BackOfficeOrdersController_updateStatus_v1"];
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/orders": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Commandes du restaurant
         * @description Des plus récentes aux plus anciennes, paginées et filtrables par statut : `?status=paid&status=preparing` donne les commandes à préparer et en cours.
         */
        get: operations["RestaurantOrdersController_list_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/orders/{orderId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Détail d’une commande du restaurant */
        get: operations["RestaurantOrdersController_findOne_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/orders/{orderId}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Faire avancer la préparation
         * @description `preparing` : prise en charge d’une commande payée ; `completed` : préparation terminée. Chaque changement est daté, publié (`order.status_changed`) et audité.
         */
        patch: operations["RestaurantOrdersController_updateStatus_v1"];
        trace?: never;
    };
    "/v1/orders/{orderId}/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Suivi des paiements de la commande
         * @description Statuts : `pending` (en attente), `accepted` (accepté), `refused` (refusé), `refunded` (remboursé).
         */
        get: operations["PaymentsController_list_v1"];
        put?: never;
        /**
         * Payer la commande en ligne
         * @description Crée (ou reprend) le paiement chez le prestataire et renvoie un `clientSecret` pour le SDK du prestataire côté front (Stripe Elements / PaymentSheet). La carte est saisie chez le prestataire : aucune donnée de carte ne transite par Good Food. Le résultat arrive par webhook ; la commande passe à `paid` uniquement une fois le paiement accepté.
         */
        post: operations["PaymentsController_start_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/payments/webhook": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Webhook du prestataire de paiement
         * @description Appelé par le prestataire (Stripe : en-tête `Stripe-Signature`). Ne pas appeler depuis le front.
         */
        post: operations["PaymentWebhooksController_handle_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/orders/{orderId}/refund": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Rembourser une commande payée
         * @description Rembourse intégralement le paiement accepté chez le prestataire et annule la commande si elle n’est pas terminée. Le paiement passe à `refunded` dès la confirmation du prestataire.
         */
        post: operations["BackOfficePaymentsController_refund_v1"];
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
        CartRestaurantResponseDto: {
            id: string;
            name: string;
            currencyCode: string;
        };
        CartItemChoiceResponseDto: {
            optionId: string;
            optionLabel: string;
            choiceId: string;
            label: string;
            priceDeltaCents: number;
        };
        CartItemResponseDto: {
            id: string;
            productId: string;
            name: string;
            basePriceCents: number;
            choices: components["schemas"]["CartItemChoiceResponseDto"][];
            unitPriceCents: number;
            quantity: number;
            lineTotalCents: number;
        };
        CartResponseDto: {
            id: string | null;
            restaurant: components["schemas"]["CartRestaurantResponseDto"] | null;
            items: components["schemas"]["CartItemResponseDto"][];
            itemsCount: number;
            itemsTotalCents: number;
            /** Format: date-time */
            updatedAt: string | null;
        };
        AddCartItemDto: {
            /** Format: uuid */
            restaurantId: string;
            /** Format: uuid */
            productId: string;
            quantity?: number;
            choiceIds?: string[];
        };
        UpdateCartItemDto: {
            quantity: number;
        };
        CustomerContactDto: {
            firstName: string;
            lastName: string;
            /** Format: email */
            email: string;
            phone: string;
        };
        AddressDto: {
            line1: string;
            line2?: string;
            postalCode: string;
            city: string;
            countryIsoCode: string;
            instructions?: string;
        };
        CreateOrderDto: {
            customer: components["schemas"]["CustomerContactDto"];
            shippingAddress: components["schemas"]["AddressDto"];
            billingAddress?: components["schemas"]["AddressDto"];
            promotionCode?: string;
            requestedDeliveryAt?: string;
            note?: string;
        };
        CustomerSnapshotResponseDto: {
            id: string;
            firstName: string;
            lastName: string;
            email: string;
            phone: string;
        };
        AddressResponseDto: {
            line1: string;
            line2: string | null;
            postalCode: string;
            city: string;
            countryIsoCode: string;
            instructions: string | null;
        };
        OrderItemChoiceResponseDto: {
            optionId: string;
            optionLabel: string;
            choiceId: string;
            label: string;
            priceDeltaCents: number;
        };
        OrderItemResponseDto: {
            productId: string;
            name: string;
            basePriceCents: number;
            choices: components["schemas"]["OrderItemChoiceResponseDto"][];
            unitPriceCents: number;
            quantity: number;
            lineTotalCents: number;
        };
        OrderPromotionResponseDto: {
            promotionId: string;
            code: string | null;
            label: string;
            /** @enum {string} */
            type: "percentage" | "fixed_amount" | "free_delivery";
            discountCents: number;
        };
        OrderResponseDto: {
            id: string;
            orderNumber: string;
            /** @enum {string} */
            status: "created" | "paid" | "preparing" | "completed" | "delivered" | "cancelled";
            restaurantId: string;
            restaurantName: string;
            customer: components["schemas"]["CustomerSnapshotResponseDto"];
            shippingAddress: components["schemas"]["AddressResponseDto"];
            billingAddress: components["schemas"]["AddressResponseDto"];
            items: components["schemas"]["OrderItemResponseDto"][];
            promotions: components["schemas"]["OrderPromotionResponseDto"][];
            notes: string[];
            currency: string;
            itemsTotalCents: number;
            shippingTotalCents: number;
            discountTotalCents: number;
            taxTotalCents: number;
            grandTotalCents: number;
            /** Format: date-time */
            submittedAt: string;
            /** Format: date-time */
            requestedDeliveryAt: string | null;
            /** Format: date-time */
            paidAt: string | null;
            /** Format: date-time */
            preparingAt: string | null;
            /** Format: date-time */
            completedAt: string | null;
            deliveredAt: string | null;
            /** Format: date-time */
            cancelledAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        OrderPageResponseDto: {
            items: components["schemas"]["OrderResponseDto"][];
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
        UpdateOrderStatusDto: {
            /** @enum {string} */
            status: "preparing" | "completed" | "cancelled";
        };
        UpdatePreparationStatusDto: {
            /** @enum {string} */
            status: "preparing" | "completed";
        };
        PaymentSessionResponseDto: {
            clientSecret: string | null;
            id: string;
            orderId: string;
            provider: string;
            /** @enum {string} */
            status: "pending" | "accepted" | "refused" | "refunded";
            amountCents: number;
            currency: string;
            failureReason: string | null;
            /** Format: date-time */
            acceptedAt: string | null;
            /** Format: date-time */
            refusedAt: string | null;
            /** Format: date-time */
            refundedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        PaymentResponseDto: {
            id: string;
            orderId: string;
            provider: string;
            /** @enum {string} */
            status: "pending" | "accepted" | "refused" | "refunded";
            amountCents: number;
            currency: string;
            failureReason: string | null;
            /** Format: date-time */
            acceptedAt: string | null;
            /** Format: date-time */
            refusedAt: string | null;
            /** Format: date-time */
            refundedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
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
    CartsController_getCart_v1: {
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
                    "application/json": components["schemas"]["CartResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    CartsController_clear_v1: {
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
                    "application/json": components["schemas"]["CartResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    CartsController_addItem_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AddCartItemDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CartResponseDto"];
                };
            };
            /** @description Corps invalide ou choix incompatibles avec les options */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Restaurant ou produit introuvable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Le panier contient des articles d’un autre restaurant, ou a été modifié entre-temps */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Produit indisponible ou quantité maximale dépassée */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Catalogue injoignable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    CartsController_removeItem_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la ligne du panier */
                itemId: string;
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
                    "application/json": components["schemas"]["CartResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Article absent du panier */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Panier modifié entre-temps */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    CartsController_updateItem_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la ligne du panier */
                itemId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateCartItemDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CartResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Article absent du panier */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Panier modifié entre-temps */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    OrdersController_list_v1: {
        parameters: {
            query: {
                page: number;
                limit: number;
                status?: ("created" | "paid" | "preparing" | "completed" | "delivered" | "cancelled")[];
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
                    "application/json": components["schemas"]["OrderPageResponseDto"];
                };
            };
            /** @description Pagination ou statut invalide */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    OrdersController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateOrderDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OrderResponseDto"];
                };
            };
            /** @description Corps invalide */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Articles plus disponibles, ou panier modifié pendant la validation */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Panier vide, restaurant fermé, montant minimal non atteint, code promo invalide */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Catalogue injoignable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    OrdersController_findOne_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                orderId: string;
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
                    "application/json": components["schemas"]["OrderResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande inexistante ou d’un autre client */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    OrdersController_cancel_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                orderId: string;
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
                    "application/json": components["schemas"]["OrderResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande déjà payée */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande inexistante ou d’un autre client */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande déjà annulée */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficeOrdersController_updateStatus_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                orderId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateOrderStatusDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OrderResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre qu’administrateur */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande inexistante */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande modifiée entre-temps, ou commande payée à annuler (passer par le remboursement) */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Transition interdite */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    RestaurantOrdersController_list_v1: {
        parameters: {
            query: {
                page: number;
                limit: number;
                status?: ("created" | "paid" | "preparing" | "completed" | "delivered" | "cancelled")[];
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
                    "application/json": components["schemas"]["OrderPageResponseDto"];
                };
            };
            /** @description Paramètres invalides */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle client, ou restaurant dont le franchisé n’a pas la charge */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    RestaurantOrdersController_findOne_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                orderId: string;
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
                    "application/json": components["schemas"]["OrderResponseDto"];
                };
            };
            /** @description Paramètres invalides */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle client, ou restaurant dont le franchisé n’a pas la charge */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande inexistante ou d’un autre restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    RestaurantOrdersController_updateStatus_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                restaurantId: string;
                orderId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdatePreparationStatusDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OrderResponseDto"];
                };
            };
            /** @description Paramètres invalides */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle client, ou restaurant dont le franchisé n’a pas la charge */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande inexistante ou d’un autre restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande modifiée entre-temps */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Transition interdite (commande non payée, terminée ou annulée) */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    PaymentsController_list_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                orderId: string;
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
                    "application/json": components["schemas"]["PaymentResponseDto"][];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande inexistante ou d’un autre client */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    PaymentsController_start_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                orderId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentSessionResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre que client */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande inexistante ou d’un autre client */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande déjà payée */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande annulée */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Prestataire de paiement indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    PaymentWebhooksController_handle_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Notification traitée ou ignorée */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Signature invalide */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    BackOfficePaymentsController_refund_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                orderId: string;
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
                    "application/json": components["schemas"]["PaymentResponseDto"];
                };
            };
            /** @description Jeton absent, invalide ou expiré */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Rôle autre qu’administrateur */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Commande inexistante */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Aucun paiement accepté à rembourser */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Prestataire de paiement indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
}
