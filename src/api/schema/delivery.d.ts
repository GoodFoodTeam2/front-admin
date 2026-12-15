// Généré par npm run api:types depuis http://delivery:3002/docs-json. Ne pas modifier à la main.

export interface paths {
    "/v1/back-office/restaurants/{restaurantId}/deliveries": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Livraisons d'un restaurant, par créneau et par statut.
         * @description Filtres combinables : `?status=failed` pour les échecs, `?late=true` pour les retards,
         *     `?assigned=false` pour les livraisons à affecter, `from` / `to` pour une période de
         *     créneaux (ex. le service du midi).
         */
        get: operations["list_restaurant_deliveries"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/back-office/restaurants/{restaurantId}/deliveries/{deliveryId}/courier": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Affecte un livreur à une livraison du restaurant (ou le remplace).
         * @description Possible tant que le livreur n'est pas parti : livraison planifiée, en préparation ou prête.
         */
        put: operations["assign_courier"];
        post?: never;
        /** Retire le livreur affecté à une livraison du restaurant : elle redevient à affecter. */
        delete: operations["unassign_courier"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/deliveries/available": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Commandes disponibles : prêtes au restaurant et sans livreur.
         * @description Par créneau croissant (les plus urgentes d'abord). À interroger régulièrement : une
         *     commande disparaît de la liste dès qu'un livreur la réserve.
         */
        get: operations["list_available"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/deliveries/mine": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Livraisons du livreur qui ne sont pas terminées : à récupérer ou en cours.
         * @description Permet à l'application de reprendre le parcours (après un redémarrage, par exemple).
         *     Détail complet, adresse et contact du client compris.
         */
        get: operations["list_mine"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/deliveries/{deliveryId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Détail d'une livraison. */
        get: operations["get_delivery"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/deliveries/{deliveryId}/claim": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Réserve une commande disponible : le livreur en devient le livreur affecté.
         * @description Seule une commande prête et sans livreur se réserve. De deux livreurs qui réservent en
         *     même temps, un seul réussit ; l'autre reçoit `409`. Répéter la requête est sans effet.
         */
        post: operations["claim_delivery"];
        /**
         * Le livreur se désiste d'une livraison qui lui est affectée : elle redevient disponible.
         * @description Possible tant qu'il n'est pas parti (livraison planifiée, en préparation ou prête).
         */
        delete: operations["release_delivery"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/deliveries/{deliveryId}/position": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Envoie la position du livreur pendant la livraison (application mobile du livreur).
         * @description Seul le livreur affecté envoie sa position, et seulement quand la livraison est en cours
         *     (`in_delivery`). Une position plus ancienne que la dernière reçue est ignorée : la route
         *     répond quand même `204`, un nouvel envoi est sans effet.
         */
        post: operations["report_position"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/deliveries/{deliveryId}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Fait avancer une livraison : en préparation, en cours, livrée ou échec.
         * @description Le franchisé fait avancer les livraisons de son restaurant, le livreur celles qui lui sont
         *     affectées. Une livraison ne part (`in_delivery`) qu'avec un livreur affecté.
         */
        post: operations["change_status"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/deliveries/{deliveryId}/tracking": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Suit la livraison sur la carte (client) : position du livreur et adresse de livraison.
         * @description À interroger régulièrement (quelques secondes) tant que `trackingOpen` est vrai. Réservé au
         *     client de la commande.
         */
        get: operations["get_tracking"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Vérifie que le service et ses dépendances répondent.
         * @description `503` seulement si MongoDB est injoignable : sans RabbitMQ, l'API (créneaux) fonctionne
         *     encore, le service est alors `degraded`.
         */
        get: operations["health"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/orders/{orderId}/delivery": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Livraison d'une commande (suivi client). */
        get: operations["get_order_delivery"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/restaurants/{restaurantId}/delivery-slots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Créneaux de livraison disponibles pour un restaurant. */
        get: operations["delivery_slots"];
        put?: never;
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
        /** @description Livreur à affecter. */
        AssignCourierRequest: {
            /**
             * @description Identifiant (UUID) du livreur dans le service Auth.
             * @example 0194f3b0-4444-7000-8000-000000000001
             */
            courierId: string;
        };
        /** @description Commande disponible, telle que la voit un livreur avant de la réserver. */
        AvailableDelivery: {
            city: string;
            countryIsoCode: string;
            /**
             * Format: int64
             * @description Retard en minutes entamées ; `null` si la livraison est à l'heure.
             */
            delayMinutes?: number | null;
            id: string;
            /** @description Créneau déjà dépassé. */
            late: boolean;
            orderNumber: string;
            /** @description Code postal de livraison (l'adresse complète n'est montrée qu'après réservation). */
            postalCode: string;
            restaurantId: string;
            /**
             * Format: date-time
             * @description Début du créneau de livraison.
             */
            scheduledAt: string;
            /** @description Toujours `ready` : commande prête au restaurant. */
            status: components["schemas"]["DeliveryStatus"];
        };
        /** @description Page de commandes disponibles, par créneau croissant. */
        AvailableDeliveryPage: {
            items: components["schemas"]["AvailableDelivery"][];
            /**
             * Format: int32
             * @description Taille de page demandée.
             */
            limit: number;
            /**
             * Format: int32
             * @description Page courante, à partir de 1.
             */
            page: number;
            /**
             * Format: int64
             * @description Nombre total de commandes disponibles correspondant aux filtres.
             */
            total: number;
            /**
             * Format: int64
             * @description Nombre total de pages (0 si aucune commande).
             */
            totalPages: number;
        };
        /** @description Nouveau statut d'une livraison. */
        ChangeStatusRequest: {
            /** @description Raison du changement (500 caractères au plus). Obligatoire pour `failed`. */
            reason?: string | null;
            status: components["schemas"]["ManualStatus"];
        };
        /** @description Copié tel quel dans la livraison. */
        DeliveryAddress: {
            city: string;
            countryIsoCode: string;
            /** @description Indications pour le livreur (digicode, étage…). */
            instructions?: string | null;
            line1: string;
            line2?: string | null;
            postalCode: string;
        };
        /** @description Copié tel quel dans la livraison. */
        DeliveryContact: {
            firstName: string;
            lastName: string;
            phone: string;
        };
        /** @description Page de livraisons, par créneau croissant (même format que les listes de la Commande). */
        DeliveryPage: {
            items: components["schemas"]["DeliveryResponse"][];
            /**
             * Format: int32
             * @description Taille de page demandée.
             */
            limit: number;
            /**
             * Format: int32
             * @description Page courante, à partir de 1.
             */
            page: number;
            /**
             * Format: int64
             * @description Nombre total de livraisons correspondant aux filtres.
             */
            total: number;
            /**
             * Format: int64
             * @description Nombre total de pages (0 si aucune livraison).
             */
            totalPages: number;
        };
        /** @description Livraison telle que la voient le client (suivi), le livreur et le franchisé. */
        DeliveryResponse: {
            address: components["schemas"]["DeliveryAddress"];
            contact: components["schemas"]["DeliveryContact"];
            /**
             * Format: date-time
             * @description Heure d'affectation du livreur ; `null` si aucun livreur n'est affecté.
             */
            courierAssignedAt?: string | null;
            /** @description Livreur affecté (UUID du service Auth) ; `null` : livraison à affecter. */
            courierId?: string | null;
            /** Format: date-time */
            createdAt: string;
            currency: string;
            /**
             * Format: int64
             * @description Retard en minutes entamées ; `null` si la livraison est à l'heure.
             */
            delayMinutes?: number | null;
            /**
             * Format: int64
             * @description Frais de livraison, en centimes.
             */
            deliveryFeeCents: number;
            id: string;
            /**
             * @description Créneau dépassé : livraison pas encore livrée après la fin de son créneau, ou livrée
             *     après.
             */
            late: boolean;
            orderId: string;
            orderNumber: string;
            /**
             * Format: date-time
             * @description Créneau choisi par le client ; `null` : dès que possible.
             */
            requestedAt?: string | null;
            restaurantId: string;
            /**
             * Format: date-time
             * @description Début du créneau retenu : heure de livraison estimée.
             */
            scheduledAt: string;
            status: components["schemas"]["DeliveryStatus"];
            /** @description Étapes franchies, de la plus ancienne à la plus récente (frise de suivi). */
            statusHistory: components["schemas"]["StatusHistoryEntry"][];
            /** Format: date-time */
            updatedAt: string;
        };
        /** @description Créneau de 15 minutes. `startsAt` est la valeur à transmettre à la commande. */
        DeliverySlot: {
            /** Format: date-time */
            endsAt: string;
            /** Format: date-time */
            startsAt: string;
        };
        /** @description Créneaux de livraison d'un restaurant pour un jour donné. */
        DeliverySlotsResponse: {
            /** Format: date */
            date: string;
            restaurantId: string;
            /** @description Créneaux encore disponibles, triés. Vide : restaurant fermé ou plus de créneau ce jour-là. */
            slots: components["schemas"]["DeliverySlot"][];
            /** @description Fuseau IANA du restaurant, dans lequel les heures sont affichées. */
            timezone: string;
        };
        /** @enum {string} */
        DeliveryStatus: "pending_payment" | "scheduled" | "preparing" | "ready" | "in_delivery" | "delivered" | "failed" | "cancelled";
        /**
         * @description État d'une dépendance du service.
         * @enum {string}
         */
        DependencyStatus: "up" | "down";
        /** @description Corps d'une réponse d'erreur. */
        ErrorBody: {
            /** @description Libellé standard du code HTTP. */
            error: string;
            /** @description Explication lisible, en français. */
            message: string;
            /**
             * Format: int32
             * @description Code HTTP.
             */
            statusCode: number;
        };
        /** @description Corps de la réponse de `GET /v1/health`. */
        HealthResponse: {
            database: components["schemas"]["DependencyStatus"];
            /** @description Connexion à RabbitMQ (réception des événements de commande). */
            eventBus: components["schemas"]["DependencyStatus"];
            status: components["schemas"]["ServiceStatus"];
        };
        /**
         * @description Statuts qu'un livreur, un franchisé ou un administrateur peut donner à une livraison par
         *     la route de statut. La planification et l'annulation viennent de la Commande.
         * @enum {string}
         */
        ManualStatus: "preparing" | "in_delivery" | "delivered" | "failed";
        /**
         * @description Position GPS du livreur, en degrés décimaux (WGS 84).
         *
         *     Validée à la désérialisation : une `Position` a toujours une latitude entre −90 et 90 et
         *     une longitude entre −180 et 180. La fraîcheur (`recordedAt`) dépend de l'heure courante et
         *     se vérifie à part (`rules::check_recorded_at`).
         */
        Position: {
            /**
             * Format: double
             * @description Latitude, de −90 à 90.
             * @example 43.6045
             */
            latitude: number;
            /**
             * Format: double
             * @description Longitude, de −180 à 180.
             * @example 1.444
             */
            longitude: number;
            /**
             * Format: date-time
             * @description Heure de la mesure sur le téléphone du livreur (UTC, ISO 8601).
             */
            recordedAt: string;
        };
        /**
         * @description État global du service.
         * @enum {string}
         */
        ServiceStatus: "ok" | "degraded";
        /** @description Étape du suivi. */
        StatusHistoryEntry: {
            /** Format: date-time */
            at: string;
            /** @description Raison donnée (échec de livraison). */
            reason?: string | null;
            status: components["schemas"]["DeliveryStatus"];
        };
        /** @description Position du livreur affichée au client. */
        TrackedPosition: {
            /** Format: double */
            latitude: number;
            /** Format: double */
            longitude: number;
            /**
             * Format: date-time
             * @description Heure de la mesure : permet au front de signaler une position qui n'est plus à jour.
             */
            recordedAt: string;
        };
        /** @description Suivi de la livraison sur la carte, tel que le voit le client. */
        TrackingResponse: {
            /** @description Adresse de livraison, à placer sur la carte. */
            address: components["schemas"]["DeliveryAddress"];
            courierPosition?: components["schemas"]["TrackedPosition"] | null;
            deliveryId: string;
            orderId: string;
            status: components["schemas"]["DeliveryStatus"];
            /** @description Suivi ouvert (livraison en cours). Faux : le client peut cesser d'interroger la route. */
            trackingOpen: boolean;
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
    list_restaurant_deliveries: {
        parameters: {
            query?: {
                /** @description Statut recherché, répétable : `?status=scheduled&status=preparing`. */
                status?: ("pending_payment" | "scheduled" | "preparing" | "ready" | "in_delivery" | "delivered" | "failed" | "cancelled")[];
                /** @description Créneaux qui commencent à partir de cette heure (ISO 8601, incluse). */
                from?: string;
                /** @description Créneaux qui commencent avant cette heure (ISO 8601, exclue). */
                to?: string;
                /** @description `false` : livraisons à affecter ; `true` : livraisons déjà affectées. */
                assigned?: boolean;
                /** @description `true` : seulement les livraisons pas encore livrées dont le créneau est dépassé. */
                late?: boolean;
                /** @description Page, à partir de 1 (défaut : 1). */
                page?: number;
                /** @description Taille de page, de 1 à 100 (défaut : 20). */
                limit?: number;
            };
            header?: never;
            path: {
                /** @description Identifiant (UUID) du restaurant */
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Livraisons du restaurant */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliveryPage"];
                };
            };
            /** @description Paramètres invalides */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Rôle non autorisé, ou restaurant dont le franchisé n'a pas la charge */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    assign_courier: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant (UUID) du restaurant */
                restaurantId: string;
                /** @description Identifiant de la livraison */
                deliveryId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AssignCourierRequest"];
            };
        };
        responses: {
            /** @description Livreur affecté (ou déjà affecté) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliveryResponse"];
                };
            };
            /** @description Identifiant de restaurant invalide */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Rôle non autorisé, ou restaurant dont le franchisé n'a pas la charge */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison introuvable dans ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison pas encore payée, déjà partie ou terminée */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Identifiant de livreur absent ou invalide */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    unassign_courier: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant (UUID) du restaurant */
                restaurantId: string;
                /** @description Identifiant de la livraison */
                deliveryId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Livreur retiré (ou aucun livreur affecté) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliveryResponse"];
                };
            };
            /** @description Identifiant de restaurant invalide */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Rôle non autorisé, ou restaurant dont le franchisé n'a pas la charge */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison introuvable dans ce restaurant */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison déjà partie ou terminée */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_available: {
        parameters: {
            query?: {
                /** @description Seulement les commandes de ce restaurant (UUID). */
                restaurantId?: string;
                /** @description Page, à partir de 1 (défaut : 1). */
                page?: number;
                /** @description Taille de page, de 1 à 100 (défaut : 20). */
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Commandes disponibles */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AvailableDeliveryPage"];
                };
            };
            /** @description Paramètres invalides */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Réservé aux livreurs */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    list_mine: {
        parameters: {
            query?: {
                /** @description Page, à partir de 1 (défaut : 1). */
                page?: number;
                /** @description Taille de page, de 1 à 100 (défaut : 20). */
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Livraisons en cours du livreur */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliveryPage"];
                };
            };
            /** @description Paramètres invalides */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Réservé aux livreurs */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    get_delivery: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la livraison */
                deliveryId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Livraison */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliveryResponse"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison introuvable (ou d'un autre client, ou non affectée à ce livreur) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    claim_delivery: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la livraison */
                deliveryId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Livraison réservée (ou déjà réservée par ce livreur) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliveryResponse"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Réservé aux livreurs */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison introuvable */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Déjà réservée par un autre livreur, ou commande pas prête */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    release_delivery: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la livraison */
                deliveryId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Désistement enregistré */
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
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Réservé aux livreurs */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison introuvable (ou non affectée à ce livreur) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livreur déjà parti, ou livraison terminée */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    report_position: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la livraison */
                deliveryId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["Position"];
            };
        };
        responses: {
            /** @description Position enregistrée (ou plus ancienne que la dernière reçue : ignorée) */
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
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Pas le rôle livreur */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison introuvable (ou non affectée à ce livreur) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison pas en cours : suivi fermé */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Coordonnées invalides, position trop ancienne ou dans le futur */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    change_status: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la livraison */
                deliveryId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ChangeStatusRequest"];
            };
        };
        responses: {
            /** @description Livraison mise à jour (ou déjà dans ce statut) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliveryResponse"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Rôle non autorisé (client) */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison introuvable (ou d'un autre restaurant pour un franchisé, ou non affectée à ce livreur) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Transition impossible depuis le statut actuel, ou départ sans livreur affecté */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Statut inconnu, raison manquante pour un échec ou trop longue */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    get_tracking: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la livraison */
                deliveryId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Suivi de la livraison */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TrackingResponse"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Réservé au client de la commande */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Livraison introuvable (ou d'un autre client) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    health: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Le service répond (`degraded` si RabbitMQ est injoignable) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
            /** @description La base MongoDB est injoignable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
        };
    };
    get_order_delivery: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Identifiant de la commande */
                orderId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Livraison de la commande */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliveryResponse"];
                };
            };
            /** @description Jeton absent ou invalide */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Pas de livraison pour cette commande (ou commande d'un autre client) */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Base de données indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
    delivery_slots: {
        parameters: {
            query?: {
                /** @description Jour souhaité (`AAAA-MM-JJ`), dans le fuseau du restaurant. Par défaut : aujourd'hui. */
                date?: string;
            };
            header?: never;
            path: {
                /** @description Identifiant (UUID) ou slug du restaurant dans le Catalogue */
                restaurantId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Créneaux disponibles (toutes les 15 min, jusqu'à 7 jours à l'avance) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeliverySlotsResponse"];
                };
            };
            /** @description Date mal formée */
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
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Date passée ou au-delà de 7 jours */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
            /** @description Catalogue indisponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorBody"];
                };
            };
        };
    };
}
