// Généré par npm run api:types depuis http://reporting:8080/docs/v1/openapi.json. Ne pas modifier à la main.

export interface paths {
    "/v1/insights/products": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Produits les plus vendus et tendances
         * @description Quantités, chiffre d'affaires et clients de chaque produit vendu du `from` au `to` inclus (AAAA-MM-JJ, 30 derniers jours par défaut, 366 jours au plus), comparés à la période précédente de même durée. Du plus vendu au moins vendu, `limit` produits (20 par défaut, 100 au plus). Un franchisé ne voit que son restaurant ; un administrateur voit tous les restaurants ou celui donné par `restaurantId`.
         */
        get: {
            parameters: {
                query?: {
                    /** @description Premier jour (AAAA-MM-JJ), inclus. */
                    from?: string;
                    /** @description Dernier jour (AAAA-MM-JJ), inclus ; aujourd'hui par défaut. */
                    to?: string;
                    /** @description Nombre de produits renvoyés (20 par défaut, 100 au plus). */
                    limit?: string;
                    /** @description Restaurant (administrateur) ; pour un franchisé, son restaurant ou rien. */
                    restaurantId?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ProductInsightsResponse"];
                    };
                };
                /** @description Bad Request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
                /** @description Unauthorized */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
                /** @description Forbidden */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/insights/preferences": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Préférences des clients
         * @description Fidélité des clients, choix les plus demandés pour chaque option des produits (cuisson, taille...) et répartition des commandes par jour de la semaine et par heure, du `from` au `to` inclus. Mêmes droits que `/v1/insights/products`.
         */
        get: {
            parameters: {
                query?: {
                    /** @description Premier jour (AAAA-MM-JJ), inclus. */
                    from?: string;
                    /** @description Dernier jour (AAAA-MM-JJ), inclus ; aujourd'hui par défaut. */
                    to?: string;
                    /** @description Restaurant (administrateur) ; pour un franchisé, son restaurant ou rien. */
                    restaurantId?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["PreferenceInsightsResponse"];
                    };
                };
                /** @description Bad Request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
                /** @description Unauthorized */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
                /** @description Forbidden */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
            };
        };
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
         * État du service
         * @description Sans authentification. 200 si le service et sa base MongoDB répondent, 503 sinon.
         */
        get: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["HealthResponse"];
                    };
                };
                /** @description Service Unavailable */
                503: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/statistics/activity": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Activité par période
         * @description Commandes, paiements et livraisons du `from` au `to` inclus (AAAA-MM-JJ, 30 derniers jours par défaut, 366 jours au plus), découpés par jour, semaine ou mois (`period`). Un franchisé ne voit que son restaurant ; un administrateur voit tous les restaurants ou celui donné par `restaurantId`.
         */
        get: {
            parameters: {
                query?: {
                    /** @description Premier jour (AAAA-MM-JJ), inclus. */
                    from?: string;
                    /** @description Dernier jour (AAAA-MM-JJ), inclus ; aujourd'hui par défaut. */
                    to?: string;
                    /** @description Découpage : `day` (défaut), `week` ou `month`. */
                    period?: string;
                    /** @description Restaurant (administrateur) ; pour un franchisé, son restaurant ou rien. */
                    restaurantId?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ActivityStatisticsResponse"];
                    };
                };
                /** @description Bad Request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
                /** @description Unauthorized */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
                /** @description Forbidden */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
            };
        };
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/statistics/restaurants": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Activité par restaurant
         * @description Totaux de chaque restaurant actif du `from` au `to` inclus, du plus gros chiffre d'affaires au plus petit. Un franchisé ne reçoit que son restaurant.
         */
        get: {
            parameters: {
                query?: {
                    /** @description Premier jour (AAAA-MM-JJ), inclus. */
                    from?: string;
                    /** @description Dernier jour (AAAA-MM-JJ), inclus ; aujourd'hui par défaut. */
                    to?: string;
                };
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody?: never;
            responses: {
                /** @description OK */
                200: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["RestaurantStatisticsResponse"];
                    };
                };
                /** @description Bad Request */
                400: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
                /** @description Unauthorized */
                401: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
                /** @description Forbidden */
                403: {
                    headers: {
                        [name: string]: unknown;
                    };
                    content: {
                        "application/json": components["schemas"]["ApiError"];
                    };
                };
            };
        };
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
        /** @description Activité (commandes, paiements, livraisons) sur une période, découpée dans le temps. */
        ActivityStatisticsResponse: {
            /**
             * Format: date
             * @description Premier jour (inclus).
             */
            from?: string;
            /**
             * Format: date
             * @description Dernier jour (inclus).
             */
            to?: string;
            /** @description Découpage : `day`, `week` (lundi au dimanche) ou `month`. */
            period?: string | null;
            /** @description Fuseau horaire des dates. */
            timeZone?: string | null;
            /** @description Restaurant concerné, `null` pour tous les restaurants (administrateur). */
            restaurantId?: string | null;
            totals?: components["schemas"]["ActivityTotals"];
            /** @description Statistiques de chaque période du découpage, y compris les périodes sans activité. */
            periods?: components["schemas"]["PeriodStatistics"][] | null;
        };
        /** @description Totaux sur toute la période demandée. */
        ActivityTotals: {
            orders?: components["schemas"]["OrderMetrics"];
            payments?: components["schemas"]["PaymentMetrics"];
            deliveries?: components["schemas"]["DeliveryMetrics"];
        };
        /** @description Corps des réponses d'erreur, au format des services NestJS de GoodFood. */
        ApiError: {
            /**
             * Format: int32
             * @description Code HTTP de la réponse.
             */
            statusCode?: number;
            /** @description Explication lisible de l'erreur, en français. */
            message?: string | null;
            /** @description Libellé standard du code HTTP (`Bad Request`, `Forbidden`...). */
            error?: string | null;
        };
        /** @description Valeur choisie pour une option. */
        ChoicePreference: {
            /** @description Valeur choisie (ex. « À point »). */
            label?: string | null;
            /**
             * Format: int32
             * @description Produits commandés avec cette valeur.
             */
            quantity?: number;
            /**
             * Format: double
             * @description Part parmi les choix de l'option, en %, 1 décimale.
             */
            sharePercent?: number;
        };
        /** @description Fidélité des clients sur la période. */
        CustomerLoyalty: {
            /**
             * Format: int32
             * @description Clients distincts ayant commandé.
             */
            total?: number;
            /**
             * Format: int32
             * @description Clients ayant commandé au moins deux fois.
             */
            returning?: number;
            /**
             * Format: double
             * @description Part des clients revenus, en %, 1 décimale (`null` sans client).
             */
            returningRatePercent?: number | null;
            /**
             * Format: double
             * @description Commandes par client, 2 décimales (`null` sans client).
             */
            averageOrdersPerCustomer?: number | null;
        };
        /** @description Livraisons d'une période. */
        DeliveryMetrics: {
            /**
             * Format: int32
             * @description Livraisons effectuées.
             */
            delivered?: number;
            /**
             * Format: int32
             * @description Livraisons en échec.
             */
            failed?: number;
            /**
             * Format: int32
             * @description Livraisons annulées.
             */
            cancelled?: number;
            /**
             * Format: double
             * @description Durée moyenne entre le départ du livreur et la livraison, en minutes (`null` sans livraison effectuée).
             */
            averageDeliveryMinutes?: number | null;
        };
        /** @description Réponse de la route de santé. */
        HealthResponse: {
            /** @description Toujours `ok` quand le service et sa base répondent. */
            status?: string | null;
        };
        /** @description Commandes d'une heure de la journée. */
        HourPreference: {
            /**
             * Format: int32
             * @description Heure locale (0 à 23) : de `hour`:00 à `hour`:59.
             */
            hour?: number;
            /**
             * Format: int32
             * @description Commandes passées dans cette heure.
             */
            orders?: number;
            /**
             * Format: double
             * @description Part des commandes, en %, 1 décimale.
             */
            sharePercent?: number;
        };
        /** @description Choix des clients pour une option, tous produits confondus. */
        OptionPreference: {
            /** @description Libellé de l'option (ex. « Cuisson »). */
            option?: string | null;
            /**
             * Format: int32
             * @description Produits commandés avec un choix pour cette option.
             */
            quantity?: number;
            /** @description Valeurs choisies, de la plus demandée à la moins demandée. */
            choices?: components["schemas"]["ChoicePreference"][] | null;
        };
        /** @description Commandes d'une période. */
        OrderMetrics: {
            /**
             * Format: int32
             * @description Commandes passées (validées par le client, payées ou non).
             */
            placed?: number;
            /**
             * Format: int32
             * @description Commandes passées au statut payé.
             */
            paid?: number;
            /**
             * Format: int32
             * @description Commandes annulées.
             */
            cancelled?: number;
            /**
             * Format: int32
             * @description Commandes terminées.
             */
            completed?: number;
            /**
             * Format: int64
             * @description Panier moyen des commandes payées, en centimes (`null` sans commande payée).
             */
            averageBasketCents?: number | null;
        };
        /** @description Paiements d'une période (montants en centimes). */
        PaymentMetrics: {
            /**
             * Format: int32
             * @description Paiements acceptés.
             */
            accepted?: number;
            /**
             * Format: int64
             * @description Montant des paiements acceptés.
             */
            acceptedAmountCents?: number;
            /**
             * Format: int32
             * @description Paiements refusés (le client peut avoir réessayé).
             */
            refused?: number;
            /**
             * Format: int32
             * @description Paiements remboursés.
             */
            refunded?: number;
            /**
             * Format: int64
             * @description Montant remboursé.
             */
            refundedAmountCents?: number;
            /**
             * Format: int64
             * @description Chiffre d'affaires encaissé : accepté moins remboursé.
             */
            netRevenueCents?: number;
        };
        /** @description Statistiques d'une période du découpage. */
        PeriodStatistics: {
            /**
             * Format: date
             * @description Premier jour de la période (inclus).
             */
            start?: string;
            /**
             * Format: date
             * @description Dernier jour de la période (inclus) ; les périodes du bord sont tronquées à la demande.
             */
            end?: string;
            orders?: components["schemas"]["OrderMetrics"];
            payments?: components["schemas"]["PaymentMetrics"];
            deliveries?: components["schemas"]["DeliveryMetrics"];
        };
        /** @description Préférences des clients sur la période. */
        PreferenceInsightsResponse: {
            /**
             * Format: date
             * @description Premier jour (inclus).
             */
            from?: string;
            /**
             * Format: date
             * @description Dernier jour (inclus).
             */
            to?: string;
            /** @description Fuseau horaire des dates, jours et heures. */
            timeZone?: string | null;
            /** @description Restaurant concerné, `null` pour tous les restaurants (administrateur). */
            restaurantId?: string | null;
            /**
             * Format: int32
             * @description Commandes vendues sur la période (payées, non annulées).
             */
            orders?: number;
            customers?: components["schemas"]["CustomerLoyalty"];
            /** @description Choix des clients par option, de l'option la plus choisie à la moins choisie. */
            options?: components["schemas"]["OptionPreference"][] | null;
            /** @description Commandes par jour de la semaine, du lundi au dimanche. */
            weekdays?: components["schemas"]["WeekdayPreference"][] | null;
            /** @description Commandes par heure, de 0 h à 23 h. */
            hours?: components["schemas"]["HourPreference"][] | null;
        };
        /** @description Ventes d'un produit sur la période et tendance par rapport à la période précédente. */
        ProductInsight: {
            /** @description Identifiant du produit (catalogue). */
            productId?: string | null;
            /** @description Nom du produit dans la commande la plus récente. */
            name?: string | null;
            /**
             * Format: int32
             * @description Quantité vendue.
             */
            quantity?: number;
            /**
             * Format: int64
             * @description Chiffre d'affaires des lignes du produit (prix des options compris, hors frais de livraison et remises sur la commande).
             */
            revenueCents?: number;
            /**
             * Format: int32
             * @description Commandes contenant le produit.
             */
            orders?: number;
            /**
             * Format: int32
             * @description Clients distincts ayant acheté le produit.
             */
            customers?: number;
            /**
             * Format: int32
             * @description Clients l'ayant acheté dans au moins deux commandes de la période.
             */
            repeatCustomers?: number;
            /**
             * Format: int32
             * @description Quantité vendue sur la période précédente.
             */
            previousQuantity?: number;
            /**
             * Format: double
             * @description Évolution de la quantité en %, 1 décimale (`null` si rien n'était vendu sur la période précédente).
             */
            quantityChangePercent?: number | null;
            /** @description `up`, `down`, `stable` ou `new` (pas de vente sur la période précédente). */
            trend?: string | null;
        };
        /** @description Produits les plus vendus et leurs tendances. */
        ProductInsightsResponse: {
            /**
             * Format: date
             * @description Premier jour (inclus).
             */
            from?: string;
            /**
             * Format: date
             * @description Dernier jour (inclus).
             */
            to?: string;
            /**
             * Format: date
             * @description Premier jour de la période de comparaison (inclus).
             */
            previousFrom?: string;
            /**
             * Format: date
             * @description Dernier jour de la période de comparaison (inclus), veille de From.
             */
            previousTo?: string;
            /** @description Fuseau horaire des dates. */
            timeZone?: string | null;
            /** @description Restaurant concerné, `null` pour tous les restaurants (administrateur). */
            restaurantId?: string | null;
            /**
             * Format: int32
             * @description Commandes vendues sur la période (payées, non annulées).
             */
            orders?: number;
            /** @description Produits vendus sur l'une ou l'autre période, du plus vendu au moins vendu, limités à `limit`. */
            products?: components["schemas"]["ProductInsight"][] | null;
        };
        /** @description Activité d'un restaurant sur la période. */
        RestaurantStatistics: {
            /** @description Identifiant du restaurant. */
            restaurantId?: string | null;
            /** @description Nom du restaurant (tel que publié par la Commande), si connu. */
            restaurantName?: string | null;
            orders?: components["schemas"]["OrderMetrics"];
            payments?: components["schemas"]["PaymentMetrics"];
            deliveries?: components["schemas"]["DeliveryMetrics"];
        };
        /** @description Activité par restaurant sur une période. */
        RestaurantStatisticsResponse: {
            /**
             * Format: date
             * @description Premier jour (inclus).
             */
            from?: string;
            /**
             * Format: date
             * @description Dernier jour (inclus).
             */
            to?: string;
            /** @description Fuseau horaire des dates. */
            timeZone?: string | null;
            /** @description Restaurants ayant eu une activité, du plus gros chiffre d'affaires au plus petit. */
            restaurants?: components["schemas"]["RestaurantStatistics"][] | null;
        };
        /** @description Commandes d'un jour de la semaine. */
        WeekdayPreference: {
            /** @description `monday` … `sunday`. */
            day?: string | null;
            /**
             * Format: int32
             * @description Commandes passées ce jour-là.
             */
            orders?: number;
            /**
             * Format: double
             * @description Part des commandes, en %, 1 décimale.
             */
            sharePercent?: number;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export type operations = Record<string, never>;
